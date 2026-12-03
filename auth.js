// Sign-in with VIA passwordless (ZTF), following VIA's public tutorial:
// https://github.com/viascience/ztf-tutorial/tree/master/tutorial-1-Passwordless
//
// Live mode: runs VIA's real passwordless flow through their demo Keycloak realm.
//   VIA's demo client ("localhost-app") only accepts localhost redirects, so live
//   mode runs when this prototype is served from http://localhost (see README).
// Demo mode: everywhere else (GitHub Pages, previews), the same screens with a
//   simulated device approval.

const ZTF = {
  url: "https://auth.solvewithvia.com/auth",
  realm: "ztf_demo",
  clientId: "localhost-app",
};

const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
const mode = isLocal ? "live" : "demo";
const store = {
  get() { try { return JSON.parse(sessionStorage.getItem("ask-session") || "null"); } catch { return null; } },
  set(v) { try { sessionStorage.setItem("ask-session", JSON.stringify(v)); } catch {} },
  clear() { try { sessionStorage.removeItem("ask-session"); } catch {} },
};

const $ = (id) => document.getElementById(id);
const els = {
  body: document.body,
  btn: $("login-btn"),
  status: $("login-status"),
  steps: $("login-steps"),
  modeNote: $("login-mode"),
  error: $("login-error"),
  who: $("signed-in-as"),
  signout: $("signout-btn"),
};

let keycloak = null;

function show(signedIn) {
  els.body.classList.toggle("signed-out", !signedIn);
  els.body.classList.toggle("signed-in", signedIn);
  if (!signedIn) setTimeout(() => els.btn && els.btn.focus(), 0);
}

function enterApp(user, method, isNew) {
  store.set({ user, method });
  els.who.textContent = `Signed in as ${user.name}`;
  show(true);
  if (isNew && window.askOnSignedIn) window.askOnSignedIn(user, method);
  if (!location.hash || location.hash === "#login") location.hash = "#workspace";
}

function setError(msg) {
  els.error.hidden = !msg;
  els.error.textContent = msg || "";
}

// ---------- Second factor (simulated): confirm on VIA Wallet with number matching ----------
function secondFactor(user, method) {
  show(false);
  setError("");
  els.btn.hidden = true;
  els.steps.hidden = true;
  const code = String(10 + Math.floor(Math.random() * 90));
  const decoys = [code, String(10 + Math.floor(Math.random() * 90)), String(10 + Math.floor(Math.random() * 90))].sort(() => Math.random() - 0.5);
  els.status.innerHTML = `
    <div class="factor-step">Step 2 of 2 · Two-factor verification</div>
    <div class="factor-card">
      <div class="factor-title">Confirm it's you on your VIA Wallet</div>
      <p class="muted">We sent a sign-in request to <strong>${user.name.split(" ")[0]}'s phone</strong>. Tap the number below in the VIA Wallet app.</p>
      <div class="factor-code" aria-label="Number to tap: ${code}">${code}</div>
      <div class="factor-phone" aria-hidden="true">
        <div class="factor-phone-label">On your phone</div>
        <div class="factor-choices">${decoys.map((n) => `<span class="${n === code ? "match" : ""}">${n}</span>`).join("")}</div>
      </div>
      <div class="device-row waiting"><span class="spinner" aria-hidden="true"></span><span>Waiting for your confirmation…</span></div>
    </div>
    <button class="btn btn-primary login-wide" id="mfa-approve" type="button">Simulate tapping ${code} on device</button>
    <button class="btn btn-ghost" id="mfa-cancel" type="button">Cancel sign-in</button>`;
  document.getElementById("mfa-approve").focus();
  document.getElementById("mfa-approve").addEventListener("click", () => {
    resetCard();
    enterApp(user, `${method} + VIA Wallet confirmation (2FA)`, true);
  });
  document.getElementById("mfa-cancel").addEventListener("click", () => {
    resetCard();
    store.clear();
    if (mode === "live" && keycloak) keycloak.logout({ redirectUri: location.origin + "/" });
  });
}

