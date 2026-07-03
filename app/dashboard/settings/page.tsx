"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  actionGetSettings,
  actionSaveProfile,
  actionSaveNotifications,
  actionChangePassword,
  type SettingsPayload,
  type ProfileSettings,
  type NotificationSettings,
} from "@/app/actions/settings";
import { actionSignOut } from "@/app/actions/auth";
import { actionGetAllIntegrationStatuses } from "@/app/actions/integrations";
import type { IntegrationKey, IntegrationStatus } from "@/lib/storage/integration-store";

const SUPPORT_EMAIL = "support@launchforge.dev";

// ── UI atoms ──────────────────────────────────────────────────────────────────

function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-base font-semibold" style={{ color: "hsl(220 9% 88%)" }}>{title}</h2>
      {sub && <p className="text-xs mt-0.5" style={{ color: "hsl(220 9% 40%)" }}>{sub}</p>}
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ border: "1px solid hsl(220 13% 15%)", backgroundColor: "hsl(220 13% 9%)" }}
    >
      {children}
    </div>
  );
}

function Row({
  label,
  sub,
  value,
  action,
  last = false,
}: {
  label: string;
  sub?: string;
  value?: React.ReactNode;
  action?: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div
      className="flex items-center justify-between px-5 py-4"
      style={{ borderBottom: last ? "none" : "1px solid hsl(220 13% 13%)" }}
    >
      <div className="flex-1 min-w-0 mr-4">
        <p className="text-sm font-medium" style={{ color: "hsl(220 9% 76%)" }}>{label}</p>
        {sub && <p className="text-xs mt-0.5" style={{ color: "hsl(220 9% 36%)" }}>{sub}</p>}
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {value && <span className="text-sm" style={{ color: "hsl(220 9% 48%)" }}>{value}</span>}
        {action}
      </div>
    </div>
  );
}

function Btn({
  children,
  onClick,
  variant = "default",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "default" | "primary" | "danger";
  disabled?: boolean;
}) {
  const styles: Record<string, React.CSSProperties> = {
    default: { border: "1px solid hsl(220 13% 22%)", color: "hsl(220 9% 58%)", backgroundColor: "transparent" },
    primary: { backgroundColor: "hsl(220 9% 94%)", color: "hsl(220 14% 7%)" },
    danger:  { border: "1px solid hsl(0 72% 40% / 0.3)", color: "hsl(0 72% 58%)", backgroundColor: "transparent" },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="h-8 px-4 rounded-lg text-xs font-medium transition-colors"
      style={{ ...styles[variant], opacity: disabled ? 0.4 : 1, cursor: disabled ? "not-allowed" : "pointer" }}
    >
      {children}
    </button>
  );
}

function Input({
  value,
  onChange,
  placeholder,
  multiline = false,
  type = "text",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  type?: string;
}) {
  const base: React.CSSProperties = {
    backgroundColor: "hsl(220 13% 12%)",
    border: "1px solid hsl(220 13% 18%)",
    color: "hsl(220 9% 80%)",
    borderRadius: 8,
    fontSize: 13,
    width: "100%",
    outline: "none",
  };
  if (multiline) {
    return (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="px-3 py-2 resize-none"
        style={base}
      />
    );
  }
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-9 px-3"
      style={base}
    />
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="relative w-9 h-5 rounded-full transition-colors shrink-0"
      style={{ backgroundColor: checked ? "hsl(213 94% 58%)" : "hsl(220 13% 22%)" }}
    >
      <span
        className="absolute top-0.5 w-4 h-4 rounded-full transition-transform"
        style={{
          backgroundColor: "hsl(220 9% 90%)",
          left: 2,
          transform: checked ? "translateX(16px)" : "translateX(0px)",
        }}
      />
    </button>
  );
}

function SaveBar({
  onSave,
  saved,
  saving,
  error,
}: {
  onSave: () => void;
  saved: boolean;
  saving: boolean;
  error: string | null;
}) {
  return (
    <div className="flex items-center justify-between mt-6">
      {error ? (
        <p className="text-xs" style={{ color: "hsl(0 72% 58%)" }}>{error}</p>
      ) : saved ? (
        <p className="text-xs" style={{ color: "hsl(151 60% 48%)" }}>Changes saved</p>
      ) : (
        <span />
      )}
      <Btn variant="primary" onClick={onSave} disabled={saving}>
        {saving ? "Saving…" : "Save changes"}
      </Btn>
    </div>
  );
}

