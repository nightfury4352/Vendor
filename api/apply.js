// POST /api/apply → a vendor submits a candidate (multipart form with the resume) straight into MITRA.
export const config = { runtime: "edge" };
import { vendorOk, json, mitra } from "./_auth.js";

const MAX = 4.4 * 1024 * 1024; // Vercel function request limit is 4.5 MB

export default async function handler(req) {
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  if (!vendorOk(req)) return json({ ok: false, error: "Please sign in again." }, 401);
  const { base, token } = mitra();
  if (!base || !token) return json({ ok: false, error: "Submissions are closed for a moment — please try again later." }, 503);
  const type = req.headers.get("content-type") || "";
  if (!type.startsWith("multipart/form-data")) return json({ ok: false, error: "Please use the submission form." }, 400);
  const body = await req.arrayBuffer();
  if (body.byteLength > MAX) return json({ ok: false, error: "The resume must be smaller than 4 MB." }, 413);
  try {
    const r = await fetch(`${base}/webhooks/vendors/apply`, {
      method: "POST",
      headers: { "content-type": type, "X-Vendor-Token": token, "ngrok-skip-browser-warning": "1",
                 "User-Agent": "MobilyVendorPortal/1.0" },
      body,
    });
    const data = await r.json().catch(() => ({}));
    if (r.ok && data.ok) return json({ ok: true, created: !!data.created, message: data.message });
    return json({ ok: false, error: data.error || "Sorry, we couldn't receive the profile. Please try again later." },
                r.status >= 400 && r.status < 500 ? 400 : 502);
  } catch {
    return json({ ok: false, error: "Our system is offline for a moment — please try again later." }, 503);
  }
}
