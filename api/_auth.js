// Shared sign-in check for the vendor portal (files starting with "_" are not routes on Vercel).
// Owner (28 Nov 2026): user name / password vendor / vendor for now — change with VENDOR_USERNAME / VENDOR_PASSWORD.
export function vendorOk(req) {
  const user = process.env.VENDOR_USERNAME || "vendor";
  const pass = process.env.VENDOR_PASSWORD || "vendor";
  const h = req.headers.get("authorization") || "";
  if (!h.toLowerCase().startsWith("basic ")) return false;
  let given = "";
  try { given = atob(h.slice(6).trim()); } catch { return false; }
  const i = given.indexOf(":");
  if (i < 0) return false;
  return same(given.slice(0, i).toLowerCase(), user.toLowerCase()) & same(given.slice(i + 1), pass);
}

function same(a, b) {            // constant-time-ish compare
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

export const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...extra } });

export const mitra = () => ({
  base: (process.env.MITRA_URL || "").replace(/\/+$/, ""),
  token: process.env.MITRA_VENDOR_TOKEN || process.env.MITRA_CAREERS_TOKEN || "",
});
