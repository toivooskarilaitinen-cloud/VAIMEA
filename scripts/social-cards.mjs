import { createHash } from "node:crypto";
import { mkdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, relative, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";
import sharp from "sharp";

// Draw the deployed IBM Plex Sans outlines directly: no system fonts/network at build time.
const project = fileURLToPath(new URL("../", import.meta.url));
const regular = fontkit.openSync(join(project, "src/assets/fonts/ibm-plex-sans-latin-400-normal.woff2"));
const bold = fontkit.openSync(join(project, "src/assets/fonts/ibm-plex-sans-latin-700-normal.woff2"));
const WIDTH = 1200, HEIGHT = 630;
const BG = "#050505", FG = "#f2f2ed", MUTED = "#9b9b93", LINE = "#31312e";
const cardPath = /^\/(?:esseet|kolumnit)\//;
const escape = (v) => String(v).replace(/&/g, "&amp;").replace(/\"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function layout(font, content, size, spacing = 0) {
  const run = font.layout(content);
  const scale = size / font.unitsPerEm;
  const width = run.positions.reduce((sum, p) => sum + p.xAdvance * scale, 0) + Math.max(0, run.glyphs.length - 1) * spacing;
  return { run, scale, width };
}
function textPath(font, content, x, baseline, size, fill, spacing = 0) {
  const { run, scale } = layout(font, content, size, spacing);
  let advance = x;
  return run.glyphs.map((glyph, i) => {
    const pos = run.positions[i];
    const px = advance + pos.xOffset * scale;
    const py = baseline - pos.yOffset * scale;
    advance += pos.xAdvance * scale + spacing;
    const d = glyph.path.toSVG();
    return d ? `<path fill="${fill}" transform="translate(${px} ${py}) scale(${scale} ${-scale})" d="${escape(d)}"/>` : "";
  }).join("");
}
function wrapTitle(title, size, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of title.trim().split(/\s+/)) {
    const fit = line ? `${line} ${word}` : word;
    if (line && layout(regular, fit, size).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = fit;
  }
  if (line) lines.push(line);
  return lines;
}
function fitTitle(title, maxWidth, photo) {
  for (let size = photo ? 78 : 101; size >= 24; size -= 1) {
    const lines = wrapTitle(title, size, maxWidth);
    if (lines.length <= 4 && lines.length * size * 1.23 <= 305 &&
      lines.every(line => layout(regular, line, size).width <= maxWidth)) return { size, lines };
  }
  // Extremely long words are rare, but keep a future title inside the safe area.
  for (let size = 23; size >= 8; size -= 1) {
    const lines = wrapTitle(title, size, maxWidth);
    if (lines.length * size * 1.23 <= 305 && lines.every(line => layout(regular, line, size).width <= maxWidth)) return { size, lines };
  }
  throw new Error(`Social card title is too long to render: ${title}`);
}
function getPhotoPath(photo) {
  if (!photo) return null;
  if (typeof photo !== "string" || !photo.startsWith("/assets/")) throw new Error(`socialCardPhoto must point to a local /assets/ image: ${photo}`);
  const assetDir = resolve(project, "src/assets");
  const source = resolve(project, "src", `.${photo}`);
  const rel = relative(assetDir, source);
  if (rel.startsWith("..") || !rel || !/\.(jpe?g|png|webp)$/i.test(source)) throw new Error(`Invalid socialCardPhoto: ${photo}`);
  return source;
}

// Only choose a local image already used in the rendered public article. Explicit selection wins.
function findArticlePhoto(html) {
  for (const match of String(html || "").matchAll(/<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi)) {
    try {
      const photo = match[1];
      const source = getPhotoPath(photo);
      if (source && existsSync(source)) return photo;
    } catch { /* External and unsupported image formats are not candidate photographs. */ }
  }
  return null;
}

function cardFilename(url, data) {
  const slug = url.replace(/^\/|\/$/g, "").normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase().slice(0, 90);
  const hash = createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0, 12);
  return `/assets/social/${slug}-${hash}.png`;
}

async function renderCard(card, outputDir) {
  const { title, label, genre, photo } = card;
  const source = getPhotoPath(photo);
  const hasPhoto = Boolean(source);
  const photoBox = { left: 670, top: 126, width: 458, height: 366 };
  const titleWidth = hasPhoto ? 538 : 1056;
  const { size, lines } = fitTitle(title, titleWidth, hasPhoto);
  const blockHeight = size + (lines.length - 1) * size * 1.23;
  const firstBaseline = 339 - blockHeight / 2 + size * .82;
  const titlePaths = lines.map((line, i) => textPath(regular, line, 72, firstBaseline + i * size * 1.23, size, FG)).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect width="1200" height="630" fill="${BG}"/>
  <path d="M72 105H1128 M72 528H1128" stroke="${LINE}" stroke-width="2"/>
  ${textPath(bold, "VAIMEA", 72, 76, 35, FG, 5)}
  ${textPath(regular, `${label} // ${genre}`.toUpperCase(), 72, 153, 24, MUTED, .3)}
  ${titlePaths}
  ${textPath(regular, "TAPA NÄHDÄ MAAILMA", 72, 579, 23, MUTED, 1.3)}
  ${textPath(regular, "VAIMEATAPA.FI", 940, 579, 23, MUTED, 1)}
  ${hasPhoto ? `<path d="M636 128V490" stroke="${LINE}" stroke-width="2"/>` : ""}
  </svg>`;
  let image = sharp(Buffer.from(svg));
  if (hasPhoto) {
    // Keep the entire author photograph, including portrait compositions. No synthetic image.
    const photoBuffer = await sharp(await readFile(source)).autoOrient().resize(photoBox.width, photoBox.height, {
      fit: "contain", background: BG
    }).grayscale().png().toBuffer();
    image = image.composite([{ input: photoBuffer, top: photoBox.top, left: photoBox.left }]);
  }
  const destination = join(outputDir, `.${card.filename}`);
  await mkdir(dirname(destination), { recursive: true });
  await image.png({ compressionLevel: 9 }).toFile(destination);
}

export function configureSocialCards(eleventyConfig) {
  const cards = new Map();
  eleventyConfig.on("eleventy.before", () => cards.clear());
  eleventyConfig.addFilter("articleSocialCard", (url, title, category, genre, sarkaNumber, photo, contentHtml) => {
    if (!cardPath.test(url || "") || !title) return null;
    const label = sarkaNumber ? `SARKA / ${String(sarkaNumber).padStart(3, "0")}` : (category || "Kulttuuri");
    const content = { url, title: String(title), label, genre: genre || "Essee", photo: photo || findArticlePhoto(contentHtml), design: 2 };
    const filename = cardFilename(url, content);
    cards.set(filename, { ...content, filename });
    return filename;
  });
  eleventyConfig.on("eleventy.after", async ({ dir }) => {
    // Sequential rendering keeps build memory small; no generated assets are committed to Git.
    for (const card of cards.values()) await renderCard(card, dir.output);
  });
}
