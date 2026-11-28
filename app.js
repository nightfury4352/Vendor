// Vendor partner portal: sign-in (vendor credentials, checked by /api/login), requirements from MITRA (/api/jobs —
// only jobs whose JRF sourcing is Vendor) and candidate submissions (/api/apply). The sign-in is kept for this tab only.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const MAX = 4 * 1024 * 1024;
  const KEY = "mi-vendor-auth", AGENCY = "mi-vendor-agency";
  let jobs = [];
  const auth = () => { try { return sessionStorage.getItem(KEY) || ""; } catch { return ""; } };
  const hdr = () => ({ authorization: "Basic " + auth() });
  document.querySelectorAll(".yr").forEach((e) => (e.textContent = new Date().getFullYear()));
  try { $("#agency").value = localStorage.getItem(AGENCY) || ""; } catch {}
  $("#agency").addEventListener("input", () => { try { localStorage.setItem(AGENCY, $("#agency").value.trim()); } catch {} });

  function show(signedIn) {
    $("#gate").hidden = signedIn;
    $("#app").hidden = !signedIn;
    if (signedIn) load();
  }

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const m = $("#loginMsg"), b = $("#loginForm button");
    const token = btoa(unescape(encodeURIComponent($("#lu").value.trim() + ":" + $("#lp").value)));
    m.className = "msg"; m.textContent = "Signing in…"; b.disabled = true;
    try {
      const r = await fetch("/api/login", { method: "POST", headers: { authorization: "Basic " + token } });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) { try { sessionStorage.setItem(KEY, token); } catch {} m.textContent = ""; $("#lp").value = ""; show(true); }
      else { m.textContent = d.error || "Sign-in failed."; m.classList.add("bad"); }
    } catch { m.textContent = "Network problem — please try again."; m.classList.add("bad"); }
    b.disabled = false;
  });
  $("#out").addEventListener("click", () => { try { sessionStorage.removeItem(KEY); } catch {} jobs = []; $("#list").innerHTML = ""; show(false); });

  function tags(j) {
    return [j.location, j.experience, j.role_type, j.department].filter(Boolean)
      .map((t, i) => `<span class="tag${i === 0 ? " c" : ""}">${esc(t)}</span>`).join("");
  }

  function render() {
    const q = ($("#q").value || "").trim().toLowerCase();
    const shown = jobs.filter((j) => !q || [j.title, j.location, j.department, j.must_have_skills, j.description].join(" ").toLowerCase().includes(q));
    $("#count").textContent = jobs.length ? `${shown.length} of ${jobs.length} requirement${jobs.length === 1 ? "" : "s"}` : "";
    $("#list").innerHTML = shown.map((j) => `
      <article class="job">
        <span class="id">REQ #${esc(j.id)}</span>
        <h3>${esc(j.title)}</h3>
        <div class="tags">${tags(j)}</div>
        <p>${esc(j.must_have_skills ? "Must-have: " + j.must_have_skills : j.description)}</p>
        <div class="row"><button class="btn" data-id="${j.id}">View &amp; submit candidate</button></div>
      </article>`).join("");
    if (jobs.length) $("#status").textContent = shown.length ? "" : "No requirements match your search.";
  }

  function open(id) {
    const j = jobs.find((x) => String(x.id) === String(id));
    if (!j) return;
    $("#jobBody").innerHTML = `
      <p class="eyebrow" style="color:#e8913a">Requirement #${esc(j.id)}</p>
      <h2 style="margin:0 0 8px">${esc(j.title)}</h2>
      <div class="tags" style="margin-bottom:14px">${tags(j)}</div>
      ${j.must_have_skills ? `<p><b>Must-have skills:</b> ${esc(j.must_have_skills)}</p>` : ""}
      ${j.nice_to_have_skills ? `<p><b>Nice to have:</b> ${esc(j.nice_to_have_skills)}</p>` : ""}
      ${j.description ? `<div class="jd">${esc(j.description)}</div>` : ""}`;
    $("#jobBody").appendChild($("#applyTpl").content.cloneNode(true));
    const f = $("#applyForm");
    f.job_id.value = j.id;
    f.vendor_name.value = $("#agency").value.trim();
    f.addEventListener("submit", (e) => submit(e, f));
    $("#job").showModal();
  }

  async function submit(e, f) {
    e.preventDefault();
    const msg = $(".msg", f);
    msg.className = "msg";
    if (f.hp_x7.value) { msg.textContent = "Thank you."; return; }
    const checks = [[!f.vendor_name.value.trim(), f.vendor_name, "your agency name"], [!f.name.value.trim(), f.name, "the candidate's name"],
                    [!f.email.value.trim() || !f.email.checkValidity(), f.email, "a valid email"], [!f.resume.files[0], f.resume, "the resume"],
                    [!f.consent.checked, f.consent.closest("label"), "the consent tick box"]];
    f.querySelectorAll(".need").forEach((x) => x.classList.remove("need"));
    const missing = checks.filter((c) => c[0]);
    if (missing.length) {
      missing.forEach((c) => c[1].classList.add("need"));
      msg.textContent = "Please add " + missing.map((c) => c[2]).join(", ").replace(/, ([^,]*)$/, " and $1") + ".";
      msg.classList.add("bad");
      (f.querySelector(".need") || msg).scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    const file = f.resume.files[0];
    if (file.size > MAX) { msg.textContent = "The resume must be smaller than 4 MB."; msg.classList.add("bad"); return; }
    const btn = $("button[type=submit]", f);
    btn.disabled = true; btn.textContent = "Submitting…";
    const fd = new FormData();
    ["job_id", "vendor_name", "name", "email", "phone"].forEach((k) => fd.append(k, f[k].value.trim()));
    fd.append("whatsapp_ok", f.whatsapp_ok.checked ? "1" : "0");
    fd.append("resume", file, file.name);
    try {
      const r = await fetch("/api/apply", { method: "POST", headers: hdr(), body: fd });
      const d = await r.json().catch(() => ({}));
      if (r.status === 401) { $("#job").close(); show(false); return; }
      if (r.ok && d.ok) {
        const j = jobs.find((x) => String(x.id) === String(f.job_id.value));
        try { localStorage.setItem(AGENCY, f.vendor_name.value.trim()); } catch {}
        $("#agency").value = f.vendor_name.value.trim();
        $("#thanksMsg").textContent = d.message || "Thank you — the candidate's profile has been submitted.";
        $("#thanksJob").textContent = (j ? `${j.title} · Requirement #${j.id}` : "") + ` · ${f.name.value.trim()}`;
        $("#job").close();
        $("#thanks").showModal();
        return;
      }
      msg.textContent = d.error || "Sorry, we couldn't submit the profile. Please try again in a few minutes.";
      msg.classList.add("bad");
    } catch { msg.textContent = "Network problem — please try again."; msg.classList.add("bad"); }
    btn.disabled = false; btn.textContent = "Submit candidate";
  }

  function load() {
    $("#status").textContent = "Loading requirements…";
    fetch("/api/jobs", { cache: "no-store", headers: hdr() })
      .then((r) => { if (r.status === 401) { show(false); throw 0; } return r.json(); })
      .then((d) => {
        jobs = d.jobs || [];
        $("#status").textContent = jobs.length ? "" : (d.error ? "Requirements are being updated — please check back shortly." : "No open requirements right now — please check back soon.");
        render();
      })
      .catch((e) => { if (e !== 0) $("#status").textContent = "Couldn't load the requirements. Please refresh the page."; });
  }

  $("#list").addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (b) open(b.dataset.id); });
  $("#q").addEventListener("input", render);
  show(!!auth());
})();
