# Mobily Infotech — vendor partner portal (demo)

A static portal for recruitment agencies, with Vercel Edge functions. Vendors sign in, see the requirements HR opened
for vendors in **MITRA** (only jobs whose JRF *Sourcing Details* is **Vendor**) and submit candidates with a resume
straight into MITRA (source "vendor", the agency name is stored with the candidate).

```
Browser ──► /api/login  (checks VENDOR_USERNAME / VENDOR_PASSWORD, default vendor / vendor)
Browser ──► /api/jobs   ──HTTPS──► MITRA /webhooks/vendors/jobs   (vendor-sourced, open jobs)
Browser ──► /api/apply  ──HTTPS──► MITRA /webhooks/vendors/apply  (agency, name, email, phone, resume)
```

## Deploy on Vercel
1. Import this repository in Vercel (no build step, framework "Other").
2. Project → Settings → Environment Variables:
   - `MITRA_URL` — MITRA's public https address (the ngrok address)
   - `MITRA_VENDOR_TOKEN` — MITRA → Settings → Careers website → *Vendor portal secret* (or leave it out and set
     `MITRA_CAREERS_TOKEN` to the careers secret, which MITRA also accepts when no vendor secret is set)
   - `VENDOR_USERNAME` / `VENDOR_PASSWORD` — optional, default `vendor` / `vendor`
3. Redeploy. In MITRA put the Vercel address in **Vendor portal address**.

Files: `index.html`, `styles.css`, `app.js` (page), `api/_auth.js` (sign-in check), `api/login.js`, `api/jobs.js`,
`api/apply.js`.