function StorageNotice({ message }: { message: string }) {
  return (
    <div
      className="rounded-xl px-4 py-3 text-xs"
      style={{
        border: "1px solid hsl(38 90% 55% / 0.25)",
        backgroundColor: "hsl(38 90% 55% / 0.05)",
        color: "hsl(38 90% 60%)",
        lineHeight: 1.6,
      }}
    >
      {message}
    </div>
  );
}

// ── Nav ───────────────────────────────────────────────────────────────────────

type SettingsSection =
  | "profile"
  | "account"
  | "plan"
  | "notifications"
  | "security"
  | "support"
  | "about";

const NAV_ITEMS: { id: SettingsSection; label: string }[] = [
  { id: "profile",       label: "Profile"       },
  { id: "account",       label: "Account"       },
  { id: "plan",          label: "Plan"          },
  { id: "notifications", label: "Notifications" },
  { id: "security",      label: "Security"      },
  { id: "support",       label: "Support"       },
  { id: "about",         label: "About"         },
];

// ── Profile ───────────────────────────────────────────────────────────────────

function ProfileSection({ payload }: { payload: SettingsPayload }) {
  const [profile, setProfile] = useState<ProfileSettings>(payload.profile);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(key: keyof ProfileSettings, value: string) {
    setProfile((p) => ({ ...p, [key]: value }));
    setSaved(false);
    setError(null);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const res = await actionSaveProfile(profile);
    setSaving(false);
    if (res.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } else {
      setError(res.error);
    }
  }

  return (
    <div className="space-y-5">
      <SectionTitle title="Profile" sub="Your profile is saved to your LaunchForge account." />

      {payload.storageMessage && <StorageNotice message={payload.storageMessage} />}

      <Card>
        <div className="flex items-center gap-5 px-5 py-5" style={{ borderBottom: "1px solid hsl(220 13% 13%)" }}>
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold shrink-0"
            style={{ backgroundColor: "hsl(220 13% 18%)", color: "hsl(220 9% 55%)" }}
          >
            {(profile.displayName || payload.email || "U")[0]?.toUpperCase()}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium" style={{ color: "hsl(220 9% 76%)" }}>Profile picture</p>
            <p className="text-xs mt-0.5" style={{ color: "hsl(220 9% 36%)" }}>
              Generated from your name. Photo uploads aren&apos;t available yet.
            </p>
          </div>
        </div>

        <div className="px-5 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "hsl(220 9% 46%)" }}>Display name</label>
              <Input value={profile.displayName} onChange={(v) => set("displayName", v)} placeholder="Your name" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "hsl(220 9% 46%)" }}>Username</label>
              <Input value={profile.username} onChange={(v) => set("username", v)} placeholder="username" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "hsl(220 9% 46%)" }}>Bio</label>
            <Input value={profile.bio} onChange={(v) => set("bio", v)} placeholder="A short description about yourself" multiline />
          </div>
        </div>
      </Card>

      <Card>
        <Row
          label="Email address"
          value={payload.email ?? "Unknown"}
          sub="Your sign-in email, managed by Supabase Auth"
          last
        />
      </Card>

      <SaveBar onSave={handleSave} saved={saved} saving={saving} error={error} />
    </div>
  );
}

// ── Account ───────────────────────────────────────────────────────────────────
// Integration status is real — "Connected" only shows after a token authenticated
// against the actual platform API.

