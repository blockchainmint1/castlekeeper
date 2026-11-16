CREATE TABLE public.home_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  token text NOT NULL UNIQUE,
  label text,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.home_shares TO authenticated;
GRANT ALL ON public.home_shares TO service_role;
ALTER TABLE public.home_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own shares" ON public.home_shares FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.home_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE,
  from_user uuid NOT NULL,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  accepted_by uuid,
  accepted_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.home_transfers TO authenticated;
GRANT ALL ON public.home_transfers TO service_role;
ALTER TABLE public.home_transfers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read own transfers" ON public.home_transfers FOR SELECT TO authenticated USING (from_user = auth.uid() OR accepted_by = auth.uid());

-- After a sale the new owner must read the original (append-only) records.
CREATE POLICY "home owner reads entries" ON public.log_entries FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.homes h WHERE h.id = log_entries.home_id AND h.user_id = auth.uid()));
CREATE POLICY "home owner reads media" ON public.log_media FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.log_entries e JOIN public.homes h ON h.id = e.home_id WHERE e.id = log_media.entry_id AND h.user_id = auth.uid()));
CREATE POLICY "home owner reads seals" ON public.ff_seals FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.homes h WHERE h.id = ff_seals.home_id AND h.user_id = auth.uid()));