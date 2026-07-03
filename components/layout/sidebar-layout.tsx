// Server component — fetches workspace list + real user identity/plan and
// renders sidebar + main content.
import { getHistoryRecords } from "@/lib/storage/generation-store";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserPlan } from "@/lib/plans/server";
import { PLAN_META } from "@/lib/plans/plans";
import { AppSidebar } from "./app-sidebar";

export async function SidebarLayout({ children }: { children: React.ReactNode }) {
  const [workspaces, user, plan] = await Promise.all([
    getHistoryRecords(),
    getCurrentUser(),
    getUserPlan(),
  ]);

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: "hsl(220 13% 8%)" }}>
      <AppSidebar
        workspaces={workspaces}
        userEmail={user?.email ?? null}
        planLabel={`${PLAN_META[plan].label} plan`}
      />
      <div className="flex-1 min-w-0 min-h-0 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