function AccountSection({ payload }: { payload: SettingsPayload }) {
  const [statuses, setStatuses] = useState<Record<IntegrationKey, IntegrationStatus> | null>(null);

  useEffect(() => {
    actionGetAllIntegrationStatuses().then(setStatuses);
  }, []);

  const SERVICES: { id: IntegrationKey; label: string; description: string }[] = [
    { id: "github",   label: "GitHub",   description: "Source control and deployment triggers" },
    { id: "vercel",   label: "Vercel",   description: "One-click website deployment"           },
    { id: "stripe",   label: "Stripe",   description: "Payment and subscription management"    },
    { id: "supabase", label: "Supabase", description: "Database and authentication"            },
  ];

  return (
    <div className="space-y-5">
      <SectionTitle title="Account" sub="Account details, plan status, and connected services." />

      <Card>
        <Row label="Email" value={payload.email ?? "Unknown"} sub="Primary sign-in address from your authenticated session" />
        <Row
          label="Current plan"
          value={`${payload.plan.label} · ${payload.plan.price}/mo`}
          sub={payload.plan.blurb}
          last
          action={
            <Link
              href="/dashboard/usage"
              className="h-8 px-4 rounded-lg text-xs font-medium flex items-center transition-colors"
              style={{ border: "1px solid hsl(220 13% 22%)", color: "hsl(220 9% 58%)" }}
            >
              View usage
            </Link>
          }
        />
      </Card>

      <div>
        <div className="flex items-center justify-between mb-3 px-0.5">
          <p className="text-xs font-medium" style={{ color: "hsl(220 9% 40%)" }}>Connected services</p>
          <Link
            href="/dashboard/integrations"
            className="text-xs font-medium transition-colors"
            style={{ color: "hsl(213 94% 56%)" }}
          >
            Manage in Integrations →
          </Link>
        </div>
        <Card>
          {SERVICES.map((svc, i) => {
            const status = statuses?.[svc.id];
            const isConnected = status?.connected === true;
            const isLoading   = statuses === null;

            return (
              <Row
                key={svc.id}
                label={svc.label}
                sub={svc.description}
                last={i === SERVICES.length - 1}
                value={
                  isLoading ? (
                    <span className="text-xs" style={{ color: "hsl(220 9% 28%)" }}>—</span>
                  ) : isConnected ? (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md"
                      style={{ backgroundColor: "hsl(151 60% 48% / 0.1)", color: "hsl(151 60% 50%)", border: "1px solid hsl(151 60% 48% / 0.2)" }}
                    >
                      <span className="w-1 h-1 rounded-full" style={{ backgroundColor: "hsl(151 60% 48%)" }} />
                      Connected
                    </span>
                  ) : (
                    <span className="text-xs" style={{ color: "hsl(220 9% 30%)" }}>Not connected</span>
                  )
                }
                action={
                  <Link
                    href="/dashboard/integrations"
                    className="h-8 px-4 rounded-lg text-xs font-medium flex items-center transition-colors"
                    style={{
                      border: "1px solid hsl(220 13% 22%)",
                      color: "hsl(220 9% 58%)",
                      backgroundColor: "transparent",
                    }}
                  >
                    {isConnected ? "Manage" : "Connect"}
                  </Link>
                }
              />
            );
          })}
        </Card>
        <p className="text-xs mt-2 px-0.5" style={{ color: "hsl(220 9% 26%)", lineHeight: 1.6 }}>
          Connections are authenticated against each platform&apos;s API. Status reflects real account authentication.
        </p>
      </div>
    </div>
  );
}

// ── Plan ──────────────────────────────────────────────────────────────────────

