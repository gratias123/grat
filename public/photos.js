"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const root = $("resVault");
  if (!root) return;

  const RES = window.GL_RES || { colors: [], vectors: [], palettes: [], fonts: [], formats: [] };
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) {
      if (kid !== null && kid !== undefined && kid !== false) {
        n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
      }
    }
    return n;
  };

  let toastTimer;
  const notify = (msg) => {
    let t = $("rtoast");
    if (!t) {
      t = el("div", { id: "rtoast", class: "rtoast", role: "status", "aria-live": "polite" });
      document.body.append(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  };

  const url = new URL(location.href);
  const initialTab = url.searchParams.get("onglet") || (url.searchParams.get("q") ? "photos" : "elements");
  const validTabs = new Set(["elements", "photos", "textures", "palettes", "fonts", "formats"]);
  const state = {
    tab: validTabs.has(initialTab) ? initialTab : "elements",
    vecColor: "#D4AF37",
    vecCat: "",
    vecQ: "",
    fontSample: "Éclat, Qualité & Élégance — 2026"
  };

  const buildSvgMarkup = (item, color, size = 1200) => {
    const inner = item.svg.replace(/CURRENT/g, color);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">${inner}</svg>`;
  };

  const downloadBlob = (blob, filename) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  };

  const downloadSvg = (item) => {
    const markup = buildSvgMarkup(item, state.vecColor, 512);
    downloadBlob(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }), `gratlab-${item.id}.svg`);
    notify(`SVG téléchargé : ${item.name}`);
  };

  const downloadPng = (item) => {
    const markup = buildSvgMarkup(item, state.vecColor, 1200);
    const svgBlob = new Blob([markup], { type: "image/svg+xml;charset=utf-8" });
    const u = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 1200;
      c.height = 1200;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, 1200, 1200);
      URL.revokeObjectURL(u);
      c.toBlob((blob) => {
        if (!blob) return notify("Export PNG impossible.");
        downloadBlob(blob, `gratlab-${item.id}.png`);
        notify(`PNG transparent HD (1200 px) téléchargé : ${item.name}`);
      }, "image/png");
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      notify("Export PNG impossible pour cet élément.");
    };
    img.src = u;
  };

  const copyText = async (txt, msg) => {
    try {
      await navigator.clipboard.writeText(txt);
      notify(msg);
    } catch {
      notify("Copie impossible dans ce navigateur.");
    }
  };

  // --- TAB 1: ÉLÉMENTS PNG / SVG TRANSPARENTS ---
  function renderElements() {
    const host = $("rvElements");
    if (!host) return;
    const cats = [...new Set(RES.vectors.map((v) => v.cat))];

    const swatchBar = el("div", { class: "rv-swbar" },
      el("span", { class: "rv-lbl", text: "Couleur" }),
      RES.colors.map(([name, hex]) => el("button", {
        type: "button",
        class: "rv-sw" + (state.vecColor.toLowerCase() === hex.toLowerCase() ? " on" : ""),
        style: `background:${hex}`,
        title: `${name} (${hex})`,
        "aria-label": `Choisir ${name}`,
        onclick: () => { state.vecColor = hex; renderElements(); }
      })),
      el("input", {
        type: "color",
        value: state.vecColor,
        class: "rv-pick",
        "aria-label": "Couleur personnalisée",
        oninput: (e) => {
          state.vecColor = e.target.value;
          const isWhite = state.vecColor.toLowerCase() === "#ffffff";
          host.querySelectorAll(".rv-sw").forEach((sw) => sw.classList.remove("on"));
          host.querySelectorAll("[data-vec-svg]").forEach((box) => {
            const it = RES.vectors.find((v) => v.id === box.dataset.vecSvg);
            box.classList.toggle("dark-bg", isWhite);
            if (it) box.innerHTML = buildSvgMarkup(it, state.vecColor, 100);
          });
          host.querySelectorAll("a[data-vec-studio]").forEach((a) => {
            a.href = `/studio/new?vec=${encodeURIComponent(a.dataset.vecStudio)}&c=${encodeURIComponent(state.vecColor)}`;
          });
        }
      })
    );

    const searchInput = el("input", {
      type: "search",
      value: state.vecQ,
      class: "rv-q",
      placeholder: "Chercher : WhatsApp, badge, sceau, couronne, colombe, flèche…",
      "aria-label": "Filtrer les éléments graphiques"
    });
    const grid = el("ul", { class: "rv-vgrid" });

    const drawGrid = () => {
      const qn = state.vecQ.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
      const filtered = RES.vectors.filter((v) => {
        if (state.vecCat && v.cat !== state.vecCat) return false;
        if (!qn) return true;
        return (v.name + " " + v.cat).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(qn);
      });
      if (!filtered.length) {
        grid.replaceChildren(el("li", { class: "rv-empty", text: "Aucun élément ne correspond à ce filtre." }));
        return;
      }
      const isWhite = state.vecColor.toLowerCase() === "#ffffff";
      grid.replaceChildren(...filtered.map((item) =>
        el("li", { class: "rv-vcard" },
          el("div", {
            class: "rv-vprev" + (isWhite ? " dark-bg" : ""),
            "data-vec-svg": item.id,
            html: buildSvgMarkup(item, state.vecColor, 100)
          }),
          el("div", { class: "rv-vmeta" },
            el("strong", { text: item.name }),
            el("span", { text: item.cat })
          ),
          el("div", { class: "rv-vact" },
            el("button", { type: "button", class: "btn primary sm", text: "PNG", title: "Télécharger en PNG transparent 1200×1200 px", onclick: () => downloadPng(item) }),
            el("button", { type: "button", class: "btn sm", text: "SVG", title: "Télécharger en vecteur SVG", onclick: () => downloadSvg(item) }),
            el("button", { type: "button", class: "btn sm", text: "Copier", title: "Copier le code SVG", onclick: () => copyText(buildSvgMarkup(item, state.vecColor, 512), `SVG copié : ${item.name}`) }),
            el("a", { class: "btn sm", "data-vec-studio": item.id, href: `/studio/new?vec=${encodeURIComponent(item.id)}&c=${encodeURIComponent(state.vecColor)}`, text: "Studio", title: "Insérer cet élément comme calque image SVG dans GratLab Studio" })
          )
        )
      ));
    };

    searchInput.addEventListener("input", () => { state.vecQ = searchInput.value; drawGrid(); });

    const catRow = el("ul", { class: "chips scroll" },
      [["", "Tout (" + RES.vectors.length + ")"], ...cats.map((c) => [c, c])].map(([val, lbl]) =>
        el("li", {},
          el("button", {
            type: "button",
            class: "chip",
            "aria-current": state.vecCat === val ? "true" : false,
            text: lbl,
            onclick: () => { state.vecCat = val; renderElements(); }
          })
        )
      )
    );

    host.replaceChildren(
      el("div", { class: "rv-toolbar" }, searchInput, swatchBar),
      catRow,
      el("p", { class: "result-line", text: "Ces éléments s’insèrent dans le Studio comme calques image SVG haute netteté (recolorables avant insertion, non éditables en tracés Bézier individuels). Leur qualité vectorielle est conservée à l’export SVG." }),
      grid
    );
    drawGrid();
  }

  // --- TAB 4: PALETTES DE COULEURS ---
  function renderPalettes() {
    const host = $("rvPalettes");
    if (!host) return;
    host.replaceChildren(
      el("p", { class: "result-line", text: `${RES.palettes.length} palettes conçues pour l’affichage mobile, les réseaux sociaux et l’impression. Cliquez sur une couleur pour copier son code HEX. Le bouton Studio initialise une composition de départ simple aux couleurs choisies.` }),
      el("div", { class: "rv-pgrid" },
        RES.palettes.map((pal) => {
          const cssVars = pal.colors.map((c, i) => `--c${i + 1}: ${c};`).join(" ");
          return el("article", { class: "rv-pcard" },
            el("div", { class: "rv-pstrip" },
              pal.colors.map((hex) =>
                el("button", {
                  type: "button",
                  class: "rv-pcol",
                  style: `background:${hex}`,
                  title: `Copier ${hex}`,
                  "aria-label": `Copier la couleur ${hex}`,
                  onclick: () => copyText(hex, `Couleur copiée : ${hex}`)
                }, el("span", { text: hex }))
              )
            ),
            el("div", { class: "rv-pfoot" },
              el("div", {},
                el("strong", { text: pal.name }),
                el("span", { text: pal.use })
              ),
              el("div", { class: "rv-pbtns" },
                el("button", {
                  type: "button",
                  class: "btn sm",
                  text: "Copier CSS",
                  onclick: () => copyText(`:root { ${cssVars} }`, `Palette CSS copiée : ${pal.name}`)
                }),
                el("a", {
                  class: "btn primary sm",
                  href: `/studio/new?palette=${encodeURIComponent(pal.colors.join(","))}&n=${encodeURIComponent(pal.name)}`,
                  text: "Ouvrir la base",
                  title: "Initialiser une composition de départ simple avec cette palette dans GratLab Studio"
                })
              )
            )
          );
        })
      )
    );
  }

  // --- TAB 5: POLICES (.TTF LOCALES) ---
  let fontsLoaded = false;
  function loadLocalFonts() {
    if (fontsLoaded) return;
    fontsLoaded = true;
    for (const f of RES.fonts) {
      for (const [lbl, path] of f.weights) {
        const wt = /800/.test(lbl) ? "800" : /700/.test(lbl) ? "700" : /600/.test(lbl) ? "600" : /500/.test(lbl) ? "500" : "400";
        const style = /Italique/i.test(lbl) ? "italic" : "normal";
        const face = new FontFace(f.name, `url(${path})`, { weight: wt, style });
        face.load().then((ff) => document.fonts.add(ff)).catch(() => {});
      }
    }
  }

  function renderFonts() {
    const host = $("rvFonts");
    if (!host) return;
    loadLocalFonts();
    const previewInput = el("input", {
      type: "text",
      value: state.fontSample,
      class: "rv-q",
      placeholder: "Tapez votre propre texte pour tester toutes les polices…",
      "aria-label": "Texte d'aperçu des polices"
    });
    const list = el("div", { class: "rv-fgrid" });
    const draw = () => {
      list.replaceChildren(...RES.fonts.map((f) =>
        el("article", { class: "rv-fcard" },
          el("div", { class: "rv-fhead" },
            el("div", {},
              el("strong", { text: f.name }),
              el("span", { text: f.role })
            )
          ),
          el("p", {
            class: "rv-fsample",
            style: `font-family:${f.css};font-weight:${f.name === "Syne" || f.name === "Bricolage Grotesque" ? 700 : 400}`,
            text: state.fontSample || f.sample
          }),
          el("div", { class: "rv-fdls" },
            f.weights.map(([lbl, href]) =>
              el("a", { class: "btn sm", href, download: "", text: `${lbl} (.ttf)` })
            )
          )
        )
      ));
    };
    previewInput.addEventListener("input", () => { state.fontSample = previewInput.value; draw(); });
    host.replaceChildren(
      el("div", { class: "rv-toolbar" }, previewInput),
      list
    );
    draw();
  }

  // --- TAB 6: FORMATS & GRILLES ---
  function renderFormats() {
    const host = $("rvFormats");
    if (!host) return;
    host.replaceChildren(
      el("p", { class: "result-line", text: "Ouvrez directement un document vierge aux dimensions exactes dans GratLab Studio." }),
      el("div", { class: "rv-mgrid" },
        RES.formats.map((fm) => {
          const maxSide = Math.max(fm.w, fm.h);
          const pw = Math.round((fm.w / maxSide) * 68);
          const ph = Math.round((fm.h / maxSide) * 68);
          return el("article", { class: "rv-mcard" },
            el("div", { class: "rv-mprev" },
              el("span", { class: "rv-mbox", style: `width:${pw}px;height:${ph}px`, text: fm.ratio })
            ),
            el("div", { class: "rv-minfo" },
              el("strong", { text: fm.name }),
              el("span", { text: `${fm.w} × ${fm.h} px · ${fm.use}` })
            ),
            el("a", { class: "btn primary sm", href: `/studio/new?f=${fm.w}x${fm.h}`, text: "Créer dans le Studio" })
          );
        })
      )
    );
  }

  // --- TABS 2 & 3: PHOTOS & TEXTURES (Local instant library) ---
  const grid = $("pg");
  const pst = { q: "", o: "", t: "photo", page: 1, hasMore: false, seq: 0, busy: false, items: [], loadedFor: "" };
  const credit = (a) => `Visuel : ${a.creator || "GratLab"} · ${a.source} · ${a.license}`;
  const status = (t) => { const s = $("pstatus"); if (s) s.textContent = t; };
  const show = (id, on) => { const n = $(id); if (n) n.hidden = !on; };

  function paintPhotos(items) {
    for (const a of items) {
      const i = pst.items.push(a) - 1;
      const ratio = a.w && a.h ? Math.min(1.8, Math.max(0.6, a.w / a.h)) : 1.2;
      const eager = i < 8;
      const img = el("img", { src: a.thumb || `/photos/img/${a.id}?s=thumb`, alt: a.title, loading: eager ? "eager" : "lazy", fetchpriority: eager ? "high" : "auto", decoding: "async" });
      const b = el("button", { type: "button", "data-i": i, "aria-label": `${a.title}, ouvrir le détail`, style: `aspect-ratio:${ratio.toFixed(3)}` }, img, el("span", { class: "pcap", text: a.title }));
      img.addEventListener("error", () => b.classList.add("broken"));
      grid.append(el("li", { class: "pitem" }, b));
    }
  }

  async function loadPhotos(replace) {
    if (!grid) return;
    if (pst.busy && !replace) return;
    const seq = ++pst.seq;
    pst.busy = true;
    show("perr", false);
    show("pempty", false);
    show("pmore", false);
    if (replace) {
      pst.page = 1;
      pst.items = [];
      grid.replaceChildren();
      for (let i = 0; i < 12; i++) grid.append(el("li", { class: "pitem skel", "aria-hidden": "true", style: `aspect-ratio:${[1, 1.4, 0.75, 1.2][i % 4]}` }));
      status("Chargement…");
    } else $("pmore").disabled = true;

    const p = new URLSearchParams({ q: pst.q, page: pst.page, o: pst.o, t: pst.t });
    try {
      const r = await fetch("/api/photos?" + p);
      const d = await r.json().catch(() => ({}));
      if (seq !== pst.seq) return;
      if (!r.ok) throw new Error(d.error || "Erreur");
      grid.querySelectorAll(".skel").forEach((n) => n.remove());
      paintPhotos(d.items || []);
      pst.hasMore = !!d.hasMore;
      pst.loadedFor = `${pst.t}|${pst.q}|${pst.o}`;
      status(pst.items.length ? `${pst.items.length} visuel${pst.items.length > 1 ? "s" : ""} affichés${pst.q ? ` pour « ${pst.q} »` : " — chargement local instantané"}` : "");
      show("pempty", !pst.items.length);
      show("pmore", pst.hasMore);
    } catch (e) {
      if (seq !== pst.seq) return;
      grid.querySelectorAll(".skel").forEach((n) => n.remove());
      status("");
      if (!pst.items.length) { $("perrText").textContent = e.message || "Impossible de charger les visuels."; show("perr", true); }
      else show("pmore", true);
    } finally {
      if (seq === pst.seq) { pst.busy = false; if ($("pmore")) $("pmore").disabled = false; }
    }
  }

  function searchPhotos(q) {
    pst.q = q;
    if ($("pq")) $("pq").value = q;
    document.querySelectorAll("#ptopics .chip").forEach((c) => c.toggleAttribute("aria-current", c.dataset.q.toLowerCase() === q.toLowerCase()));
    loadPhotos(true);
  }

  // Bind photo controls
  if ($("pf")) $("pf").addEventListener("submit", (e) => { e.preventDefault(); searchPhotos($("pq").value.trim()); });
  if ($("po")) $("po").addEventListener("change", (e) => { pst.o = e.target.value; loadPhotos(true); });
  if ($("pt")) $("pt").addEventListener("change", (e) => { pst.t = e.target.value; loadPhotos(true); });
  if ($("ptopics")) $("ptopics").addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) searchPhotos(b.dataset.q); });
  if ($("pmore")) $("pmore").addEventListener("click", () => { pst.page++; loadPhotos(false); });
  if ($("pretry")) $("pretry").addEventListener("click", () => loadPhotos(true));

  const dlg = $("pdlg");
  let cur = null;
  if (grid && dlg) {
    grid.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-i]");
      if (!b) return;
      cur = pst.items[Number(b.dataset.i)];
      if (!cur) return;
      const big = $("pdimg");
      big.alt = cur.title;
      big.src = cur.thumb || `/photos/img/${cur.id}?s=thumb`;
      const fullUrl = cur.full || `/photos/img/${cur.id}?s=full`;
      const full = new Image();
      full.onload = () => { if (cur && big.alt === cur.title) big.src = full.src; };
      full.src = fullUrl;
      $("pdtitle").textContent = cur.title;
      $("pdcredit").textContent = credit(cur);
      $("pdstudio").href = `/studio/new?photo=${encodeURIComponent(cur.id)}${cur.w && cur.h ? `&r=${cur.w}x${cur.h}` : ""}`;
      $("pddl").href = cur.local ? fullUrl : `/photos/img/${cur.id}?s=full&dl=1`;
      const src = $("pdsrc");
      src.hidden = !cur.landing;
      if (cur.landing) src.href = cur.landing;
      $("pdlic").textContent = cur.license === "CC0" ? "Usage libre personnel et commercial, sans crédit obligatoire." : `Licence : ${cur.license}.`;
      dlg.showModal();
    });
    $("pclose").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => { cur = null; $("pdimg").removeAttribute("src"); });
    $("pdcopy").addEventListener("click", () => cur && copyText(credit(cur), "Crédit copié."));
  }

  // --- TAB SWITCHER ---
  function switchTab(tab) {
    state.tab = validTabs.has(tab) ? tab : "elements";
    document.querySelectorAll("#rvTabs [data-rtab]").forEach((b) => {
      const on = b.dataset.rtab === state.tab;
      b.setAttribute("aria-selected", String(on));
      b.classList.toggle("on", on);
    });
    const showPhotos = state.tab === "photos" || state.tab === "textures";
    show("rvElements", state.tab === "elements");
    show("photos", showPhotos);
    show("rvPalettes", state.tab === "palettes");
    show("rvFonts", state.tab === "fonts");
    show("rvFormats", state.tab === "formats");

    const u = new URL(location.href);
    u.searchParams.set("onglet", state.tab);
    history.replaceState(null, "", u);

    if (state.tab === "elements") renderElements();
    else if (state.tab === "palettes") renderPalettes();
    else if (state.tab === "fonts") renderFonts();
    else if (state.tab === "formats") renderFormats();
    else if (state.tab === "photos") {
      pst.t = "photo";
      if ($("pt")) $("pt").value = "photo";
      const qInit = (url.searchParams.get("q") || "").trim();
      if (!pst.items.length || !pst.loadedFor.startsWith("photo|")) searchPhotos(pst.q || qInit);
    } else if (state.tab === "textures") {
      pst.t = "texture";
      if ($("pt")) $("pt").value = "texture";
      if (!pst.items.length || !pst.loadedFor.startsWith("texture|")) searchPhotos("");
    }
  }

  const tabBar = $("rvTabs");
  if (tabBar) {
    tabBar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-rtab]");
      if (b) switchTab(b.dataset.rtab);
    });
  }

  switchTab(state.tab);
})();
