CREATE TABLE public.email_prefs (
  user_id uuid PRIMARY KEY,
  frequency text NOT NULL DEFAULT 'weekly' CHECK (frequency IN ('off','daily','weekly','monthly')),
  weekday smallint NOT NULL DEFAULT 6 CHECK (weekday BETWEEN 0 AND 6),
  hour smallint NOT NULL DEFAULT 8 CHECK (hour BETWEEN 0 AND 23),
  timezone text NOT NULL DEFAULT 'America/Chicago',
  notify_due boolean NOT NULL DEFAULT true,
  notify_overdue boolean NOT NULL DEFAULT true,
  notify_low_balance boolean NOT NULL DEFAULT true,
  last_sent_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.email_prefs TO authenticated;
GRANT ALL ON public.email_prefs TO service_role;
ALTER TABLE public.email_prefs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own prefs read" ON public.email_prefs FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own prefs insert" ON public.email_prefs FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND last_sent_at IS NULL);
CREATE POLICY "own prefs update" ON public.email_prefs FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());