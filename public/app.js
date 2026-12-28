"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const boot = (() => {
    try { return JSON.parse($("boot").textContent); } catch { return { kind: "home" }; }
  })();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const toastEl = $("toast");
  let tt;
  const toast = (m) => {
    if (!toastEl) return;
    toastEl.textContent = m;
    toastEl.classList.add("show");
    clearTimeout(tt);
    tt = setTimeout(() => toastEl.classList.remove("show"), 2600);
  };
  async function api(url, opt) {
    const r = await fetch(url, opt);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || "Erreur " + r.status);
    return d;
  }

  /* ---------- In-app confirmation dialog ---------- */
  function confirmDialog({ title, text, okLabel = "Supprimer" }) {
    const dlg = $("confirmDlg");
    if (!dlg || !dlg.showModal) return Promise.resolve(false);
    $("cfTitle").textContent = title || "Confirmer l’action";
    $("cfText").textContent = text || "";
    $("cfOk").textContent = okLabel;
    return new Promise((resolve) => {
      const done = (val) => {
        $("cfOk").removeEventListener("click", onOk);
        $("cfCancel").removeEventListener("click", onCancel);
        dlg.removeEventListener("cancel", onCancel);
        if (dlg.open) dlg.close();
        resolve(val);
      };
      const onOk = () => done(true);
      const onCancel = () => done(false);
      $("cfOk").addEventListener("click", onOk);
      $("cfCancel").addEventListener("click", onCancel);
      dlg.addEventListener("cancel", onCancel);
      dlg.showModal();
    });
  }

  /* ---------- Favoris (localStorage "ga-favs") ---------- */
  const favs = (() => {
    try {
      const v = JSON.parse(localStorage.getItem("ga-favs") || "[]");
      return new Set(Array.isArray(v) ? v.map(Number).filter(Number.isSafeInteger) : []);
    } catch {
      return new Set();
    }
  })();
  const saveFavs = () => {
    try { localStorage.setItem("ga-favs", JSON.stringify([...favs])); } catch {}
  };
  const paintFav = (b) => {
    const on = favs.has(Number(b.dataset.fav));
    b.setAttribute("aria-pressed", on);
    if (b.dataset.label) {
      const t = b.querySelector(".fav-txt");
      if (t) t.textContent = on ? "Dans mes favoris" : "Ajouter aux favoris";
    } else {
      const title = (b.getAttribute("aria-label") || "").replace(/^(Ajouter|Retirer) /, "").replace(/ (aux|des) favoris$/, "");
      b.setAttribute("aria-label", (on ? "Retirer " : "Ajouter ") + title + (on ? " des favoris" : " aux favoris"));
    }
  };
  const hydrateFavs = (root = document) => root.querySelectorAll("[data-fav]").forEach(paintFav);
  const updateFavCount = () => {
    const c = $("favCount");
    if (c) { c.textContent = favs.size; c.hidden = !favs.size; }
    const wc = $("wsFavCount");
    if (wc) wc.textContent = favs.size;
  };
  function toggleFav(id) {
    const on = !favs.has(id);
    on ? favs.add(id) : favs.delete(id);
    saveFavs();
    updateFavCount();
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(paintFav);
    api(`/api/assets/${id}/like`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ undo: !on }) }).catch(() => {});
    toast(on ? "Ajouté aux favoris" : "Retiré des favoris");
    if ((boot.kind === "favorites" || boot.kind === "workspace") && !on) {
      const li = document.querySelector(`#grid .card[data-id="${id}"]`);
      li && li.remove();
      if (boot.kind === "favorites") favView();
      if (boot.kind === "workspace" && !favs.size) {
        const em = $("wsFavEmpty");
        if (em) em.hidden = false;
      }
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fav]");
    if (!b) return;
    e.preventDefault();
    toggleFav(Number(b.dataset.fav));
  });
  window.addEventListener("storage", (e) => {
    if (e.key !== "ga-favs") return;
    try { favs.clear(); JSON.parse(e.newValue || "[]").forEach((v) => favs.add(Number(v))); } catch {}
    hydrateFavs();
    updateFavCount();
  });

  /* ---------- Quick Preview Modal ---------- */
  const qkDlg = $("quickDlg");
  if (qkDlg) {
    $("qkClose").addEventListener("click", () => qkDlg.close());
    qkDlg.addEventListener("click", (e) => { if (e.target === qkDlg) qkDlg.close(); });
  }
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-quick]");
    if (!btn || !qkDlg) return;
    e.preventDefault();
    const id = Number(btn.dataset.quick);
    if (!id) return;
    try {
      const a = await api(`/api/assets/${id}`);
      $("qkImg").src = a.preview || a.thumb;
      $("qkImg").alt = a.title;
      $("qkCat").textContent = a.category + (a.imported ? ` · ${a.sourceLabel || "Ressource"}` : " · Modèle éditable");
      $("qkTitle").textContent = a.title;
      $("qkDesc").textContent = a.description || "";
      $("qkSpecs").innerHTML = [
        ["Format", String(a.format || "").toUpperCase()],
        ["Dimensions", `${a.width || 0} × ${a.height || 0} px`],
        ["Licence", a.license || "Usage libre"],
        ["Auteur", a.creator || "GratLab Assets"]
      ].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
      const edit = $("qkEdit");
      if (a.studio) {
        edit.hidden = false;
        edit.href = `/studio/${a.id}`;
      } else {
        edit.hidden = true;
      }
      $("qkDl").href = `/api/assets/${a.id}/download`;
      $("qkLink").href = `/a/${a.slug}`;
      qkDlg.showModal();
    } catch {
      toast("Aperçu indisponible.");
    }
  });

  /* ---------- Cartes ---------- */
  const ratioOf = (a) => Math.min(1.65, Math.max(0.68, a.width && a.height ? a.width / a.height : 0.8)).toFixed(3);
  const heart = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.6-9.3-9A5.3 5.3 0 0 1 12 6.5 5.3 5.3 0 0 1 21.3 12C19 16.4 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const dlIco = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12m0 0-4-4m4 4 4-4M4 20h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const editIco = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const eyeIco = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const cardHtml = (a) => {
    const isNative = Boolean(a.scene && a.width && a.height);
    const ratio = isNative ? (a.width / a.height).toFixed(4) : ratioOf(a);
    const typeLabel = a.imported ? (a.sourceLabel || "Ressource") : "Éditable";
    return `<li class="card" data-id="${a.id}" data-cat="${esc(a.category)}" data-origin="${a.imported ? "resource" : "template"}" style="--tint:${esc(a.color || "#ecece8")}">
<div class="card-media"><a href="/a/${esc(a.slug)}" class="card-link" aria-label="${esc(a.title)}"><span class="card-img${a.transparent ? " transp" : ""}" style="aspect-ratio:${ratio}"><img src="${esc(a.scene || a.thumb)}" alt="${esc(a.title)}" width="${a.width || 640}" height="${a.height || 800}" loading="lazy" decoding="async"></span></a>
<div class="card-hover"><div class="card-hover-top"><button class="icon-pin" type="button" data-quick="${a.id}" aria-label="Aperçu rapide de « ${esc(a.title)} »">${eyeIco}</button><button class="fav-pin" type="button" data-fav="${a.id}" aria-pressed="false" aria-label="Ajouter « ${esc(a.title)} » aux favoris">${heart}</button><a class="dl-pin" href="/api/assets/${a.id}/download" rel="nofollow" download aria-label="Télécharger « ${esc(a.title)} »">${dlIco}</a></div>
<div class="card-hover-bot">${a.studio ? `<a class="edit-pin" href="/studio/${a.id}">${editIco}<span>Personnaliser</span></a>` : `<a class="edit-pin alt" href="/a/${esc(a.slug)}"><span>Voir la fiche</span></a>`}</div></div></div>
<div class="card-meta"><a class="card-title" href="/a/${esc(a.slug)}">${esc(a.title)}</a><p class="card-sub"><span>${esc(a.category)}</span><span aria-hidden="true">·</span><span>${a.width}×${a.height}</span><span aria-hidden="true">·</span><span class="${a.imported ? "origin-res" : "origin-tpl"}">${esc(typeLabel)}</span></p></div></li>`;
  };
  const grid = () => $("grid");
  function paint(items, replace) {
    const g = grid();
    if (!g) return;
    if (replace) g.replaceChildren();
    g.insertAdjacentHTML("beforeend", items.map(cardHtml).join(""));
    hydrateFavs(g);
  }

  /* ---------- Search autocomplete suggestions ---------- */
  function attachSuggestions(inputId, popId) {
    const inp = $(inputId);
    const pop = $(popId);
    if (!inp || !pop) return;
    let st;
    const hide = () => { pop.hidden = true; };
    async function loadSug() {
      const q = inp.value.trim();
      try {
        const d = await api(`/api/suggest?q=${encodeURIComponent(q)}`);
        let html = "";
        if (d.queries && d.queries.length) {
          html += `<div class="sg-sec">${q ? "Suggestions" : "Recherches fréquentes"}</div><div class="sg-chips">${d.queries.map((t) => `<a class="sg-chip" href="/explorer?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join("")}</div>`;
        }
        if (d.items && d.items.length) {
          html += `<div class="sg-sec">Résultats</div>` + d.items.map((a) => `<a class="sg-item" href="/a/${esc(a.slug)}"><img src="${esc(a.thumb)}" alt=""><div><strong>${esc(a.title)}</strong><span>${esc(a.category)}${a.studio ? " · Éditable" : ""}</span></div></a>`).join("");
        }
        if (!html) { hide(); return; }
        pop.innerHTML = html;
        pop.hidden = false;
      } catch {
        hide();
      }
    }
    inp.addEventListener("focus", () => { clearTimeout(st); st = setTimeout(loadSug, 100); });
    inp.addEventListener("input", () => { clearTimeout(st); st = setTimeout(loadSug, 180); });
    document.addEventListener("click", (e) => {
      if (!inp.contains(e.target) && !pop.contains(e.target)) hide();
    });
    inp.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); });
  }
  attachSuggestions("q", "qSuggest");
  attachSuggestions("q2", "q2Suggest");

  /* ---------- Catalogue ---------- */
  const f0 = boot.filters || {};
  const state = {
    q: f0.q || "",
    format: f0.format || "",
    orientation: f0.orientation || "",
    type: f0.type || "",
    sort: f0.sort === "popular" ? "downloads" : f0.sort || "recent",
    category: boot.kind === "category" ? boot.category : f0.category || "",
    page: boot.page || 1,
    total: boot.total || 0,
    hasMore: !!boot.hasMore,
    seq: 0,
    busy: false
  };
  const isCatalogue = () => !!grid() && (boot.kind === "explore" || boot.kind === "category" || boot.kind === "collection");
  const hasFilters = () => Boolean(state.q || state.format || state.orientation || state.type || state.sort !== "recent" || (boot.kind === "explore" && state.category));
  const queryString = (page) => {
    const p = new URLSearchParams();
    if (boot.kind === "collection") p.set("collection", boot.collection);
    if (state.category) p.set("category", state.category);
    if (state.q) p.set("q", state.q);
    if (state.format) p.set("format", state.format);
    if (state.orientation) p.set("orientation", state.orientation);
    if (state.type) p.set("type", state.type);
    if (state.sort !== "recent") p.set("sort", state.sort);
    if (page > 1) p.set("page", page);
    return p;
  };
  function syncUrl() {
    const p = queryString(1);
    if (boot.kind === "explore") {
      const ch = [...document.querySelectorAll("#chips .chip")].find((c) => c.dataset.cat === state.category);
      if (state.category && ch) p.set("category", new URL(ch.href).searchParams.get("category") || state.category);
      history.replaceState({}, "", "/explorer" + (p.toString() ? "?" + p : ""));
    } else {
      p.delete("category");
      p.delete("collection");
      history.replaceState({}, "", location.pathname + (p.toString() ? "?" + p : ""));
    }
  }
  const setHidden = (id, v) => { const e = $(id); if (e) e.hidden = v; };
  function view(name) {
    setHidden("loadingRow", name !== "loading");
    setHidden("error", name !== "error");
    setHidden("empty", name !== "empty");
    const mb = $("moreBtn");
    if (mb) mb.hidden = !(name === "results" && state.hasMore);
    const l = $("resultLine");
    if (l) l.textContent = name === "results" || (name === "loading" && state.total) ? `${state.total} ressource${state.total > 1 ? "s" : ""}${state.q ? ` pour « ${state.q} »` : ""}` : "";
    if (name === "empty") {
      const t = $("emptyTitle"), x = $("emptyText"), r = $("resetBtn2");
      if (hasFilters()) {
        t.textContent = state.q ? `Aucun résultat pour « ${state.q} »` : "Aucun résultat avec ces filtres";
        x.textContent = "Essayez un mot plus court ou retirez un filtre.";
        r.hidden = false;
      } else {
        t.textContent = "Aucune ressource pour le moment";
        x.textContent = "De nouveaux fichiers arrivent bientôt.";
        r.hidden = true;
      }
    }
  }
  function syncControls() {
    const rb = $("resetBtn");
    if (rb) rb.hidden = !hasFilters();
    const q = $("q");
    if (q && q.value !== state.q) q.value = state.q;
    $("qClear") && ($("qClear").hidden = !($("q") && $("q").value));
    document.querySelectorAll("#chips .chip").forEach((c) => {
      const on = (c.dataset.cat || "") === (state.category || "");
      on ? c.setAttribute("aria-current", "true") : c.removeAttribute("aria-current");
    });
    $("format") && ($("format").value = state.format);
    $("orientation") && ($("orientation").value = state.orientation);
    $("type") && ($("type").value = state.type);
    $("sort") && ($("sort").value = state.sort);
  }
  async function load(replace) {
    if (!isCatalogue()) return;
    if (state.busy && !replace) return;
    const seq = ++state.seq;
    state.busy = true;
    const page = replace ? 1 : state.page + 1;
    const g = grid();
    g.setAttribute("aria-busy", "true");
    g.classList.add("loading");
    const mb = $("moreBtn");
    if (replace) {
      g.replaceChildren();
      state.total = 0;
      state.hasMore = false;
      view("loading");
    } else if (mb) {
      mb.disabled = true;
      mb.textContent = "Chargement…";
    }
    try {
      const p = queryString(page);
      p.set("page", page);
      const d = await api("/api/assets?" + p);
      if (seq !== state.seq) return;
      state.page = page;
      state.total = d.total;
      state.hasMore = d.hasMore;
      paint(d.items, false);
      view(d.total > 0 ? "results" : "empty");
    } catch {
      if (seq === state.seq) {
        if (replace) view("error");
        else { state.hasMore = true; setHidden("moreBtn", false); toast("Chargement impossible."); }
      }
    } finally {
      if (seq === state.seq) {
        state.busy = false;
        g.removeAttribute("aria-busy");
        g.classList.remove("loading");
        if (mb) { mb.disabled = false; mb.textContent = "Afficher plus"; }
      }
    }
  }
  const refresh = () => { syncControls(); syncUrl(); return load(true); };
  const qInput = $("q");
  const sf = $("searchForm");
  let qt;
  if (qInput) {
    qInput.addEventListener("input", () => {
      $("qClear") && ($("qClear").hidden = !qInput.value);
      if (!isCatalogue()) return;
      clearTimeout(qt);
      qt = setTimeout(() => {
        const v = qInput.value.trim();
        if (v === state.q) return;
        state.q = v;
        refresh();
      }, 220);
    });
    $("qClear") && $("qClear").addEventListener("click", () => {
      qInput.value = "";
      qInput.focus();
      $("qClear").hidden = true;
      if (isCatalogue() && state.q) { state.q = ""; refresh(); }
    });
  }
  sf && sf.addEventListener("submit", (e) => {
    if (isCatalogue()) {
      e.preventDefault();
      clearTimeout(qt);
      state.q = qInput.value.trim();
      refresh();
    } else if (!qInput.value.trim()) {
      e.preventDefault();
      location.href = "/explorer";
    }
  });
  const chips = $("chips");
  chips && boot.kind === "explore" && chips.addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (!c || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    state.category = c.dataset.cat || "";
    refresh();
  });
  $("format") && $("format").addEventListener("change", (e) => { state.format = e.target.value; refresh(); });
  $("orientation") && $("orientation").addEventListener("change", (e) => { state.orientation = e.target.value; refresh(); });
  $("type") && $("type").addEventListener("change", (e) => { state.type = e.target.value; refresh(); });
  $("sort") && $("sort").addEventListener("change", (e) => { state.sort = e.target.value; refresh(); });
  $("moreBtn") && boot.kind !== "favorites" && $("moreBtn").addEventListener("click", () => load(false));
  $("retryBtn") && boot.kind !== "favorites" && $("retryBtn").addEventListener("click", () => load(true));
  const reset = () => {
    Object.assign(state, { q: "", format: "", orientation: "", type: "", sort: "recent", category: boot.kind === "category" ? boot.category : "" });
    if (qInput) qInput.value = "";
    refresh();
  };
  $("resetBtn") && $("resetBtn").addEventListener("click", reset);
  $("resetBtn2") && $("resetBtn2").addEventListener("click", reset);

  /* ---------- Mon espace (/espace) : IndexedDB Studio Projects + Favoris ---------- */
  if (boot.kind === "workspace") {
    const openDb = () => new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("no idb"));
      const req = indexedDB.open("gratlab-studio", 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("projects")) db.createObjectStore("projects", { keyPath: "id" });
        if (!db.objectStoreNames.contains("media")) db.createObjectStore("media", { keyPath: "id" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const listProjects = async () => {
      const db = await openDb();
      return new Promise((resolve) => {
        try {
          const tx = db.transaction("projects", "readonly");
          const req = tx.objectStore("projects").getAll();
          req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
          req.onerror = () => resolve([]);
        } catch { resolve([]); }
      });
    };
    const deleteProject = async (id) => {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const tx = db.transaction("projects", "readwrite");
        tx.objectStore("projects").delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    };
    const renderWorkspaceProjects = async () => {
      const listEl = $("wsProjGrid");
      const loading = $("wsProjLoading");
      const empty = $("wsProjEmpty");
      try {
        const projects = await listProjects();
        if ($("wsProjCount")) $("wsProjCount").textContent = projects.length;
        loading.hidden = true;
        if (!projects.length) {
          listEl.replaceChildren();
          empty.hidden = false;
          return;
        }
        empty.hidden = true;
        listEl.innerHTML = projects.map((p) => {
          const dt = p.updatedAt ? new Date(p.updatedAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";
          const dims = p.width && p.height ? `${p.width}×${p.height} px` : "";
          return `<li class="ws-card" data-pid="${esc(p.id)}">
            <div class="ws-thumb">${p.thumb ? `<img src="${esc(p.thumb)}" alt="${esc(p.name || "Projet")}">` : `<span class="muted">Aperçu</span>`}</div>
            <div class="ws-body">
              <h3>${esc(p.name || "Sans titre")}</h3>
              <p class="ws-meta">${esc([dims, dt].filter(Boolean).join(" · "))}</p>
              <div class="ws-actions">
                <a class="btn primary" href="/studio/${esc(p.id)}">Ouvrir</a>
                <button class="btn" type="button" data-del-proj="${esc(p.id)}" data-del-name="${esc(p.name || "ce projet")}">Supprimer</button>
              </div>
            </div>
          </li>`;
        }).join("");
      } catch {
        loading.hidden = true;
        empty.hidden = false;
      }
    };
    let favLoaded = false;
    const renderWorkspaceFavs = async () => {
      if (favLoaded) return;
      favLoaded = true;
      if (!favs.size) { $("wsFavEmpty").hidden = false; return; }
      $("wsFavLoading").hidden = false;
      try {
        const d = await api(`/api/assets?ids=${[...favs].join(",")}&page=1`);
        $("wsFavLoading").hidden = true;
        if (!d.items.length) { $("wsFavEmpty").hidden = false; return; }
        paint(d.items, true);
      } catch {
        $("wsFavLoading").hidden = true;
        $("wsFavEmpty").hidden = false;
      }
    };
    document.querySelectorAll("[data-ws]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.ws;
        document.querySelectorAll("[data-ws]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
        $("wsProjectsPanel").hidden = tab !== "projects";
        $("wsFavsPanel").hidden = tab !== "favs";
        if (tab === "favs") renderWorkspaceFavs();
      });
    });
    document.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-del-proj]");
      if (!b) return;
      const ok = await confirmDialog({ title: "Supprimer ce projet ?", text: `« ${b.dataset.delName} » sera définitivement effacé de ce navigateur.` });
      if (!ok) return;
      await deleteProject(b.dataset.delProj);
      toast("Projet supprimé");
      renderWorkspaceProjects();
    });
    renderWorkspaceProjects();
  }

  /* ---------- Page Favoris ---------- */
  const fv = { page: 0, hasMore: false, busy: false, seq: 0 };
  function favState(name) {
    setHidden("favLoading", name !== "loading");
    setHidden("favEmpty", name !== "empty");
    setHidden("error", name !== "error");
    setHidden("moreBtn", !(name === "list" && fv.hasMore));
    const l = $("resultLine");
    if (l) l.textContent = name === "list" ? `${favs.size} favori${favs.size > 1 ? "s" : ""}` : "";
  }
  function favView() {
    if (boot.kind !== "favorites") return;
    if (!favs.size) { fv.seq++; fv.busy = false; grid().replaceChildren(); return favState("empty"); }
    if (!grid().children.length && !fv.busy) return loadFavs(true);
    favState(fv.busy ? "loading" : "list");
  }
  async function loadFavs(replace) {
    if (!favs.size) return favView();
    const seq = ++fv.seq;
    fv.busy = true;
    const page = replace ? 1 : fv.page + 1;
    if (replace) { grid().replaceChildren(); favState("loading"); }
    try {
      const d = await api(`/api/assets?ids=${[...favs].join(",")}&page=${page}`);
      if (seq !== fv.seq) return;
      fv.page = page;
      fv.hasMore = d.hasMore;
      const gone = new Set([...favs]);
      paint(d.items, false);
      if (replace && d.total < favs.size && !d.hasMore) {
        d.items.forEach((a) => gone.delete(a.id));
        gone.forEach((id) => favs.delete(id));
        saveFavs();
        updateFavCount();
      }
      d.total > 0 ? favState("list") : favState("empty");
    } catch {
      if (seq === fv.seq) favState("error");
    } finally {
      if (seq === fv.seq) fv.busy = false;
    }
  }
  if (boot.kind === "favorites") {
    $("moreBtn").addEventListener("click", () => loadFavs(false));
    $("retryBtn").addEventListener("click", () => loadFavs(true));
    favs.size ? loadFavs(true) : favView();
  }

  /* ---------- Fiche ressource + context switcher ---------- */
  const ctxSw = $("ctxSwitch");
  const stage = $("detailStage");
  if (ctxSw && stage) {
    ctxSw.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ctx]");
      if (!btn) return;
      const mode = btn.dataset.ctx;
      ctxSw.querySelectorAll("[data-ctx]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      stage.classList.remove("ctx-exact", "ctx-frame", "ctx-phone");
      stage.classList.add(`ctx-${mode}`);
    });
  }

  const lb = $("lightbox");
  const zb = $("zoomBtn");
  const setBg = (name) => {
    const sc = lb.querySelector(".lb-scroll");
    sc.className = "lb-scroll bg-" + name;
    lb.querySelectorAll("[data-bg]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.bg === name));
  };
  if (lb && zb) {
    lb.querySelector(".lb-bg").addEventListener("click", (e) => {
      const b = e.target.closest("[data-bg]");
      if (b) setBg(b.dataset.bg);
    });
    zb.addEventListener("click", () => {
      $("lbImg").src = zb.dataset.src;
      $("lbImg").alt = zb.querySelector("img").alt;
      const bar = lb.querySelector(".lb-bg");
      bar.hidden = !zb.dataset.transparent;
      setBg(zb.dataset.transparent ? "checker" : "dark");
      lb.showModal();
    });
    $("lbClose").addEventListener("click", () => lb.close());
    lb.addEventListener("click", (e) => {
      if (e.target === lb || e.target.classList.contains("lb-scroll")) lb.close();
    });
    $("lbImg").addEventListener("click", (e) => e.currentTarget.classList.toggle("full"));
    lb.addEventListener("close", () => $("lbImg").classList.remove("full"));
  }
  const sh = $("shareBtn");
  sh && sh.addEventListener("click", async () => {
    const url = location.origin + "/a/" + (boot.assetSlug || boot.assetId);
    if (navigator.share) {
      try { await navigator.share({ title: boot.assetTitle || document.title, url }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); toast("Lien copié"); } catch { toast(url); }
  });

  /* ---------- Filtre instantané galerie accueil ---------- */
  const hTabs = $("homeTabs");
  const hGrid = $("homeGrid");
  if (hTabs && hGrid) {
    hTabs.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hcat]");
      if (!btn) return;
      const cat = btn.dataset.hcat || "";
      hTabs.querySelectorAll("[data-hcat]").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      hGrid.querySelectorAll(".card").forEach((li) => {
        li.hidden = Boolean(cat && li.dataset.cat !== cat);
      });
    });
  }

  /* ---------- Carrousel animé des 3 visuels à l'accueil ---------- */
  const heroStage = $("heroStage");
  if (heroStage) {
    const wrap = heroStage.closest(".hero-showcase");
    const decks = [...heroStage.querySelectorAll("[data-hero-deck]")];
    const dots = [...(wrap ? wrap.querySelectorAll("[data-hero-go]") : [])];
    const labelEl = $("heroLabel");
    if (decks.length > 1) {
      let idx = 0;
      let timer = null;
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const apply = (next) => {
        idx = (next + decks.length) % decks.length;
        decks.forEach((d, i) => {
          const act = i === idx;
          d.classList.toggle("is-active", act);
          d.setAttribute("aria-hidden", String(!act));
        });
        dots.forEach((dot, i) => {
          const act = i === idx;
          dot.classList.remove("is-active");
          dot.setAttribute("aria-selected", String(act));
          if (act) {
            void dot.offsetWidth;
            dot.classList.add("is-active");
          }
        });
        if (labelEl) {
          labelEl.style.opacity = "0";
          setTimeout(() => {
            labelEl.textContent = decks[idx].dataset.label || "";
            labelEl.style.opacity = "1";
          }, 160);
        }
      };
      const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
      const start = () => {
        stop();
        if (reduced) return;
        timer = setInterval(() => apply(idx + 1), 4800);
      };
      dots.forEach((dot) => {
        dot.addEventListener("click", () => {
          apply(Number(dot.dataset.heroGo) || 0);
          start();
        });
      });
      if (wrap) {
        wrap.querySelectorAll("[data-hero-dir]").forEach((btn) => {
          btn.addEventListener("click", () => {
            apply(idx + Number(btn.dataset.heroDir || 1));
            start();
          });
        });
        wrap.addEventListener("mouseenter", () => { wrap.classList.add("is-paused"); stop(); });
        wrap.addEventListener("mouseleave", () => { wrap.classList.remove("is-paused"); start(); });
        wrap.addEventListener("focusin", () => { wrap.classList.add("is-paused"); stop(); });
        wrap.addEventListener("focusout", () => { wrap.classList.remove("is-paused"); start(); });
      }
      document.addEventListener("visibilitychange", () => { document.hidden ? stop() : start(); });
      start();
    }
  }

  /* ---------- Global ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName) && qInput) {
      e.preventDefault();
      qInput.focus();
    }
  });
  const top = $("top");
  const onScroll = () => top && top.classList.toggle("scrolled", scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  hydrateFavs();
  updateFavCount();
  syncControls();
})();
