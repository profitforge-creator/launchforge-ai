"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  actionListTasks,
  actionCreateTask,
  actionUpdateTask,
  actionDeleteTask,
  type TaskRecord,
  type TaskStatus,
  type TaskPriority,
} from "@/app/actions/tasks";
import { actionGetProjectList, type ProjectListItem } from "@/app/actions/analytics";

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_META: Record<TaskStatus, { label: string; color: string; bg: string }> = {
  todo:        { label: "To do",       color: "#a1a1aa", bg: "rgba(255,255,255,0.06)" },
  in_progress: { label: "In progress", color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
  done:        { label: "Done",        color: "#22c55e", bg: "rgba(34,197,94,0.1)" },
};

const PRIORITY_META: Record<TaskPriority, { label: string; color: string }> = {
  high:   { label: "High",   color: "#ef4444" },
  medium: { label: "Medium", color: "#f59e0b" },
  low:    { label: "Low",    color: "#71717a" },
};

type Filter = "all" | TaskStatus;

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDue(iso: string): { text: string; overdue: boolean } {
  const due = new Date(`${iso}T23:59:59`);
  const overdue = due.getTime() < Date.now();
  const text = due.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return { text, overdue };
}

// ── UI atoms ──────────────────────────────────────────────────────────────────

const inputStyle: React.CSSProperties = {
  background: "#18181b",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 6,
  padding: "8px 10px",
  fontSize: 13,
  color: "#fafafa",
  outline: "none",
  width: "100%",
};

function StatusDot({ status, onClick }: { status: TaskStatus; onClick: () => void }) {
  const done = status === "done";
  return (
    <button
      onClick={onClick}
      title={done ? "Mark as to do" : "Mark as done"}
      style={{
        width: 18,
        height: 18,
        borderRadius: "50%",
        border: `1.5px solid ${done ? "#22c55e" : status === "in_progress" ? "#f59e0b" : "#3f3f46"}`,
        background: done ? "rgba(34,197,94,0.15)" : "transparent",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        padding: 0,
      }}
    >
      {done && (
        <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="#22c55e" strokeWidth="2">
          <path d="M1.5 5.5l2.5 2.5 4.5-5" />
        </svg>
      )}
    </button>
  );
}

// ── New task form ─────────────────────────────────────────────────────────────

function NewTaskForm({
  projects,
  onCreated,
  onCancel,
}: {
  projects: ProjectListItem[];
  onCreated: (t: TaskRecord) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!title.trim() || saving) return;
    setSaving(true);
    setError(null);
    const res = await actionCreateTask({
      title,
      description,
      priority,
      dueDate: dueDate || null,
      workspaceId: workspaceId || null,
    });
    setSaving(false);
    if (res.success) {
      onCreated(res.data);
    } else {
      setError(res.error);
    }
  }

  return (
    <div
      style={{
        background: "#111113",
        border: "1px solid rgba(59,130,246,0.25)",
        borderRadius: 8,
        padding: 18,
        marginBottom: 16,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") submit(); }}
        placeholder="Task title (e.g. Set up Stripe account)"
        style={inputStyle}
        maxLength={200}
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Details (optional)"
        rows={2}
        style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit" }}
        maxLength={2000}
      />
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} style={{ ...inputStyle, width: 130 }}>
          <option value="high">High priority</option>
          <option value="medium">Medium priority</option>
          <option value="low">Low priority</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          style={{ ...inputStyle, width: 150, colorScheme: "dark" }}
        />
        <select value={workspaceId} onChange={(e) => setWorkspaceId(e.target.value)} style={{ ...inputStyle, width: 220 }}>
          <option value="">No linked business</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      {error && <p style={{ fontSize: 12.5, color: "#ef4444" }}>{error}</p>}
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={submit}
          disabled={!title.trim() || saving}
          style={{
            background: title.trim() && !saving ? "#3b82f6" : "rgba(59,130,246,0.3)",
            color: "white",
            fontSize: 13,
            fontWeight: 500,
            padding: "7px 16px",
            borderRadius: 6,
            border: "none",
            cursor: title.trim() && !saving ? "pointer" : "default",
          }}
        >
          {saving ? "Adding…" : "Add task"}
        </button>
        <button
          onClick={onCancel}
          style={{
            background: "transparent",
            color: "#71717a",
            fontSize: 13,
            padding: "7px 12px",
            borderRadius: 6,
            border: "1px solid rgba(255,255,255,0.08)",
            cursor: "pointer",
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Task row ──────────────────────────────────────────────────────────────────

function TaskRow({
  task,
  projectName,
  last,
  onChange,
  onDelete,
}: {
  task: TaskRecord;
  projectName: string | null;
  last: boolean;
  onChange: (t: TaskRecord) => void;
  onDelete: (id: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const due = task.dueDate ? formatDue(task.dueDate) : null;
  const isDone = task.status === "done";

  async function setStatus(status: TaskStatus) {
    if (busy) return;
    setBusy(true);
    const res = await actionUpdateTask(task.id, { status });
    setBusy(false);
    if (res.success) onChange(res.data);
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    const res = await actionDeleteTask(task.id);
    setBusy(false);
    if (res.success) onDelete(task.id);
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "12px 18px",
        borderBottom: last ? "none" : "1px solid rgba(255,255,255,0.04)",
        opacity: busy ? 0.5 : 1,
      }}
    >
      <StatusDot status={task.status} onClick={() => setStatus(isDone ? "todo" : "done")} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 500,
            color: isDone ? "#52525b" : "#fafafa",
            textDecoration: isDone ? "line-through" : "none",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {task.title}
        </div>
        {(task.description || projectName) && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2, minWidth: 0 }}>
            {projectName && task.workspaceId && (
              <Link
                href={`/workspace/${task.workspaceId}`}
                style={{ fontSize: 11.5, color: "#3b82f6", textDecoration: "none", flexShrink: 0 }}
              >
                {projectName}
              </Link>
            )}
            {task.description && (
              <span style={{ fontSize: 12, color: "#52525b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {task.description}
              </span>
            )}
          </div>
        )}
      </div>

      {due && !isDone && (
        <span style={{ fontSize: 12, color: due.overdue ? "#ef4444" : "#71717a", flexShrink: 0 }}>
          {due.overdue ? `Overdue · ${due.text}` : due.text}
        </span>
      )}

      <span style={{ fontSize: 11.5, fontWeight: 500, color: PRIORITY_META[task.priority].color, flexShrink: 0, width: 52, textAlign: "right" }}>
        {PRIORITY_META[task.priority].label}
      </span>

      <select
        value={task.status}
        onChange={(e) => setStatus(e.target.value as TaskStatus)}
        style={{
          background: STATUS_META[task.status].bg,
          color: STATUS_META[task.status].color,
          border: "none",
          borderRadius: 4,
          fontSize: 11.5,
          fontWeight: 500,
          padding: "3px 6px",
          cursor: "pointer",
          outline: "none",
          flexShrink: 0,
        }}
      >
        <option value="todo">To do</option>
        <option value="in_progress">In progress</option>
        <option value="done">Done</option>
      </select>

      <button
        onClick={remove}
        title="Delete task"
        style={{
          background: "transparent",
          border: "none",
          color: "#3f3f46",
          cursor: "pointer",
          padding: 4,
          flexShrink: 0,
          display: "flex",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = "#ef4444")}
        onMouseLeave={(e) => (e.currentTarget.style.color = "#3f3f46")}
      >
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2 3.5h10M5.5 3.5V2.5a1 1 0 011-1h1a1 1 0 011 1v1M3.5 3.5l.5 8a1 1 0 001 1h4a1 1 0 001-1l.5-8" />
        </svg>
      </button>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [projects, setProjects] = useState<ProjectListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; needsSetup: boolean } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    Promise.all([actionListTasks(), actionGetProjectList()])
      .then(([taskRes, projectList]) => {
        setProjects(projectList);
        if (taskRes.success) {
          setTasks(taskRes.data);
        } else {
          setLoadError({ message: taskRes.error, needsSetup: taskRes.needsSetup ?? false });
        }
      })
      .catch(() => setLoadError({ message: "Couldn't load tasks. Please refresh.", needsSetup: false }))
      .finally(() => setLoading(false));
  }, []);

  const projectNames = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of projects) m.set(p.id, p.name);
    return m;
  }, [projects]);

  const counts = useMemo(() => ({
    all: tasks.length,
    todo: tasks.filter((t) => t.status === "todo").length,
    in_progress: tasks.filter((t) => t.status === "in_progress").length,
    done: tasks.filter((t) => t.status === "done").length,
  }), [tasks]);

  const visible = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

  const FILTERS: Array<{ key: Filter; label: string }> = [
    { key: "all",         label: "All" },
    { key: "todo",        label: "To do" },
    { key: "in_progress", label: "In progress" },
    { key: "done",        label: "Done" },
  ];

  return (
    <div
      style={{
        height: "100%",
        overflowY: "auto",
        background: "#09090b",
        padding: "28px 32px",
        fontFamily: "'Inter', -apple-system, sans-serif",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#fafafa", letterSpacing: "-0.025em", marginBottom: 4 }}>
            Tasks
          </h1>
          <p style={{ fontSize: 13, color: "#71717a" }}>
            Track the work it takes to launch and run your business.
          </p>
        </div>
        {!showForm && !loadError && (
          <button
            onClick={() => setShowForm(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#3b82f6",
              color: "white",
              fontSize: 13,
              fontWeight: 500,
              padding: "8px 16px",
              borderRadius: 6,
              border: "none",
              cursor: "pointer",
            }}
          >
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="white" strokeWidth="1.8">
              <path d="M6 1v10M1 6h10" />
            </svg>
            New Task
          </button>
        )}
      </div>

      {showForm && (
        <NewTaskForm
          projects={projects}
          onCreated={(t) => {
            setTasks((prev) => [t, ...prev]);
            setShowForm(false);
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Storage not ready */}
      {loadError ? (
        <div
          style={{
            background: "#111113",
            border: "1px solid rgba(245,158,11,0.25)",
            borderRadius: 8,
            padding: "28px 24px",
            textAlign: "center",
          }}
        >
          <p style={{ fontSize: 14, fontWeight: 600, color: "#f59e0b", marginBottom: 6 }}>
            {loadError.needsSetup ? "Task storage needs setup" : "Couldn't load tasks"}
          </p>
          <p style={{ fontSize: 13, color: "#71717a", maxWidth: 480, margin: "0 auto" }}>{loadError.message}</p>
        </div>
      ) : (
        <>
          {/* Filter tabs */}
          <div style={{ display: "flex", gap: 4, marginBottom: 14 }}>
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                style={{
                  background: filter === f.key ? "rgba(255,255,255,0.07)" : "transparent",
                  color: filter === f.key ? "#fafafa" : "#71717a",
                  fontSize: 12.5,
                  fontWeight: filter === f.key ? 500 : 400,
                  padding: "5px 12px",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {f.label}
                <span style={{ marginLeft: 6, fontSize: 11, color: "#52525b" }}>
                  {counts[f.key]}
                </span>
              </button>
            ))}
          </div>

          {/* Task list */}
          <div
            style={{
              background: "#111113",
              border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 8,
              overflow: "hidden",
            }}
          >
            {loading ? (
              <div style={{ padding: "20px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
                {[...Array(4)].map((_, i) => (
                  <div key={i} style={{ height: 16, background: "rgba(255,255,255,0.04)", borderRadius: 4, width: `${70 - i * 10}%` }} />
                ))}
              </div>
            ) : visible.length === 0 ? (
              <div style={{ padding: "44px 18px", textAlign: "center" }}>
                <p style={{ fontSize: 13.5, color: "#71717a", marginBottom: 4 }}>
                  {filter === "all" ? "No tasks yet" : `No ${STATUS_META[filter as TaskStatus].label.toLowerCase()} tasks`}
                </p>
                <p style={{ fontSize: 12.5, color: "#52525b", marginBottom: 14 }}>
                  {filter === "all"
                    ? "Add your first task to start tracking your launch work."
                    : "Tasks with this status will show up here."}
                </p>
                {filter === "all" && !showForm && (
                  <button
                    onClick={() => setShowForm(true)}
                    style={{
                      fontSize: 12.5,
                      color: "#3b82f6",
                      background: "rgba(59,130,246,0.1)",
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Create your first task →
                  </button>
                )}
              </div>
            ) : (
              visible.map((t, i) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  projectName={t.workspaceId ? projectNames.get(t.workspaceId) ?? null : null}
                  last={i === visible.length - 1}
                  onChange={(updated) => setTasks((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))}
                  onDelete={(id) => setTasks((prev) => prev.filter((x) => x.id !== id))}
                />
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
