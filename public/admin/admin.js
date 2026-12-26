"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k === "checked") n.checked = Boolean(v);
      else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => c != null && n.append(c));
    return n;
  };
  const fmtSize = (b) => b > 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round((Number(b) || 0) / 1024)) + " Ko";
  const fmtDate = (d) => { try { return new Date(d).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }); } catch { return d || "—"; } };

  // Session token stays strictly in JS memory (never persisted in localStorage/sessionStorage).
  let sessionToken = "";
  let cfg = null;
  let lastSearchItems = [];
  const selectedKeys = new Set();
  let queueItems = [];
  let stageFilter = "all";
  let discCurrent = null;

  const STAGE_LABEL = {
    found: "Trouvée",
    verified: "Vérifiée",
    imported: "Importée",
    qa_checked: "Contrôle qualité",
    classified: "Classifiée",
    validated: "Validée",
    published: "Publiée",
    rejected: "Rejetée"
  };

  const toastEl = $("toast");
  let tt;
  const toast = (m) => { toastEl.textContent = m; toastEl.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove("show"), 2800); };

  function askConfirm(title, text, okLabel = "Supprimer") {
    return new Promise((resolve) => {
      const dlg = $("confirmDlg");
      $("cDlgTitle").textContent = title;
      $("cDlgText").textContent = text;
      $("cYes").textContent = okLabel;
      const done = (v) => { dlg.close(); resolve(v); };
      $("cNo").onclick = () => done(false);
      $("cYes").onclick = () => done(true);
      dlg.oncancel = () => resolve(false);
      dlg.showModal();
    });
  }

  async function api(url, opt = {}) {
    const headers = { "content-type": "application/json", ...(opt.headers || {}) };
    if (sessionToken) headers.authorization = "Bearer " + sessionToken;
    const r = await fetch(url, { ...opt, headers });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) {
      if (!$("app").hidden) { logout(true); throw new Error("Session expirée"); }
      throw new Error(d.error || "Accès refusé");
    }
    if (!r.ok) throw new Error(d.error || "Erreur " + r.status);
    return d;
  }

  function showAuthScreen(status) {
    $("authLoading").hidden = true;
    if (status && status.configured === false) {
      $("setupForm").hidden = false;
      $("loginForm").hidden = true;
    } else {
      $("setupForm").hidden = true;
      $("loginForm").hidden = false;
    }
  }

  async function logout(silent) {
    const tok = sessionToken;
    sessionToken = "";
    if (tok) {
      fetch("/api/admin/logout", { method: "POST", headers: { authorization: "Bearer " + tok } }).catch(() => {});
    }
    $("app").hidden = true;
    $("login").hidden = false;
    $("token").value = "";
    if (!silent) toast("Déconnecté");
    try {
      const st = await fetch("/api/admin/status").then((r) => r.json());
      showAuthScreen(st);
    } catch {
      showAuthScreen({ configured: true });
    }
  }
  $("logout").addEventListener("click", () => logout(false));

  function enterApp(data) {
    cfg = data;
    sessionToken = data.session || sessionToken;
    $("login").hidden = true;
    $("app").hidden = false;
    const cats = cfg.categories || [];
    $("fcat").replaceChildren(el("option", { value: "", text: "Toutes les catégories" }), ...cats.map((c) => el("option", { value: c, text: c })));
    for (const sel of [$("uCat"), $("eCat"), $("dCat")]) sel.replaceChildren(...cats.map((c) => el("option", { value: c, text: c })));
    $("watchCat").replaceChildren(el("option", { value: "", text: "Catégorie auto" }), ...cats.map((c) => el("option", { value: c, text: c })));
    const n = $("uNotice");
    n.hidden = Boolean(cfg.uploadEnabled);
    n.textContent = "L’envoi direct de fichiers depuis cet onglet nécessite la clé de stockage Supabase côté serveur. Utilisez Creative Discovery pour importer et publier des ressources vérifiées localement.";
    $("uSubmit").disabled = !cfg.uploadEnabled;
    show("dash");
  }

  $("setupForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const m = $("setupMsg");
    const p1 = $("setupPass").value;
    const p2 = $("setupPass2").value;
    if (p1.length < 10) { m.className = "msg err"; m.textContent = "10 caractères minimum."; return; }
    if (p1 !== p2) { m.className = "msg err"; m.textContent = "Les mots de passe ne correspondent pas."; return; }
    m.className = "msg"; m.textContent = "Création…";
    try {
      const d = await fetch("/api/admin/setup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: p1 }) }).then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Erreur " + r.status);
        return j;
      });
      $("setupPass").value = ""; $("setupPass2").value = ""; m.textContent = "";
      enterApp(d);
      toast("Compte administrateur configuré.");
    } catch (err) {
      m.className = "msg err";
      m.textContent = err.message;
    }
  });

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const m = $("loginMsg");
    m.className = "msg"; m.textContent = "Vérification…";
    try {
      const val = $("token").value.trim();
      const d = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: val }) }).then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Identifiant invalide");
        return j;
      });
      m.textContent = "";
      enterApp(d);
    } catch (err) {
      m.className = "msg err";
      m.textContent = err.message;
    }
  });

  /* ----- Onglets ----- */
  const tabs = ["dash", "discovery", "items", "cats", "add"];
  function show(t) {
    tabs.forEach((x) => { $("tab-" + x).hidden = x !== t; });
    document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-current", b.dataset.tab === t));
    if (t === "dash") dash();
    if (t === "discovery") loadDiscoveryPanel();
    if (t === "items") loadItems(true);
    if (t === "cats") cats();
  }
  $("tabs").addEventListener("click", (e) => { const b = e.target.closest("button"); b && show(b.dataset.tab); });

  /* ----- Tableau de bord ----- */
  const tile = (v, l) => el("div", { class: "tile" }, el("b", { text: v }), el("span", { text: l }));
  const table = (cols, rows) => el("table", {}, el("thead", {}, el("tr", {}, cols.map(([t, n]) => el("th", { class: n ? "n" : "", text: t })))), el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c, i) => el("td", { class: cols[i][1] ? "n" : "", text: c }))))));
  async function dash() {
    const root = $("tab-dash");
    try {
      const s = await api("/api/admin/stats");
      const byCat = Array.isArray(s.byCategory) ? s.byCategory : [];
      const byFmt = Array.isArray(s.byFormat) ? s.byFormat : [];
      const top = Array.isArray(s.top) ? s.top : [];
      root.replaceChildren(
        el("div", { class: "tiles" },
          tile(s.total ?? 0, "ressources"),
          tile(s.published ?? 0, "publiées"),
          tile(s.drafts ?? 0, "non publiées"),
          tile(s.imported ?? 0, "importées (Discovery)"),
          tile(s.downloads ?? 0, "téléchargements"),
          tile(fmtSize(s.bytes || 0), "poids cumulé")
        ),
        el("div", { class: "cols" },
          el("div", { class: "card2" }, el("h3", { text: "Par catégorie" }), table([["Catégorie"], ["Fichiers", 1], ["Téléch.", 1]], byCat.map((c) => [c.name || c.category, c.count || 0, c.downloads || 0]))),
          el("div", { class: "card2" }, el("h3", { text: "Par format" }), table([["Format"], ["Fichiers", 1]], byFmt.map((f) => [String(f.name || "").toUpperCase(), f.count || 0]))),
          el("div", { class: "card2" }, el("h3", { text: "Les plus téléchargés" }), top.some((t) => t.downloads > 0) ? table([["Titre"], ["Téléch.", 1]], top.filter((t) => t.downloads > 0).map((t) => [t.title, t.downloads])) : el("p", { class: "muted", text: "Aucun téléchargement enregistré pour l’instant." }))
        )
      );
    } catch (e) { root.replaceChildren(el("p", { class: "msg err", text: e.message })); }
  }

  /* ----- Creative Discovery ----- */
  async function loadDiscoveryPanel() {
    try {
      const [srcRes, qRes, wRes] = await Promise.all([
        api("/api/admin/discovery/sources"),
        api("/api/admin/discovery/queue"),
        api("/api/admin/discovery/watches")
      ]);
      renderSources(srcRes.sources || []);
      renderQueue(qRes);
      renderWatches(wRes.watches || []);
    } catch (e) {
      toast(e.message);
    }
  }

  function renderSources(sources) {
    $("discSources").replaceChildren(...sources.map((s) =>
      el("span", { class: "src-pill " + (s.available ? "ok" : "off"), title: s.note || "" },
        el("i", { class: "src-dot" }),
        el("b", { text: s.label }),
        el("span", { class: "muted", text: s.available ? "active" : (s.id === "pinterest" ? "API requise" : "clé absente") })
      )
    ));
  }

  function updateBatchBar() {
    const n = selectedKeys.size;
    $("discBatchBar").hidden = n === 0;
    $("discSelCount").textContent = `${n} élément${n > 1 ? "s" : ""} sélectionné${n > 1 ? "s" : ""}`;
  }

  function renderSearchResults(items) {
    lastSearchItems = items;
    selectedKeys.clear();
    updateBatchBar();
    const grid = $("discResults");
    if (!items.length) {
      grid.replaceChildren(el("p", { class: "muted", text: "Aucun résultat pour cette recherche." }));
      return;
    }
    grid.replaceChildren(...items.map((it) => {
      const score = Number(it.qualityScore) || 0;
      const sCls = score >= 75 ? "hi" : score >= 50 ? "mid" : "";
      const cb = el("input", {
        type: "checkbox",
        class: "dcheck",
        "aria-label": "Sélectionner " + it.title,
        onchange: (e) => {
          if (e.target.checked) selectedKeys.add(it.externalKey);
          else selectedKeys.delete(it.externalKey);
          card.classList.toggle("sel", e.target.checked);
          updateBatchBar();
        }
      });
      const impBtn = el("button", {
        class: "btn small primary",
        type: "button",
        text: it.duplicate && it.duplicate.duplicate ? "Doublon — importer" : "Importer",
        onclick: async () => {
          impBtn.disabled = true; impBtn.textContent = "Import…";
          try {
            await api("/api/admin/discovery/import", { method: "POST", body: JSON.stringify({ candidate: it }) });
            impBtn.textContent = "Dans la file";
            toast("Ressource importée dans la file éditoriale.");
            const qRes = await api("/api/admin/discovery/queue");
            renderQueue(qRes);
          } catch (err) {
            impBtn.disabled = false; impBtn.textContent = "Importer";
            toast(err.message);
          }
        }
      });
      const card = el("article", { class: "dcard" },
        el("div", { class: "dthumb" },
          el("img", { src: it.remoteThumb || it.previewUrl, alt: it.title, loading: "lazy", referrerpolicy: "no-referrer" }),
          cb,
          el("span", { class: "dqscore " + sCls, text: `${score}/100` })
        ),
        el("div", { class: "dbody" },
          el("h4", { text: it.title }),
          el("div", { class: "dmeta" },
            el("span", { text: it.sourceLabel || it.source }),
            el("span", { text: it.license || "—" }),
            it.width && it.height ? el("span", { text: `${it.width}×${it.height}` }) : null
          ),
          el("div", { class: "muted", text: `Par ${it.creator || "Inconnue"} · ${it.category}` }),
          it.duplicate && it.duplicate.duplicate ? el("div", { class: "ddup", text: `Doublon potentiel (${it.duplicate.kind})` }) : null,
          el("div", { class: "dacts" },
            impBtn,
            it.sourceUrl ? el("a", { class: "btn small", href: it.sourceUrl, target: "_blank", rel: "noopener noreferrer", text: "Source" }) : null
          )
        )
      );
      return card;
    }));
  }

  $("discSearchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("discSearchBtn");
    const q = $("discQ").value.trim();
    if (!q) return;
    btn.disabled = true; btn.textContent = "Recherche…";
    $("discErrors").textContent = "";
    try {
      const params = new URLSearchParams({
        q,
        source: $("discSource").value,
        orientation: $("discOri").value,
        includeBy: $("discIncludeBy").checked ? "1" : "0"
      });
      const res = await api("/api/admin/discovery/search?" + params);
      if (res.sources) renderSources(res.sources);
      if (res.errors && res.errors.length) {
        $("discErrors").textContent = res.errors.map((x) => `${x.source} : ${x.message}`).join(" · ");
      }
      renderSearchResults(res.items || []);
    } catch (err) {
      $("discErrors").textContent = err.message;
    } finally {
      btn.disabled = false; btn.textContent = "Rechercher";
    }
  });

  $("discClearSel").addEventListener("click", () => {
    selectedKeys.clear();
    document.querySelectorAll("#discResults .dcheck").forEach((c) => { c.checked = false; c.closest(".dcard")?.classList.remove("sel"); });
    updateBatchBar();
  });

  $("discBatchImport").addEventListener("click", async () => {
    const candidates = lastSearchItems.filter((it) => selectedKeys.has(it.externalKey));
    if (!candidates.length) return;
    const btn = $("discBatchImport");
    btn.disabled = true; btn.textContent = "Import en cours…";
    try {
      const res = await api("/api/admin/discovery/import-batch", { method: "POST", body: JSON.stringify({ candidates }) });
      const okCount = (res.imported || []).length;
      const errCount = (res.errors || []).length;
      toast(`${okCount} importée${okCount > 1 ? "s" : ""}${errCount ? `, ${errCount} erreur(s)` : ""}.`);
      selectedKeys.clear();
      updateBatchBar();
      const qRes = await api("/api/admin/discovery/queue");
      renderQueue(qRes);
    } catch (err) {
      toast(err.message);
    } finally {
      btn.disabled = false; btn.textContent = "Importer la sélection";
    }
  });

  function renderQueue(qRes) {
    queueItems = qRes.items || [];
    const byStage = qRes.byStage || {};
    $("discQueueTotal").textContent = `${queueItems.length} élément${queueItems.length > 1 ? "s" : ""}`;
    const stageKeys = ["all", "imported", "qa_checked", "classified", "validated", "published", "rejected"];
    $("discStages").replaceChildren(...stageKeys.map((k) => {
      const count = k === "all" ? queueItems.length : (byStage[k] || 0);
      return el("button", {
        type: "button",
        class: "stage-btn" + (stageFilter === k ? " on" : ""),
        text: `${k === "all" ? "Toutes" : (STAGE_LABEL[k] || k)} (${count})`,
        onclick: () => { stageFilter = k; renderQueue(qRes); }
      });
    }));
    const list = stageFilter === "all" ? queueItems : queueItems.filter((x) => x.stage === stageFilter);
    if (!list.length) {
      $("discQueue").replaceChildren(el("li", { class: "muted", text: "Aucun élément dans cette étape." }));
      return;
    }
    $("discQueue").replaceChildren(...list.map((it) => {
      const s = Number(it.qualityScore) || 0;
      const mCls = s >= 75 ? "hi" : s >= 50 ? "mid" : "";
      return el("li", { class: "row" },
        el("img", { src: it.thumbPath, alt: it.title, loading: "lazy" }),
        el("div", {},
          el("h3", { text: it.title },
            el("span", { class: "badge " + (it.stage === "published" ? "on" : it.stage === "rejected" ? "dup" : "imp"), text: STAGE_LABEL[it.stage] || it.stage }),
            it.duplicate && it.duplicate.duplicate ? el("span", { class: "badge dup", text: "Doublon" }) : null
          ),
          el("p", { text: `${it.category} · ${it.sourceLabel} · ${it.license} · ${it.width}×${it.height} · Score ${s}/100` }),
          el("div", { class: "qmeter " + mCls }, el("i", { style: `width:${s}%` }))
        ),
        el("div", { class: "acts" },
          el("button", { class: "btn small", type: "button", text: "Inspecter", onclick: () => openDiscInspector(it) }),
          it.stage !== "published" && it.stage !== "rejected" ? el("button", { class: "btn small primary", type: "button", text: "Publier", onclick: async () => {
            try { await api("/api/admin/discovery/publish/" + it.id, { method: "POST", body: "{}" }); toast("Ressource publiée dans le catalogue."); renderQueue(await api("/api/admin/discovery/queue")); } catch (e) { toast(e.message); }
          } }) : null
        )
      );
    }));
  }

  function openDiscInspector(it) {
    discCurrent = it;
    $("dPrev").src = it.previewPath || it.thumbPath;
    $("dTitle").value = it.title || "";
    $("dCat").value = it.category || (cfg.categories && cfg.categories[0]) || "";
    $("dStage").value = ["imported", "qa_checked", "classified", "validated", "rejected"].includes(it.stage) ? it.stage : "classified";
    $("dDesc").value = it.description || "";
    $("dTags").value = (it.tags || []).join(", ");
    $("dMsg").textContent = "";
    const dupEl = $("dDupWarn");
    if (it.duplicate && it.duplicate.duplicate) {
      dupEl.hidden = false;
      dupEl.textContent = `Doublon détecté (${it.duplicate.kind}) avec « ${it.duplicate.matchTitle || it.duplicate.matchId} » (distance visuelle : ${it.duplicate.distance ?? 0}).`;
    } else {
      dupEl.hidden = true;
    }
    $("dTech").replaceChildren(...[
      ["Source", it.sourceLabel],
      ["Créateur", it.creator],
      ["Licence", it.license],
      ["Usage commercial", it.commercialOk === true ? "Oui" : it.commercialOk === false ? "Non" : "À vérifier"],
      ["Attribution", it.attributionRequired ? "Requise" : "Non requise"],
      ["Dimensions", `${it.width} × ${it.height} px (${fmtSize(it.size)})`],
      ["Score qualité", `${it.qualityScore}/100`],
      ["SHA-256", (it.sha256 || "").slice(0, 16) + "…"]
    ].flatMap(([k, v]) => [el("dt", { text: k }), el("dd", { text: String(v || "—") })]));
    $("dPublish").disabled = it.stage === "rejected";
    $("dPublish").textContent = it.stage === "published" ? "Mettre à jour la fiche" : "Publier dans le catalogue";
    $("discDlg").showModal();
  }

  $("dCancel").addEventListener("click", () => $("discDlg").close());
  $("dForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!discCurrent) return;
    $("dSave").disabled = true;
    try {
      const r = await api("/api/admin/discovery/item/" + discCurrent.id, {
        method: "PATCH",
        body: JSON.stringify({
          title: $("dTitle").value,
          category: $("dCat").value,
          stage: $("dStage").value,
          description: $("dDesc").value,
          tags: $("dTags").value.split(",").map((s) => s.trim()).filter(Boolean)
        })
      });
      discCurrent = r.item;
      toast("Modifications enregistrées.");
      renderQueue(await api("/api/admin/discovery/queue"));
      $("discDlg").close();
    } catch (err) {
      $("dMsg").className = "msg err"; $("dMsg").textContent = err.message;
    } finally {
      $("dSave").disabled = false;
    }
  });

  $("dPublish").addEventListener("click", async () => {
    if (!discCurrent) return;
    $("dPublish").disabled = true;
    try {
      await api("/api/admin/discovery/item/" + discCurrent.id, {
        method: "PATCH",
        body: JSON.stringify({
          title: $("dTitle").value,
          category: $("dCat").value,
          description: $("dDesc").value,
          tags: $("dTags").value.split(",").map((s) => s.trim()).filter(Boolean)
        })
      });
      await api("/api/admin/discovery/publish/" + discCurrent.id, { method: "POST", body: "{}" });
      toast("Ressource publiée dans le catalogue.");
      renderQueue(await api("/api/admin/discovery/queue"));
      $("discDlg").close();
    } catch (err) {
      $("dMsg").className = "msg err"; $("dMsg").textContent = err.message;
    } finally {
      $("dPublish").disabled = false;
    }
  });

  $("dDelete").addEventListener("click", async () => {
    if (!discCurrent) return;
    const ok = await askConfirm("Supprimer cette ressource importée ?", `« ${discCurrent.title} » sera retirée de la file et du catalogue (si publiée).`, "Supprimer");
    if (!ok) return;
    try {
      await api("/api/admin/discovery/item/" + discCurrent.id, { method: "DELETE" });
      $("discDlg").close();
      toast("Élément supprimé.");
      renderQueue(await api("/api/admin/discovery/queue"));
    } catch (err) {
      toast(err.message);
    }
  });

  $("discRefreshQueue").addEventListener("click", loadDiscoveryPanel);

  /* ----- Veilles assistées ----- */
  function renderWatches(watches) {
    if (!watches.length) {
      $("watchList").replaceChildren(el("li", { class: "muted", text: "Aucune veille enregistrée." }));
      return;
    }
    $("watchList").replaceChildren(...watches.map((w) =>
      el("li", { class: "row", style: "grid-template-columns:minmax(0,1fr) auto" },
        el("div", {},
          el("h3", { text: w.query }),
          el("p", { text: `${w.source === "all" ? "Toutes sources" : w.source}${w.category ? " · " + w.category : ""}${w.lastRunAt ? ` · Dernière exécution : ${fmtDate(w.lastRunAt)} (${w.lastFoundCount} résultats)` : " · Jamais lancée"}` })
        ),
        el("div", { class: "acts" },
          el("button", { class: "btn small primary", type: "button", text: "Lancer", onclick: async () => {
            try {
              const res = await api("/api/admin/discovery/watches/" + w.id + "/run", { method: "POST", body: "{}" });
              $("discQ").value = w.query;
              renderSearchResults(res.items || []);
              renderWatches((await api("/api/admin/discovery/watches")).watches || []);
              toast(`${(res.items || []).length} résultat(s) trouvés pour « ${w.query} ».`);
              $("discResults").scrollIntoView({ behavior: "smooth", block: "start" });
            } catch (err) { toast(err.message); }
          } }),
          el("button", { class: "btn small danger", type: "button", text: "Retirer", onclick: async () => {
            try {
              await api("/api/admin/discovery/watches/" + w.id, { method: "DELETE" });
              renderWatches((await api("/api/admin/discovery/watches")).watches || []);
            } catch (err) { toast(err.message); }
          } })
        )
      )
    ));
  }

  $("watchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/api/admin/discovery/watches", {
        method: "POST",
        body: JSON.stringify({ query: $("watchQ").value.trim(), source: $("watchSource").value, category: $("watchCat").value })
      });
      $("watchQ").value = "";
      renderWatches((await api("/api/admin/discovery/watches")).watches || []);
      toast("Veille enregistrée.");
    } catch (err) { toast(err.message); }
  });

  /* ----- Catégories ----- */
  async function cats() {
    const root = $("tab-cats");
    try {
      const s = await api("/api/admin/stats");
      const m = new Map((s.byCategory || []).map((c) => [c.name || c.category, c]));
      root.replaceChildren(el("div", { class: "card2" }, el("h3", { text: "Catégories du catalogue" }),
        table([["Catégorie"], ["Ressources", 1], ["Téléchargements", 1], ["Page publique"]], (cfg.categories || []).map((c) => [c, (m.get(c) || {}).count || 0, (m.get(c) || {}).downloads || 0, "/c/" + c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")])),
        el("p", { class: "muted", text: "Pour déplacer une ressource dans une autre catégorie, ouvrez-la depuis l’onglet Ressources et changez sa catégorie." })));
    } catch (e) { root.replaceChildren(el("p", { class: "msg err", text: e.message })); }
  }

  /* ----- Ressources ----- */
  const L = { page: 1, hasMore: false, seq: 0 };
  async function loadItems(replace) {
    const seq = ++L.seq;
    const page = replace ? 1 : L.page + 1;
    const p = new URLSearchParams({ page });
    if ($("fq").value.trim()) p.set("q", $("fq").value.trim());
    if ($("fcat").value) p.set("category", $("fcat").value);
    if ($("fst").value !== "all") p.set("status", $("fst").value);
    try {
      const d = await api("/api/admin/assets?" + p);
      if (seq !== L.seq) return;
      L.page = page; L.hasMore = d.hasMore;
      const rows = $("rows");
      if (replace) rows.replaceChildren();
      d.items.forEach((a) => rows.append(row(a)));
      $("moreItems").hidden = !d.hasMore;
      $("itemsLine").textContent = d.total ? `${d.total} ressource${d.total > 1 ? "s" : ""}` : "Aucune ressource ne correspond à ces filtres.";
    } catch (e) { $("itemsLine").textContent = e.message; }
  }
  const badge = (a) => el("span", { class: "badge " + (a.published ? "on" : "off"), text: a.published ? "Publiée" : "Non publiée" });
  function row(a) {
    const li = el("li", { class: "row", "data-id": a.id });
    const fill = (a) => {
      li.replaceChildren(
        el("img", { src: a.thumb, alt: "", loading: "lazy" }),
        el("div", {}, el("h3", { text: a.title }, badge(a), a.imported ? el("span", { class: "badge imp", text: "Importée" }) : null), el("p", { text: `${a.category} · ${String(a.format || "").toUpperCase()} · ${a.width}×${a.height} · ${fmtSize(a.size)} · ${a.downloads || 0} téléch.` })),
        el("div", { class: "acts" },
          el("button", { class: "btn small", type: "button", text: "Modifier", onclick: () => edit(a, fill) }),
          el("button", { class: "btn small", type: "button", text: a.published ? "Dépublier" : "Publier", onclick: async () => {
            try { const r = await api("/api/admin/assets/" + a.id, { method: "PATCH", body: JSON.stringify({ published: !a.published }) }); Object.assign(a, r.item); fill(a); toast(a.published ? "Publiée" : "Dépubliée"); } catch (e) { toast(e.message); }
          } }),
          a.published ? el("a", { class: "btn small", href: "/a/" + a.slug, target: "_blank", rel: "noopener", text: "Voir" }) : null,
          el("button", { class: "btn small danger", type: "button", text: "Supprimer", onclick: async () => {
            const ok = await askConfirm("Supprimer la ressource ?", `Supprimer définitivement « ${a.title} » ? Cette action est irréversible.`, "Supprimer");
            if (!ok) return;
            try { await api("/api/admin/assets/" + a.id, { method: "DELETE" }); li.remove(); toast("Ressource supprimée"); } catch (e) { toast(e.message); }
          } })
        )
      );
    };
    fill(a);
    return li;
  }
  let ft;
  $("fq").addEventListener("input", () => { clearTimeout(ft); ft = setTimeout(() => loadItems(true), 250); });
  $("fcat").addEventListener("change", () => loadItems(true));
  $("fst").addEventListener("change", () => loadItems(true));
  $("moreItems").addEventListener("click", () => loadItems(false));

  /* ----- Édition ----- */
  const dlg = $("editDlg");
  let cur = null, curFill = null;
  function edit(a, fill) {
    cur = a; curFill = fill;
    $("ePrev").src = a.thumb;
    $("eTitle").value = a.title;
    $("eCat").value = a.category;
    $("eDesc").value = a.description || "";
    $("eTags").value = (a.tags || []).join(", ");
    $("ePub").checked = a.published;
    $("eMsg").textContent = "";
    $("eTech").replaceChildren(...[["Format", String(a.format || "").toUpperCase()], ["Dimensions", `${a.width} × ${a.height} px`], ["Poids", fmtSize(a.size)], ["Téléchargements", a.downloads || 0], ["Favoris", a.likes || 0], ["Ajoutée", fmtDate(a.created_at)], ["Fichier", a.file_path]].flatMap(([k, v]) => [el("dt", { text: k }), el("dd", { text: String(v) })]));
    dlg.showModal();
  }
  $("eCancel").addEventListener("click", () => dlg.close());
  $("eForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const b = $("eSave"); b.disabled = true;
    try {
      const r = await api("/api/admin/assets/" + cur.id, { method: "PATCH", body: JSON.stringify({ title: $("eTitle").value, category: $("eCat").value, description: $("eDesc").value, tags: $("eTags").value.split(",").map((s) => s.trim()).filter(Boolean), published: $("ePub").checked }) });
      Object.assign(cur, r.item);
      curFill(cur);
      dlg.close();
      toast("Modifications enregistrées");
    } catch (err) { $("eMsg").className = "msg err"; $("eMsg").textContent = err.message; } finally { b.disabled = false; }
  });

  /* ----- Ajout direct (Supabase Storage) ----- */
  $("uFile").addEventListener("change", (e) => { const f = e.target.files[0]; $("uPreviewRow").hidden = !(f && /\.psd$/i.test(f.name)); });
  const loadImg = (file) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Image illisible : " + file.name)); };
    img.src = url;
  });
  const toBlob = (c, t, q) => new Promise((r) => c.toBlob(r, t, q));
  async function prepare(file) {
    const { img, url } = await loadImg(file);
    const w = img.naturalWidth || 800, h = img.naturalHeight || 800;
    const tw = Math.min(640, w), th = Math.max(1, Math.round(h * tw / w));
    const c = document.createElement("canvas"); c.width = tw; c.height = th; c.getContext("2d").drawImage(img, 0, 0, tw, th);
    const s = document.createElement("canvas"); s.width = s.height = 8;
    const sx = s.getContext("2d", { willReadFrequently: true }); sx.drawImage(img, 0, 0, 8, 8);
    const px = sx.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
    const n = px.length / 4, hex = (v) => Math.round(v / n).toString(16).padStart(2, "0");
    const blob = await toBlob(c, "image/webp", 0.78);
    URL.revokeObjectURL(url);
    if (!blob) throw new Error("Impossible de créer la miniature");
    return { w, h, color: "#" + hex(r) + hex(g) + hex(b), thumb: blob };
  }
  async function psdSize(file) {
    const v = new DataView(await file.slice(0, 26).arrayBuffer());
    if (v.getUint32(0) !== 943870035) throw new Error("Fichier PSD invalide");
    return { h: v.getUint32(14), w: v.getUint32(18) };
  }
  async function putSigned(url, blob, fail) {
    const body = new FormData(); body.append("cacheControl", "31536000"); body.append("", blob);
    const r = await fetch(url, { method: "PUT", body, headers: { "x-upsert": "false" } });
    if (!r.ok) throw new Error(fail + " (" + r.status + ")");
  }
  $("uForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("uMsg"), btn = $("uSubmit"), fd = new FormData(e.target);
    const file = fd.get("file"), prev = fd.get("preview");
    const say = (t, err) => { msg.className = "msg" + (err ? " err" : ""); msg.textContent = t; };
    btn.disabled = true;
    try {
      const ext = (file.name.split(".").pop() || "").toLowerCase().replace("jpeg", "jpg");
      const isPsd = ext === "psd";
      if (isPsd && !(prev && prev.size)) throw new Error("Un PSD nécessite une image d’aperçu");
      say("Préparation de l’aperçu…");
      const info = await prepare(isPsd ? prev : file);
      if (isPsd) { const d = await psdSize(file); info.w = d.w; info.h = d.h; }
      say("Autorisation d’envoi…");
      const urls = await api("/api/admin/upload-urls", { method: "POST", body: JSON.stringify({ format: ext }) });
      if (file.size > urls.maxMb * 1048576) throw new Error(`Fichier trop lourd (max ${urls.maxMb} Mo)`);
      say("Envoi du fichier…");
      await putSigned(urls.file.url, file, "Échec de l’envoi du fichier");
      await putSigned(urls.thumb.url, info.thumb, "Échec de l’envoi de la miniature");
      say("Enregistrement…");
      await api("/api/admin/assets", { method: "POST", body: JSON.stringify({ title: fd.get("title"), description: fd.get("description"), category: fd.get("category"), tags: String(fd.get("tags") || "").split(","), format: urls.format, filePath: urls.file.path, thumbPath: urls.thumb.path, width: info.w, height: info.h, size: file.size, color: info.color, published: fd.get("published") === "on" }) });
      e.target.reset(); $("uPreviewRow").hidden = true; say("Ressource enregistrée.");
      msg.className = "msg ok";
      toast("Ressource ajoutée");
    } catch (err) { say(err.message, true); } finally { btn.disabled = !cfg.uploadEnabled; }
  });

  // Boot: inspect admin auth status first (first-run setup vs login)
  fetch("/api/admin/status")
    .then((r) => r.json())
    .then((st) => showAuthScreen(st))
    .catch(() => showAuthScreen({ configured: true }));
})();
