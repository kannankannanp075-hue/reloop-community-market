import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { validateImageFile } from "@/lib/item-schema";

const BUCKET = "item-images";
export const isDirectUrl = (p: string) => p.startsWith("/") || p.startsWith("http");

type Waiter = { path: string; resolve: (url: string | null) => void };
const pending: { queue: Waiter[]; scheduled: boolean } = { queue: [], scheduled: false };

async function flush() {
  const batch = pending.queue;
  pending.queue = [];
  pending.scheduled = false;
  const paths = [...new Set(batch.map((b) => b.path))];
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
  const map = new Map<string, string>();
  for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  for (const b of batch) b.resolve(map.get(b.path) ?? null);
}

// Photos live in a private bucket; viewing links are requested in one batch per screen.
function signedUrl(path: string): Promise<string | null> {
  return new Promise((resolve) => {
    pending.queue.push({ path, resolve });
    if (!pending.scheduled) {
      pending.scheduled = true;
      setTimeout(() => void flush(), 15);
    }
  });
}

export function useImageUrl(path: string | null | undefined): string | null {
  const direct = path && isDirectUrl(path) ? path : null;
  const q = useQuery({
    queryKey: ["image-url", path],
    enabled: !!path && !direct,
    queryFn: () => signedUrl(path as string),
    staleTime: 50 * 60 * 1000,
  });
  return direct ?? q.data ?? null;
}

export async function uploadItemImage(userId: string, file: File): Promise<string> {
  const problem = validateImageFile(file);
  if (problem) throw new Error(problem);
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

export async function removeImages(paths: string[]) {
  const own = paths.filter((p) => !isDirectUrl(p));
  if (own.length === 0) return;
  const { error } = await supabase.storage.from(BUCKET).remove(own);
  if (error) throw new Error(error.message);
}

/** Shrinks a photo in the browser before sending it for AI recognition. */
export async function fileToSmallDataUrl(file: File, max = 768): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not read the photo");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}
