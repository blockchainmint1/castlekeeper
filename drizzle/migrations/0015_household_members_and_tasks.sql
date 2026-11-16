CREATE TABLE public.home_members (home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE, user_id uuid NOT NULL, label text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(home_id,user_id));
GRANT SELECT ON public.home_members TO authenticated; GRANT ALL ON public.home_members TO service_role;
ALTER TABLE public.home_members ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.household_invites (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), home_id uuid NOT NULL REFERENCES public.homes(id) ON DELETE CASCADE, owner_id uuid NOT NULL, token text NOT NULL UNIQUE, label text NOT NULL, expires_at timestamptz NOT NULL, accepted_at timestamptz, accepted_by uuid, revoked_at timestamptz);
GRANT SELECT ON public.household_invites TO authenticated; GRANT ALL ON public.household_invites TO service_role;
ALTER TABLE public.household_invites ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.can_access_home(_home uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT auth.uid() IS NOT NULL AND (EXISTS(SELECT 1 FROM public.homes WHERE id=_home AND user_id=auth.uid()) OR EXISTS(SELECT 1 FROM public.home_members WHERE home_id=_home AND user_id=auth.uid())); $$;
REVOKE ALL ON FUNCTION public.can_access_home(uuid) FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION public.can_access_home(uuid) TO authenticated;
CREATE POLICY household_members_read ON public.home_members FOR SELECT TO authenticated USING(public.can_access_home(home_id));
CREATE POLICY household_invites_owner_read ON public.household_invites FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.homes WHERE id=home_id AND user_id=auth.uid()));
CREATE POLICY household_home_read ON public.homes FOR SELECT TO authenticated USING(public.can_access_home(id));
CREATE POLICY household_items_read ON public.home_items FOR SELECT TO authenticated USING(public.can_access_home(home_id));
CREATE POLICY household_tasks_read ON public.tasks FOR SELECT TO authenticated USING(public.can_access_home(home_id));
CREATE POLICY household_entries_read ON public.log_entries FOR SELECT TO authenticated USING(public.can_access_home(home_id));
CREATE POLICY household_entries_insert ON public.log_entries FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND public.can_access_home(home_id) AND (task_id IS NULL OR EXISTS(SELECT 1 FROM public.tasks WHERE id=task_id AND tasks.home_id=log_entries.home_id)));
CREATE POLICY household_media_read ON public.log_media FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.log_entries WHERE id=entry_id AND public.can_access_home(home_id)));
CREATE POLICY household_seals_read ON public.ff_seals FOR SELECT TO authenticated USING(public.can_access_home(home_id));
ALTER TABLE public.tasks ADD COLUMN assigned_to uuid;
CREATE FUNCTION public.household_task_action(_task uuid, _assignee uuid DEFAULT NULL, _entry uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t public.tasks; e public.log_entries;
BEGIN
 SELECT * INTO t FROM public.tasks WHERE id=_task FOR UPDATE;
 IF t.id IS NULL OR NOT public.can_access_home(t.home_id) THEN RAISE EXCEPTION 'Task not available'; END IF;
 IF _entry IS NOT NULL THEN
  SELECT * INTO e FROM public.log_entries WHERE id=_entry AND task_id=_task AND home_id=t.home_id AND user_id=auth.uid();
  IF e.id IS NULL OR e.title IS DISTINCT FROM t.title THEN RAISE EXCEPTION 'A completed maintenance record is required'; END IF;
  IF t.last_done IS NOT NULL AND e.performed_on<t.last_done THEN RAISE EXCEPTION 'A newer completion already exists'; END IF;
  UPDATE public.tasks SET last_done=e.performed_on, next_due=(e.performed_on + make_interval(months=>t.frequency_months))::date WHERE id=_task;
 ELSE
  IF _assignee IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.homes WHERE id=t.home_id AND user_id=_assignee) AND NOT EXISTS(SELECT 1 FROM public.home_members WHERE home_id=t.home_id AND user_id=_assignee) THEN RAISE EXCEPTION 'Assign tasks only to this household'; END IF;
  UPDATE public.tasks SET assigned_to=_assignee WHERE id=_task;
 END IF;
END; $$;
REVOKE ALL ON FUNCTION public.household_task_action(uuid,uuid,uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.household_task_action(uuid,uuid,uuid) TO authenticated;
CREATE FUNCTION public.accept_household_invite(_token text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv public.household_invites;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please sign in'; END IF;
 SELECT * INTO inv FROM public.household_invites WHERE token=_token FOR UPDATE;
 IF inv.id IS NULL OR inv.revoked_at IS NOT NULL OR inv.accepted_at IS NOT NULL OR inv.expires_at<=now() OR NOT EXISTS(SELECT 1 FROM public.homes WHERE id=inv.home_id AND user_id=inv.owner_id) THEN RAISE EXCEPTION 'This invitation is no longer available'; END IF;
 IF inv.owner_id=auth.uid() THEN RAISE EXCEPTION 'Send this invitation to your partner'; END IF;
 INSERT INTO public.home_members(home_id,user_id,label) VALUES(inv.home_id,auth.uid(),inv.label) ON CONFLICT(home_id,user_id) DO UPDATE SET label=excluded.label;
 UPDATE public.household_invites SET accepted_at=now(),accepted_by=auth.uid() WHERE id=inv.id;
 RETURN inv.home_id;
END; $$;
REVOKE ALL ON FUNCTION public.accept_household_invite(text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.accept_household_invite(text) TO authenticated;
CREATE FUNCTION public.clear_household_on_sale() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
  DELETE FROM public.home_members WHERE home_id=NEW.id;
  UPDATE public.household_invites SET revoked_at=now() WHERE home_id=NEW.id AND revoked_at IS NULL;
  UPDATE public.tasks SET assigned_to=NULL WHERE home_id=NEW.id;
 END IF; RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.clear_household_on_sale() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER homes_clear_household AFTER UPDATE OF user_id ON public.homes FOR EACH ROW EXECUTE FUNCTION public.clear_household_on_sale();