function resetCard() {
  els.status.innerHTML = "";
  els.btn.hidden = false;
  els.btn.disabled = false;
  els.steps.hidden = false;
}

// ---------- Live mode (VIA ZTF via Keycloak) ----------
async function initLive() {
  els.modeNote.innerHTML = `<span class="label sens-public">Live</span> Connected to VIA's ZTF demo sign-in.`;
  els.btn.disabled = true;
  els.status.innerHTML = `<span class="spinner" aria-hidden="true"></span> Checking your sign-in…`;
  try {
    const { default: Keycloak } = await import("https://cdn.jsdelivr.net/npm/keycloak-js@25.0.6/+esm");
    keycloak = new Keycloak(ZTF);
    const authenticated = await keycloak.init({
      redirectUri: location.origin + "/",
      checkLoginIframe: false,
      responseMode: "query",
      pkceMethod: "S256",
      scope: "openid profile email",
      flow: "standard",
      useNonce: true,
    });
    els.btn.disabled = false;
    els.status.textContent = "";
    if (authenticated) {
      const t = keycloak.tokenParsed || {};
      const user = { name: t.name || t.preferred_username || "VIA user", username: t.preferred_username || "", email: t.email || "" };
      if (store.get()) enterApp(user, "VIA passwordless (ZTF)", false);
      else secondFactor(user, "VIA passwordless (ZTF)");
      // Keep the token fresh, as in VIA's tutorial
      setInterval(() => keycloak.updateToken(70).catch(() => keycloak.login()), 60000);
    } else {
      store.clear();
      show(false);
    }
  } catch (err) {
    console.error("ZTF sign-in could not start", err);
    els.btn.disabled = false;
    els.status.textContent = "";
    keycloak = null;
    els.modeNote.innerHTML = `<span class="label sens-controlled">Live</span> Couldn't reach VIA's ZTF demo sign-in.`;
    setError("VIA's sign-in service couldn't be reached. Check your connection and try again.");
    show(false);
  }
}

function loginLive() {
  setError("");
  if (!keycloak) { initLive(); return; }
  els.btn.disabled = true;
  els.status.innerHTML = `<span class="spinner" aria-hidden="true"></span> Opening VIA's secure sign-in…`;
  keycloak.login({ redirectUri: location.origin + "/" }).catch(() => {
    els.btn.disabled = false;
    els.status.textContent = "";
    setError("Couldn't open VIA's sign-in. Try again.");
  });
}

// ---------- Demo mode (simulated approval) ----------
function initDemo() {
  els.modeNote.innerHTML = `<span class="label sens-internal">Demo</span> Approval is simulated here. Live VIA sign-in runs when this prototype is served from localhost.`;
  const s = store.get();
  if (s) enterApp(s.user, s.method, false); else show(false);
}

function loginDemo() {
  setError("");
  els.btn.hidden = true;
  els.status.innerHTML = `
    <div class="factor-step">Step 1 of 2 · Passwordless credential</div>
    <div class="device-row waiting"><span class="spinner" aria-hidden="true"></span>
      <span><strong>Checking your VIA passwordless credential</strong><br><span class="muted">No password needed</span></span></div>`;
  setTimeout(() => secondFactor({ name: "Michael Olivier", username: "michael.olivier", email: "" }, "VIA passwordless (ZTF), simulated"), 1400);
}
// ---------- Wire up ----------
els.btn.addEventListener("click", () => (mode === "live" ? loginLive() : loginDemo()));
els.signout.addEventListener("click", () => {
  store.clear();
  if (mode === "live" && keycloak) {
    keycloak.logout({ redirectUri: location.origin + "/" });
  } else {
    show(false);
    history.replaceState(null, "", location.pathname);
  }
});

if (mode === "live") initLive(); else initDemo();
