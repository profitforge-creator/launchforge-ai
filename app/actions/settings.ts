"use server";

/**
 * Settings server actions — real persistence for profile + notification prefs
 * (public.lf_user_settings), real plan/usage summary, and real password change
 * via the Supabase GoTrue REST endpoint (user-scoped access token, no service
 * role needed).
 */

import { requireUser, getUserSupabaseClient, getAccessToken } from "@/lib/auth/session";
import { getRequiredSupabaseEnv, hasSupabaseConfig } from "@/lib/supabase/server";
import { getUserPlan, getProjectUsage } from "@/lib/plans/server";
import { PLAN_META, nextTier } from "@/lib/plans/plans";
import { SUBSCRIPTION_LIMITS, type SubscriptionTier } from "@/types";

export interface ProfileSettings {
  displayName: string;
  username: string;
  bio: string;
}

export interface NotificationSettings {
  projectComplete: boolean;
  deployments: boolean;
  marketingUpdates: boolean;
  productUpdates: boolean;
  emailDigest: boolean;
}

export interface PlanSummary {
  tier: SubscriptionTier;
  label: string;
  price: string;
  blurb: string;
  nextTier: SubscriptionTier | null;
  projectsUsed: number;
  projectsLimit: number; // -1 = unlimited
  websiteGeneration: boolean;
  integrations: boolean;
  analytics: boolean;
}

export interface SettingsPayload {
  email: string | null;
  profile: ProfileSettings;
  notifications: NotificationSettings;
  plan: PlanSummary;
  /** false = lf_user_settings unreachable (missing table or no Supabase config) */
  storageReady: boolean;
  storageMessage: string | null;
}

export type SettingsResult =
  | { success: true }
  | { success: false; error: string };

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  projectComplete: true,
  deployments: true,
  marketingUpdates: false,
  productUpdates: true,
  emailDigest: false,
};

const DEFAULT_PROFILE: ProfileSettings = { displayName: "", username: "", bio: "" };

// ── Load everything the settings page needs ───────────────────────────────────

export async function actionGetSettings(): Promise<SettingsPayload> {
  const user = await requireUser();

  const [tier, usage] = await Promise.all([getUserPlan(), getProjectUsage()]);
  const limits = SUBSCRIPTION_LIMITS[tier];
  const plan: PlanSummary = {
    tier,
    label: PLAN_META[tier].label,
    price: PLAN_META[tier].price,
    blurb: PLAN_META[tier].blurb,
    nextTier: nextTier(tier),
    projectsUsed: usage.used,
    projectsLimit: limits.projectsPerMonth,
    websiteGeneration: limits.websiteGeneration,
    integrations: limits.integrations,
    analytics: limits.analytics,
  };

  const base: SettingsPayload = {
    email: user.email,
    profile: { ...DEFAULT_PROFILE },
    notifications: { ...DEFAULT_NOTIFICATIONS },
    plan,
    storageReady: false,
    storageMessage: null,
  };

  const supabase = await getUserSupabaseClient();
  if (!supabase) {
    base.storageMessage = "Supabase isn't configured, so profile changes won't be saved.";
    return base;
  }

  const { data, error } = await supabase
    .from("lf_user_settings")
    .select("display_name, username, bio, notifications")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    base.storageMessage =
      error.code === "42P01"
        ? "Settings storage isn't set up yet. Apply supabase/migrations/006_tasks_and_user_settings.sql."
        : "Couldn't reach settings storage; showing defaults.";
    return base;
  }

  base.storageReady = true;
  if (data) {
    base.profile = {
      displayName: data.display_name ?? "",
      username: data.username ?? "",
      bio: data.bio ?? "",
    };
    base.notifications = { ...DEFAULT_NOTIFICATIONS, ...(data.notifications ?? {}) };
  }
  return base;
}

// ── Save profile ──────────────────────────────────────────────────────────────

export async function actionSaveProfile(profile: ProfileSettings): Promise<SettingsResult> {
  const user = await requireUser();
  const supabase = await getUserSupabaseClient();
  if (!supabase) return { success: false, error: "Supabase isn't configured — profile can't be saved." };

  const { error } = await supabase.from("lf_user_settings").upsert({
    user_id: user.id,
    display_name: (profile.displayName ?? "").trim().slice(0, 80),
    username: (profile.username ?? "").trim().slice(0, 40),
    bio: (profile.bio ?? "").trim().slice(0, 500),
    updated_at: new Date().toISOString(),
  });

  if (error) {
    if (error.code === "42P01") {
      return { success: false, error: "Settings storage isn't set up yet. Apply migration 006 in Supabase." };
    }
    console.error("[settings] save profile failed:", error.message);
    return { success: false, error: "Couldn't save your profile. Please try again." };
  }
  return { success: true };
}

// ── Save notification prefs ───────────────────────────────────────────────────

export async function actionSaveNotifications(notifs: NotificationSettings): Promise<SettingsResult> {
  const user = await requireUser();
  const supabase = await getUserSupabaseClient();
  if (!supabase) return { success: false, error: "Supabase isn't configured — preferences can't be saved." };

  const clean: NotificationSettings = {
    projectComplete: !!notifs.projectComplete,
    deployments: !!notifs.deployments,
    marketingUpdates: !!notifs.marketingUpdates,
    productUpdates: !!notifs.productUpdates,
    emailDigest: !!notifs.emailDigest,
  };

  const { error } = await supabase.from("lf_user_settings").upsert({
    user_id: user.id,
    notifications: clean,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    if (error.code === "42P01") {
      return { success: false, error: "Settings storage isn't set up yet. Apply migration 006 in Supabase." };
    }
    console.error("[settings] save notifications failed:", error.message);
    return { success: false, error: "Couldn't save your preferences. Please try again." };
  }
  return { success: true };
}

// ── Change password (GoTrue REST, user-scoped token) ──────────────────────────

export async function actionChangePassword(newPassword: string): Promise<SettingsResult> {
  await requireUser();

  if (!hasSupabaseConfig()) {
    return { success: false, error: "Supabase isn't configured — password can't be changed here." };
  }
  if (!newPassword || newPassword.length < 8) {
    return { success: false, error: "Password must be at least 8 characters." };
  }

  const accessToken = await getAccessToken();
  if (!accessToken) return { success: false, error: "Your session expired. Sign in again to change your password." };

  try {
    const { url, key } = getRequiredSupabaseEnv();
    const res = await fetch(`${url}/auth/v1/user`, {
      method: "PUT",
      headers: {
        apikey: key,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password: newPassword }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const msg = body?.msg ?? body?.message ?? body?.error_description ?? "Password change failed.";
      return { success: false, error: typeof msg === "string" ? msg : "Password change failed." };
    }
    return { success: true };
  } catch (e) {
    console.error("[settings] password change failed:", e);
    return { success: false, error: "Couldn't reach the auth service. Please try again." };
  }
}
