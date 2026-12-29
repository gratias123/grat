"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");

const FONT_MAP = [
  ["dm-sans", 400, "@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf"],
  ["dm-sans", 500, "@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf"],
  ["dm-sans", 600, "@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf"],
  ["dm-sans", 700, "@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf"],
  ["dm-sans", 800, "@expo-google-fonts/dm-sans/800ExtraBold/DMSans_800ExtraBold.ttf"],
  ["bricolage-grotesque", 400, "@expo-google-fonts/bricolage-grotesque/400Regular/BricolageGrotesque_400Regular.ttf"],
  ["bricolage-grotesque", 500, "@expo-google-fonts/bricolage-grotesque/500Medium/BricolageGrotesque_500Medium.ttf"],
  ["bricolage-grotesque", 600, "@expo-google-fonts/bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf"],
  ["bricolage-grotesque", 700, "@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf"],
  ["bricolage-grotesque", 800, "@expo-google-fonts/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf"],
  ["syne", 400, "@expo-google-fonts/syne/400Regular/Syne_400Regular.ttf"],
  ["syne", 500, "@expo-google-fonts/syne/500Medium/Syne_500Medium.ttf"],
  ["syne", 600, "@expo-google-fonts/syne/600SemiBold/Syne_600SemiBold.ttf"],
  ["syne", 700, "@expo-google-fonts/syne/700Bold/Syne_700Bold.ttf"],
  ["syne", 800, "@expo-google-fonts/syne/800ExtraBold/Syne_800ExtraBold.ttf"],
  ["space-grotesk", 400, "@expo-google-fonts/space-grotesk/400Regular/SpaceGrotesk_400Regular.ttf"],
  ["space-grotesk", 500, "@expo-google-fonts/space-grotesk/500Medium/SpaceGrotesk_500Medium.ttf"],
  ["space-grotesk", 600, "@expo-google-fonts/space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf"],
  ["space-grotesk", 700, "@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf"],
  ["dm-serif-display", 400, "@expo-google-fonts/dm-serif-display/400Regular/DMSerifDisplay_400Regular.ttf"],
  ["bebas-neue", 400, "@expo-google-fonts/bebas-neue/400Regular/BebasNeue_400Regular.ttf"]
];

function copyIfMissing(src, dst) {
  if (!fs.existsSync(src)) return false;
  if (fs.existsSync(dst)) return false;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
  return true;
}

function ensureRuntime(root = ROOT) {
  let copied = 0;

  // Fabric.js for GratLab Studio
  if (copyIfMissing(
    path.join(root, "node_modules", "fabric", "dist", "index.min.js"),
    path.join(root, "public", "studio", "vendor", "fabric.min.js")
  )) copied++;

  // Site display font (WOFF2)
  for (const f of ["bricolage-grotesque-latin-wght-normal.woff2", "bricolage-grotesque-latin-ext-wght-normal.woff2"]) {
    if (copyIfMissing(
      path.join(root, "node_modules", "@fontsource-variable", "bricolage-grotesque", "files", f),
      path.join(root, "public", "fonts", f)
    )) copied++;
  }

  // Studio Google Fonts (TTF)
  for (const [dir, w, rel] of FONT_MAP) {
    if (copyIfMissing(
      path.join(root, "node_modules", rel),
      path.join(root, "public", "studio", "fonts", `${dir}-${w}.ttf`)
    )) copied++;
  }

  // Ensure Studio HTML shell exists and matches current JS/CSS hash
  const studioShellPath = path.join(root, "lib", "studio-shell.html");
  const studio = require(path.join(root, "lib", "studio.js"));
  const fresh = fs.readFileSync(path.join(root, "views", "studio.html"), "utf8").replace(/__V__/g, studio.version ? studio.version(root) : "dev");
  const current = fs.existsSync(studioShellPath) ? fs.readFileSync(studioShellPath, "utf8") : "";
  if (current !== fresh) {
    studio.writeShell(root);
    copied++;
  }

  // Ensure local photo library index & thumbnails exist
  const libIndexPath = path.join(root, "lib", "library-index.json");
  const libDirPath = path.join(root, "public", "library");
  if (!fs.existsSync(libIndexPath) || !fs.existsSync(libDirPath) || fs.readdirSync(libDirPath).length === 0) {
    try {
      const { buildLocalLibrary } = require(path.join(root, "scripts", "build-local-library.js"));
      if (typeof buildLocalLibrary === "function") buildLocalLibrary().catch(() => {});
    } catch {}
  }

  return copied;
}

if (require.main === module) {
  const n = ensureRuntime();
  console.log(`ensure-runtime: ${n} file(s) prepared.`);
}

module.exports = { ensureRuntime };