function PlanSection({ payload }: { payload: SettingsPayload }) {
  const { plan } = payload;
  const unlimited = plan.projectsLimit < 0;
  const pct = unlimited ? 0 : Math.min((plan.projectsUsed / Math.max(plan.projectsLimit, 1)) * 100, 100);

  const features = [
    { label: "Website generation", enabled: plan.websiteGeneration },
    { label: "Export all assets",  enabled: plan.websiteGeneration },
    { label: "Integrations (GitHub, Vercel, Stripe)", enabled: plan.integrations },
    { label: "Analytics", enabled: plan.analytics },
    { label: "Unlimited projects", enabled: unlimited },
  ];

  return (
    <div className="space-y-5">
      <SectionTitle title="Plan" sub="Your current subscription and monthly usage." />

      <div
        className="rounded-xl px-6 py-5"
        style={{ border: "1px solid hsl(213 94% 62% / 0.2)", backgroundColor: "hsl(213 94% 62% / 0.04)" }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "hsl(213 94% 65%)" }}>Current plan</p>
            <h3 className="text-xl font-bold" style={{ color: "hsl(220 9% 90%)" }}>{plan.label}</h3>
            <p className="text-sm mt-1" style={{ color: "hsl(220 9% 44%)" }}>{plan.blurb}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-2xl font-bold tabular-nums" style={{ color: "hsl(220 9% 88%)" }}>{plan.price}</p>
            <p className="text-xs mt-0.5" style={{ color: "hsl(220 9% 36%)" }}>per month</p>
          </div>
        </div>
        {plan.nextTier && (
          <div className="mt-4">
            <Link
              href="/#pricing"
              className="inline-flex h-8 px-4 rounded-lg text-xs font-medium items-center"
              style={{ backgroundColor: "hsl(213 94% 58%)", color: "white" }}
            >
              Upgrade plan
            </Link>
          </div>
        )}
      </div>

      {/* Real usage */}
      <Card>
        <div className="px-5 py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium" style={{ color: "hsl(220 9% 72%)" }}>Projects this month</span>
            <span className="text-xs" style={{ color: "hsl(220 9% 36%)" }}>
              {unlimited ? `${plan.projectsUsed} used · unlimited` : `${plan.projectsUsed} of ${plan.projectsLimit} used`}
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "hsl(220 13% 15%)" }}>
            <div
              className="h-full rounded-full"
              style={{
                width: `${pct}%`,
                backgroundColor: pct >= 90 ? "hsl(0 72% 58%)" : pct >= 70 ? "hsl(38 90% 55%)" : "hsl(213 94% 58%)",
              }}
            />
          </div>
        </div>
      </Card>

      <Card>
        {features.map((f, i, arr) => (
          <div
            key={f.label}
            className="flex items-center justify-between px-5 py-3"
            style={{ borderBottom: i < arr.length - 1 ? "1px solid hsl(220 13% 13%)" : "none" }}
          >
            <span className="text-sm" style={{ color: "hsl(220 9% 66%)" }}>{f.label}</span>
            {f.enabled ? (
              <svg width="14" height="14" fill="currentColor" viewBox="0 0 20 20" style={{ color: "hsl(151 60% 48%)" }}>
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg width="14" height="14" fill="currentColor" viewBox="0 0 20 20" style={{ color: "hsl(220 9% 28%)" }}>
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            )}
          </div>
        ))}
      </Card>

      <p className="text-xs px-0.5" style={{ color: "hsl(220 9% 26%)", lineHeight: 1.6 }}>
        Billing checkout isn&apos;t enabled yet — plans are managed by the LaunchForge team. Contact{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: "hsl(213 94% 56%)" }}>{SUPPORT_EMAIL}</a> to change plans.
      </p>
    </div>
  );
}

// ── Notifications ─────────────────────────────────────────────────────────────

function NotificationsSection({ payload }: { payload: SettingsPayload }) {
  const [notifs, setNotifs] = useState<NotificationSettings>(payload.notifications);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(key: keyof NotificationSettings) {
    setNotifs((n) => ({ ...n, [key]: !n[key] }));
    setSaved(false);
    setError(null);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    const res = await actionSaveNotifications(notifs);
    setSaving(false);
    if (res.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } else {
      setError(res.error);
    }
  }

  const items: { key: keyof NotificationSettings; label: string; sub: string }[] = [
    { key: "projectComplete",  label: "Project completion",   sub: "Notified when a business generation finishes" },
    { key: "deployments",      label: "Deployment updates",   sub: "Status updates for Vercel deployments" },
    { key: "productUpdates",   label: "Product updates",      sub: "New features and improvements to LaunchForge" },
    { key: "marketingUpdates", label: "Marketing updates",    sub: "Tips, templates, and launch resources" },
    { key: "emailDigest",      label: "Weekly digest",        sub: "Summary of your project activity each week" },
  ];

  return (
    <div className="space-y-5">
      <SectionTitle title="Notifications" sub="Preferences are saved to your account. Email delivery goes live with the notification service." />
      {payload.storageMessage && <StorageNotice message={payload.storageMessage} />}
      <Card>
        {items.map((item, i) => (
          <div
            key={item.key}
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: i < items.length - 1 ? "1px solid hsl(220 13% 13%)" : "none" }}
          >
            <div className="flex-1 mr-6">
              <p className="text-sm font-medium" style={{ color: "hsl(220 9% 76%)" }}>{item.label}</p>
              <p className="text-xs mt-0.5" style={{ color: "hsl(220 9% 36%)" }}>{item.sub}</p>
            </div>
            <Toggle checked={notifs[item.key]} onChange={() => toggle(item.key)} />
          </div>
        ))}
      </Card>
      <SaveBar onSave={handleSave} saved={saved} saving={saving} error={error} />
    </div>
  );
}

// ── Security ──────────────────────────────────────────────────────────────────

