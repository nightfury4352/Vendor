// GET /api/jobs → roles HR opened for vendors in MITRA (JRF sourcing = Vendor). Signed-in vendors only.
export const config = { runtime: "edge" };
import { vendorOk, json, mitra } from "./_auth.js";

export default async function handler(req) {
  if (req.method !== "GET") return json({ error: "method_not_allowed" }, 405);
  if (!vendorOk(req)) return json({ jobs: [], error: "sign_in" }, 401);
  const { base, token } = mitra();
  if (!base || !token) return json({ jobs: [], error: "not_configured" }, 503);
  try {
    const r = await fetch(`${base}/webhooks/vendors/jobs`, {
      headers: { "X-Vendor-Token": token, "ngrok-skip-browser-warning": "1", "User-Agent": "MobilyVendorPortal/1.0" },
      cache: "no-store",
    });
    if (!r.ok) return json({ jobs: [], error: `mitra_${r.status}` }, 502);
    const data = await r.json();
    return json({ jobs: Array.isArray(data.jobs) ? data.jobs : [] }, 200, { "cache-control": "no-store" });
  } catch {
    return json({ jobs: [], error: "mitra_offline" }, 503);
  }
}
