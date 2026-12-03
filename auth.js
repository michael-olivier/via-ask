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
      const isNew = !store.get();
      enterApp(user, "VIA passwordless (ZTF)", isNew);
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
    <div class="device-row waiting"><span class="spinner" aria-hidden="true"></span>
      <span><strong>Approve the sign-in on Michael's phone</strong><br><span class="muted">Waiting for your VIA credential…</span></span></div>
    <button class="btn btn-primary login-wide" id="demo-approve" type="button">Simulate approval on device</button>
    <button class="btn btn-ghost" id="demo-cancel" type="button">Cancel</button>`;
  $("demo-approve").focus();
  $("demo-approve").addEventListener("click", () => {
    els.status.innerHTML = "";
    els.btn.hidden = false;
    enterApp({ name: "Michael Olivier", username: "michael.olivier", email: "" }, "VIA passwordless (ZTF), simulated", true);
  });
  $("demo-cancel").addEventListener("click", () => { els.status.innerHTML = ""; els.btn.hidden = false; els.btn.focus(); });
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
