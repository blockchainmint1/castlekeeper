CREATE TABLE public.helper_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  image_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX helper_messages_home_idx ON public.helper_messages(home_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.helper_messages TO authenticated;
GRANT ALL ON public.helper_messages TO service_role;
ALTER TABLE public.helper_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own helper messages" ON public.helper_messages FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "add own helper messages" ON public.helper_messages FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.homes h WHERE h.id = home_id AND h.user_id = auth.uid()));
CREATE POLICY "clear own helper messages" ON public.helper_messages FOR DELETE TO authenticated USING (user_id = auth.uid());

ALTER TABLE public.home_items
  ADD COLUMN brand text,
  ADD COLUMN model text,
  ADD COLUMN serial text,
  ADD COLUMN manufactured text,
  ADD COLUMN specs text;