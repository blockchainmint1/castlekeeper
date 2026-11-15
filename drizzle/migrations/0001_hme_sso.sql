CREATE TABLE public.sso_nonces (nonce text PRIMARY KEY, used_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.sso_nonces TO service_role;
ALTER TABLE public.sso_nonces ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.hme_links (
  user_id uuid PRIMARY KEY,
  miner_id text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.hme_links TO service_role;
ALTER TABLE public.hme_links ENABLE ROW LEVEL SECURITY;