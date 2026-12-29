"use strict";
window.GL = window.GL || {};
(() => {
  const GL = window.GL;
  const FSM = 1.13, FR = 0.222;
  GL.baseOff = (fs) => fs * FSM * (1 - FR);
  GL.FSM = FSM;
  GL.uid = () => "o" + Math.random().toString(36).slice(2, 10);
  GL.clone = (o) => JSON.parse(JSON.stringify(o));

  GL.FONTS = {
    "DM Sans": { dir: "dm-sans", weights: [400, 500, 600, 700, 800], italics: [500], key: "sans" },
    "Bricolage Grotesque": { dir: "bricolage-grotesque", weights: [400, 500, 600, 700, 800], key: "brico" },
    "Syne": { dir: "syne", weights: [400, 500, 600, 700, 800], key: "syne" },
    "Space Grotesk": { dir: "space-grotesk", weights: [400, 500, 600, 700], key: "grot" },
    "DM Serif Display": { dir: "dm-serif-display", weights: [400], italics: [400], key: "serif" },
    "Bebas Neue": { dir: "bebas-neue", weights: [400], key: "bebas" }
  };
  const loaded = new Map();
  GL.nearestWeight = (family, w) => {
    const f = GL.FONTS[family];
    if (!f) return w;
    return f.weights.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));
  };
  GL.ensureFont = (family, weight, italic = false) => {
    const f = GL.FONTS[family];
    if (!f) return Promise.resolve();
    const w = GL.nearestWeight(family, weight);
    const hasIt = !!(italic && f.italics && f.italics.includes(w));
    const k = family + "|" + w + (hasIt ? "|i" : "");
    if (!loaded.has(k)) {
      const url = hasIt ? `/studio/fonts/${f.dir}-${w}-italic.ttf` : `/studio/fonts/${f.dir}-${w}.ttf`;
      const desc = hasIt ? { weight: String(w), style: "italic" } : { weight: String(w), style: "normal" };
      const face = new FontFace(family, `url(${url})`, desc);
      loaded.set(k, face.load().then((ff) => { document.fonts.add(ff); }).catch(() => { loaded.delete(k); }));
    }
    return loaded.get(k);
  };
  GL.ensureDocFonts = async (doc) => {
    const need = new Set();
    for (const p of doc.pages) for (const o of GL.walk(p.objects)) if (o.type === "text") need.add(o.fontFamily + "|" + o.fontWeight + "|" + (o.italic ? 1 : 0));
    await Promise.all([...need].map((s) => {
      const [fam, wt, it] = s.split("|");
      return GL.ensureFont(fam, Number(wt), it === "1");
    }));
  };
  GL.walk = function* (objs) {
    for (const o of objs) {
      yield o;
      if (o.type === "group" && o.fabric && o.fabric.objects) for (const c of o.fabric.objects) yield { ...c, type: c.type === "textbox" ? "text" : c.type, fontFamily: c.fontFamily, fontWeight: c.fontWeight, italic: c.fontStyle === "italic" };
    }
  };

  const OK_SRC = /^(data:image\/(png|jpeg|webp|svg\+xml|gif);|\/studio\/(?:img|bg)\/|\/library\/|\/demo\/|\/imported\/)/;
  const okSrc = (v) => {
    const s = String(v);
    if (OK_SRC.test(s)) return true;
    const o = location.origin;
    return s.startsWith(o + "/studio/img/") || s.startsWith(o + "/studio/bg/") || s.startsWith(o + "/library/") || s.startsWith(o + "/demo/") || s.startsWith(o + "/imported/");
  };
  GL.okSrc = okSrc;
  const srcs = (v, out = []) => {
    if (Array.isArray(v)) v.forEach((x) => srcs(x, out));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (k === "src" && typeof x === "string") out.push(x); else srcs(x, out); }
    return out;
  };
  GL.validateDoc = (d) => {
    if (!d || d.format !== "gratlab" || typeof d.version !== "number") throw new Error("Ce fichier n’est pas un projet GratLab.");
    if (d.version > 1) throw new Error("Ce projet a été créé avec une version plus récente de GratLab Studio.");
    const W = Number(d.width), H = Number(d.height);
    if (!(W >= 16 && W <= 8000 && H >= 16 && H <= 8000)) throw new Error("Dimensions du document invalides.");
    if (!Array.isArray(d.pages) || !d.pages.length || d.pages.length > 40) throw new Error("Pages invalides (1 à 40).");
    const TYPES = ["text", "image", "rect", "ellipse", "path", "group", "fabric"];
    for (const p of d.pages) {
      if (!Array.isArray(p.objects) || p.objects.length > 2000) throw new Error("Trop d’objets dans une page.");
      for (const o of p.objects) {
        if (!TYPES.includes(o.type)) throw new Error("Type d’objet inconnu : " + String(o.type).slice(0, 20));
        if (srcs(o).some((x) => !okSrc(x))) throw new Error("Source d’image non autorisée.");
      }
    }
    return d;
  };

  // Fabric treats "none" as an invalid color and paints opaque #000000! Always convert "none"/"" to null.
  const normColor = (c) => {
    if (c == null || c === "") return null;
    if (typeof c === "string") {
      const s = c.trim().toLowerCase();
      if (!s || s === "none") return null;
      return c;
    }
    return c;
  };
  const stopRgba = (color, op) => {
    if (op == null || Number(op) >= 1) return color;
    const a = Math.max(0, Math.min(1, Number(op)));
    const s = String(color || "#000000").trim();
    const hx = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hx) {
      let h = hx[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
    }
    const rgb = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (rgb) {
      const baseA = rgb[4] == null ? 1 : Number(rgb[4]);
      return `rgba(${Math.round(rgb[1])},${Math.round(rgb[2])},${Math.round(rgb[3])},${Math.max(0, Math.min(1, baseA * a))})`;
    }
    return color;
  };
  // Exact SVG objectBoundingBox parity for both linear & radial gradients (including 3-tuple alpha stops)
  GL.gradient = (g) => {
    if (!g || !Array.isArray(g.stops) || !g.stops.length) return null;
    const colorStops = g.stops.map((st) => ({
      offset: Math.max(0, Math.min(1, Number(st[0]) || 0)),
      color: stopRgba(st[1], st[2])
    }));
    if (g.type === "radial") {
      const cx = (g.cx == null ? 50 : Number(g.cx)) / 100;
      const cy = (g.cy == null ? 50 : Number(g.cy)) / 100;
      const r = Math.max(0.001, (g.r == null ? 50 : Number(g.r)) / 100);
      return new fabric.Gradient({
        type: "radial",
        gradientUnits: "percentage",
        coords: { x1: cx, y1: cy, r1: 0, x2: cx, y2: cy, r2: r },
        colorStops
      });
    }
    const a = ((Number(g.angle) || 0) * Math.PI) / 180;
    const dx = Math.sin(a), dy = -Math.cos(a);
    return new fabric.Gradient({
      type: "linear",
      gradientUnits: "percentage",
      coords: {
        x1: 0.5 - dx * 0.5,
        y1: 0.5 - dy * 0.5,
        x2: 0.5 + dx * 0.5,
        y2: 0.5 + dy * 0.5
      },
      colorStops
    });
  };

  // Convert SVG center-based rotation (x + w/2, y + h/2) to Fabric top-left origin coordinates
  const rotatedLeftTop = (x, y, w, h, angle) => {
    const a = Number(angle) || 0;
    if (!a) return { left: x, top: y };
    const rad = (a * Math.PI) / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    const hw = w / 2, hh = h / 2;
    const cx = x + hw, cy = y + hh;
    return {
      left: cx - (hw * cos - hh * sin),
      top: cy - (hw * sin + hh * cos)
    };
  };
  const dashOf = (d) => (Array.isArray(d) && d.length ? d.slice() : null);
  const shadowOf = (s) => (s && typeof s.color === "string" && /^[#a-z0-9(),.\s%]+$/i.test(s.color) ? new fabric.Shadow({ color: s.color, blur: Math.min(200, Math.max(0, Number(s.blur) || 0)), offsetX: Number(s.x) || 0, offsetY: Number(s.y) || 0 }) : null);
  const common = (o) => ({ shadow: shadowOf(o.shadow), flipX: !!o.flipX, flipY: !!o.flipY, originX: "left", originY: "top", left: Number(o.x) || 0, top: Number(o.y) || 0, angle: Number(o.angle) || 0, opacity: o.opacity ?? 1, globalCompositeOperation: o.blendMode || "source-over", glBlendMode: o.blendMode || "source-over", glId: o.id || GL.uid(), glName: o.name || "", glGroup: o.group || "", glLocked: !!o.locked, glHidden: !!o.hidden, glReplace: !!o.replaceable, visible: !o.hidden, lockMovementX: !!o.locked, lockMovementY: !!o.locked, lockRotation: !!o.locked, lockScalingX: !!o.locked, lockScalingY: !!o.locked, objectCaching: true, strokeUniform: true, transparentCorners: false });
  const fillOf = (o, w, h) => {
    if (o.fill && typeof o.fill === "object") return GL.gradient(o.fill, w, h);
    return normColor(o.fill);
  };

  GL.applyImageClip = (img) => {
    const shape = img.glClipShape || "";
    const rx = Number(img.glRx) || 0;
    const cw = img.width || 1, ch = img.height || 1;
    const sx = Math.abs(img.scaleX || 1) || 1;
    const sy = Math.abs(img.scaleY || 1) || 1;
    if (shape === "circle" || shape === "ellipse") {
      img.clipPath = new fabric.Ellipse({ rx: cw / 2, ry: ch / 2, originX: "center", originY: "center", left: 0, top: 0 });
    } else if (shape === "arch") {
      const r = cw / 2;
      const d = `M${-cw / 2},${ch / 2} L${-cw / 2},${-ch / 2 + r} A${r},${r} 0 0 1 ${cw / 2},${-ch / 2 + r} L${cw / 2},${ch / 2} Z`;
      img.clipPath = new fabric.Path(d, { originX: "center", originY: "center", left: 0, top: 0 });
    } else if (rx > 0) {
      img.clipPath = new fabric.Rect({ width: cw, height: ch, rx: Math.min(cw / 2, rx / sx), ry: Math.min(ch / 2, rx / sy), originX: "center", originY: "center", left: 0, top: 0 });
    } else {
      img.clipPath = null;
    }
    img.dirty = true;
  };
  GL.applyCrop = (img, o) => {
    const nat = img.getElement();
    const nw = nat.naturalWidth || nat.width, nh = nat.naturalHeight || nat.height;
    const fw = o.width, fh = o.height, c = o.crop || { zoom: 1, fx: 0.5, fy: 0.5 };
    const s = Math.max(fw / nw, fh / nh) * (c.zoom || 1);
    const cw = Math.min(nw, fw / s), ch = Math.min(nh, fh / s);
    img.set({ cropX: (nw - cw) * c.fx, cropY: (nh - ch) * c.fy, width: cw, height: ch, scaleX: s, scaleY: s });
    img.glCrop = { zoom: c.zoom || 1, fx: c.fx, fy: c.fy };
    img.glFrame = { w: fw, h: fh };
    GL.applyImageClip(img);
  };
  GL.applyFilters = (img, f) => {
    f = f || {};
    const fl = [];
    const F = fabric.filters;
    if (f.brightness) fl.push(new F.Brightness({ brightness: f.brightness }));
    if (f.contrast) fl.push(new F.Contrast({ contrast: f.contrast }));
    if (f.saturation) fl.push(new F.Saturation({ saturation: f.saturation }));
    if (f.grayscale) fl.push(new F.Grayscale());
    if (f.blur) fl.push(new F.Blur({ blur: f.blur }));
    img.filters = fl;
    img.glFilters = { ...f };
    img.applyFilters();
  };

  GL.toFabric = async (o) => {
    const base = common(o);
    if (o.type === "text") {
      await GL.ensureFont(o.fontFamily, o.fontWeight, !!o.italic);
      const top0 = o.baseline != null ? o.baseline - GL.baseOff(o.fontSize) : (Number(o.y) || 0);
      const t = new fabric.Textbox(o.text, { ...base, top: top0, width: o.width, fontFamily: o.fontFamily, fontWeight: o.fontWeight, fontStyle: o.italic ? "italic" : "normal", fontSize: o.fontSize, fill: normColor(o.fill) || "#000000", textAlign: o.align || "left", charSpacing: ((o.letterSpacing || 0) / o.fontSize) * 1000, lineHeight: (o.lineHeight || 1.2) / FSM, splitByGrapheme: false, underline: !!o.underline, lockUniScaling: true });
      if (o.angle) {
        t.initDimensions();
        const pos = rotatedLeftTop(Number(o.x) || 0, top0, t.width, t.height, o.angle);
        t.set(pos);
      }
      t.glEditable = o.editable !== false;
      return t;
    }
    if (o.type === "rect") {
      const stroke = normColor(o.stroke);
      const sw = stroke ? (Number(o.strokeWidth) || 0) : 0;
      const dash = dashOf(o.strokeDash);
      const pos = rotatedLeftTop((Number(o.x) || 0) - sw / 2, (Number(o.y) || 0) - sw / 2, o.width + sw, o.height + sw, o.angle);
      const r = new fabric.Rect({ ...base, ...pos, width: o.width, height: o.height, rx: o.rx || 0, ry: o.rx || 0, stroke, strokeWidth: sw, strokeDashArray: dash });
      r.set("fill", fillOf(o, o.width, o.height));
      if (o.fill && typeof o.fill === "object") r.glGradient = o.fill;
      if (dash) r.glStrokeDash = dash;
      return r;
    }
    if (o.type === "ellipse") {
      const stroke = normColor(o.stroke);
      const sw = stroke ? (Number(o.strokeWidth) || 0) : 0;
      const dash = dashOf(o.strokeDash);
      const pos = rotatedLeftTop((Number(o.x) || 0) - sw / 2, (Number(o.y) || 0) - sw / 2, o.width + sw, o.height + sw, o.angle);
      const e = new fabric.Ellipse({ ...base, ...pos, rx: o.width / 2, ry: o.height / 2, stroke, strokeWidth: sw, strokeDashArray: dash });
      e.set("fill", fillOf(o, o.width, o.height));
      if (o.fill && typeof o.fill === "object") e.glGradient = o.fill;
      if (dash) e.glStrokeDash = dash;
      return e;
    }
    if (o.type === "path") {
      const stroke = normColor(o.stroke);
      const sw = stroke ? (Number(o.strokeWidth) || 0) : 0;
      const dash = dashOf(o.strokeDash);
      const p = new fabric.Path(o.d, { ...base, fill: null, stroke, strokeWidth: sw, strokeDashArray: dash, strokeLineCap: "round", strokeLineJoin: "round", strokeUniform: true });
      p.set("fill", fillOf(o, p.width, p.height));
      p.glPath = o.d;
      if (o.fill && typeof o.fill === "object") p.glGradient = o.fill;
      if (dash) p.glStrokeDash = dash;
      const minX = p.pathOffset.x - p.width / 2;
      const minY = p.pathOffset.y - p.height / 2;
      let left, top, sx, sy;
      if (o.tf) {
        sx = o.tf.s; sy = o.tf.s;
        left = o.tf.x + minX * sx - sw / 2;
        top = o.tf.y + minY * sy - sw / 2;
      } else if (o.scaleX != null || o.scaleY != null) {
        // Matches lib/psd-writer.js: transform="translate(x y) scale(scaleX scaleY)"
        sx = o.scaleX == null ? 1 : Number(o.scaleX);
        sy = o.scaleY == null ? 1 : Number(o.scaleY);
        left = (Number(o.x) || 0) + minX * sx - sw / 2;
        top = (Number(o.y) || 0) + minY * sy - sw / 2;
      } else {
        sx = (o.width || p.width || 1) / (p.width || 1);
        sy = (o.height || p.height || 1) / (p.height || 1);
        left = (Number(o.x) || 0) - sw / 2;
        top = (Number(o.y) || 0) - sw / 2;
      }
      p.set({ scaleX: sx, scaleY: sy, left, top });
      p.glPathMin = { x: minX, y: minY };
      if (o.angle) {
        const bw = p.width * sx + sw, bh = p.height * sy + sw;
        const pos = rotatedLeftTop(left, top, bw, bh, o.angle);
        p.set(pos);
      }
      return p;
    }
    if (o.type === "image") {
      const img = await fabric.FabricImage.fromURL(o.src, { crossOrigin: "anonymous" });
      img.set(base);
      img.glSrc = o.src;
      if (o.clipShape) img.glClipShape = o.clipShape;
      if (o.rx) img.glRx = Number(o.rx) || 0;
      GL.applyCrop(img, o);
      if (o.angle) {
        const pos = rotatedLeftTop(Number(o.x) || 0, Number(o.y) || 0, o.width, o.height, o.angle);
        img.set(pos);
      }
      if (o.filters) GL.applyFilters(img, o.filters);
      return img;
    }
    if (o.type === "group" || o.type === "fabric") {
      const [obj] = await fabric.util.enlivenObjects([o.fabric]);
      obj.set({ glId: o.id || GL.uid(), glName: o.name || "Groupe" });
      return obj;
    }
    throw new Error("Type inconnu");
  };

  const round = (n) => Math.round(n * 100) / 100;
  GL.normalize = (f) => {
    const t = String(f.type).toLowerCase();
    if (t === "textbox") {
      if (f.scaleX !== 1 || f.scaleY !== 1) {
        const s = f.scaleY;
        f.set({ fontSize: round(f.fontSize * s), width: Math.max(20, f.width * f.scaleX), scaleX: 1, scaleY: 1, charSpacing: f.charSpacing });
        f.initDimensions();
      }
    } else if (t === "rect" || t === "ellipse") {
      if (f.scaleX !== 1 || f.scaleY !== 1) {
        if (t === "rect") f.set({ width: f.width * f.scaleX, height: f.height * f.scaleY, scaleX: 1, scaleY: 1 });
        else f.set({ rx: f.rx * f.scaleX, ry: f.ry * f.scaleY, scaleX: 1, scaleY: 1 });
        if (f.glGradient) f.set("fill", GL.gradient(f.glGradient, f.getScaledWidth(), f.getScaledHeight()));
      }
    } else if (t === "fabricimage" || t === "image") {
      if (f.glFrame) {
        const fw = f.width * f.scaleX, fh = f.height * f.scaleY;
        f.glFrame = { w: round(fw), h: round(fh) };
        if (f.glClipShape || f.glRx) GL.applyImageClip(f);
      }
    }
  };

  const unrotatedLeftTop = (f, w, h) => {
    if (!f.angle) return { x: f.left, y: f.top };
    const cp = f.getCenterPoint();
    return { x: cp.x - w / 2, y: cp.y - h / 2 };
  };

  GL.fromFabric = (f) => {
    const t = String(f.type).toLowerCase();
    const b = { id: f.glId || GL.uid(), name: f.glName || "", x: round(f.left), y: round(f.top), angle: round(f.angle || 0), opacity: f.opacity ?? 1, locked: !!f.glLocked, hidden: !!f.glHidden };
    if (f.glGroup) b.group = f.glGroup;
    if (f.globalCompositeOperation && f.globalCompositeOperation !== "source-over") b.blendMode = f.globalCompositeOperation;
    if (f.shadow) b.shadow = { color: String(f.shadow.color), blur: round(f.shadow.blur), x: round(f.shadow.offsetX), y: round(f.shadow.offsetY) };
    if (f.flipX) b.flipX = true;
    if (f.flipY) b.flipY = true;
    if (f.group && f.group.type !== "activeselection") return null;
    if (t === "textbox") {
      GL.normalize(f);
      const fs = f.fontSize;
      const ul = unrotatedLeftTop(f, f.width, f.height);
      return { ...b, type: "text", text: f.text, x: round(ul.x), y: round(ul.y), baseline: round(ul.y + GL.baseOff(fs)), width: round(f.width * f.scaleX), fontFamily: f.fontFamily, fontKey: (GL.FONTS[f.fontFamily] || {}).key, fontWeight: Number(f.fontWeight) || 400, italic: f.fontStyle === "italic", underline: !!f.underline, fontSize: fs, fill: typeof f.fill === "string" ? f.fill : "#000000", align: f.textAlign, letterSpacing: round((f.charSpacing / 1000) * fs), lineHeight: round(f.lineHeight * FSM), editable: f.glEditable !== false };
    }
    if (t === "rect") {
      GL.normalize(f);
      const sw = f.stroke ? (f.strokeWidth || 0) : 0;
      const ul = unrotatedLeftTop(f, f.width + sw, f.height + sw);
      const dash = f.glStrokeDash || (Array.isArray(f.strokeDashArray) && f.strokeDashArray.length ? f.strokeDashArray : undefined);
      const out = { ...b, type: "rect", x: round(ul.x + sw / 2), y: round(ul.y + sw / 2), width: round(f.width), height: round(f.height), rx: round(f.rx || 0), fill: f.glGradient || (typeof f.fill === "string" ? f.fill : "none"), stroke: f.stroke || null, strokeWidth: sw };
      if (dash) out.strokeDash = dash;
      return out;
    }
    if (t === "ellipse") {
      GL.normalize(f);
      const sw = f.stroke ? (f.strokeWidth || 0) : 0;
      const w = f.rx * 2, h = f.ry * 2;
      const ul = unrotatedLeftTop(f, w + sw, h + sw);
      const dash = f.glStrokeDash || (Array.isArray(f.strokeDashArray) && f.strokeDashArray.length ? f.strokeDashArray : undefined);
      const out = { ...b, type: "ellipse", x: round(ul.x + sw / 2), y: round(ul.y + sw / 2), width: round(w), height: round(h), fill: f.glGradient || (typeof f.fill === "string" ? f.fill : "none"), stroke: f.stroke || null, strokeWidth: sw };
      if (dash) out.strokeDash = dash;
      return out;
    }
    if (t === "path" && f.glPath) {
      const sw = f.stroke ? (f.strokeWidth || 0) : 0;
      const sx = f.scaleX || 1, sy = f.scaleY || 1;
      const minX = f.glPathMin ? f.glPathMin.x : (f.pathOffset.x - f.width / 2);
      const minY = f.glPathMin ? f.glPathMin.y : (f.pathOffset.y - f.height / 2);
      const ul = unrotatedLeftTop(f, f.width * sx + sw, f.height * sy + sw);
      const dash = f.glStrokeDash || (Array.isArray(f.strokeDashArray) && f.strokeDashArray.length ? f.strokeDashArray : undefined);
      const out = {
        ...b,
        type: "path",
        d: f.glPath,
        x: round(ul.x + sw / 2 - minX * sx),
        y: round(ul.y + sw / 2 - minY * sy),
        width: round(f.width * sx),
        height: round(f.height * sy),
        scaleX: round(sx * 100) / 100,
        scaleY: round(sy * 100) / 100,
        fill: f.glGradient || (typeof f.fill === "string" ? f.fill : "none"),
        stroke: f.stroke || null,
        strokeWidth: sw
      };
      if (dash) out.strokeDash = dash;
      return out;
    }
    if ((t === "fabricimage" || t === "image") && f.glSrc) {
      GL.normalize(f);
      const ul = unrotatedLeftTop(f, f.glFrame.w, f.glFrame.h);
      const out = { ...b, type: "image", src: f.glSrc, x: round(ul.x), y: round(ul.y), width: f.glFrame.w, height: f.glFrame.h, crop: f.glCrop, filters: f.glFilters || undefined, replaceable: !!f.glReplace };
      if (f.glClipShape) out.clipShape = f.glClipShape;
      if (f.glRx) out.rx = f.glRx;
      return out;
    }
    const raw = f.toObject(["glId", "glName", "glGroup", "glBlendMode", "glLocked", "glHidden", "glClipShape", "glRx", "glStrokeDash", "glGradient"]);
    return { ...b, type: String(f.type).toLowerCase() === "group" ? "group" : "fabric", fabric: raw };
  };

  GL.newDoc = (name, w, h, extra = {}) => ({ format: "gratlab", version: 1, id: GL.uid(), name, category: "Personnalisé", width: w, height: h, unit: "px", dpi: 96, orientation: w > h * 1.02 ? "paysage" : w < h * 0.98 ? "portrait" : "carré", source: null, pages: [{ id: "p1", background: "#ffffff", objects: [] }], fonts: [], export: { formats: ["png", "jpg", "svg", "pdf", "gratlab"], bleedMm: 0 }, ...extra });
  GL.FORMATS = [
    ["Instagram carré", 1080, 1080], ["Publication verticale", 1080, 1350], ["Story", 1080, 1920], ["Miniature YouTube", 1280, 720],
    ["A4 (150 dpi)", 1240, 1754], ["A3 (150 dpi)", 1754, 2480], ["A5 (150 dpi)", 874, 1240], ["Carte de visite (300 dpi)", 1004, 650]
  ];
})();
