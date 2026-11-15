CREATE TYPE public.app_role AS ENUM ('admin', 'user');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
CREATE POLICY "read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE SEQUENCE public.txc_wallet_index_seq START 1 MINVALUE 1;
CREATE TABLE public.txc_wallets (
  user_id uuid PRIMARY KEY,
  derivation_index integer NOT NULL UNIQUE,
  address text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.txc_wallets TO authenticated;
GRANT ALL ON public.txc_wallets TO service_role;
ALTER TABLE public.txc_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY txc_wallets_own ON public.txc_wallets FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.credit_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  txc numeric NOT NULL,
  amount_txc numeric,
  usd_rate numeric,
  usd numeric,
  reference text UNIQUE,
  home_id uuid,
  feature text,
  period text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX credit_ledger_user_idx ON public.credit_ledger(user_id, created_at DESC);
CREATE UNIQUE INDEX credit_ledger_home_plan_once ON public.credit_ledger(home_id, period) WHERE feature = 'home_plan';
GRANT SELECT ON public.credit_ledger TO authenticated;
GRANT ALL ON public.credit_ledger TO service_role;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY credit_ledger_own ON public.credit_ledger FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.txc_sweeps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  txid text,
  amount_txc numeric NOT NULL DEFAULT 0,
  inputs integer NOT NULL DEFAULT 0,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.txc_sweeps TO authenticated;
GRANT ALL ON public.txc_sweeps TO service_role;
ALTER TABLE public.txc_sweeps ENABLE ROW LEVEL SECURITY;
CREATE POLICY txc_sweeps_admin ON public.txc_sweeps FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.billing_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  markup numeric NOT NULL DEFAULT 3,
  txc_usd_rate numeric NOT NULL DEFAULT 0.10,
  free_txc numeric NOT NULL DEFAULT 5,
  low_balance_txc numeric NOT NULL DEFAULT 5,
  home_month_usd numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.billing_settings TO authenticated;
GRANT ALL ON public.billing_settings TO service_role;
ALTER TABLE public.billing_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY billing_settings_read ON public.billing_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY billing_settings_admin_update ON public.billing_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.billing_settings (id) VALUES (1);

CREATE OR REPLACE FUNCTION public.next_wallet_index()
RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$ SELECT nextval('public.txc_wallet_index_seq')::integer $$;
REVOKE EXECUTE ON FUNCTION public.next_wallet_index() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.next_wallet_index() TO service_role;