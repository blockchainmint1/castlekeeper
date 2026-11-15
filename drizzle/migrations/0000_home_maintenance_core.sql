CREATE TABLE public.homes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  address text NOT NULL,
  profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.homes TO authenticated;
GRANT ALL ON public.homes TO service_role;
ALTER TABLE public.homes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own homes" ON public.homes FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.home_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  category text NOT NULL,
  name text NOT NULL,
  details text,
  included boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.home_items TO authenticated;
GRANT ALL ON public.home_items TO service_role;
ALTER TABLE public.home_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own items" ON public.home_items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  item_name text,
  title text NOT NULL,
  description text,
  frequency_months integer NOT NULL DEFAULT 12,
  season text,
  priority text NOT NULL DEFAULT 'medium',
  warranty_critical boolean NOT NULL DEFAULT false,
  diy boolean NOT NULL DEFAULT true,
  est_minutes integer,
  next_due date NOT NULL DEFAULT current_date,
  last_done date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tasks" ON public.tasks FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.log_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  title text NOT NULL,
  notes text,
  performed_by text,
  performed_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.log_entries TO authenticated;
GRANT ALL ON public.log_entries TO service_role;
ALTER TABLE public.log_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own entries" ON public.log_entries FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "add own entries" ON public.log_entries FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.homes h WHERE h.id = home_id AND h.user_id = auth.uid()));

CREATE TABLE public.log_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL REFERENCES public.log_entries(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  path text NOT NULL,
  mime text NOT NULL,
  size_bytes bigint NOT NULL,
  sha256 text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.log_media TO authenticated;
GRANT ALL ON public.log_media TO service_role;
ALTER TABLE public.log_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own media" ON public.log_media FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "add own media" ON public.log_media FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND path LIKE auth.uid()::text || '/%' AND EXISTS (SELECT 1 FROM public.log_entries e WHERE e.id = entry_id AND e.user_id = auth.uid()));

CREATE POLICY "upload own media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'maintenance-media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "read own media files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'maintenance-media' AND (storage.foldername(name))[1] = auth.uid()::text);