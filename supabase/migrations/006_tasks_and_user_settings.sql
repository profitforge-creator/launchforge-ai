-- 006_tasks_and_user_settings.sql
-- Manual task manager + persistent per-user settings (Milestone 1).
-- Tasks may optionally link to a business workspace (generations.id).

-- ── Tasks ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.lf_tasks (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workspace_id text REFERENCES public.generations(id) ON DELETE SET NULL,
  title        text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description  text NOT NULL DEFAULT '',
  status       text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','done')),
  priority     text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  due_date     date,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS lf_tasks_user_status_idx
  ON public.lf_tasks (user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS lf_tasks_workspace_idx
  ON public.lf_tasks (workspace_id) WHERE workspace_id IS NOT NULL;

ALTER TABLE public.lf_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lf_tasks_select_own ON public.lf_tasks;
CREATE POLICY lf_tasks_select_own ON public.lf_tasks
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS lf_tasks_insert_own ON public.lf_tasks;
CREATE POLICY lf_tasks_insert_own ON public.lf_tasks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS lf_tasks_update_own ON public.lf_tasks;
CREATE POLICY lf_tasks_update_own ON public.lf_tasks
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS lf_tasks_delete_own ON public.lf_tasks;
CREATE POLICY lf_tasks_delete_own ON public.lf_tasks
  FOR DELETE USING (auth.uid() = user_id);

-- ── User settings ─────────────────────────────────────────────────────────────
-- One row per user. Profile fields + notification prefs. Email lives in auth.users.

CREATE TABLE IF NOT EXISTS public.lf_user_settings (
  user_id       uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  text NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 80),
  username      text NOT NULL DEFAULT '' CHECK (char_length(username) <= 40),
  bio           text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 500),
  notifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.lf_user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS lf_user_settings_select_own ON public.lf_user_settings;
CREATE POLICY lf_user_settings_select_own ON public.lf_user_settings
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS lf_user_settings_insert_own ON public.lf_user_settings;
CREATE POLICY lf_user_settings_insert_own ON public.lf_user_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS lf_user_settings_update_own ON public.lf_user_settings;
CREATE POLICY lf_user_settings_update_own ON public.lf_user_settings
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
