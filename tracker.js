/* =====================================================================
   The English Framework — Access Tracker
   Da includere in OGNI pagina con:
   <script src="https://cristinavallini64-maker.github.io/grammar-tutor/tracker.js"></script>
   (metti tracker.js nel repo grammar-tutor, oppure cambia il percorso)
   ===================================================================== */
(function () {
  "use strict";

  /* =====================================================================
     INTERRUTTORE GENERALE
     ---------------------------------------------------------------------
     false = tracking SPENTO: nessun login, nessuna registrazione.
             Le pagine funzionano normalmente, come se questo file non ci fosse.
     true  = tracking ACCESO.

     Serviva per i recuperi estivi: verificare chi aveva davvero lavorato
     sulla piattaforma. Fuori da quel periodo raccoglierebbe dati inutilizzati
     e costringerebbe a un login in piu' a ogni apertura (PC condivisi).

     Per riaccenderlo la prossima estate: mettere true e ricaricare su GitHub.
     Basta questo file: le pagine non vanno toccate.
     I dati gia' registrati nel database restano dove sono.
     ===================================================================== */
  var ATTIVO = true;    // riacceso l'11 dicembre 2026 su tutto il sito (spento il 16 ottobre 2026)

  /* ACCENSIONE PER SINGOLA PAGINA (24 nov 2026)
     Con l'interruttore generale spento, il tracking si accende solo nelle pagine
     che prima di includere questo file contengono:
       <script>window.EF_TRACKER_ON=true;</script>
     Ora: recupero-u1 di prima (grammar-tutor) e di terza (structure). */
  if (window.EF_TRACKER_ON === true) ATTIVO = true;

  if (!ATTIVO) {
    // API finta: le pagine che chiamano EFTrack.event(...) non danno errore.
    window.EFTrack = { event: function () {} };
    return;
  }

  /* =====================================================================
     MODALITA' DOCENTE
     Sui dispositivi della docente: un solo login, poi mai piu' richiesto
     e nessuna registrazione (la dashboard resta pulita).
     Si attiva dopo il login con l'account della docente, rispondendo "Si'"
     alla domanda "Ricordare questo dispositivo?". MAI sui PC del laboratorio.
     Per annullare: pulsante "esci" in basso a sinistra.
     L'email non e' scritta in chiaro: qui c'e' solo la sua impronta SHA-256.
     ===================================================================== */
  var DOCENTE_HASH = "e2afcff81f655c84b69168c780300eed342312ce2db6bb1064f519146f901428";
  var DKEY = "ef_docente_v1";
  function isDocente() { try { return localStorage.getItem(DKEY) === "1"; } catch (e) { return false; } }

  if (isDocente()) {
    window.EFTrack = { event: function () {} };
    var addBadge = function () {
      var b = document.createElement("button");
      b.textContent = "👩‍🏫 docente · esci";
      b.title = "Modalita' docente: nessun login e nessuna registrazione su questo dispositivo. Clicca per uscire.";
      b.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;font:12px sans-serif;" +
        "padding:4px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.3);" +
        "background:rgba(0,0,0,.55);color:#fff;opacity:.6;cursor:pointer;";
      b.onclick = function () {
        if (!confirm("Uscire dalla modalità docente su questo dispositivo?")) return;
        try { localStorage.removeItem(DKEY); } catch (e) {}
        location.reload();
      };
      document.body.appendChild(b);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addBadge);
    else addBadge();
    return;
  }

  function sha256hex(str) {
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.resolve("");
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    }).catch(function () { return ""; });
  }

  function askRemember() {
    var ov = document.createElement("div");
    ov.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(13,13,13,.94);display:flex;" +
      "flex-direction:column;align-items:center;justify-content:center;gap:16px;" +
      "font-family:sans-serif;color:#fff;text-align:center;padding:20px;";
    ov.innerHTML =
      '<div style="font-size:1.25rem;font-weight:800;">Ricordare questo dispositivo?</div>' +
      '<div style="opacity:.8;max-width:380px;">Su questo dispositivo non ti verr&agrave; pi&ugrave; chiesto l\'accesso e la tua attivit&agrave; non verr&agrave; registrata.<br><b>Non farlo sui PC del laboratorio.</b></div>' +
      '<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;">' +
      '<button id="ef-doc-yes" style="font-size:1rem;padding:10px 18px;border-radius:8px;border:0;background:#1a73e8;color:#fff;cursor:pointer;">S&igrave;, &egrave; il mio dispositivo</button>' +
      '<button id="ef-doc-no" style="font-size:1rem;padding:10px 18px;border-radius:8px;border:1px solid #888;background:transparent;color:#fff;cursor:pointer;">No</button></div>';
    document.body.appendChild(ov);
    document.getElementById("ef-doc-yes").onclick = function () {
      try { localStorage.setItem(DKEY, "1"); } catch (e) {}
      location.reload();
    };
    document.getElementById("ef-doc-no").onclick = function () { ov.remove(); };
  }

  /* ===== CONFIG — COMPILA QUESTI 3 VALORI ===== */
  var CONFIG = {
    SCHOOL_DOMAIN:    "iisprimolevi.org",
    GOOGLE_CLIENT_ID: "634797265478-onbutlhkvgga133qf1n6imb8a1difce0.apps.googleusercontent.com",
    WORKER_URL:       "https://tracker.cristinavallini64.workers.dev",
    PROGRESS_URL:     "https://progressi.cristinavallini64.workers.dev"
  };
  /* ============================================ */

  // Strada B: nessuna memoria del login. L'account si sceglie a ogni apertura.
  var email = null;

  function pageName() {
    if (window.EF_PAGE_NAME) return String(window.EF_PAGE_NAME);  // nome leggibile (es. due recupero-u1 in repo diversi)
    return (location.pathname.split("/").pop() || location.pathname);
  }

  /* =====================================================================
     SALVATAGGIO DEI PROGRESSI SUL SERVER (21 dic 2026)
     Le pagine salvano i progressi nel browser (localStorage). Qui si tiene
     traccia delle chiavi che la pagina usa; dopo il login le si manda al Worker
     "progressi", legate all'account della scuola. Se lo studente apre la pagina
     su un altro dispositivo, dopo il login ritrova i suoi progressi.
     L'email la verifica il Worker con Google: qui non si salva da nessuna parte.
     ===================================================================== */
  var SYNC = (function () {
    var LS; try { LS = window.localStorage; } catch (e) { return { login: function () {}, ready: false }; }
    var pageId = location.hostname + location.pathname.replace(/\/index\.html$/, "/");
    var TSKEY = "ef_sync_ts:" + pageId;
    var used = {}, removed = {}, acted = false, sid = null, timer = null, busy = false;
    var oGet = Storage.prototype.getItem, oSet = Storage.prototype.setItem, oRem = Storage.prototype.removeItem;
    function mine(k) { return typeof k === "string" && k.indexOf("ef_") !== 0; }
    function localTs() { return +(oGet.call(LS, TSKEY) || 0); }
    function changed() {
      if (!acted) return;                         // scritture automatiche al caricamento: non sono progressi
      oSet.call(LS, TSKEY, String(Date.now()));
      if (sid) { clearTimeout(timer); timer = setTimeout(upload, 2500); }
    }
    Storage.prototype.getItem = function (k) { if (this === LS && mine(k)) used[k] = 1; return oGet.apply(this, arguments); };
    Storage.prototype.setItem = function (k, v) {
      var r = oSet.apply(this, arguments);
      if (this === LS && mine(k)) { used[k] = 1; delete removed[k]; changed(); }
      return r;
    };
    Storage.prototype.removeItem = function (k) {
      var r = oRem.apply(this, arguments);
      if (this === LS && mine(k)) { used[k] = 1; removed[k] = 1; changed(); }
      return r;
    };
    function act(e) { var t = e.target; if (t && t.closest && t.closest("#ef-login-overlay")) return; acted = true; }
    ["keydown", "input", "click", "change"].forEach(function (ev) { document.addEventListener(ev, act, true); });

    function call(path, body) {
      return fetch(CONFIG.PROGRESS_URL + path, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: JSON.stringify(body), keepalive: true
      }).then(function (r) { return r.json(); });
    }
    function upload() {
      if (!sid || busy) return;
      var data = {}, n = 0;
      Object.keys(used).forEach(function (k) { var v = oGet.call(LS, k); if (v !== null || removed[k]) { data[k] = v; n++; } });
      if (!n) return;
      busy = true;
      call("/set", { sid: sid, page: pageId, ts: localTs() || Date.now(), data: data })
        .catch(function () {}).then(function () { busy = false; });
    }
    window.addEventListener("pagehide", upload);
    document.addEventListener("visibilitychange", function () { if (document.hidden) upload(); });

    function login(credential) {
      return call("/get", { credential: credential, page: pageId }).then(function (d) {
        if (!d || !d.ok) return;
        sid = d.sid;
        var data = d.data || {}, keys = Object.keys(data);
        if (keys.length && d.ts > localTs()) {
          // sul server ci sono progressi piu' recenti: si copiano nel browser e si ricarica la pagina
          keys.forEach(function (k) { if (data[k] === null) oRem.call(LS, k); else oSet.call(LS, k, data[k]); });
          oSet.call(LS, TSKEY, String(d.ts));
          try { sessionStorage.setItem("ef_resume_cred", credential); } catch (e) {}
          location.reload();
          return "reload";
        }
        if (localTs() > (d.ts || 0)) upload();
      }).catch(function () {});
    }
    return { login: login, ready: true };
  })();

  /* Punteggi che non sono partiti (rete assente, login non ancora fatto):
     restano in coda e vengono rimandati appena possibile.
     La coda salvata nel browser vale solo per lo STESSO studente (stessa email). */
  var QKEY = "ef_pending_v1";
  var early = [];                       // eventi nati prima del login (solo in questa pagina)
  function loadQ() { try { return JSON.parse(localStorage.getItem(QKEY) || "[]"); } catch (e) { return []; } }
  function saveQ(q) { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-200))); } catch (e) {} }

  function send(payload, isBeacon) {
    var body = JSON.stringify(payload);
    // text/plain = richiesta "semplice": nessun controllo preliminare CORS, funziona anche su tablet
    if (isBeacon && navigator.sendBeacon) {
      try { if (navigator.sendBeacon(CONFIG.WORKER_URL + "/log", new Blob([body], { type: "text/plain;charset=UTF-8" }))) return; } catch (e) {}
    }
    try {
      fetch(CONFIG.WORKER_URL + "/log", {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        body: body,
        keepalive: true
      }).then(function (r) { return r.json(); })
        .then(function (d) { if (!d || !d.ok) throw 0; })
        .catch(function () { if (!isBeacon) { var q = loadQ(); q.push(payload); saveQ(q); } });
    } catch (e) { if (!isBeacon) { var q = loadQ(); q.push(payload); saveQ(q); } }
  }

  function retryQ() {
    if (!email) return;
    var q = loadQ(), keep = [], mine = [];
    q.forEach(function (p) { (p.email === email ? mine : keep).push(p); });
    saveQ(keep);
    mine.forEach(function (p) { send(p, false); });
  }

  function post(type, num) {
    var payload = {
      email: email,
      type:  type,
      page:  pageName(),
      title: document.title,
      num:   (typeof num === "number" ? num : null)
    };
    var bg = (type === "time" || type === "activity" || type === "uscite" || type === "fuori");
    if (!email) { if (!bg) early.push(payload); return; }
    send(payload, bg);
  }

  setInterval(retryQ, 60000);
  window.addEventListener("online", retryQ);

  /* ---- tempo attivo + interazioni + uscite dalla pagina ----
     "Uscita" = lo studente lascia la pagina degli esercizi per un'altra scheda,
     un'altra finestra o un'altra app (es. per cercare le risposte), e poi torna.
     Si registra quante volte esce e per quanti secondi resta fuori.
     Il tempo attivo conta solo quando lo studente e' sulla pagina. */
  var activeSeconds = 0, clicks = 0, lastTick = Date.now();
  var out = document.hidden || (document.hasFocus && !document.hasFocus());
  var outSince = out ? Date.now() : 0, leaves = 0, awaySeconds = 0;

  setInterval(function () {
    var now = Date.now();
    if (!out) activeSeconds += Math.round((now - lastTick) / 1000);
    lastTick = now;
  }, 1000);

  // Un'assenza piu' lunga di PAUSA non e' un'"uscita" (es. pagina lasciata aperta in background,
  // ricreazione, tablet in standby): non si conta, altrimenti risulterebbero ore "fuori".
  var PAUSA = 10 * 60;   // secondi
  function goOut() {
    if (out) return;
    out = true; outSince = Date.now(); lastTick = Date.now();
  }
  function comeBack() {
    if (!out) return;
    out = false; lastTick = Date.now();
    if (email && outSince) {
      var sec = Math.round((Date.now() - outSince) / 1000);
      if (sec >= 2 && sec <= PAUSA) { leaves++; awaySeconds += sec; }
    }
    outSince = 0;
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { goOut(); flush(); } else comeBack();
  });
  window.addEventListener("blur", goOut);
  window.addEventListener("focus", comeBack);

  document.addEventListener("click", function (e) {
    comeBack();
    if (e.target && (e.target.closest("button") || e.target.closest("a") || e.target.closest("[onclick]"))) {
      clicks++;
    }
  }, true);

  function flush() {
    if (activeSeconds > 0) { post("time", activeSeconds); activeSeconds = 0; }
    if (clicks > 0)        { post("activity", clicks);    clicks = 0; }
    if (leaves > 0)        { post("uscite", leaves);      leaves = 0; }
    if (awaySeconds > 0)   { post("fuori", awaySeconds);  awaySeconds = 0; }
  }

  // invio periodico: il tempo arriva anche se il PC viene spento senza chiudere la pagina
  setInterval(function () { if (email) flush(); }, 60000);
  window.addEventListener("pagehide", flush);
  window.addEventListener("beforeunload", flush);

  /* ---- API per eventi futuri (es. punteggi esercizi) ---- */
  window.EFTrack = { event: function (name, num) { post(String(name), num); } };

  /* ---- avvio sessione ---- */
  function startSession() { post("open"); }

  /* ---- login con Google ---- */
  function showLogin() {
    var rc = null;
    try { rc = sessionStorage.getItem("ef_resume_cred"); sessionStorage.removeItem("ef_resume_cred"); } catch (e) {}
    if (rc) { onCredential({ credential: rc, resumed: true }); return; }
    var ov = document.createElement("div");
    ov.id = "ef-login-overlay";
    ov.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(13,13,13,.94);display:flex;" +
      "flex-direction:column;align-items:center;justify-content:center;gap:18px;" +
      "font-family:sans-serif;color:#fff;text-align:center;padding:20px;";
    ov.innerHTML =
      '<div style="font-size:1.3rem;font-weight:800;">Accedi con l\'account della scuola</div>' +
      '<div style="opacity:.75;max-width:340px;">Usa la tua email <b>@' + CONFIG.SCHOOL_DOMAIN + '</b> per continuare.</div>' +
      '<div id="ef-gbtn"></div>' +
      '<div id="ef-login-err" style="color:#ff6b6b;font-size:.9rem;min-height:1.2em;"></div>';
    document.body.appendChild(ov);

    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true; s.defer = true;
    s.onload = function () {
      /* global google */
      google.accounts.id.initialize({
        client_id:   CONFIG.GOOGLE_CLIENT_ID,
        callback:    onCredential,
        auto_select: false,
        hd:          CONFIG.SCHOOL_DOMAIN
      });
      try { google.accounts.id.disableAutoSelect(); } catch (e) {}
      google.accounts.id.renderButton(
        document.getElementById("ef-gbtn"),
        { theme: "filled_blue", size: "large", text: "signin_with" }
      );
      google.accounts.id.prompt();
    };
    s.onerror = function () { senzaPulsante(); };
    document.head.appendChild(s);
    // Se dopo 8 secondi il pulsante Google non c'e' (finestra in incognito, cookie bloccati,
    // rete della scuola), si spiega allo studente cosa fare. Niente accesso senza login (scelta della docente).
    setTimeout(function () {
      var b = document.getElementById("ef-gbtn");
      if (document.getElementById("ef-login-overlay") && b && !b.querySelector("iframe")) senzaPulsante();
    }, 8000);
  }

  function senzaPulsante() {
    var err = document.getElementById("ef-login-err");
    if (!err || err.getAttribute("data-msg")) return;
    err.setAttribute("data-msg", "1");
    err.innerHTML = "Il pulsante di accesso non si &egrave; caricato.<br>Non usare la finestra in incognito e ricarica la pagina.";
  }

  function onCredential(resp) {
    fetch(CONFIG.WORKER_URL + "/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential: resp.credential })
    })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok && d.email) {
          email = d.email;
          var ov = document.getElementById("ef-login-overlay");
          if (ov) ov.remove();
          startSession();
          leaves = 0; awaySeconds = 0; out = false; outSince = 0; lastTick = Date.now();   // il tempo del login non conta come uscita
          early.forEach(function (p) { p.email = email; send(p, false); }); early = [];
          retryQ();
          if (!resp.resumed) sha256hex(String(email).trim().toLowerCase()).then(function (h) { if (h === DOCENTE_HASH) askRemember(); });
          SYNC.login(resp.credential);
        } else {
          var err = document.getElementById("ef-login-err");
          if (err) err.textContent = (d && d.error) || "Accesso non consentito.";
        }
      })
      .catch(function () {
        var err = document.getElementById("ef-login-err");
        if (err) err.textContent = "Errore di rete. Riprova.";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", showLogin);
  } else {
    showLogin();
  }
})();
