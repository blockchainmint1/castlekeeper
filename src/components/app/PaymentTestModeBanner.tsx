const clientToken = import.meta.env['VITE_PAYMENTS_CLIENT_TOKEN'] as string | undefined;

export function PaymentTestModeBanner() {
  if (!clientToken) return <div className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">Card payments aren't switched on for the live site yet.</div>;
  if (clientToken.startsWith("pk_test_")) return <div className="mt-3 rounded-md border border-accent/40 bg-accent/10 px-3 py-2 text-sm">Preview payments are in test mode — use card 4242 4242 4242 4242. No real money or coins move.</div>;
  return null;
}
