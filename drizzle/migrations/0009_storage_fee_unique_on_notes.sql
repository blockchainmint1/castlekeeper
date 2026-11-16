drop index if exists public.credit_ledger_storage_once;
create unique index credit_ledger_storage_once on public.credit_ledger(notes) where feature = 'storage';