// Resolves a storyboard's theme and prepares the build: copies the theme folder to build/theme/, writes theme.css
// (colour variables and fonts) and theme.js (window.THEME), and writes build/storyboard.json with the theme's voice
// defaults filled in. The resolved storyboard is rewritten only when it changes, so the voice is not re-spoken.
// Usage: node theme.mjs <storyboard.json> <skill themes dir> <build dir>
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";

const [storyboardPath, themesDir, buildDir] = process.argv.slice(2);
const storyboard = JSON.parse(readFileSync(storyboardPath, "utf8"));
const COLOR_ROLES = [
  "background",
  "surface",
  "card",
  "pale",
  "ink",
  "muted",
  "rule",
  "primary",
  "highlight",
  "highlightSoft",
  "success",
  "danger",
];
const FONT_ROLES = ["display", "body", "mono"];

/** A bare name is a folder in the skill's themes/; anything with a slash is a path relative to the storyboard. */
function themeDir(reference) {
  if (isAbsolute(reference)) return reference;
  if (reference.includes("/") || reference.startsWith(".")) return resolve(dirname(storyboardPath), reference);
  return join(themesDir, reference);
}

const reference = process.env.EXPLAINER_THEME || storyboard.theme || "default";
const sourceDir = themeDir(reference);
if (!existsSync(join(sourceDir, "theme.json"))) throw new Error(`Theme "${reference}": no theme.json in ${sourceDir}`);
const theme = JSON.parse(readFileSync(join(sourceDir, "theme.json"), "utf8"));

const missingColors = COLOR_ROLES.filter((role) => !theme.colors?.[role]);
if (missingColors.length) throw new Error(`Theme "${reference}" is missing colours: ${missingColors.join(", ")}`);
for (const role of FONT_ROLES) {
  const font = theme.fonts?.[role];
  if (!font?.family || !(font.google || font.file)) {
    throw new Error(`Theme "${reference}": fonts.${role} needs a family and either google or file`);
  }
}
if (theme.logo && !existsSync(join(sourceDir, theme.logo))) throw new Error(`Theme "${reference}": no logo at ${theme.logo}`);

rmSync(join(buildDir, "theme"), { recursive: true, force: true });
cpSync(sourceDir, join(buildDir, "theme"), { recursive: true });

const fonts = FONT_ROLES.map((role) => theme.fonts[role]);
const googleFamilies = [...new Set(fonts.flatMap((font) => (font.google ? [`family=${font.google}`] : [])))];
const cssLines = [];
if (googleFamilies.length) {
  cssLines.push(`@import url("https://fonts.googleapis.com/css2?${googleFamilies.join("&")}&display=block");`);
}
for (const font of fonts.filter((entry) => entry.file)) {
  cssLines.push(
    `@font-face { font-family: "${font.family}"; src: url("theme/${font.file}"); font-weight: ${font.weight ?? "100 900"}; }`,
  );
}
const toKebab = (role) => role.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
cssLines.push(":root {");
for (const role of COLOR_ROLES) cssLines.push(`  --color-${toKebab(role)}: ${theme.colors[role]};`);
for (const role of FONT_ROLES) {
  const fallback = role === "mono" ? "monospace" : "sans-serif";
  cssLines.push(`  --font-${role}: "${theme.fonts[role].family}", ${fallback};`);
}
cssLines.push("}");
writeFileSync(join(buildDir, "theme.css"), `${cssLines.join("\n")}\n`);
writeFileSync(
  join(buildDir, "theme.js"),
  `window.THEME = ${JSON.stringify({ ...theme, logo: theme.logo ? `theme/${theme.logo}` : null })};\n`,
);

const resolved = JSON.stringify(
  {
    ...storyboard,
    theme: sourceDir,
    voice: storyboard.voice ?? theme.voice?.name ?? "af_heart",
    speed: storyboard.speed ?? theme.voice?.speed ?? 1.1,
  },
  null,
  1,
);
const resolvedPath = join(buildDir, "storyboard.json");
if (!existsSync(resolvedPath) || readFileSync(resolvedPath, "utf8") !== resolved) writeFileSync(resolvedPath, resolved);
console.log(`Theme ${theme.name ?? reference} from ${sourceDir}`);
