ALTER TABLE public.homes
  ADD COLUMN occupancy text NOT NULL DEFAULT 'own' CHECK (occupancy IN ('own','rent')),
  ADD COLUMN lease_path text,
  ADD COLUMN lease jsonb;
ALTER TABLE public.tasks
  ADD COLUMN lease_required boolean NOT NULL DEFAULT false,
  ADD COLUMN lease_clause text;