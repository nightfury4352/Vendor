// POST /api/login → checks the vendor user name and password (the browser keeps them for this tab only).
export const config = { runtime: "edge" };
import { vendorOk, json } from "./_auth.js";

export default async function handler(req) {
  if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  await new Promise((r) => setTimeout(r, 400)); // slows down guessing
  if (!vendorOk(req)) return json({ ok: false, error: "Wrong user name or password." }, 401);
  return json({ ok: true });
}
