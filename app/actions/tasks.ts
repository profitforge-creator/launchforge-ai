"use server";

/**
 * Task manager server actions — real CRUD against public.lf_tasks (RLS-scoped).
 *
 * No fake data: when Supabase is unreachable or the table is missing, actions
 * return a typed error so the UI can show an honest setup/empty state.
 */

import { requireUser, getUserSupabaseClient } from "@/lib/auth/session";

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export interface TaskRecord {
  id: string;
  workspaceId: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type TaskResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; needsSetup?: boolean };

const VALID_STATUS: TaskStatus[] = ["todo", "in_progress", "done"];
const VALID_PRIORITY: TaskPriority[] = ["low", "medium", "high"];

// ── Helpers ───────────────────────────────────────────────────────────────────

/* eslint-disable @typescript-eslint/no-explicit-any */
function rowToTask(row: any): TaskRecord {
  return {
    id: row.id,
    workspaceId: row.workspace_id ?? null,
    title: row.title,
    description: row.description ?? "",
    status: VALID_STATUS.includes(row.status) ? row.status : "todo",
    priority: VALID_PRIORITY.includes(row.priority) ? row.priority : "medium",
    dueDate: row.due_date ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at ?? null,
  };
}

function storageError(error: { code?: string; message: string }): TaskResult<never> {
  // 42P01 = relation does not exist (migration 006 not applied yet)
  if (error.code === "42P01") {
    return {
      success: false,
      needsSetup: true,
      error: "Task storage isn't set up yet. Apply supabase/migrations/006_tasks_and_user_settings.sql to your Supabase project.",
    };
  }
  console.error("[tasks] storage error:", error.message);
  return { success: false, error: "Couldn't reach task storage. Please try again." };
}

const NO_CLIENT: TaskResult<never> = {
  success: false,
  needsSetup: true,
  error: "Supabase isn't configured, so tasks can't be saved. Add your Supabase keys in .env.local and sign in.",
};

// ── List ──────────────────────────────────────────────────────────────────────

export async function actionListTasks(): Promise<TaskResult<TaskRecord[]>> {
  await requireUser();
  const supabase = await getUserSupabaseClient();
  if (!supabase) return NO_CLIENT;

  const { data, error } = await supabase
    .from("lf_tasks")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return storageError(error);
  return { success: true, data: (data ?? []).map(rowToTask) };
}

// ── Create ────────────────────────────────────────────────────────────────────

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  workspaceId?: string | null;
}

export async function actionCreateTask(input: CreateTaskInput): Promise<TaskResult<TaskRecord>> {
  const user = await requireUser();

  const title = (input.title ?? "").trim();
  if (!title) return { success: false, error: "Task title is required." };
  if (title.length > 200) return { success: false, error: "Task title must be 200 characters or fewer." };

  const priority = input.priority && VALID_PRIORITY.includes(input.priority) ? input.priority : "medium";
  const dueDate = input.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(input.dueDate) ? input.dueDate : null;

  const supabase = await getUserSupabaseClient();
  if (!supabase) return NO_CLIENT;

  const { data, error } = await supabase
    .from("lf_tasks")
    .insert({
      user_id: user.id,
      workspace_id: input.workspaceId || null,
      title,
      description: (input.description ?? "").trim().slice(0, 2000),
      priority,
      due_date: dueDate,
    })
    .select("*")
    .single();

  if (error) return storageError(error);
  return { success: true, data: rowToTask(data) };
}

// ── Update ────────────────────────────────────────────────────────────────────

export interface UpdateTaskInput {
  status?: TaskStatus;
  title?: string;
  description?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
}

export async function actionUpdateTask(id: string, patch: UpdateTaskInput): Promise<TaskResult<TaskRecord>> {
  await requireUser();
  const supabase = await getUserSupabaseClient();
  if (!supabase) return NO_CLIENT;

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (patch.status !== undefined) {
    if (!VALID_STATUS.includes(patch.status)) return { success: false, error: "Invalid task status." };
    update.status = patch.status;
    update.completed_at = patch.status === "done" ? new Date().toISOString() : null;
  }
  if (patch.title !== undefined) {
    const title = patch.title.trim();
    if (!title) return { success: false, error: "Task title is required." };
    update.title = title.slice(0, 200);
  }
  if (patch.description !== undefined) update.description = patch.description.trim().slice(0, 2000);
  if (patch.priority !== undefined) {
    if (!VALID_PRIORITY.includes(patch.priority)) return { success: false, error: "Invalid task priority." };
    update.priority = patch.priority;
  }
  if (patch.dueDate !== undefined) {
    update.due_date = patch.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(patch.dueDate) ? patch.dueDate : null;
  }

  const { data, error } = await supabase
    .from("lf_tasks")
    .update(update)
    .eq("id", id)
    .select("*")
    .single();

  if (error) return storageError(error);
  return { success: true, data: rowToTask(data) };
}

// ── Delete ────────────────────────────────────────────────────────────────────

export async function actionDeleteTask(id: string): Promise<TaskResult<null>> {
  await requireUser();
  const supabase = await getUserSupabaseClient();
  if (!supabase) return NO_CLIENT;

  const { error } = await supabase.from("lf_tasks").delete().eq("id", id);
  if (error) return storageError(error);
  return { success: true, data: null };
}
