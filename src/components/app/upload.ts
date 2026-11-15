import { supabase } from "@/integrations/supabase/client";

/** Upload a helper/label photo into the owner's private folder and return its storage path. */
export async function uploadHelperPhoto(file: File, kind: "helper" | "labels") {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a photo.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Photo is too large (10 MB max).");
  const { data: u } = await supabase.auth.getUser();
  const uid = u.user!.id;
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
  const path = `${uid}/${kind}/${crypto.randomUUID()}-${safe}`;
  const up = await supabase.storage.from("maintenance-media").upload(path, file, { contentType: file.type });
  if (up.error) throw up.error;
  return path;
}
