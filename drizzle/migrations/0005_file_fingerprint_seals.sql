ALTER TABLE public.homes ADD COLUMN ff_asset_id text, ADD COLUMN ff_public_url text;
CREATE TABLE public.ff_seals (
  media_id uuid PRIMARY KEY REFERENCES public.log_media(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE,
  record_id text,
  status text NOT NULL DEFAULT 'pending',
  cid text, txid text, anchored_at timestamptz, public_url text, error text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ff_seals TO authenticated;
GRANT ALL ON public.ff_seals TO service_role;
ALTER TABLE public.ff_seals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own seals" ON public.ff_seals FOR SELECT TO authenticated USING (user_id = auth.uid());