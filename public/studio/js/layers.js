"use strict";
(() => {
  const GL = window.GL;
  const ed = GL.ed;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const svgIcon = (d, size = 15, fill = false) => {
    const s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("width", String(size));
    s.setAttribute("height", String(size));
    s.setAttribute("fill", fill ? "currentColor" : "none");
    if (!fill) {
      s.setAttribute("stroke", "currentColor");
      s.setAttribute("stroke-width", "1.9");
      s.setAttribute("stroke-linecap", "round");
      s.setAttribute("stroke-linejoin", "round");
    }
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = d;
    return s;
  };

  const IC = {
    eyeOn: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 10.6a3 3 0 0 0 4.2 4.2"/><path d="M9.9 5.2A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2"/><path d="M6.6 6.6C4 8.3 2 12 2 12s3.5 7 10 7c1.6 0 3-.3 4.3-.9"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.5"/>',
    folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m18 15-6-6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    dup: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    solo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    grip: '<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'
  };

  const BLEND_MODES = [
    ["source-over", "Normal"],
    ["multiply", "Produit"],
    ["screen", "Superposition"],
    ["overlay", "Incrustation"],
    ["darken", "Obscurcir"],
    ["lighten", "Éclaircir"],
    ["soft-light", "Lumière tamisée"],
    ["hard-light", "Lumière crue"],
    ["color-dodge", "Densité -"],
    ["color-burn", "Densité +"]
  ];
  const BLEND_LABEL = Object.fromEntries(BLEND_MODES);

  const GROUP_META = {
    "05_TITRES": { label: "Titres", order: 1 },
    "06_TEXTES": { label: "Textes", order: 2 },
    "09_LOGOS": { label: "Logos & badges", order: 3 },
    "10_COORDONNEES": { label: "Coordonnées", order: 4 },
    "08_ELEMENTS_DECORATIFS": { label: "Décors & accents", order: 5 },
    "07_FORMES": { label: "Formes & cadres", order: 6 },
    "03_IMAGES_PRINCIPALES": { label: "Photos principales", order: 7 },
    "04_IMAGES_SECONDAIRES": { label: "Photos secondaires", order: 8 },
    "02_TEXTURES": { label: "Textures", order: 9 },
    "01_BACKGROUND": { label: "Arrière-plan", order: 10 },
    "00_GUIDES": { label: "Guides", order: 11 }
  };

  const st = {
    sub: "layers", // "layers" | "pages"
    view: "stack", // "stack" | "groups"
    filter: "all", // "all" | "text" | "image" | "shape" | "decor"
    q: "",
    collapsed: new Set()
  };

  const isText = (o) => String(o.type || "").toLowerCase() === "textbox";
  const isImage = (o) => {
    const t = String(o.type || "").toLowerCase();
    return t === "image" || t === "fabricimage";
  };
  const isGroup = (o) => String(o.type || "").toLowerCase() === "group";
  const kindOf = (o) => {
    if (isText(o)) return "text";
    if (isImage(o)) return "image";
    if (isGroup(o)) return "group";
    if (o.glGroup === "08_ELEMENTS_DECORATIFS") return "decor";
    return "shape";
  };

  function inferGroupKey(o) {
    if (o.glGroup && GROUP_META[o.glGroup]) return o.glGroup;
    if (isText(o)) return (o.fontSize || 0) >= 42 ? "05_TITRES" : "06_TEXTES";
    if (isImage(o)) return "03_IMAGES_PRINCIPALES";
    const nm = String(o.glName || "").toLowerCase();
    if (nm.includes("fond") || nm.includes("background") || nm.includes("arriere")) return "01_BACKGROUND";
    if (nm.includes("logo") || nm.includes("badge")) return "09_LOGOS";
    if (nm.includes("texture") || nm.includes("grain") || nm.includes("motif")) return "02_TEXTURES";
    return "07_FORMES";
  }

  function layerTitle(o) {
    if (isText(o)) {
      const firstLine = String(o.text || "").replace(/\s+/g, " ").trim();
      return firstLine ? firstLine.slice(0, 40) : o.glName || "Texte vide";
    }
    if (o.glName && o.glName.trim()) return o.glName.trim();
    if (isImage(o)) return "Image";
    if (isGroup(o)) return "Groupe";
    const t = String(o.type || "").toLowerCase();
    if (t === "rect") return "Rectangle";
    if (t === "ellipse") return "Cercle / Ellipse";
    if (t === "path") return "Forme vectorielle";
    return "Calque";
  }

  function hexLum(c) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(c || "").trim());
    if (!m) return null;
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function layerMeta(o) {
    const parts = [];
    const w = Math.round((o.getScaledWidth && o.getScaledWidth()) || o.width || 0);
    const hh = Math.round((o.getScaledHeight && o.getScaledHeight()) || o.height || 0);
    if (isText(o)) {
      parts.push(o.fontFamily || "Texte");
      parts.push(`${Math.round(o.fontSize || 0)} px`);
    } else if (isImage(o)) {
      parts.push(o.glReplace ? "Emplacement photo" : "Photo");
      if (w && hh) parts.push(`${w}×${hh}`);
    } else if (isGroup(o)) {
      const n = o.getObjects ? o.getObjects().length : 0;
      parts.push(`Groupe · ${n} élém.`);
    } else {
      const t = String(o.type || "").toLowerCase();
      parts.push(t === "rect" ? "Rectangle" : t === "ellipse" ? "Ellipse" : "Vecteur");
      if (o.glGradient) parts.push("Dégradé");
      else if (w && hh) parts.push(`${w}×${hh}`);
    }
    const bm = o.globalCompositeOperation || "source-over";
    if (bm !== "source-over") parts.push(BLEND_LABEL[bm] || bm);
    const op = Math.round((o.opacity ?? 1) * 100);
    if (op < 100) parts.push(`${op} %`);
    return parts.join(" · ");
  }

  function buildThumb(o) {
    const h = GL.h;
    const wrap = h("span", { class: "lyp-th" });
    if (isImage(o)) {
      const src = o.glSrc || "";
      if (src) {
        const im = h("img", { src, alt: "", loading: "lazy" });
        if (o.glClipShape === "circle" || o.glClipShape === "ellipse") im.style.borderRadius = "50%";
        else if (o.glRx > 0) im.style.borderRadius = Math.min(10, Math.round(o.glRx / 4)) + "px";
        wrap.append(im);
      } else {
        wrap.classList.add("lyp-th-img");
        wrap.textContent = "IMG";
      }
      return wrap;
    }
    if (isText(o)) {
      const col = typeof o.fill === "string" && /^#/.test(o.fill) ? o.fill : "#F4F6FA";
      const lum = hexLum(col);
      wrap.classList.add("lyp-th-txt");
      wrap.style.background = lum !== null && lum > 0.65 ? "#171B24" : "#E9ECF2";
      wrap.style.color = col;
      if (o.fontFamily) wrap.style.fontFamily = `'${o.fontFamily}', sans-serif`;
      wrap.textContent = "T";
      return wrap;
    }
    if (isGroup(o)) {
      wrap.classList.add("lyp-th-grp");
      wrap.append(svgIcon(IC.folder, 18));
      return wrap;
    }
    // Shape / vector miniature faithful to fill/gradient/stroke
    const t = String(o.type || "").toLowerCase();
    const g = o.glGradient;
    let bg = "";
    if (g && Array.isArray(g.stops) && g.stops.length >= 2) {
      const a = g.angle ?? 180;
      const s0 = g.stops[0][1];
      const s1 = g.stops[g.stops.length - 1][1];
      bg = g.type === "radial" ? `radial-gradient(circle, ${s0}, ${s1})` : `linear-gradient(${a}deg, ${s0}, ${s1})`;
    } else if (typeof o.fill === "string" && o.fill !== "none") {
      bg = o.fill;
    }
    const shape = h("span", { class: "lyp-th-shp" });
    if (bg) shape.style.background = bg;
    if (o.stroke && typeof o.stroke === "string") {
      shape.style.border = `2px solid ${o.stroke}`;
    } else if (!bg) {
      shape.style.border = "1.5px dashed rgba(255,255,255,.45)";
    }
    if (t === "ellipse") shape.style.borderRadius = "50%";
    else if (t === "rect" && o.rx > 0) shape.style.borderRadius = Math.min(8, Math.max(2, Math.round(o.rx / 6))) + "px";
    else if (t === "path" && o.glPath) {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("width", "26");
      svg.setAttribute("height", "26");
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", o.glPath);
      p.setAttribute("fill", typeof o.fill === "string" && o.fill !== "none" ? o.fill : "none");
      if (o.stroke) {
        p.setAttribute("stroke", o.stroke);
        p.setAttribute("stroke-width", "6");
      } else if (typeof o.fill !== "string" || o.fill === "none") {
        p.setAttribute("stroke", "#F4F6FA");
        p.setAttribute("stroke-width", "6");
      }
      svg.append(p);
      wrap.append(svg);
      return wrap;
    }
    wrap.append(shape);
    return wrap;
  }

  function renameDialog(o, redraw) {
    const h = GL.h;
    const inp = h("input", {
      type: "text",
      maxlength: "60",
      value: o.glName || layerTitle(o),
      "aria-label": "Nom du calque",
      style: "width:100%;height:38px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg)"
    });
    const grpSel = h(
      "select",
      {
        "aria-label": "Dossier Photoshop",
        style: "width:100%;height:38px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg)"
      },
      ...Object.entries(GROUP_META)
        .sort((a, b) => a[1].order - b[1].order)
        .map(([k, v]) => h("option", { value: k, text: v.label, selected: (o.glGroup || inferGroupKey(o)) === k }))
    );
    GL.dialog(
      "Renommer & classer le calque",
      h("div", { class: "frow col" }, h("label", { class: "nf" }, h("span", { text: "Nom du calque" }), inp), h("label", { class: "nf" }, h("span", { text: "Dossier (export PSD)" }), grpSel)),
      [["Annuler", "", ""], ["Enregistrer", "ok", "primary"]]
    ).then((r) => {
      if (r === "ok") {
        o.glName = inp.value.trim().slice(0, 60);
        o.glGroup = grpSel.value;
        ed.commit("Renommage du calque");
        redraw();
      }
    });
    setTimeout(() => { inp.focus(); inp.select(); }, 40);
  }

  let dragObj = null;

  function renderLayerRow(o, allObjs, redraw, allowDrag) {
    const h = GL.h;
    const selected = ed.sel().includes(o);
    const hasFx = Boolean(o.shadow || (o.glFilters && Object.values(o.glFilters).some(Boolean)));
    const idx = allObjs.indexOf(o);
    const isHidden = !o.visible || !!o.glHidden;
    const li = h("li", {
      class: "lyp" + (selected ? " on" : "") + (isHidden ? " is-hid" : "") + (o.glLocked ? " is-lck" : ""),
      draggable: allowDrag && !o.glLocked ? "true" : "false",
      "data-glid": o.glId || ""
    });

    if (allowDrag) {
      li.addEventListener("dragstart", (e) => {
        if (o.glLocked) { e.preventDefault(); return; }
        dragObj = o;
        li.classList.add("dragging");
        try { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", o.glId || ""); } catch {}
      });
      li.addEventListener("dragend", () => {
        dragObj = null;
        li.classList.remove("dragging");
        document.querySelectorAll(".lyp.drop-top, .lyp.drop-bot").forEach((n) => n.classList.remove("drop-top", "drop-bot"));
      });
      li.addEventListener("dragover", (e) => {
        if (!dragObj || dragObj === o) return;
        e.preventDefault();
        const r = li.getBoundingClientRect();
        const topHalf = e.clientY < r.top + r.height / 2;
        li.classList.toggle("drop-top", topHalf);
        li.classList.toggle("drop-bot", !topHalf);
      });
      li.addEventListener("dragleave", () => {
        li.classList.remove("drop-top", "drop-bot");
      });
      li.addEventListener("drop", (e) => {
        e.preventDefault();
        const r = li.getBoundingClientRect();
        const topHalf = e.clientY < r.top + r.height / 2;
        li.classList.remove("drop-top", "drop-bot");
        if (!dragObj || dragObj === o) return;
        const fromIdx = allObjs.indexOf(dragObj);
        let toIdx = allObjs.indexOf(o);
        // Remember visual list is REVERSED (top row = highest z-index)
        const insertAbove = topHalf;
        if (insertAbove) toIdx = fromIdx < toIdx ? toIdx : toIdx + 1;
        else toIdx = fromIdx < toIdx ? toIdx - 1 : toIdx;
        ed.moveObjectTo(dragObj, toIdx);
        dragObj = null;
        redraw();
      });
    }

    const selectBtn = h(
      "button",
      {
        class: "lyp-main",
        type: "button",
        onclick: (e) => {
          if (e.shiftKey && ed.sel().length) {
            const cur = ed.sel().filter((x) => x !== o);
            const next = ed.sel().includes(o) ? cur : [...cur, o];
            ed.canvas.discardActiveObject();
            if (next.length === 1) ed.canvas.setActiveObject(next[0]);
            else if (next.length > 1) ed.canvas.setActiveObject(new fabric.ActiveSelection(next, { canvas: ed.canvas }));
          } else {
            ed.canvas.setActiveObject(o);
          }
          ed.canvas.requestRenderAll();
        },
        ondblclick: () => renameDialog(o, redraw)
      },
      buildThumb(o),
      h(
        "span",
        { class: "lyp-info" },
        h(
          "span",
          { class: "lyp-name" },
          h("span", { text: layerTitle(o) }),
          hasFx ? h("em", { class: "lyp-fx", title: "Effets (ombre ou filtres)", text: "fx" }) : null
        ),
        h("span", { class: "lyp-meta" + (o.glReplace ? " warn" : ""), text: layerMeta(o) })
      )
    );

    const actions = h(
      "span",
      { class: "lyp-act" },
      isText(o)
        ? h("button", {
            class: "ibtn xs",
            type: "button",
            title: "Modifier le texte",
            "aria-label": "Modifier le texte",
            onclick: (e) => {
              e.stopPropagation();
              ed.canvas.setActiveObject(o);
              ed.canvas.requestRenderAll();
              if (o.enterEditing) { o.enterEditing(); o.selectAll && o.selectAll(); }
            }
          }, svgIcon(IC.edit, 13))
        : null,
      h("button", {
        class: "ibtn xs" + (isHidden ? " off" : ""),
        type: "button",
        title: isHidden ? "Afficher le calque" : "Masquer le calque",
        "aria-label": isHidden ? "Afficher" : "Masquer",
        "aria-pressed": String(isHidden),
        onclick: (e) => {
          e.stopPropagation();
          o.glHidden = !isHidden;
          o.visible = isHidden;
          if (o.glHidden && ed.sel().includes(o)) ed.canvas.discardActiveObject();
          ed.canvas.requestRenderAll();
          ed.commit("Visibilité");
          redraw();
        }
      }, svgIcon(isHidden ? IC.eyeOff : IC.eyeOn, 14)),
      h("button", {
        class: "ibtn xs" + (o.glLocked ? " on" : ""),
        type: "button",
        title: o.glLocked ? "Déverrouiller" : "Verrouiller",
        "aria-label": o.glLocked ? "Déverrouiller" : "Verrouiller",
        "aria-pressed": String(!!o.glLocked),
        onclick: (e) => {
          e.stopPropagation();
          GL.setLock && GL.setLock(o, !o.glLocked);
          ed.commit("Verrouillage");
          redraw();
        }
      }, svgIcon(o.glLocked ? IC.lock : IC.unlock, 13))
    );

    if (allowDrag) {
      const grip = h("span", { class: "lyp-grip", title: "Glisser pour réorganiser", "aria-hidden": "true" }, svgIcon(IC.grip, 12, true));
      li.append(grip);
    }
    li.append(selectBtn, actions);
    if (idx === -1) li.style.opacity = "0.5";
    return li;
  }

  function renderPagesSub(box, redraw) {
    const h = GL.h;
    const grid = h("div", { class: "pages" });
    box.append(
      h(
        "div",
        { class: "lyp-pbar" },
        h("button", { class: "tbtn s", type: "button", text: "+ Nouvelle page", onclick: () => ed.addPage(false) }),
        h("button", { class: "tbtn s", type: "button", text: "Dupliquer", onclick: () => ed.addPage(true) })
      ),
      grid,
      h(
        "div",
        { class: "lyp-pbar" },
        h("button", { class: "tbtn s", type: "button", text: "← Avancer", disabled: ed.page === 0, onclick: () => ed.movePage(-1) }),
        h("button", { class: "tbtn s", type: "button", text: "Reculer →", disabled: ed.page === ed.doc.pages.length - 1, onclick: () => ed.movePage(1) }),
        h("button", {
          class: "tbtn s danger",
          type: "button",
          text: "Supprimer",
          disabled: ed.doc.pages.length < 2,
          onclick: async () => {
            if (await GL.confirm("Supprimer cette page ?", "Vous pourrez l’annuler avec Ctrl+Z.", "Supprimer")) ed.deletePage();
          }
        })
      )
    );
    ed.toDoc();
    for (let i = 0; i < ed.doc.pages.length; i++) {
      const b = h(
        "button",
        { class: "pg" + (i === ed.page ? " on" : ""), type: "button", "aria-label": "Page " + (i + 1), onclick: () => ed.goPage(i) },
        h("span", { class: "pg-th" }),
        h("span", { class: "pgn", text: `Page ${i + 1}` })
      );
      grid.append(b);
      GL.pageThumb(i)
        .then((u) => {
          const th = b.querySelector(".pg-th");
          if (th) {
            th.style.backgroundImage = `url(${u})`;
            th.style.aspectRatio = `${ed.doc.width}/${ed.doc.height}`;
          }
        })
        .catch(() => {});
    }
    void redraw;
  }

  function renderLayersPanel(box) {
    const h = GL.h;
    const redraw = () => {
      if (GL.renderPanel) GL.renderPanel();
    };
    const allObjs = ed.canvas.getObjects();
    const total = allObjs.length;
    const sel = ed.sel();
    const active = sel.length === 1 ? sel[0] : null;

    // Sub-tab switcher: Calques | Pages
    const subTabs = h(
      "div",
      { class: "lyp-tabs", role: "tablist" },
      h("button", {
        class: "lyp-tab" + (st.sub === "layers" ? " on" : ""),
        type: "button",
        role: "tab",
        "aria-selected": String(st.sub === "layers"),
        text: `Calques (${total})`,
        onclick: () => { st.sub = "layers"; redraw(); }
      }),
      h("button", {
        class: "lyp-tab" + (st.sub === "pages" ? " on" : ""),
        type: "button",
        role: "tab",
        "aria-selected": String(st.sub === "pages"),
        text: `Pages (${ed.doc.pages.length})`,
        onclick: () => { st.sub = "pages"; redraw(); }
      })
    );
    box.append(subTabs);

    if (st.sub === "pages") {
      renderPagesSub(box, redraw);
      return;
    }

    // Active layer Blend mode + Opacity bar (Photoshop-style)
    const curBlend = active ? active.globalCompositeOperation || "source-over" : "source-over";
    const curOp = active ? Math.round((active.opacity ?? 1) * 100) : 100;
    const opOut = h("span", { class: "lyp-opv", text: `${curOp} %` });
    const blendSel = h(
      "select",
      { class: "lyp-blend", "aria-label": "Mode de fusion", disabled: !active },
      BLEND_MODES.map(([val, label]) => h("option", { value: val, text: label, selected: val === curBlend }))
    );
    blendSel.onchange = () => {
      if (!active) return;
      active.set({ globalCompositeOperation: blendSel.value, glBlendMode: blendSel.value });
      active.dirty = true;
      ed.canvas.requestRenderAll();
      ed.commit("Mode de fusion");
      redraw();
    };
    const opInput = h("input", {
      type: "range",
      min: 5,
      max: 100,
      step: 1,
      value: curOp,
      disabled: !active,
      "aria-label": "Opacité du calque"
    });
    opInput.addEventListener("input", () => {
      if (!active) return;
      const v = Number(opInput.value);
      opOut.textContent = `${v} %`;
      active.set("opacity", v / 100);
      ed.canvas.requestRenderAll();
    });
    opInput.addEventListener("change", () => {
      if (!active) return;
      ed.commit("Opacité");
      redraw();
    });

    box.append(
      h(
        "div",
        { class: "lyp-ctrl" + (active ? "" : " muted") },
        blendSel,
        h("label", { class: "lyp-op" }, h("span", { text: "Opacité" }), opInput, opOut)
      )
    );

    // Search + View mode toggle (Pile | Groupes)
    const search = h("input", {
      type: "search",
      class: "lyp-q",
      placeholder: "Filtrer les calques…",
      value: st.q,
      "aria-label": "Filtrer les calques"
    });
    const viewToggle = h(
      "div",
      { class: "lyp-vsw" },
      h("button", { class: st.view === "stack" ? "on" : "", type: "button", text: "Pile", title: "Ordre exact d’empilement (glisser-déposer)", onclick: () => { st.view = "stack"; redraw(); } }),
      h("button", { class: st.view === "groups" ? "on" : "", type: "button", text: "Groupes", title: "Regrouper par rôle (Titres, Photos, Fond…)", onclick: () => { st.view = "groups"; redraw(); } })
    );

    const filterRow = h(
      "div",
      { class: "lyp-flt" },
      [
        ["all", "Tous"],
        ["text", "Texte"],
        ["image", "Image"],
        ["shape", "Forme"],
        ["decor", "Décor"]
      ].map(([k, lbl]) =>
        h("button", {
          type: "button",
          class: st.filter === k ? "on" : "",
          text: lbl,
          onclick: () => { st.filter = k; redraw(); }
        })
      )
    );

    const listHost = h("div", { class: "lyp-host" });
    const drawList = () => {
      const qn = st.q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
      const reversed = allObjs.slice().reverse();
      const matched = reversed.filter((o) => {
        if (st.filter !== "all" && kindOf(o) !== st.filter) return false;
        if (!qn) return true;
        const hay = (layerTitle(o) + " " + (o.glName || "") + " " + layerMeta(o)).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        return hay.includes(qn);
      });

      if (!matched.length) {
        listHost.replaceChildren(
          h("p", { class: "pnote", text: total ? "Aucun calque ne correspond à ce filtre." : "Cette page est vide. Ajoutez un texte, une image ou un modèle." })
        );
        return;
      }

      if (st.view === "stack" || qn || st.filter !== "all") {
        const allowDrag = !qn && st.filter === "all";
        const ul = h("ul", { class: "lyp-list" }, matched.map((o) => renderLayerRow(o, allObjs, redraw, allowDrag)));
        listHost.replaceChildren(ul);
        return;
      }

      // Grouped Photoshop folder view
      const buckets = new Map();
      for (const o of matched) {
        const gk = inferGroupKey(o);
        if (!buckets.has(gk)) buckets.set(gk, []);
        buckets.get(gk).push(o);
      }
      const orderedKeys = [...buckets.keys()].sort((a, b) => (GROUP_META[a]?.order || 99) - (GROUP_META[b]?.order || 99));
      const wrap = h("div", { class: "lyp-grps" });
      for (const gk of orderedKeys) {
        const items = buckets.get(gk);
        const closed = st.collapsed.has(gk);
        const allHidden = items.every((o) => !o.visible || o.glHidden);
        const head = h(
          "div",
          { class: "lyp-gh" },
          h(
            "button",
            {
              type: "button",
              class: "lyp-gtog",
              onclick: () => {
                if (closed) st.collapsed.delete(gk);
                else st.collapsed.add(gk);
                drawList();
              }
            },
            h("span", { class: "lyp-chev" + (closed ? " closed" : "") }, svgIcon(IC.chev, 13)),
            svgIcon(IC.folder, 14),
            h("span", { class: "lyp-glbl", text: GROUP_META[gk]?.label || gk }),
            h("span", { class: "lyp-gcnt", text: String(items.length) })
          ),
          h("button", {
            type: "button",
            class: "ibtn xs" + (allHidden ? " off" : ""),
            title: allHidden ? "Afficher le groupe" : "Masquer le groupe",
            "aria-label": allHidden ? "Afficher le groupe" : "Masquer le groupe",
            onclick: () => {
              const show = allHidden;
              for (const o of items) {
                o.glHidden = !show;
                o.visible = show;
              }
              if (!show) ed.canvas.discardActiveObject();
              ed.canvas.requestRenderAll();
              ed.commit("Visibilité du groupe");
              redraw();
            }
          }, svgIcon(allHidden ? IC.eyeOff : IC.eyeOn, 14))
        );
        const grpEl = h("div", { class: "lyp-grp" }, head);
        if (!closed) {
          grpEl.append(h("ul", { class: "lyp-list" }, items.map((o) => renderLayerRow(o, allObjs, redraw, false))));
        }
        wrap.append(grpEl);
      }
      listHost.replaceChildren(wrap);
    };

    search.addEventListener("input", () => {
      st.q = search.value;
      drawList();
    });

    box.append(h("div", { class: "lyp-tools" }, search, viewToggle), filterRow, listHost);
    drawList();

    // Scroll active layer row gently into view inside panel
    if (active && active.glId) {
      setTimeout(() => {
        const el = box.querySelector(`.lyp[data-glid="${active.glId}"]`);
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
      }, 0);
    }

    // Bottom Photoshop-style quick action bar
    const addQuickText = async () => {
      const fs = Math.round(ed.doc.width * 0.06);
      const o = { type: "text", text: "Nouveau texte", x: Math.round(ed.doc.width * 0.15), baseline: Math.round(ed.doc.height / 2) + GL.baseOff(fs), width: Math.round(ed.doc.width * 0.7), fontFamily: "DM Sans", fontWeight: 700, fontSize: fs, fill: "#FFFFFF", align: "left", lineHeight: 1.15, letterSpacing: 0, name: "Nouveau texte", group: "06_TEXTES" };
      await ed.addObject(o);
      redraw();
    };
    const addQuickShape = async () => {
      const s = Math.round(Math.min(ed.doc.width, ed.doc.height) * 0.28);
      await ed.addObject({ type: "rect", name: "Rectangle", group: "07_FORMES", x: Math.round((ed.doc.width - s) / 2), y: Math.round((ed.doc.height - s) / 2), width: s, height: Math.round(s * 0.65), rx: 16, fill: "#1455FF" });
      redraw();
    };

    box.append(
      h(
        "div",
        { class: "lyp-foot" },
        h("button", { type: "button", class: "ibtn s", title: "Ajouter un calque texte", "aria-label": "Ajouter un texte", onclick: addQuickText }, h("span", { style: "font-weight:800;font-size:13px", text: "T+" })),
        h("button", { type: "button", class: "ibtn s", title: "Ajouter une forme", "aria-label": "Ajouter une forme", onclick: addQuickShape }, svgIcon(IC.plus, 15)),
        h("span", { class: "lyp-fsep" }),
        h("button", { type: "button", class: "ibtn s", title: "Monter le calque", "aria-label": "Monter", disabled: !sel.length, onclick: () => { ed.order("up"); redraw(); } }, svgIcon(IC.up, 15)),
        h("button", { type: "button", class: "ibtn s", title: "Descendre le calque", "aria-label": "Descendre", disabled: !sel.length, onclick: () => { ed.order("down"); redraw(); } }, svgIcon(IC.down, 15)),
        h("button", { type: "button", class: "ibtn s", title: "Isoler ce calque (Solo)", "aria-label": "Isoler", disabled: !active, onclick: () => { if (active) { ed.soloObject(active); redraw(); } } }, svgIcon(IC.solo, 14)),
        h("button", { type: "button", class: "ibtn s", title: "Dupliquer", "aria-label": "Dupliquer", disabled: !sel.length, onclick: async () => { await ed.duplicateSel(); redraw(); } }, svgIcon(IC.dup, 14)),
        h("button", { type: "button", class: "ibtn s danger", title: "Supprimer", "aria-label": "Supprimer", disabled: !sel.length, onclick: () => { ed.deleteSel(); redraw(); } }, svgIcon(IC.trash, 14))
      ),
      h("p", { class: "pnote", text: "Glissez-déposez pour réordonner · Double-clic pour renommer ou ranger dans un dossier PSD." })
    );
  }

  GL.renderLayersPanel = renderLayersPanel;
})();
