import { createClient } from "npm:@supabase/supabase-js@2";

const origin = "https://syncronygit.github.io";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const limit = 1024 * 1024;
const reply = (status: number, data: unknown = {}) =>
  Response.json(data, { status, headers });

// Supabase verifies the JWT. Anonymous clients can only submit a new page.
// No client-supplied paths, expiry times, or delete targets.
Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return reply(405);
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const bucket = db.storage.from("answer-photos");
  try {
    if (new URL(request.url).searchParams.has("cleanup")) {
      if (request.headers.has("origin")) return reply(403);
      const { data, error } = await bucket.list("", {
        limit: 500,
        sortBy: { column: "created_at", order: "asc" },
      });
      if (error) throw error;
      const expired = data
        .filter((file) => Date.parse(file.created_at) < Date.now() - 960000)
        .map((file) => file.name);
      if (expired.length && (await bucket.remove(expired)).error)
        return reply(503);
      return reply(200, { removed: expired.length });
    }
    if (request.headers.get("origin") !== origin) return reply(403);
    if (request.headers.get("content-type") !== "image/jpeg") return reply(415);
    const size = Number(request.headers.get("content-length"));
    if (!size || size > limit) return reply(413);
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (
      bytes.length !== size ||
      bytes[0] !== 255 ||
      bytes[1] !== 216 ||
      bytes[2] !== 255 ||
      bytes.at(-2) !== 255 ||
      bytes.at(-1) !== 217
    )
      return reply(400);
    const { data: allowed, error } = await db.rpc("reserve_photo");
    if (error) throw error;
    if (!allowed) return reply(429);
    const path = crypto.randomUUID() + ".jpg";
    const upload = await bucket.upload(path, bytes, {
      contentType: "image/jpeg",
      cacheControl: "0",
    });
    if (upload.error) throw upload.error;
    const signed = await bucket.createSignedUrl(path, 900);
    if (signed.error) {
      await bucket.remove([path]);
      throw signed.error;
    }
    return reply(200, { url: signed.data.signedUrl });
  } catch {
    return reply(503);
  }
});
