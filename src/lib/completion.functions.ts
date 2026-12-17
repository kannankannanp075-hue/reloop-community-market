import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const BUCKET = "item-images";
const stored = (paths: unknown): string[] =>
  Array.isArray(paths) ? paths.filter((p): p is string => typeof p === "string" && !p.startsWith("/") && !p.startsWith("http")) : [];

/** Confirms a donation, sale or exchange. When it completes, the listing's photos are deleted from storage. */
export const confirmCompletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ requestId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ completed: boolean; photosRemoved: number; error: string | null }> => {
    const { data: result, error } = await context.supabase.rpc("confirm_request", { _request: data.requestId });
    if (error) return { completed: false, photosRemoved: 0, error: error.message };
    const r = result as { completed?: boolean; image_paths?: unknown } | null;
    if (!r?.completed) return { completed: false, photosRemoved: 0, error: null };
    const paths = stored(r.image_paths);
    if (paths.length === 0) return { completed: true, photosRemoved: 0, error: null };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const removed = await supabaseAdmin.storage.from(BUCKET).remove(paths);
    if (removed.error) console.error("Photo cleanup failed", removed.error.message);
    return { completed: true, photosRemoved: removed.error ? 0 : paths.length, error: null };
  });

/** Administrator tool: deletes stored photos that no listing uses any more. */
export const cleanupUnusedPhotos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ removed: number; error: string | null }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) return { removed: 0, error: "Administrators only" };
    const { data: overview, error } = await context.supabase.rpc("admin_storage_overview");
    if (error) return { removed: 0, error: error.message };
    const paths = stored((overview as { orphan_paths?: unknown } | null)?.orphan_paths);
    if (paths.length === 0) return { removed: 0, error: null };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const removed = await supabaseAdmin.storage.from(BUCKET).remove(paths);
    if (removed.error) return { removed: 0, error: "Could not delete the unused photos." };
    return { removed: paths.length, error: null };
  });
