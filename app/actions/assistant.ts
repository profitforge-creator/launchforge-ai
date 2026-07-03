"use server";

/**
 * Dashboard AI assistant — real Claude calls with real account context.
 *
 * Unlike the workspace chat (app/actions/conversation.ts), this assistant is
 * account-level: it knows the user's plan and business list and helps them
 * decide what to do next in LaunchForge. No canned responses — if the AI isn't
 * configured, the caller gets an honest error.
 */

import { requireUser } from "@/lib/auth/session";
import { callAIText, isAIEnabled } from "@/lib/ai/provider";
import { getUserPlan } from "@/lib/plans/server";
import { checkChatEditLimit, rollbackChatEditIncrement } from "@/lib/ai/rate-limiter";
import { getAllGenerations } from "@/lib/storage/generation-store";
import { PLAN_META } from "@/lib/plans/plans";

// Pseudo-project id so the dashboard chat shares the per-tier AI throttle.
const DASHBOARD_CHAT_ID = "__dashboard__";

export interface AssistantTurn {
  role: "user" | "assistant";
  content: string;
}

export type AssistantResult =
  | { success: true; response: string }
  | { success: false; error: string; upgradeRequired?: boolean };

const SYSTEM_PROMPT = `You are the LaunchForge AI assistant, shown on the dashboard of LaunchForge — an AI Business OS that helps users create, launch, and manage real businesses.

The app's sections (refer users to them when relevant):
- Business Gen (/dashboard/generate): generate a complete business — plan, offer, landing page copy, marketing assets, and website files.
- Projects (/dashboard/projects): all generated businesses; each opens a workspace with assets, files, website preview, and an AI advisor for edits.
- Deployments (/dashboard/deployments): deploy generated websites via Vercel/GitHub.
- Tasks (/dashboard/tasks): manual task manager for launch and operations work.
- Customers (/dashboard/leads): track leads and customers.
- Integrations (/dashboard/integrations): connect Stripe, Vercel, GitHub, Supabase.
- Analytics (/dashboard/analytics): project statistics.
- Usage (/dashboard/usage) and Settings (/dashboard/settings).

Rules:
- Be concise: 2-5 sentences unless the user asks for detail. Plain text, no markdown headers.
- Ground answers in the user's actual account context provided below. Never invent revenue, stats, or connections.
- Give concrete next steps and name the app section to do them in.
- You are an advisor on this dashboard; you cannot click buttons or change data yourself.`;

export async function actionAskAssistant(
  message: string,
  history: AssistantTurn[],
): Promise<AssistantResult> {
  const user = await requireUser();

  const text = (message ?? "").trim();
  if (!text) return { success: false, error: "Message is empty." };
  if (text.length > 2000) return { success: false, error: "Message is too long (2000 characters max)." };

  if (!isAIEnabled()) {
    return {
      success: false,
      error: "AI is not configured. Set ANTHROPIC_API_KEY in .env.local to enable the assistant.",
    };
  }

  const tier = await getUserPlan();
  const rateCheck = checkChatEditLimit(user.id, DASHBOARD_CHAT_ID, tier);
  if (!rateCheck.allowed) {
    return { success: false, error: rateCheck.reason, upgradeRequired: true };
  }

  // Real account context — plan + businesses (never fabricated).
  let contextBlock = `User plan: ${PLAN_META[tier].label} (${PLAN_META[tier].price}/mo)\n`;
  try {
    const generations = await getAllGenerations();
    if (generations.length === 0) {
      contextBlock += "Businesses: none yet — the user hasn't generated a business.";
    } else {
      const lines = generations.slice(0, 10).map((g) => {
        const hasWebsite = (g.projectFiles?.filter((f) => f.folder === "website") ?? []).length > 0;
        return `- ${g.product.name} (${g.formData.businessType ?? "open"})${hasWebsite ? " — website generated" : ""}`;
      });
      contextBlock += `Businesses (${generations.length}):\n${lines.join("\n")}`;
    }
  } catch {
    contextBlock += "Businesses: unavailable right now.";
  }

  // Short rolling history, most recent turns only.
  const recent = history.slice(-8);
  const transcript = recent
    .map((t) => `${t.role === "user" ? "User" : "Assistant"}: ${t.content}`)
    .join("\n");

  const userPrompt = [
    `ACCOUNT CONTEXT:\n${contextBlock}`,
    transcript ? `RECENT CONVERSATION:\n${transcript}` : null,
    `USER MESSAGE:\n${text}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    const response = await callAIText(SYSTEM_PROMPT, userPrompt, undefined, {
      maxTokens: 800,
      temperature: 0.6,
    });
    return { success: true, response };
  } catch (err) {
    rollbackChatEditIncrement(user.id, DASHBOARD_CHAT_ID);
    console.error("[assistant]", err);
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("ANTHROPIC_API_KEY") || msg.includes("AI model is unavailable")) {
      return { success: false, error: msg };
    }
    return { success: false, error: "The assistant couldn't respond. Please try again." };
  }
}