function SecuritySection() {
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function changePassword() {
    if (busy) return;
    if (password !== confirm) {
      setMessage({ ok: false, text: "Passwords don't match." });
      return;
    }
    setBusy(true);
    setMessage(null);
    const res = await actionChangePassword(password);
    setBusy(false);
    if (res.success) {
      setMessage({ ok: true, text: "Password updated." });
      setPassword("");
      setConfirm("");
      setShowPasswordForm(false);
    } else {
      setMessage({ ok: false, text: res.error });
    }
  }

  async function signOut() {
    await actionSignOut();
  }

  return (
    <div className="space-y-5">
      <SectionTitle title="Security" sub="Manage your password and session." />

      <Card>
        <Row
          label="Password"
          sub="Change the password for your account"
          last={!showPasswordForm}
          action={
            <Btn onClick={() => { setShowPasswordForm((s) => !s); setMessage(null); }}>
              {showPasswordForm ? "Cancel" : "Change password"}
            </Btn>
          }
        />
        {showPasswordForm && (
          <div className="px-5 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: "hsl(220 9% 46%)" }}>New password</label>
                <Input type="password" value={password} onChange={setPassword} placeholder="At least 8 characters" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: "hsl(220 9% 46%)" }}>Confirm password</label>
                <Input type="password" value={confirm} onChange={setConfirm} placeholder="Repeat new password" />
              </div>
            </div>
            <Btn variant="primary" onClick={changePassword} disabled={busy || password.length < 8}>
              {busy ? "Updating…" : "Update password"}
            </Btn>
          </div>
        )}
      </Card>
      {message && (
        <p className="text-xs px-0.5" style={{ color: message.ok ? "hsl(151 60% 48%)" : "hsl(0 72% 58%)" }}>
          {message.text}
        </p>
      )}

      <Card>
        <Row
          label="Two-factor authentication"
          sub="Not available yet — coming with the security update"
          action={<Btn disabled>Enable 2FA</Btn>}
          last
        />
      </Card>

      <Card>
        <Row
          label="Sign out"
          sub="End your session on this device"
          action={<Btn onClick={signOut}>Sign out</Btn>}
          last
        />
      </Card>

      <div>
        <p className="text-xs font-medium mb-3 px-0.5" style={{ color: "hsl(0 72% 58%)" }}>Danger zone</p>
        <Card>
          <Row
            label="Delete account"
            sub="Permanently deletes your account and all data. Handled by support while self-serve deletion is being built."
            last
            action={
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Account%20deletion%20request`}
                className="h-8 px-4 rounded-lg text-xs font-medium flex items-center"
                style={{ border: "1px solid hsl(0 72% 40% / 0.3)", color: "hsl(0 72% 58%)" }}
              >
                Request deletion
              </a>
            }
          />
        </Card>
      </div>
    </div>
  );
}

// ── Support ───────────────────────────────────────────────────────────────────

function SupportSection() {
  const cards: { title: string; sub: string; action: string; href: string }[] = [
    {
      title: "Contact Support",
      sub: "Get help from our team by email",
      action: "Email support",
      href: `mailto:${SUPPORT_EMAIL}`,
    },
    {
      title: "Report a Bug",
      sub: "Tell us what went wrong",
      action: "Report",
      href: `mailto:${SUPPORT_EMAIL}?subject=Bug%20report`,
    },
    {
      title: "Feature Request",
      sub: "Suggest new functionality",
      action: "Submit",
      href: `mailto:${SUPPORT_EMAIL}?subject=Feature%20request`,
    },
    {
      title: "Legal & Policies",
      sub: "Terms, privacy, and data processing",
      action: "View legal",
      href: "/legal",
    },
  ];

  return (
    <div className="space-y-5">
      <SectionTitle title="Support" sub="Get help, report issues, or request features." />
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <div
            key={c.title}
            className="rounded-xl px-5 py-4 flex flex-col gap-3"
            style={{ border: "1px solid hsl(220 13% 15%)", backgroundColor: "hsl(220 13% 9%)" }}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: "hsl(220 9% 80%)" }}>{c.title}</p>
              <p className="text-xs mt-0.5" style={{ color: "hsl(220 9% 36%)" }}>{c.sub}</p>
            </div>
            {c.href.startsWith("/") ? (
              <Link
                href={c.href}
                className="h-8 px-4 rounded-lg text-xs font-medium inline-flex items-center self-start"
                style={{ border: "1px solid hsl(220 13% 22%)", color: "hsl(220 9% 58%)" }}
              >
                {c.action}
              </Link>
            ) : (
              <a
                href={c.href}
                className="h-8 px-4 rounded-lg text-xs font-medium inline-flex items-center self-start"
                style={{ border: "1px solid hsl(220 13% 22%)", color: "hsl(220 9% 58%)" }}
              >
                {c.action}
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── About ─────────────────────────────────────────────────────────────────────

function AboutSection() {
  const info = [
    { label: "Version",     value: "1.0.0-beta" },
    { label: "Environment", value: process.env.NODE_ENV === "production" ? "Production" : "Development" },
  ];

  const links = [
    { label: "Terms of Service", href: "/legal/terms" },
    { label: "Privacy Policy",   href: "/legal/privacy" },
    { label: "All legal documents", href: "/legal" },
  ];

  return (
    <div className="space-y-5">
      <SectionTitle title="About" sub="Platform information and legal." />
      <Card>
        {info.map((item, i) => (
          <Row key={item.label} label={item.label} value={item.value} last={i === info.length - 1} />
        ))}
      </Card>
      <Card>
        {links.map((link, i) => (
          <Link
            key={link.label}
            href={link.href}
            className="flex items-center justify-between px-5 py-4 transition-colors"
            style={{ borderBottom: i < links.length - 1 ? "1px solid hsl(220 13% 13%)" : "none" }}
          >
            <span className="text-sm font-medium" style={{ color: "hsl(220 9% 70%)" }}>{link.label}</span>
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "hsl(220 9% 32%)" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
          </Link>
        ))}
      </Card>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

function SettingsNavButton({
  item,
  isActive,
  onClick,
}: {
  item: { id: SettingsSection; label: string };
  isActive: boolean;
  onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const bg = isActive ? "hsl(220 13% 15%)" : hovered ? "hsl(220 13% 12%)" : "transparent";
  const fg = isActive ? "hsl(220 9% 88%)" : hovered ? "hsl(220 9% 70%)" : "hsl(220 9% 46%)";
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative w-full flex items-center h-8 pl-3.5 pr-3 rounded-lg text-sm text-left transition-colors"
      style={{ backgroundColor: bg, color: fg, fontWeight: isActive ? 500 : 400 }}
    >
      <span
        className="absolute left-0 top-1/2 -translate-y-1/2 rounded-full transition-all"
        style={{ width: 3, height: isActive ? 15 : 0, backgroundColor: "hsl(213 94% 62%)", opacity: isActive ? 1 : 0 }}
      />
      {item.label}
    </button>
  );
}

export default function SettingsPage() {
  const [active, setActive] = useState<SettingsSection>("profile");
  const [payload, setPayload] = useState<SettingsPayload | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    actionGetSettings()
      .then(setPayload)
      .catch(() => setLoadFailed(true));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-8 py-8">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-xl font-semibold" style={{ color: "hsl(220 9% 88%)", letterSpacing: "-0.01em" }}>
          Settings
        </h1>
        <p className="text-xs mt-0.5" style={{ color: "hsl(220 9% 36%)" }}>
          Manage your profile, plan, integrations, and preferences
        </p>
      </div>

      <div className="flex gap-8">
        {/* Left nav */}
        <nav className="shrink-0 w-44 pt-1">
          <div className="space-y-0.5">
            {NAV_ITEMS.map((item) => (
              <SettingsNavButton
                key={item.id}
                item={item}
                isActive={active === item.id}
                onClick={() => setActive(item.id)}
              />
            ))}
          </div>
        </nav>

        {/* Content */}
        <div key={active} className="flex-1 min-w-0 animate-rise-in">
          {loadFailed ? (
            <StorageNotice message="Couldn't load your settings. Refresh the page to try again." />
          ) : !payload ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 rounded-xl" style={{ backgroundColor: "hsl(220 13% 10%)" }} />
              ))}
            </div>
          ) : (
            <>
              {active === "profile"       && <ProfileSection payload={payload} />}
              {active === "account"       && <AccountSection payload={payload} />}
              {active === "plan"          && <PlanSection payload={payload} />}
              {active === "notifications" && <NotificationsSection payload={payload} />}
              {active === "security"      && <SecuritySection />}
              {active === "support"       && <SupportSection />}
              {active === "about"         && <AboutSection />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
