"use strict";
(() => {
  const GL = window.GL;
  const ed = GL.ed;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const ico = (d, s = 15) => {
    const el = document.createElementNS(SVG_NS, "svg");
    el.setAttribute("viewBox", "0 0 24 24");
    el.setAttribute("width", String(s));
    el.setAttribute("height", String(s));
    el.setAttribute("fill", "none");
    el.setAttribute("stroke", "currentColor");
    el.setAttribute("stroke-width", "1.9");
    el.setAttribute("stroke-linecap", "round");
    el.setAttribute("stroke-linejoin", "round");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = d;
    return el;
  };

  const IC = {
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    idea: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v.3h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z"/>',
    undo: '<path d="M9 7H4v5M4 12a8 8 0 1 1 3 6.3"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>'
  };

  const ACTIVITIES = ["", "Restaurant / Traiteur", "Salon beauté / Coiffure", "Église / Culte", "Événement / Soirée", "Mariage / Dot", "Anniversaire", "Formation / École", "Boutique / Promo", "Hommage / Mémoire", "Entreprise / B2B"];
  const STYLES = ["", "Luxe Noir & Or", "Festif & Vibrant", "Éditorial Épuré", "Traditionnel & Wax", "Moderne Tech", "Doux & Élégant"];
  const FORMATS = [
    ["", "Garder le format actuel"],
    ["1080x1350", "Post vertical (1080×1350)"],
    ["1080x1080", "Carré réseaux (1080×1080)"],
    ["1080x1920", "Statut WhatsApp / Story (1080×1920)"],
    ["1280x720", "Bannière / YouTube (1280×720)"],
    ["1240x1754", "Affiche A4 (1240×1754)"]
  ];

  const STARTER_IDEAS = [
    ["Adapter ce modèle à mon activité", "Je veux personnaliser ce modèle pour mon activité. Garde sa structure et ses points forts, puis réécris les textes et harmonise les couleurs pour un rendu professionnel. Activité : "],
    ["Propose-moi 3 concepts", "Propose-moi 3 concepts graphiques originaux et vendeurs adaptés à mon document actuel (accroche, palette, style photo et mise en page), sans encore modifier le canvas."],
    ["Sublimer & moderniser", "Sublime ce design comme un directeur artistique senior : améliore la hiérarchie typographique, les contrastes de lecture mobile, les marges et ajoute des accents graphiques propres."],
    ["Créer une affiche complète", "Crée une affiche complète et professionnelle de A à Z avec une vraie photo de la bibliothèque locale, dégradé lisible, titre fort, informations claires et bandeau WhatsApp."]
  ];

  const st = {
    q: "",
    busy: false,
    briefOpen: false,
    brief: { activity: "", style: "", format: "" },
    messages: [], // { role: 'user'|'assistant', text, mode, nextSteps, suggestedTemplates, err, undoIdx }
    mode: "chat" // "chat" | "audit"
  };

  function docSummary() {
    const objs = ed.canvas.getObjects().map((o) => {
      const t = String(o.type || "").toLowerCase();
      const s = {
        id: o.glId,
        type: t === "textbox" ? "text" : t === "fabricimage" ? "image" : t,
        name: o.glName || "",
        group: o.glGroup || "",
        visible: o.visible !== false,
        x: Math.round(o.left || 0),
        y: Math.round(o.top || 0),
        w: Math.round((o.getScaledWidth && o.getScaledWidth()) || o.width || 0),
        h: Math.round((o.getScaledHeight && o.getScaledHeight()) || o.height || 0),
        opacity: Math.round((o.opacity ?? 1) * 100) / 100,
        blendMode: o.globalCompositeOperation || "source-over",
        fill: typeof o.fill === "string" ? o.fill : undefined
      };
      if (t === "textbox") {
        s.text = String(o.text || "").slice(0, 180);
        s.fontFamily = o.fontFamily;
        s.fontSize = Math.round(o.fontSize || 24);
        s.fontWeight = Number(o.fontWeight) || 400;
        s.align = o.textAlign || "left";
      } else if (o.glSrc) {
        s.src = o.glSrc;
      }
      return s;
    }).slice(0, 56);
    return {
      name: ed.doc.name,
      width: ed.doc.width,
      height: ed.doc.height,
      background: (ed.doc.pages[ed.page] && ed.doc.pages[ed.page].background) || "#FFFFFF",
      objects: objs
    };
  }

  async function applyPlan(plan) {
    if (!plan || typeof plan !== "object") throw new Error("Plan IA vide.");
    if (plan.mode === "advise") return false;

    const prevIdx = ed.hi;

    if (plan.mode === "create" && Array.isArray(plan.objects) && plan.objects.length) {
      const next = GL.clone(ed.doc);
      if (st.brief.format && /^\d+x\d+$/.test(st.brief.format)) {
        const [fw, fh] = st.brief.format.split("x").map(Number);
        next.width = fw;
        next.height = fh;
      } else {
        next.width = plan.width || next.width;
        next.height = plan.height || next.height;
      }
      next.orientation = next.width > next.height * 1.02 ? "paysage" : next.width < next.height * 0.98 ? "portrait" : "carré";
      next.pages[ed.page] = {
        id: next.pages[ed.page].id || "p1",
        background: plan.background || "#0B0D11",
        objects: plan.objects
      };
      GL.validateDoc(next);
      ed.commit("Avant AI Designer");
      ed.doc = next;
      await ed.showPage(ed.page);
      ed.fit();
      ed.snapshot("AI Designer : création");
      ed.emit("change", "ai");
      return prevIdx;
    }

    if (!Array.isArray(plan.operations) || !plan.operations.length) return false;
    ed.commit("Avant AI Designer");
    const cv = ed.canvas;
    for (const op of plan.operations) {
      if (op.op === "set_background" && op.background) {
        ed.doc.pages[ed.page].background = op.background;
      } else if (op.op === "resize_canvas" && op.width && op.height) {
        await ed.resizeDoc(op.width, op.height);
      } else if (op.op === "delete_object" && op.id) {
        const target = cv.getObjects().find((o) => o.glId === op.id);
        if (target) cv.remove(target);
      } else if (op.op === "reorder_object" && op.id && op.direction) {
        const target = cv.getObjects().find((o) => o.glId === op.id);
        if (target) {
          if (op.direction === "front") cv.bringObjectToFront(target);
          else if (op.direction === "back") cv.sendObjectToBack(target);
          else if (op.direction === "up") cv.bringObjectForward(target);
          else cv.sendObjectBackwards(target);
        }
      } else if (op.op === "set_blend_mode" && op.id && op.blendMode) {
        const target = cv.getObjects().find((o) => o.glId === op.id);
        if (target) {
          target.set({ globalCompositeOperation: op.blendMode, glBlendMode: op.blendMode });
          target.dirty = true;
        }
      } else if (op.op === "update_object" && op.id && op.patch) {
        const target = cv.getObjects().find((o) => o.glId === op.id);
        if (!target) continue;
        const patch = { ...op.patch };
        if (patch.src && (String(target.type).toLowerCase() === "image" || String(target.type).toLowerCase() === "fabricimage")) {
          const n = GL.fromFabric(target);
          if (n) {
            n.src = patch.src;
            n.crop = { zoom: 1, fx: 0.5, fy: 0.5 };
            if (patch.clipShape) n.clipShape = patch.clipShape;
            const nf = await GL.toFabric(n);
            const idx = cv.getObjects().indexOf(target);
            cv.remove(target);
            cv.insertAt(idx, nf);
          }
          continue;
        }
        if (patch.x != null) { patch.left = patch.x; delete patch.x; }
        if (patch.y != null) { patch.top = patch.y; delete patch.y; }
        if (patch.name != null) { target.glName = patch.name; delete patch.name; }
        if (patch.group != null) { target.glGroup = patch.group; delete patch.group; }
        if (patch.blendMode != null) { patch.globalCompositeOperation = patch.blendMode; target.glBlendMode = patch.blendMode; delete patch.blendMode; }
        if (patch.italic != null) { patch.fontStyle = patch.italic ? "italic" : "normal"; delete patch.italic; }
        if (patch.shadow) {
          patch.shadow = new fabric.Shadow({ color: patch.shadow.color, blur: patch.shadow.blur, offsetX: patch.shadow.x, offsetY: patch.shadow.y });
        }
        if (patch.letterSpacing != null && target.isType && target.isType("textbox")) {
          const fs = patch.fontSize || target.fontSize || 24;
          patch.charSpacing = (patch.letterSpacing / fs) * 1000;
          delete patch.letterSpacing;
        }
        if (patch.lineHeight != null && target.isType && target.isType("textbox")) {
          patch.lineHeight = patch.lineHeight / GL.FSM;
        }
        if (patch.fontFamily) await GL.ensureFont(patch.fontFamily, patch.fontWeight || target.fontWeight || 700, patch.fontStyle === "italic");
        if (patch.align) { patch.textAlign = patch.align; delete patch.align; }
        target.set(patch);
        if (target.isType && target.isType("textbox")) target.initDimensions();
        target.setCoords();
      } else if (op.op === "add_object" && op.object) {
        try {
          const fo = await GL.toFabric(op.object);
          cv.add(fo);
        } catch {}
      }
    }
    cv.requestRenderAll();
    ed.commit("AI Designer : modification");
    return prevIdx;
  }

  async function sendPrompt(overridePrompt, { prefillOnly = false } = {}) {
    const h = GL.h;
    void h;
    if (prefillOnly) {
      st.q = overridePrompt;
      GL.renderPanel && GL.renderPanel();
      setTimeout(() => {
        const ta = document.querySelector("#panel .aid-ta");
        if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
      }, 20);
      return;
    }
    const text = String(overridePrompt || st.q || "").trim();
    if (st.busy || !text) return;
    st.q = "";
    st.busy = true;
    st.busyLabel = "Analyse du brief…";
    st.busySec = 0;
    const t0 = Date.now();
    const busyTick = setInterval(() => {
      if (!st.busy) return clearInterval(busyTick);
      const sec = Math.round((Date.now() - t0) / 1000);
      st.busySec = sec;
      st.busyLabel = sec < 4 ? "Analyse du brief…" : sec < 12 ? "Direction artistique & palette…" : sec < 24 ? "Composition des calques…" : "Finalisation du rendu…";
      const lbl = document.querySelector("#panel .aid-busy-txt");
      if (lbl) lbl.textContent = `${st.busyLabel} (${sec} s)`;
    }, 1000);
    st.messages.push({ role: "user", text });
    const history = st.messages
      .filter((m) => !m.err)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));
    GL.renderPanel && GL.renderPanel();
    setTimeout(scrollBottom, 20);

    try {
      const r = await fetch("/api/studio/ai-designer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          instruction: text,
          docSummary: docSummary(),
          history: history.slice(0, -1),
          brief: {
            activity: st.brief.activity || undefined,
            style: st.brief.style || undefined,
            format: st.brief.format ? (FORMATS.find((f) => f[0] === st.brief.format)?.[1] || st.brief.format) : undefined
          }
        })
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.plan) {
        st.messages.push({
          role: "assistant",
          err: true,
          text: d.error || "Service IA indisponible pour le moment."
        });
      } else {
        const p = d.plan;
        let undoIdx = null;
        if (p.mode !== "advise") {
          const applied = await applyPlan(p);
          if (applied !== false && applied >= 0) undoIdx = applied;
          GL.toast(p.mode === "create" ? "Nouveau design créé sur le canvas." : "Modifications IA appliquées.");
        }
        st.messages.push({
          role: "assistant",
          mode: p.mode,
          text: p.mode === "advise" && p.advice ? p.advice : p.summary,
          summary: p.mode === "advise" ? p.summary : "",
          nextSteps: p.nextSteps || [],
          suggestedTemplates: p.suggestedTemplates || [],
          undoIdx
        });
      }
    } catch {
      st.messages.push({
        role: "assistant",
        err: true,
        text: "Connexion impossible au serveur IA. Utilisez les contrôles locaux ou l’onglet Contrôle."
      });
    }
    clearInterval(busyTick);
    st.busy = false;
    GL.renderPanel && GL.renderPanel();
    setTimeout(scrollBottom, 40);
  }

  function scrollBottom() {
    const el = document.querySelector("#panel .aid-thread");
    if (el) el.scrollTop = el.scrollHeight;
  }

  function renderBriefDrawer() {
    const h = GL.h;
    const mkSel = (label, opts, key) => {
      const s = h(
        "select",
        { "aria-label": label },
        opts.map((item) => {
          const [v, t] = Array.isArray(item) ? item : [item, item || "Non précisé"];
          return h("option", { value: v, text: t, selected: st.brief[key] === v });
        })
      );
      s.onchange = () => { st.brief[key] = s.value; };
      return h("label", { class: "nf" }, h("span", { text: label }), s);
    };
    return h(
      "div",
      { class: "aid-brief" },
      mkSel("Activité / Thème", ACTIVITIES, "activity"),
      mkSel("Ambiance visuelle", STYLES, "style"),
      mkSel("Format cible", FORMATS, "format")
    );
  }

  function renderMessages() {
    const h = GL.h;
    const list = h("div", { class: "aid-thread" });
    if (!st.messages.length) {
      const hasObjs = ed.canvas.getObjects().length > 0;
      list.append(
        h(
          "div",
          { class: "aid-welcome" },
          h("b", { text: hasObjs ? "Votre directeur artistique est prêt." : "Décrivez simplement votre idée." }),
          h("p", {
            text: hasObjs
              ? "Dites ce que vous voulez modifier, adapter à votre activité ou améliorer. Même en 2 mots, je conçois tout pour vous."
              : "Même sans aucune expérience en graphisme, écrivez votre besoin et je crée un visuel complet avec de vraies photos et calques modifiables."
          }),
          h(
            "div",
            { class: "aid-starters" },
            STARTER_IDEAS.map(([lbl, prompt]) =>
              h("button", {
                type: "button",
                class: "aid-st",
                text: lbl,
                onclick: () => sendPrompt(prompt, { prefillOnly: prompt.endsWith(": ") })
              })
            )
          )
        )
      );
      return list;
    }

    for (const m of st.messages) {
      const bubble = h("div", { class: "aid-msg " + m.role + (m.err ? " err" : "") });
      if (m.summary) bubble.append(h("strong", { text: m.summary }));
      bubble.append(h("p", { text: m.text }));

      if (m.undoIdx !== null && m.undoIdx !== undefined && ed.hist[m.undoIdx]) {
        bubble.append(
          h(
            "button",
            {
              type: "button",
              class: "aid-undo",
              onclick: async () => {
                await ed.restore(m.undoIdx);
                GL.toast("Action IA annulée.");
              }
            },
            ico(IC.undo, 13),
            h("span", { text: "Annuler cette action" })
          )
        );
      }

      if (m.suggestedTemplates && m.suggestedTemplates.length) {
        bubble.append(
          h(
            "div",
            { class: "aid-tpls" },
            h("span", { class: "aid-sub", text: "Modèles recommandés" }),
            m.suggestedTemplates.map((t) =>
              h(
                "a",
                { class: "aid-tpl", href: "/studio/" + t.id },
                h("b", { text: t.title }),
                t.reason ? h("small", { text: t.reason }) : null
              )
            )
          )
        );
      }

      if (m.nextSteps && m.nextSteps.length) {
        bubble.append(
          h(
            "div",
            { class: "aid-next" },
            m.nextSteps.map((ns) =>
              h("button", {
                type: "button",
                class: "aid-nxt",
                text: ns.label,
                disabled: st.busy,
                onclick: () => sendPrompt(ns.prompt)
              })
            )
          )
        );
      }
      list.append(bubble);
    }

    if (st.busy) {
      list.append(
        h("div", { class: "aid-msg assistant busy" }, h("span", { class: "aid-spin" }), h("span", { class: "aid-busy-txt", text: st.busySec ? `${st.busyLabel} (${st.busySec} s)` : (st.busyLabel || "Analyse du brief…") }))
      );
    }
    return list;
  }

  function renderAssistantPanel(box, { analyze, LEVEL, count, applyLocalPalette }) {
    const h = GL.h;
    const redraw = () => GL.renderPanel && GL.renderPanel();
    const tips = analyze();
    const issueCount = count(tips);

    const tabs = h(
      "div",
      { class: "lyp-tabs", role: "tablist" },
      h("button", {
        class: "lyp-tab" + (st.mode === "chat" ? " on" : ""),
        type: "button",
        role: "tab",
        "aria-selected": String(st.mode === "chat"),
        text: "AI Designer",
        onclick: () => { st.mode = "chat"; redraw(); }
      }),
      h("button", {
        class: "lyp-tab" + (st.mode === "audit" ? " on" : ""),
        type: "button",
        role: "tab",
        "aria-selected": String(st.mode === "audit"),
        text: issueCount ? `Contrôle (${issueCount})` : "Contrôle",
        onclick: () => { st.mode = "audit"; redraw(); }
      })
    );
    box.append(tabs);

    if (st.mode === "audit") {
      const fixable = tips.filter((t) => t.fix);
      const localActions = [
        ["Luxe Noir & Or", () => applyLocalPalette("#0B0A08", "#EAB308", "#FAF8F5", "#B5ACA1")],
        ["Bleu Électrique", () => applyLocalPalette("#0B0D11", "#1455FF", "#FFFFFF", "#A8B3C5")],
        ["Émeraude & Crème", () => applyLocalPalette("#0A1F1B", "#34D399", "#F7FAF8", "#A7BDB5")],
        ["Statut WhatsApp (9:16)", async () => { await ed.resizeDoc(1080, 1920); GL.toast("Adapté en 1080×1920 px."); }],
        ["Format Carré (1:1)", async () => { await ed.resizeDoc(1080, 1080); GL.toast("Adapté en 1080×1080 px."); }],
        ["Titres +15 %", () => {
          ed.commit("Titres +15 %");
          ed.canvas.getObjects().filter((o) => o.visible !== false).forEach((o) => {
            if (o.isType && o.isType("textbox") && ((o.fontSize || 0) >= 34 || o.glGroup === "05_TITRES")) {
              o.set("fontSize", Math.round(o.fontSize * 1.15));
              o.initDimensions();
            }
          });
          ed.canvas.requestRenderAll();
          ed.emit("change");
          GL.toast("Titres agrandis.");
        }]
      ];
      if (fixable.length > 1) {
        box.append(
          h("div", { class: "psec" }, h("button", { class: "tbtn wide primary", type: "button", text: `Tout corriger automatiquement (${fixable.length})`, onclick: () => { fixable.forEach((t) => t.fix()); setTimeout(redraw, 60); } }))
        );
      }
      box.append(
        h("div", { class: "psec" }, h("h3", { text: "Actions locales instantanées" }), h("div", { class: "aid-qgrid" }, localActions.map(([l, fn]) => h("button", { class: "tbtn s", type: "button", text: l, onclick: fn })))),
        h(
          "div",
          { class: "psec" },
          h("h3", { text: tips.length === 1 && tips[0].level === "ok" ? "Contrôle qualité" : `Diagnostics (${issueCount})` }),
          ...tips.map((t) =>
            h(
              "div",
              { class: "aid-tip aid-tip-" + t.level },
              h("span", { class: "tip-k", text: LEVEL[t.level] }),
              h("b", { text: t.title }),
              h("p", { text: t.text }),
              h("div", { class: "prow" }, t.actions.map(([lbl, run], i) => h("button", { class: "tbtn s" + (i === 0 ? " primary" : ""), type: "button", text: lbl, onclick: async () => { await run(); setTimeout(redraw, 60); } })))
            )
          )
        )
      );
      return;
    }

    // Main conversational AI Designer view
    const headerRow = h(
      "div",
      { class: "aid-hdr" },
      h(
        "button",
        {
          type: "button",
          class: "tbtn s" + (st.briefOpen ? " on" : ""),
          onclick: () => { st.briefOpen = !st.briefOpen; redraw(); }
        },
        ico(IC.sliders, 13),
        h("span", { text: st.brief.activity || st.brief.style || st.brief.format ? "Brief actif" : "Brief guidé" })
      ),
      h(
        "button",
        {
          type: "button",
          class: "tbtn s",
          title: "Demander des idées sans modifier le canvas",
          disabled: st.busy,
          onclick: () =>
            sendPrompt(
              st.q.trim()
                ? `Propose-moi 3 idées créatives et concrètes pour : ${st.q.trim()} (sans modifier encore le canvas).`
                : "Propose-moi 3 idées d'améliorations ou concepts percutants adaptés à mon visuel actuel (sans modifier encore le canvas)."
            )
        },
        ico(IC.idea, 13),
        h("span", { text: "Idées" })
      ),
      st.messages.length
        ? h("button", { type: "button", class: "ibtn xs", title: "Nouvelle conversation", "aria-label": "Nouvelle conversation", onclick: () => { st.messages = []; redraw(); } }, ico(IC.reset, 14))
        : null
    );

    const ta = h("textarea", {
      class: "aid-ta",
      rows: "3",
      maxlength: "1200",
      placeholder: "Ex : Crée une affiche pour mon restaurant à Cotonou, menu poisson braisé à 3500 FCFA, ambiance chaleureuse…",
      "aria-label": "Décrivez votre idée ou modification"
    });
    ta.value = st.q;
    ta.addEventListener("input", () => { st.q = ta.value; });
    ta.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        sendPrompt();
      }
    });

    const composer = h(
      "div",
      { class: "aid-comp" },
      ta,
      h(
        "div",
        { class: "aid-cbar" },
        h("small", { class: "aid-hint", text: "Ctrl+Entrée pour envoyer" }),
        h(
          "button",
          {
            type: "button",
            class: "tbtn primary s",
            disabled: st.busy,
            onclick: () => sendPrompt()
          },
          ico(IC.send, 13),
          h("span", { text: st.busy ? "Conception…" : "Concevoir" })
        )
      )
    );

    box.append(headerRow);
    if (st.briefOpen) box.append(renderBriefDrawer());
    box.append(renderMessages(), composer);
  }

  GL.renderAssistantPanel = renderAssistantPanel;
})();
