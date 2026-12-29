"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
let INDEX = {};
try {
  INDEX = require("./studio-index.json");
} catch {
  INDEX = {};
}
const FLAGSHIP = {};
try {
  const tplDir = path.join(ROOT, "public", "studio", "templates");
  for (const f of fs.readdirSync(tplDir)) {
    if (!f.endsWith(".json")) continue;
    const name = f.slice(0, -5);
    const doc = JSON.parse(fs.readFileSync(path.join(tplDir, f), "utf8"));
    const objs = (doc.pages && doc.pages[0] && Array.isArray(doc.pages[0].objects)) ? doc.pages[0].objects : [];
    FLAGSHIP[name] = {
      w: doc.width,
      h: doc.height,
      texts: objs.filter((o) => o.type === "text").length,
      images: objs.filter((o) => o.type === "image").length,
      url: `/studio/templates/${name}.json`,
      flagship: true
    };
  }
} catch {
  // no flagship directory yet
}
const nameOf = (filePath) => path.basename(String(filePath || "")).replace(/\.[^.]+$/, "");
const hasFlagship = (name) => Object.prototype.hasOwnProperty.call(FLAGSHIP, name);
const hasIndex = (name) => Object.prototype.hasOwnProperty.call(INDEX, name);
const has = (filePath) => {
  const name = nameOf(filePath);
  return hasFlagship(name) || hasIndex(name);
};
const info = (filePath) => {
  const name = nameOf(filePath);
  if (hasFlagship(name)) return FLAGSHIP[name];
  return hasIndex(name) ? INDEX[name] : null;
};
const urlOf = (filePath) => {
  const name = nameOf(filePath);
  if (hasFlagship(name)) return FLAGSHIP[name].url;
  return hasIndex(name) ? `/studio/docs/${name}.json` : null;
};
const count = () => new Set([...Object.keys(INDEX), ...Object.keys(FLAGSHIP)]).size;
const version = (root = ROOT) => {
  const h = crypto.createHash("md5");
  const dir = path.join(root, "public", "studio");
  const files = ["studio.css", ...["core", "store", "export", "editor", "library", "layers", "assistant", "ui", "main"].map((n) => `js/${n}.js`)];
  for (const f of files) {
    try {
      h.update(fs.readFileSync(path.join(dir, f)));
    } catch {
      h.update(f);
    }
  }
  try {
    h.update(fs.readFileSync(path.join(root, "public", "resources-data.js")));
  } catch {}
  return h.digest("hex").slice(0, 10);
};
const render = (root = ROOT) => fs.readFileSync(path.join(root, "views", "studio.html"), "utf8").replace(/__V__/g, version(root));
const writeShell = (root = ROOT) => fs.writeFileSync(path.join(root, "lib", "studio-shell.html"), render(root));
let shellCache = null;
const shell = () => {
  if (shellCache) return shellCache;
  try {
    shellCache = fs.readFileSync(path.join(__dirname, "studio-shell.html"), "utf8");
  } catch {
    shellCache = render();
  }
  return shellCache;
};
module.exports = { has, info, urlOf, nameOf, shell, writeShell, version, count, flagshipCount: () => Object.keys(FLAGSHIP).length };
