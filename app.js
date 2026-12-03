(function () {
  const D = window.ASK_DATA;
  const main = document.getElementById("main");
  const title = document.getElementById("page-title");
  const modal = document.getElementById("modal");
  const toastEl = document.getElementById("toast");

  const state = {
    question: D.question,
    planned: false,
    ran: false,
    activity: D.activity.slice(),
    filter: "all",
  };

  const ds = (id) => D.datasets.find((d) => d.id === id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sensLabel = (s) => `<span class="label sens-${s.toLowerCase()}">${s}</span>`;
  const now = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const personByName = (n) => [D.currentUser, ...D.people].find((p) => p.name === n);
  const face = (p, cls = "") => p && p.photo
    ? `<span class="avatar ${cls}"><img src="${p.photo}" alt=""></span>`
    : `<span class="avatar ${cls}">${p ? p.initials : "?"}</span>`;
  const recId = () => "rec-" + Math.random().toString(16).slice(2, 8);

  function log(type, actor, action, detail) {
    state.activity.unshift({ id: recId(), type, actor, action, detail, time: "Today, " + now(), fresh: true });
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // ---------- Screens ----------

  function workspace() {
    title.textContent = "Workspace";
    const rows = D.datasets.map((d) => `
      <tr>
        <td><div class="ds-name">${esc(d.name)}</div><div class="muted">${esc(d.desc)}</div></td>
        <td>${sensLabel(d.sensitivity)}</td>
        <td class="hide-sm">${esc(d.owner)}</td>
        <td class="hide-sm">${esc(d.rows)}</td>
        <td>${d.access
          ? `<span class="access-yes">✓ You have access</span>`
          : `<span class="access-no">No access</span><br><button class="btn-ghost btn" data-request="${d.id}">Request access</button>`}</td>
      </tr>`).join("");

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Northfield Facility workspace</h1>
          <p class="muted">Shared datasets for energy and utility analysis. Everyone here sees the same list. What you can query depends on your access.</p>
        </div>
        <a class="btn btn-primary" href="#ask">Ask a question</a>
      </div>

      <div class="callout callout-info" style="margin-bottom: var(--space-4)">
        <span class="callout-icon" aria-hidden="true">ⓘ</span>
        <span><strong>Your data stays here.</strong> The AI model reads dataset structure, like column names and types. It never reads the rows. Queries run inside this workspace.</span>
      </div>

      <div class="card">
        <table class="table">
          <caption class="sr-only">Datasets in this workspace</caption>
          <thead><tr><th>Dataset</th><th>Sensitivity</th><th class="hide-sm">Owner</th><th class="hide-sm">Rows</th><th>Your access</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>

      <div class="card card-pad">
        <div class="section-label">Who's here</div>
        <div style="display:flex; flex-wrap:wrap; gap: var(--space-2)">
          <span class="chip chip-person">${face(D.currentUser, "avatar-sm")}${esc(D.currentUser.name)} (you), ${esc(D.currentUser.role)}</span>
          ${D.people.slice(0, 2).map((p) => `<span class="chip chip-person">${face(p, "avatar-sm")}${esc(p.name)}, ${esc(p.role)}</span>`).join("")}
          <span class="chip chip-agent">✦ Analyst agent · acts only with approval</span>
        </div>
      </div>`;
  }

  function ask() {
    title.textContent = "Ask";
    const suggestions = [
      "Which buildings drove the spike in energy use last March, and how much was weather?",
      "How did utility costs change after the lighting retrofit?",
      "Which meters report gaps most often?",
    ];

    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Ask a question</h1>
          <p class="muted">Ask in plain language. The agent proposes a plan first, and nothing runs until you approve it. Plans that touch Controlled data need a fresh approval on your verified device.</p>
        </div>
      </div>

      <div class="card card-pad">
        <label class="section-label" for="q">Your question</label>
        <form class="ask-box" id="ask-form">
          <textarea id="q" name="q">${esc(state.question)}</textarea>
          <button class="btn btn-primary" type="submit" style="align-self:flex-start">Plan it</button>
        </form>
        <div class="suggestions" aria-label="Suggested questions">
          ${suggestions.map((s) => `<button class="suggestion" type="button" data-suggest="${esc(s)}">${esc(s)}</button>`).join("")}
        </div>
      </div>

      <div id="plan-area" aria-live="polite">${state.planned ? planHtml() : ""}</div>`;

    document.getElementById("ask-form").addEventListener("submit", (e) => {
      e.preventDefault();
      state.question = document.getElementById("q").value.trim() || D.question;
      if (!state.planned) log("person", D.currentUser.name, "Asked a question", `"${state.question}"`);
      state.planned = true;
      state.ran = false;
      log("agent", "Analyst agent", "Proposed a plan", "Uses Building energy meters and Local weather. Waiting for approval.");
      document.getElementById("plan-area").innerHTML = planHtml();
      bindPlan();
      document.getElementById("plan-heading").focus();
    });
    main.querySelectorAll("[data-suggest]").forEach((b) =>
      b.addEventListener("click", () => { document.getElementById("q").value = b.dataset.suggest; document.getElementById("q").focus(); }));
    if (state.planned) bindPlan();
  }

  function planHtml() {
    const P = D.plan;
    const used = P.uses.map((id) => {
      const d = ds(id);
      return `<div class="ds-row"><div><div class="ds-name">${esc(d.name)}</div><div class="muted" style="font-size:var(--text-xs)">${esc(d.owner)}</div></div><div style="display:flex; gap:8px; align-items:center">${sensLabel(d.sensitivity)}<span class="access-yes">✓</span></div></div>`;
    }).join("");
    const ex = ds(P.excluded.id);
    const schemaList = P.uses.map((id) => `<li><span class="mono">${ds(id).name}</span>: ${ds(id).schema.length} column names and types</li>`).join("");

    return `
      <div class="card card-pad" style="margin-top: var(--space-4)">
        <div style="display:flex; justify-content:space-between; align-items:center; gap: var(--space-3)">
          <h2 id="plan-heading" tabindex="-1">Proposed plan</h2>
          <span class="chip chip-agent">✦ Analyst agent · waiting for your approval</span>
        </div>

        <div class="plan-grid">
          <div>
            <div class="section-label">Steps</div>
            <ol class="steps">${P.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>

            <div class="section-label" style="margin-top: var(--space-5)">What the AI model sees</div>
            <div class="sees">
              <div class="sees-col sees-yes"><strong>Sees</strong><ul><li>Your question</li>${schemaList}</ul></div>
              <div class="sees-col sees-no"><strong>Never sees</strong><ul><li>Any row of data</li><li>Meter readings or names of people</li><li>Datasets you can't access</li></ul></div>
            </div>
          </div>

          <div>
            <div class="section-label">Data it will use</div>
            ${used}
            <div class="ds-row excluded">
              <div><div class="ds-name">${esc(ex.name)}</div><div class="muted" style="font-size:var(--text-xs)">Not used</div></div>
              ${sensLabel(ex.sensitivity)}
            </div>
            <div class="callout callout-warn" style="margin-top: var(--space-3)">
              <span class="callout-icon" aria-hidden="true">!</span>
              <span>${esc(P.excluded.reason)} <button class="btn btn-ghost" data-request="${ex.id}">Request access</button></span>
            </div>
          </div>
        </div>

        <details class="code">
          <summary>Show the query the agent wrote (SQL)</summary>
          <pre><code>${esc(P.sql)}</code></pre>
        </details>

        <div id="run-area"></div>

        <div class="actions" id="plan-actions">
          <button class="btn" id="edit-plan" type="button">Edit question</button>
          <button class="btn btn-primary" id="approve" type="button">🔒 Approve and run</button>
        </div>
      </div>`;
  }

  function bindPlan() {
    const approve = document.getElementById("approve");
    if (!approve) return;
    document.getElementById("edit-plan").addEventListener("click", () => document.getElementById("q").focus());
    approve.addEventListener("click", () => {
      const sensitive = D.plan.uses.map(ds).filter((d) => d.sensitivity === "Controlled" || d.sensitivity === "Restricted");
      if (!sensitive.length) return runPlan();
      stepUp({
        heading: "Let the Analyst agent run this plan",
        lines: [
          `Read ${D.plan.uses.map((id) => `${ds(id).name} (${ds(id).sensitivity})`).join(" and ")}`,
          `Answer: "${state.question}"`,
          "Run 1 query inside this workspace. The AI model never sees the rows.",
        ],
        returnFocus: approve,
        onApproved: runPlan,
      });
    });
  }

  function runPlan() {
    document.getElementById("plan-actions").remove();
    const area = document.getElementById("run-area");
    const steps = ["Querying Building energy meters", "Comparing to prior Marches", "Adjusting for weather", "Checking data quality"];
    area.innerHTML = `<div class="section-label" style="margin-top: var(--space-5)">Running</div><ul class="progress" aria-live="polite">${steps.map((s, i) => `<li data-i="${i}"><span class="dot" aria-hidden="true"></span><span>${s}</span></li>`).join("")}</ul>`;
    const items = area.querySelectorAll("li");
    let i = 0;
    const tick = () => {
      if (i > 0) { items[i - 1].className = "done"; items[i - 1].querySelector(".dot").textContent = "✓"; }
      if (i < items.length) { items[i].className = "running"; i++; setTimeout(tick, 650); }
      else {
        state.ran = true;
        log("agent", "Analyst agent", "Ran the approved query", "Read 2 datasets inside the workspace. 6 rows returned.");
        log("agent", "Analyst agent", "Produced a result", "Chart and summary, medium confidence");
        setTimeout(() => { location.hash = "#result"; }, 400);
      }
    };
    tick();
  }

  // ---------- Step-up approval ----------
  // Sensitive actions (agent reading Controlled data, sharing rows) need a fresh,
  // human-readable approval on the person's verified device, valid for 15 minutes.
  function stepUp({ heading, lines, returnFocus, onApproved }) {
    const sig = () => "0x" + Math.random().toString(16).slice(2, 6) + "…" + Math.random().toString(16).slice(2, 6);
    let timer = null;
    modal.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="su-title">
        <div class="modal-head"><h2 id="su-title">Confirm it's you</h2><button class="btn btn-ghost" data-su="cancel" aria-label="Close">✕</button></div>
        <div class="modal-body">
          <p class="muted" style="font-size:var(--text-sm)">This action touches sensitive data, so it needs a fresh approval on your verified device.</p>
          <div class="request-card">
            <div class="section-label">Approval request</div>
            <div class="request-title">${esc(heading)}</div>
            <ul class="request-lines">${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
          </div>
          <div id="su-status" aria-live="polite">
            <div class="device-row"><span class="device-icon" aria-hidden="true">📱</span><span><strong>${esc(D.currentUser.name.split(' ')[0])}'s phone</strong><br><span class="muted" style="font-size:var(--text-sm)">Verified device · passwordless</span></span></div>
          </div>
        </div>
        <div class="modal-foot" id="su-foot"><button class="btn" data-su="cancel">Cancel</button><button class="btn btn-primary" data-su="send">Send approval request</button></div>
      </div>`;
    modal.hidden = false;
    const close = (approved) => {
      clearInterval(timer);
      modal.hidden = true; modal.innerHTML = "";
      if (!approved) { log("verify", D.currentUser.name, "Cancelled an approval request", heading); toast("Approval cancelled. Nothing ran."); if (returnFocus) returnFocus.focus(); }
    };
    modal.querySelectorAll('[data-su="cancel"]').forEach((b) => b.addEventListener("click", () => close(false)));
    modal.querySelector('[data-su="send"]').addEventListener("click", () => {
      let left = 15 * 60;
      const fmt = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
      document.getElementById("su-status").innerHTML = `
        <div class="device-row waiting"><span class="spinner" aria-hidden="true"></span>
          <span><strong>Waiting for approval on ${esc(D.currentUser.name.split(' ')[0])}'s phone</strong><br><span class="muted" style="font-size:var(--text-sm)">Request expires in <span id="su-left">${fmt(left)}</span></span></span></div>`;
      document.getElementById("su-foot").innerHTML = `<button class="btn" data-su="cancel">Cancel request</button><button class="btn btn-primary" data-su="approve">Simulate approval on device</button>`;
      timer = setInterval(() => {
        left -= 1;
        const el = document.getElementById("su-left");
        if (!el) { clearInterval(timer); return; }
        el.textContent = fmt(Math.max(left, 0));
        if (left <= 0) { close(false); }
      }, 1000);
      modal.querySelector('[data-su="cancel"]').addEventListener("click", () => close(false));
      modal.querySelector('[data-su="approve"]').addEventListener("click", () => {
        const s = sig();
        close(true);
        log("verify", D.currentUser.name, "Approved with step-up verification", `${heading}. Signed on verified device, signature ${s}.`);
        onApproved();
      });
      modal.querySelector('[data-su="approve"]').focus();
    });
    modal.querySelector('[data-su="send"]').focus();
  }

  function chartSvg(rows) {
    const max = Math.max(...rows.flatMap((r) => [r.kwh, r.baseline]));
    const w = 600, labelW = 130, barMax = w - labelW - 60, rowH = 44;
    const h = rows.length * rowH + 10;
    const bars = rows.map((r, i) => {
      const y = i * rowH + 6;
      const a = (r.kwh / max) * barMax, b = (r.baseline / max) * barMax;
      const pct = Math.round((r.kwh / r.baseline - 1) * 100);
      const flag = pct > 15;
      return `
        <text x="0" y="${y + 18}" font-size="13" fill="#e8ecf1">${esc(r.building)}</text>
        <rect x="${labelW}" y="${y + 4}" width="${a}" height="14" rx="3" fill="${flag ? "#00d5fe" : "rgba(0,213,254,0.45)"}"></rect>
        <rect x="${labelW}" y="${y + 21}" width="${b}" height="8" rx="2" fill="#4a5260"></rect>
        <text x="${labelW + a + 6}" y="${y + 16}" font-size="12" fill="${flag ? "#00d5fe" : "#9aa4b2"}" font-weight="${flag ? 500 : 400}">${pct > 0 ? "+" : ""}${pct}%</text>`;
    }).join("");
    const desc = rows.map((r) => `${r.building}: ${r.kwh} MWh vs baseline ${r.baseline}`).join("; ");
    return `<svg class="chart" font-family="Rubik, Helvetica, Arial, sans-serif" viewBox="0 0 ${w} ${h}" role="img" aria-label="Bar chart. ${esc(desc)}">${bars}</svg>`;
  }

  function result() {
    title.textContent = "Results";
    if (!state.ran) {
      main.innerHTML = `
        <div class="card card-pad" style="text-align:center; padding: 48px">
          <h1>No results yet</h1>
          <p class="muted" style="margin: 8px 0 16px">Ask a question and approve the plan to see results here.</p>
          <a class="btn btn-primary" href="#ask">Ask a question</a>
          <p style="margin-top: 16px"><button class="btn btn-ghost" id="skip">Skip ahead to the example result</button></p>
        </div>`;
      document.getElementById("skip").addEventListener("click", () => { state.planned = true; state.ran = true; result(); });
      return;
    }
    const R = D.result;
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>${esc(R.title)}</h1>
          <p class="muted">Asked by ${esc(D.currentUser.name)} · Run by Analyst agent · Today, ${now()}</p>
        </div>
        <div style="display:flex; gap: var(--space-3); align-items:center">
          <span class="viewing">${face(D.people[0])}Dana is viewing</span>
          <button class="btn btn-primary" id="share">Share</button>
        </div>
      </div>

      <div class="result-grid">
        <div class="card card-pad">
          <div class="section-label">Energy use, MWh</div>
          ${chartSvg(R.rows)}
          <div class="legend"><span><span class="swatch" style="background:var(--chart-flag)"></span>March 2026, more than 15% over</span><span><span class="swatch" style="background:var(--chart-bar)"></span>March 2026</span><span><span class="swatch" style="background:var(--chart-baseline)"></span>Weather-adjusted baseline</span></div>
        </div>

        <div class="stack">
          <div class="card card-pad">
            <div class="section-label">Summary</div>
            <ul class="summary-list">${R.summary.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
          </div>
          <div class="card card-pad">
            <div class="section-label">Confidence: ${R.confidence.level}</div>
            <div class="confidence">${esc(R.confidence.note)}</div>
            <div class="section-label" style="margin-top: var(--space-4)">Sources</div>
            <div class="source-chips">
              ${D.plan.uses.map((id) => `<span class="chip">${esc(ds(id).name)} ${sensLabel(ds(id).sensitivity)}</span>`).join("")}
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <details class="code" style="margin:0; border:none">
          <summary>How this was made: the question, plan, and query</summary>
          <div style="padding: 0 var(--space-4) var(--space-4)">
            <p class="muted" style="font-size: var(--text-sm); margin-bottom: var(--space-3)"><strong>Question:</strong> ${esc(state.question)}</p>
            <ol class="steps" style="font-size: var(--text-sm); margin-bottom: var(--space-3)">${D.plan.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
          </div>
          <pre><code>${esc(D.plan.sql)}</code></pre>
        </details>
      </div>

      <div class="callout callout-agent" style="margin-top: var(--space-4)">
        <span class="callout-icon" aria-hidden="true">✦</span>
        <span>Want to check whether occupancy explains the rest? Badge access logs could help, but you'll need access from the Security Office first. <button class="btn btn-ghost" data-request="security">Request access</button></span>
      </div>`;

    document.getElementById("share").addEventListener("click", openShare);
  }

  function openShare() {
    const recips = D.people.slice(0, 2).map((p) => {
      const missing = D.plan.uses.filter((id) => !p.access.includes(id));
      return { ...p, missing };
    });
    modal.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="share-title">
        <div class="modal-head"><h2 id="share-title">Share this result</h2><button class="btn btn-ghost" id="close" aria-label="Close">✕</button></div>
        <div class="modal-body">
          <fieldset style="border:none; padding:0; margin:0; display:grid; gap: var(--space-2)">
            <legend class="section-label">What to share</legend>
            <label class="radio-card"><input type="radio" name="scope" value="summary" checked><span><strong>Chart and summary</strong><br><span class="muted" style="font-size:var(--text-sm)">Safe for anyone in the workspace. No underlying rows.</span></span></label>
            <label class="radio-card"><input type="radio" name="scope" value="data"><span><strong>Chart, summary, and query results</strong><br><span class="muted" style="font-size:var(--text-sm)">Only people with access to every source will see the rows.</span></span></label>
          </fieldset>
          <div>
            <div class="section-label">Share with</div>
            ${recips.map((p) => `
              <label class="recipient">
                <input type="checkbox" name="to" value="${p.id}" checked>
                ${face(p)}
                <span><strong>${esc(p.name)}</strong> <span class="muted">· ${esc(p.role)}</span>
                  <div class="recipient-note" data-note="${p.id}" data-missing="${p.missing.map((id) => ds(id).name).join(", ")}"></div></span>
              </label>`).join("")}
          </div>
          <label style="display:flex; justify-content:space-between; align-items:center; font-size:var(--text-sm)">
            <span><strong>Access expires</strong></span>
            <select id="expires"><option>In 7 days</option><option selected>In 30 days</option><option>Never</option></select>
          </label>
        </div>
        <div class="modal-foot"><button class="btn" id="cancel">Cancel</button><button class="btn btn-primary" id="confirm">Share</button></div>
      </div>`;
    modal.hidden = false;

    const updateNotes = () => {
      const scope = modal.querySelector('input[name="scope"]:checked').value;
      modal.querySelectorAll("[data-note]").forEach((n) => {
        const missing = n.dataset.missing;
        if (scope === "summary") { n.className = "recipient-note note-ok"; n.textContent = "Will see the chart and summary."; }
        else if (!missing) { n.className = "recipient-note note-ok"; n.textContent = "Has access to every source. Will see the rows too."; }
        else { n.className = "recipient-note note-warn"; n.textContent = `No access to ${missing}. Will see the chart and summary only.`; }
      });
    };
    modal.querySelectorAll('input[name="scope"]').forEach((r) => r.addEventListener("change", updateNotes));
    updateNotes();

    const close = () => { modal.hidden = true; modal.innerHTML = ""; document.getElementById("share").focus(); };
    modal.querySelector("#close").addEventListener("click", close);
    modal.querySelector("#cancel").addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); }, { once: true });
    document.addEventListener("keydown", function esc(e) { if (e.key === "Escape" && !modal.hidden) { close(); document.removeEventListener("keydown", esc); } });
    modal.querySelector("#confirm").addEventListener("click", () => {
      const scope = modal.querySelector('input[name="scope"]:checked').value;
      const to = [...modal.querySelectorAll('input[name="to"]:checked')].map((c) => D.people.find((p) => p.id === c.value));
      const exp = modal.querySelector("#expires").value.toLowerCase();
      const finish = () => doShare(scope, to, exp);
      if (scope === "data" && to.length) {
        modal.hidden = true;
        stepUp({
          heading: "Share query results from Controlled data",
          lines: [
            `Share with ${to.map((p) => p.name).join(" and ")}`,
            "Includes rows from Building energy meters (Controlled)",
            `People without access see the chart and summary only. Access ends ${exp}.`,
          ],
          returnFocus: document.getElementById("share"),
          onApproved: finish,
        });
        return;
      }
      close();
      finish();
    });
    modal.querySelector('input[name="scope"]').focus();
  }

  function doShare(scope, to, exp) {
      to.forEach((p) => {
        const rows = scope === "data" && D.plan.uses.every((u) => p.access.includes(u));
        log("share", D.currentUser.name, `Shared with ${p.name}`, `${rows ? "Chart, summary, and query results" : "Chart and summary only"}. Access ends ${exp}.`);
      });
      toast(to.length ? `Shared with ${to.map((p) => p.name.split(" ")[0]).join(" and ")}. Logged to chain of custody.` : "No one selected.");
  }

  function activity() {
    title.textContent = "Chain of custody";
    const icon = { person: "👤", agent: "✦", system: "⚙", share: "↗", verify: "🔒" };
    const match = (e) => state.filter === "all" || e.type === state.filter;
    const items = state.activity.filter(match).map((e) => `
      <li class="event event-${e.type}${e.fresh ? " new" : ""}">
        ${(e.type === "person" || e.type === "share" || e.type === "verify") && personByName(e.actor)
          ? (personByName(e.actor).photo
            ? `<span class="event-icon event-face" aria-hidden="true"><img src="${personByName(e.actor).photo}" alt=""></span>`
            : `<span class="event-icon event-initials" aria-hidden="true">${personByName(e.actor).initials}</span>`)
          : `<span class="event-icon" aria-hidden="true">${icon[e.type]}</span>`}
        <div><div class="event-action">${esc(e.action)}</div><div class="event-detail">${esc(e.actor)} · ${esc(e.detail)}</div></div>
        <div class="event-meta"><div>${esc(e.time)}</div><div class="mono">${e.id}</div><div class="verified">✓ Verified</div></div>
      </li>`).join("");
    state.activity.forEach((e) => (e.fresh = false));

    const f = (id, label) => `<button class="filter" data-filter="${id}" aria-pressed="${state.filter === id}">${label}</button>`;
    main.innerHTML = `
      <div class="page-head">
        <div>
          <h1>Chain of custody</h1>
          <p class="muted">Every question, plan, approval, query, and share, recorded and tamper-evident. Ready for after-action review.</p>
        </div>
        <button class="btn" id="export">Export for review (CSV)</button>
      </div>
      <div class="filters" role="group" aria-label="Filter events" style="margin-bottom: var(--space-4)">
        ${f("all", "All")}${f("person", "People")}${f("agent", "Agent")}${f("share", "Sharing")}${f("verify", "Verification")}${f("system", "System")}
      </div>
      <div class="card"><ul class="timeline">${items || `<li class="event"><span></span><div class="muted">No events match this filter.</div></li>`}</ul></div>`;

    main.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => { state.filter = b.dataset.filter; activity(); }));
    document.getElementById("export").addEventListener("click", () => {
      const csv = ["record_id,type,actor,action,detail,time"].concat(
        state.activity.map((e) => [e.id, e.type, e.actor, e.action, e.detail, e.time].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      ).join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = "chain-of-custody.csv";
      a.click();
      toast("Exported chain of custody.");
    });
  }

  // ---------- Global actions + routing ----------

  document.addEventListener("click", (e) => {
    const r = e.target.closest("[data-request]");
    if (!r) return;
    const d = ds(r.dataset.request);
    log("person", D.currentUser.name, "Requested access", `${d.name} (${d.sensitivity}). Sent to ${d.owner} for review.`);
    r.disabled = true;
    r.textContent = "Requested";
    toast(`Access request sent to ${d.owner}.`);
  });

  window.askOnSignedIn = (user, method) => {
    log("verify", user.name, "Signed in", `${method}. No password used.`);
  };

  const routes = { workspace, ask, result, activity };
  function render() {
    const route = (location.hash || "#workspace").slice(1);
    (routes[route] || workspace)();
    document.querySelectorAll("[data-route]").forEach((a) => { if (a.dataset.route === route) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", render);
  render();
})();
