CREATE TABLE public.card_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  payment_transaction_id text NOT NULL UNIQUE,
  price_id text NOT NULL,
  usd numeric NOT NULL,
  locked_rate numeric NOT NULL,
  txc numeric NOT NULL,
  environment text NOT NULL DEFAULT 'sandbox',
  status text NOT NULL DEFAULT 'pending',
  payout_txid text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_out_at timestamptz
);
GRANT SELECT ON public.card_purchases TO authenticated;
GRANT ALL ON public.card_purchases TO service_role;
ALTER TABLE public.card_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY card_purchases_own ON public.card_purchases FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));