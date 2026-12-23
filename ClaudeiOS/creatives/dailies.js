/* ============================================================
   DAILIES — shared runtime for the daily film games.
   Classic script (NOT a module) so it works over file:// and a
   server. Exposes one global: window.Dailies.

     Dailies.mubi     live MUBI public API client (no auth) — Director's Cut
     Dailies.daily    deterministic puzzle-of-the-day picker (seeded PRNG)
     Dailies.store    per-game localStorage + stats/streak
     Dailies.cat      catalogue helpers over films.js (search, poster, save)
     Dailies.theme    light/dark, persisted
     Dailies.mountTopbar / dayHeader / share / toast / dialogs / motion
   ============================================================ */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- MUBI public API (read-only, unauthenticated) ---------- */
  const mubi = {
    base: "https://api.mubi.com/v4",
    headers: { CLIENT: "web", "CLIENT-COUNTRY": "GB", "Accept-Language": "en" },
    async _get(path, signal) {
      const r = await fetch(this.base + path, { headers: this.headers, signal });
      if (!r.ok) throw new Error("MUBI " + r.status);
      return r.json();
    },
    searchFilms(q, per = 8, signal) { return this._get(`/search/films?query=${encodeURIComponent(q)}&per_page=${per}`, signal); },
    film(id, signal) { return this._get(`/films/${id}`, signal); },
    async person(name, signal) {
      const d = await this._get(`/search/cast_members?query=${encodeURIComponent(name)}`, signal);
      return (d.cast_members || [])[0] || null;
    },
    notableFilms(personId, signal) { return this._get(`/cast_members/${personId}/notable_films`, signal); },
  };

  /* ---------- deterministic daily selection (seeded, rolls at local midnight) ---------- */
  const DAY_MS = 864e5, EPOCH = 20622;
  function epochDay(date = new Date()) { const d = new Date(date); d.setHours(0, 0, 0, 0); return Math.floor(d.getTime() / DAY_MS); }
  function dayKey(date = new Date()) { const d = new Date(date); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(arr, rand) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
  /* archive: ?no=N plays round N (a past day). One override shifts the active
     epoch-day, so puzzle pick + storage key + header all follow — no per-game code. */
  let OVERRIDE_ED = null;
  try { const p = new URLSearchParams(location.search).get("no"); if (p != null) { const n = parseInt(p, 10); if (Number.isFinite(n) && n >= 1) OVERRIDE_ED = n + EPOCH; } } catch {}
  function activeED(date) { return date !== undefined ? epochDay(date) : (OVERRIDE_ED != null ? OVERRIDE_ED : epochDay()); }
  function activeDate() { if (OVERRIDE_ED == null) return new Date(); const d = new Date(); d.setDate(d.getDate() - (epochDay() - OVERRIDE_ED)); return d; }
  const daily = {
    epochDay, rng, shuffle,
    isArchive() { return OVERRIDE_ED != null; },
    liveNo() { return epochDay() - EPOCH; },
    date() { return activeDate(); },
    dayKey(date) { return dayKey(date !== undefined ? date : activeDate()); },
    no(date) { return activeED(date) - EPOCH; },
    index(len, salt = 0, date) { return Math.floor(rng(activeED(date) * 2654435761 + salt)() * len); },
    random(salt = 0, date) { return rng(activeED(date) * 2654435761 + salt); },
  };

  /* ---------- per-game storage + stats/streak ---------- */
  function store(ns) {
    const KEY = `dailies:${ns}:v1`;
    const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
    const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
    const blank = () => ({ played: 0, wins: 0, streak: 0, best: 0, totalPts: 0, lastDay: null });
    return {
      load, save,
      get(k, fb) { const v = load()[k]; return v === undefined ? fb : v; },
      set(k, v) { const s = load(); s[k] = v; save(s); },
      stats() { return load().stats || blank(); },
      record(won, pts) {
        if (OVERRIDE_ED != null) return load().stats || blank();   // archive replays don't touch streak/stats
        const s = load(), st = s.stats || blank();
        st.played += 1;
        if (won) { st.wins += 1; st.totalPts += pts; }
        const y = dayKey(new Date(Date.now() - DAY_MS)), t = dayKey();
        if (won) st.streak = (st.lastDay === y || st.lastDay === t) ? st.streak + 1 : 1; else st.streak = 0;
        st.lastDay = t; st.best = Math.max(st.best, st.streak); s.stats = st; save(s);
        return st;
      },
    };
  }

  /* ---------- catalogue helpers over films.js (local data spine) ---------- */
  const cat = {
    get all() { return (typeof CATALOGUE !== "undefined") ? CATALOGUE : {}; },
    rec(slug) { return this.all[slug] || null; },
    poster(slug) { return `stills/${slug}.jpg`; },
    titles() { return Object.keys(this.all).map((s) => ({ slug: s, title: this.all[s].title, meta: this.all[s].meta || "" })); },
    search(q) {
      q = (q || "").trim().toLowerCase(); if (!q) return [];
      const scored = [];
      for (const it of this.titles()) {
        const i = it.title.toLowerCase().indexOf(q), j = (it.meta || "").toLowerCase().indexOf(q);
        if (i >= 0 || j >= 0) scored.push({ it, s: i === 0 ? 0 : (i > 0 ? 1 : 2) });
      }
      scored.sort((a, b) => a.s - b.s || a.it.title.localeCompare(b.it.title));
      return scored.slice(0, 6).map((x) => x.it);
    },
    inWatchlist(slug) { return (typeof inWatchlist === "function") && inWatchlist(slug); },
    addToWatchlist(slug, from) { return (typeof addToWatchlist === "function") ? addToWatchlist(slug, from) : false; },
  };

  /* ---------- theme (light = paper, default) ---------- */
  const theme = {
    KEY: "dailies-theme",
    get() { if (document.documentElement.classList.contains("in-app")) return "light"; try { return localStorage.getItem(this.KEY) || "dark"; } catch { return "dark"; } },
    set(v) { document.documentElement.dataset.theme = v; try { localStorage.setItem(this.KEY, v); } catch {} },
    toggle() { this.set(this.get() === "dark" ? "light" : "dark"); },
    init() { document.documentElement.dataset.theme = this.get(); },
  };

  /* ---------- shared top bar (injected so games stay DRY) ---------- */
  const ICON = {
    streak: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 3-1 4-2 6-1 2 0 4 2 4 1.5 0 2-1 2-2 2 1 3 3 3 5a5 5 0 1 1-10 0c0-3 2-5 3-7 1-2 2-4 2-6z"/></svg>',
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 19V11M12 19V5M19 19v-5"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7"/><circle cx="12" cy="16.5" r=".6" fill="currentColor"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  };
  function ensureArchive() {
    if ($("#archiveDialog")) return;
    const live = daily.liveNo(), cur = daily.no(), start = Math.max(1, live - 6), next = cur + 1;
    let rows = "";
    for (let n = live; n >= start; n--) {
      const d = new Date(); d.setDate(d.getDate() - (live - n));
      const when = n === live ? "Today" : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
      const href = n === live ? location.pathname : location.pathname + "?no=" + n;
      rows += `<a class="arch-row${n === cur ? " is-active" : ""}" href="${href}"><span class="arch-no">No. ${String(n).padStart(2, "0")}</span><span class="arch-when">${when}</span></a>`;
    }
    const dlg = document.createElement("dialog");
    dlg.id = "archiveDialog";
    dlg.innerHTML = `<div class="sheet"><button class="dialog-close" data-close aria-label="Close">✕</button><h2>Rounds</h2><p class="lede">Demo — play more than one round. Jump to the next, or pick an earlier one.</p><a class="btn btn-primary btn-block" href="${location.pathname}?no=${next}">Next round →</a><div class="arch-since">Earlier</div><div class="arch-list">${rows}</div></div>`;
    document.body.appendChild(dlg);
    wireDialogs(dlg);
  }
  /* persistent desktop game-nav — hidden until ≥1024px + data-layout="wide" (see dailies.css) */
  const NAV = [
    ["frame.html", "Frame"], ["connections.html", "Connect"], ["directors-cut.html", "Director’s"],
    ["closing.html", "Close Up"], ["oneline.html", "One Line"], ["soundtrack.html", "Score"], ["bridge.html", "Bridge"],
    ["vintage.html", "Vintage"], ["topbilling.html", "Billing"], ["regular.html", "Regular"], ["emoji.html", "Emoji"],
  ];
  function gamesNav() {
    const cur = location.pathname.split("/").pop() || "";
    return `<nav class="games-nav" aria-label="Games">` +
      NAV.map(([h, l]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ""}>${l}</a>`).join("") +
      `</nav>`;
  }
  function mountTopbar(opts = {}) {
    const host = $("#topbar") || (() => { const h = document.createElement("header"); document.querySelector(".app")?.prepend(h); return h; })();
    host.className = "topbar";
    const home = opts.home === false ? `<span class="topnav"></span>` :
      `<span class="topnav"><a class="icon-btn back-link" href="index.html" aria-label="Back to all games">${ICON.back}</a><a class="wordmark" href="index.html"><span class="ckmark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>Dailies</a></span>`;
    host.innerHTML =
      home +
      gamesNav() +
      `<div class="topactions">
         <span class="streak" id="streakChip" data-active="false" title="Daily streak">${ICON.streak}<span id="streakCount">0</span></span>
         ${opts.stats === false ? "" : `<button class="icon-btn" id="statsBtn" aria-label="Statistics">${ICON.stats}</button>`}
         ${opts.archive === false ? "" : `<button class="icon-btn${daily.isArchive() ? " is-on" : ""}" id="archiveBtn" aria-label="Rounds">${ICON.archive}</button>`}
         ${opts.help === false ? "" : `<button class="icon-btn" id="helpBtn" aria-label="How to play">${ICON.help}</button>`}
         <button class="icon-btn" id="themeBtn" aria-label="Toggle theme"></button>
       </div>`;
    const tb = $("#themeBtn"); const paintTheme = () => { tb.innerHTML = theme.get() === "dark" ? ICON.sun : ICON.moon; };
    paintTheme(); tb.addEventListener("click", () => { theme.toggle(); paintTheme(); });
    $("#helpBtn")?.addEventListener("click", () => $("#helpDialog")?.showModal());
    $("#statsBtn")?.addEventListener("click", () => { renderStats(opts.statsNs); $("#statsDialog")?.showModal(); });
    $("#archiveBtn")?.addEventListener("click", () => { ensureArchive(); $("#archiveDialog")?.showModal(); });
    wireDialogs();
    renderStreak(opts.statsNs);
    return host;
  }
  function renderStreak(ns) {
    if (!ns) return; const st = store(ns).stats();
    const c = $("#streakCount"), chip = $("#streakChip");
    if (c) c.textContent = st.streak; if (chip) chip.dataset.active = st.streak > 0 ? "true" : "false";
  }
  function renderStats(ns) {
    if (!ns) return; const st = store(ns).stats();
    const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
    set("#stPlayed", st.played);
    set("#stWinRate", st.played ? Math.round((st.wins / st.played) * 100) + "%" : "0%");
    set("#stStreak", st.streak);
    set("#stAvg", st.wins ? Math.round(st.totalPts / st.wins) : "—");
    const lede = $("#statsLede"); if (lede) lede.textContent = st.played ? `Best streak: ${st.best} ${st.best === 1 ? "day" : "days"}.` : "Play today to start your streak.";
  }

  /* ---------- day header helper ---------- */
  function dayHeader(sel, { kicker, title, no }) {
    const el = typeof sel === "string" ? $(sel) : sel; if (!el) return;
    const d = daily.date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    el.innerHTML = `<div class="kicker">${kicker || "Daily"}</div><h1>${title}</h1><div class="meta">No. ${no ?? daily.no()} · ${d}</div>`;
  }

  /* ---------- share / toast / dialogs / number ---------- */
  async function share(text) {
    // Inside the MUBI app (framed) the phone's share sheet opens blank, so there the result is copied instead
    const inApp = document.documentElement.classList.contains("in-app");
    if (!inApp) { try { if (navigator.share) { await navigator.share({ text }); return "shared"; } } catch { return "cancelled"; } }
    try { await navigator.clipboard.writeText(text); return "copied"; } catch {}
    try { const t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0;top:0"; document.body.appendChild(t); t.select(); const ok = document.execCommand("copy"); t.remove(); return ok ? "copied" : "failed"; } catch { return "failed"; }
  }
  function makeToast(elOrSel) {
    const el = typeof elOrSel === "string" ? $(elOrSel) : elOrSel; let t;
    return (msg, ms = 1800) => { if (!el) return; el.textContent = msg; el.classList.add("show"); clearTimeout(t); t = setTimeout(() => el.classList.remove("show"), ms); };
  }
  function wireDialogs(root = document) {
    $$("[data-close]", root).forEach((b) => b.addEventListener("click", (e) => e.target.closest("dialog")?.close()));
    $$("dialog", root).forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));
  }
  function animateNumber(el, to, ms = 350) {
    const from = parseInt(el.textContent, 10);
    if (!Number.isFinite(from) || from === to || reducedMotion()) { el.textContent = to; return; }
    const start = performance.now();
    (function tick(t) { const p = Math.min(1, (t - start) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(tick); })(start);
  }
  const mmss = (s) => { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  /* flat share grid (replaces glossy emoji on-screen — emoji stays in copied text) */
  function tileRow(cells) { return `<div class="srow">${cells.map((c) => (c && c[0] === "#") ? `<span class="sq" style="background:${c};border-color:transparent"></span>` : `<span class="sq ${c || "off"}"></span>`).join("")}</div>`; }
  function shareGrid(rows) { return `<div class="share-grid" aria-hidden="true">${rows.map(tileRow).join("")}</div>`; }
  /* a "Next round" CTA for result screens (demo: play more than one round) */
  function nextRoundBtn(label = "Next round →") { return `<a class="btn btn-primary btn-block" href="${location.pathname}?no=${daily.no() + 1}">${label}</a>`; }

  /* ---------- demo exhaustion guard ----------
     "Next round" can outrun a game's pool. Each game calls demoExhausted(ns, sig)
     with a signature of today's pick before rendering; true → the pick was already
     served on a different round, so show the holding screen instead of a repeat.
     Only FORWARD demo rounds (?no beyond the live day) are ever blocked — a real
     day may legitimately re-serve content and must always play. */
  function demoExhausted(ns, sig) {
    const s = store(ns), seen = s.get("seenRounds", {});
    const no = daily.no(), live = daily.liveNo();
    sig = String(sig);
    if (no > live && seen[sig] !== undefined && seen[sig] !== no) return true;
    if (seen[sig] === undefined || no <= live) { seen[sig] = no; s.set("seenRounds", seen); }
    return false;
  }
  function renderHolding(opts = {}) {
    $$(".stage-wrap, .controls").forEach((e) => { e.style.display = "none"; });
    const rs = $("#resultScreen"); if (!rs) return;
    rs.innerHTML =
      `<div class="verdict">Intermission</div>
       <p class="reveal-sub">You’ve played every round of ${opts.game || "this game"} we’ve cut so far — a fresh one lands at midnight.</p>
       <div class="result-actions" style="margin-top:26px">
         <a class="btn btn-ink btn-block" href="${location.pathname}">Back to today’s round</a>
         <a class="btn btn-primary btn-block" href="index.html">More games →</a>
       </div>`;
    rs.classList.add("show");
  }

  theme.init();
  // Inside the MUBI app (framed), links out to mubi.com would open a blank web sheet: a film link opens the app's own film page, any other is ignored
  if (document.documentElement.classList.contains("in-app")) document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="http"]'); if (!a) return;
    e.preventDefault();
    const m = a.href.match(/mubi\.com\/(?:[a-z]{2}\/)?films\/([^/?#]+)/);
    if (m) try { parent.postMessage({ dailies: "film", slug: m[1] }, location.origin); } catch {}
  }, true);
  // A scrollIntoView inside the frame also scrolls the app around it (which then shows what sits below the screen): in the app, scroll this page only
  if (document.documentElement.classList.contains("in-app")) Element.prototype.scrollIntoView = function (o) {
    const r = this.getBoundingClientRect(), top = r.top + window.scrollY - 8;
    window.scrollTo({ top: Math.max(0, top), behavior: (o && o.behavior) || "auto" });
  };
  // ...and when the keyboard closes, undo the page shift iOS made in the app around this frame
  if (document.documentElement.classList.contains("in-app")) document.addEventListener("focusout", () => setTimeout(() => {
    try { const w = parent; if (w.scrollY || w.document.documentElement.scrollTop) w.scrollTo(0, 0); } catch {} }, 60));
  window.Dailies = { $, $$, reducedMotion, mubi, daily, store, cat, theme, ICON, mountTopbar, renderStreak, renderStats, dayHeader, share, makeToast, wireDialogs, animateNumber, mmss, tileRow, shareGrid, nextRoundBtn, demoExhausted, renderHolding };
})();
