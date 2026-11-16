CREATE OR REPLACE FUNCTION public.property_allowance_for(_user_id uuid)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH recent AS (SELECT status, current_period_end, price_id FROM public.subscriptions WHERE user_id = _user_id ORDER BY created_at DESC LIMIT 5), active AS (SELECT price_id FROM recent WHERE ((status IN ('active','trialing','past_due') AND (current_period_end IS NULL OR current_period_end > now())) OR (status = 'canceled' AND current_period_end > now())))
  SELECT CASE WHEN EXISTS(SELECT 1 FROM active WHERE price_id = 'member_yearly') THEN NULL WHEN EXISTS(SELECT 1 FROM active) THEN 3 ELSE 1 END;
$$;
REVOKE ALL ON FUNCTION public.property_allowance_for(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.property_allowance_for(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.my_property_allowance()
RETURNS TABLE(property_count bigint, property_limit integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please sign in.'; END IF;
 RETURN QUERY SELECT count(*), public.property_allowance_for(auth.uid()) FROM public.homes WHERE user_id = auth.uid();
END;
$$;
REVOKE ALL ON FUNCTION public.my_property_allowance() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_property_allowance() TO authenticated;
CREATE OR REPLACE FUNCTION public.enforce_property_allowance()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE allowance integer; owned bigint;
BEGIN
 IF TG_OP = 'UPDATE' THEN
  IF NEW.user_id IS NOT DISTINCT FROM OLD.user_id THEN RETURN NEW; END IF;
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text, 771));
 allowance := public.property_allowance_for(NEW.user_id);
 IF allowance IS NULL THEN RETURN NEW; END IF;
 SELECT count(*) INTO owned FROM public.homes WHERE user_id = NEW.user_id;
 IF owned >= allowance THEN RAISE EXCEPTION 'Your plan allows % property/properties. Upgrade your plan before adding or accepting another home.', allowance; END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_property_allowance() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER homes_property_allowance BEFORE INSERT OR UPDATE OF user_id ON public.homes FOR EACH ROW EXECUTE FUNCTION public.enforce_property_allowance();