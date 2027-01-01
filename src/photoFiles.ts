export const maxPages = 3;
export const maxBytes = 1024 * 1024;
const endpoint =
  "https://lmqnvbjfyojjqlkfcpbh.supabase.co/functions/v1/answer-photos";
// Public Supabase anon key. Storage itself has no anonymous access.
const anon =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxtcW52YmpmeW9qanFsa2ZjcGJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg4MTU2OTUsImV4cCI6MjExNDM5MTY5NX0.Xv0hCHiB8YvyvX9wuRH7Acw-ICoS_hXOa3C1L6GlM5s";

export async function uploadPage(page: Blob) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { Authorization: "Bearer " + anon },
    body: page,
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw Error("Upload unavailable");
  const { url } = await response.json();
  if (
    typeof url !== "string" ||
    !url.startsWith(
      new URL(endpoint).origin + "/storage/v1/object/sign/answer-photos/",
    )
  )
    throw Error("Invalid image link");
  return url;
}

// Rasterise camera frames and selected images to strip metadata, including GPS.
export async function compress(source: HTMLVideoElement | HTMLImageElement) {
  const [width, height] =
    source instanceof HTMLVideoElement
      ? [source.videoWidth, source.videoHeight]
      : [source.naturalWidth, source.naturalHeight];
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  for (const bound of [2048, 1600, 1200]) {
    const scale = Math.min(1, bound / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    const page = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.86),
    );
    if (page && page.size <= maxBytes) return page;
  }
  throw Error("Photo too large");
}

export async function readPage(file: File) {
  if (
    file.size > 25 * 1024 * 1024 ||
    !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)
  )
    throw Error("Invalid file");
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    return await compress(image);
  } finally {
    URL.revokeObjectURL(image.src);
  }
}
