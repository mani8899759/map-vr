// Turns a 3D view of a room into a photo-real interior image with Gemini's image model.
// The API key stays on the server (Vercel env var GEMINI_API_KEY); the browser never sees it.

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";

function prompt(room) {
  return [
    `This is a 3D render of the ${room || "room"} of a modern home in Hyderabad, India, seen from where a person stands with a tablet.`,
    "Turn it into a photorealistic architectural interior photograph, as if shot with a full-frame camera.",
    "Keep EXACTLY the same camera angle, field of view, room layout, walls, ceiling, doors and windows,",
    "and the same position, size, shape and colour of every piece of furniture and object.",
    "Make every non-living thing look real and sharp: fabric sofas and cushions with natural folds and stitching,",
    "real wood grain and handles on cupboards, wardrobes and doors, chairs with real upholstery and legs,",
    "polished marble or tile floors with soft reflections, painted walls with subtle texture, crisp glass.",
    "Use soft natural daylight and warm ceiling lights with realistic shadows.",
    "Do not add or remove any objects, people, plants, text or logos. Output only the image.",
  ].join(" ");
}

export async function POST(req) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ error: "GEMINI_API_KEY is not set on the server." }, { status: 500 });

  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "Bad request" }, { status: 400 }); }
  const { image, room } = body || {};
  const m = typeof image === "string" && image.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!m) return Response.json({ error: "Send the view as a data URL image." }, { status: 400 });
  if (m[2].length > 4_000_000) return Response.json({ error: "Image too large." }, { status: 413 });

  const payload = {
    contents: [{ role: "user", parts: [{ text: prompt(room) }, { inlineData: { mimeType: m[1], data: m[2] } }] }],
    generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
  };

  let res, data;
  for (const version of ["v1beta", "v1"]) {
    res = await fetch(`https://generativelanguage.googleapis.com/${version}/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(payload),
    });
    data = await res.json().catch(() => ({}));
    if (res.status !== 404) break;
  }
  if (!res.ok) {
    const msg = data?.error?.message || `Gemini request failed (${res.status})`;
    return Response.json({ error: msg }, { status: 502 });
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const img = parts.find((p) => p.inlineData || p.inline_data);
  if (!img) {
    const text = parts.map((p) => p.text).filter(Boolean).join(" ");
    return Response.json({ error: text || "Gemini returned no image. Try again." }, { status: 502 });
  }
  const d = img.inlineData || img.inline_data;
  return Response.json({ image: `data:${d.mimeType || d.mime_type || "image/png"};base64,${d.data}` });
}
