import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const LOOP_SECONDS = 12;

const ACCENT_PALETTES = {
  red: {
    light: {
      card: "#FBF3EC",
      tile: "#F5EAE1",
      border: "#EAD3CC",
      text: "#1E0B0C",
      secondary: "#7A5E5A",
      accent: "#E1141A",
      squares: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"],
      avatarShades: [
        "#F1E2DD", // 0: empty bg
        "#F9D6D0", // 1: lightest
        "#F5B2A8", // 2
        "#EE8479", // 3
        "#E54E48", // 4
        "#D41A20", // 5
        "#9A0B10", // 6
        "#590508", // 7: darkest
      ],
    },
    dark: {
      card: "#140A0B",
      tile: "#1D0E10",
      border: "#2E1A1C",
      text: "#FBF3EC",
      secondary: "#A98F8B",
      accent: "#FF5A5E",
      squares: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"],
      avatarShades: [
        "#24100F", // 0: empty bg
        "#3B0A0D", // 1: darkest
        "#5A0D12", // 2
        "#7D1016", // 3
        "#A3131A", // 4
        "#D4181F", // 5
        "#F04449", // 6
        "#FF8D8A", // 7: brightest
      ],
    },
  },
  blue: {
    light: {
      card: "#F4F7FB",
      tile: "#EBF0F7",
      border: "#D0DCEB",
      text: "#0B1524",
      secondary: "#576A82",
      accent: "#1D6FE8",
      squares: ["#E4ECF6", "#BDD7F8", "#7FB2F2", "#1D6FE8", "#0D47A1"],
      avatarShades: ["#E4ECF6", "#D2E3FA", "#A7CAFA", "#74ABFA", "#4188F2", "#1D6FE8", "#0F4DB2", "#082D6E"],
    },
    dark: {
      card: "#0A0F18",
      tile: "#111827",
      border: "#1E293B",
      text: "#F4F7FB",
      secondary: "#8FA2BA",
      accent: "#60A5FA",
      squares: ["#131C2B", "#16325C", "#1B4F9C", "#2563EB", "#60A5FA"],
      avatarShades: ["#131C2B", "#102240", "#16325C", "#1B4685", "#2059B0", "#3B82F6", "#60A5FA", "#93C5FD"],
    },
  },
  green: {
    light: {
      card: "#F3FAF5",
      tile: "#EAF5ED",
      border: "#CCE3D2",
      text: "#0B1E11",
      secondary: "#54735D",
      accent: "#159947",
      squares: ["#E2EFE6", "#B6E3C3", "#6CC787", "#159947", "#0B5E2A"],
      avatarShades: ["#E2EFE6", "#CEEBD6", "#9FD8B0", "#6CC787", "#38B05E", "#159947", "#0D6B31", "#07401C"],
    },
    dark: {
      card: "#09120C",
      tile: "#0F1D14",
      border: "#1C3223",
      text: "#F3FAF5",
      secondary: "#88A891",
      accent: "#4ADE80",
      squares: ["#112116", "#144224", "#176E36", "#1FA34F", "#4ADE80"],
      avatarShades: ["#112116", "#102B19", "#144224", "#165C2E", "#197D3D", "#22C55E", "#4ADE80", "#86EFAC"],
    },
  },
};

const FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

const LANG_COLORS = {
  JavaScript: "#F7DF1E",
  TypeScript: "#3178C6",
  CSS: "#7C4DFF",
  HTML: "#E34F26",
  Python: "#3776AB",
  Go: "#00ADD8",
  Rust: "#CE422B",
  Java: "#EA2D2E",
  Shell: "#89E051",
  Other: "#8B7A77",
};

const FALLBACK_ICONS = {
  linkedin: {
    type: "stroke",
    viewBox: "0 0 24 24",
    elements: `<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="COLOR" stroke-width="1.9"/><path d="M8 11v5M8 8.2v.1M12 16v-5M12 12.6c0-1.1.9-2 2-2s2 .9 2 2V16" fill="none" stroke="COLOR" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  email: {
    type: "stroke",
    viewBox: "0 0 24 24",
    elements: `<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="COLOR" stroke-width="1.9"/><path d="M4.5 7l7.5 6 7.5-6" fill="none" stroke="COLOR" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  vscode: {
    type: "stroke",
    viewBox: "0 0 24 24",
    elements: `<path d="M17 3l4 2v14l-4 2-8.5-7.5L4.5 16.5 3 15.2l4.2-3.2L3 8.8 4.5 7.5l4 3L17 3z" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linejoin="round"/><path d="M17 7.5v9" fill="none" stroke="COLOR" stroke-width="1.8" stroke-linecap="round"/>`,
  },
};

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function deterministicHash(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function shortSha(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function hexLuminance(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getSimpleIcon(slug) {
  const key = "si" + slug.charAt(0).toUpperCase() + slug.slice(1).toLowerCase();
  return simpleIcons[key] || null;
}

function renderIconMarkup(iconKey, x, y, size, theme) {
  const si = getSimpleIcon(iconKey);
  if (si) {
    let color = `#${si.hex}`;
    const lum = hexLuminance(color);
    if (theme.isDark && lum < 0.14) color = theme.text;
    if (!theme.isDark && lum > 0.85) color = theme.text;
    const scale = size / 24;
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${si.path}" fill="${color}"/></g>`;
  }

  const fb = FALLBACK_ICONS[iconKey.toLowerCase()];
  if (fb) {
    const scale = size / 24;
    const markup = fb.elements.replace(/COLOR/g, theme.text);
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})">${markup}</g>`;
  }

  const scale = size / 24;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="${theme.text}" stroke-width="1.9"/><circle cx="12" cy="12" r="3" fill="${theme.accent}"/></g>`;
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    const usedWords = lines.join(" ").split(/\s+/).length;
    if (usedWords < words.length) {
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(0, maxChars - 1)) + "…";
    }
  }
  return lines;
}

function createSampleData(config) {
  const weeks = [];
  const baseDate = new Date("2025-12-21T00:00:00Z");
  let totalContributions = 0;
  let longest = { count: 0, start: null, end: null };
  let runCount = 0;
  let runStart = null;

  for (let w = 0; w < 52; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(baseDate.getTime() + (w * 7 + d) * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const r = deterministicHash(`${config.username}-${w}-${d}`);
      let count = 0;
      // Inject a clean 14-day streak around weeks 30-31
      if (w === 30 || w === 31) {
        count = 2 + Math.floor(r * 6);
      } else if (w >= 49) {
        count = d < 6 ? 1 + Math.floor(r * 4) : 0;
      } else if (r > 0.45) {
        count = 1 + Math.floor(((r - 0.45) / 0.55) * 7);
      }
      totalContributions += count;
      if (count > 0) {
        if (runCount === 0) runStart = iso;
        runCount += 1;
        if (runCount > longest.count) longest = { count: runCount, start: runStart, end: iso };
      } else {
        runCount = 0;
        runStart = null;
      }
      const level =
        count === 0 ? "NONE" : count <= 2 ? "FIRST_QUARTILE" : count <= 4 ? "SECOND_QUARTILE" : count <= 6 ? "THIRD_QUARTILE" : "FOURTH_QUARTILE";
      week.push({ date: iso, count, level });
    }
    weeks.push(week);
  }

  return {
    isSample: true,
    stats: {
      commits: 342,
      prs: 28,
      issues: 14,
      stars: 24,
      repos: 17,
      followers: 12,
    },
    languages: [
      { name: "JavaScript", color: LANG_COLORS.JavaScript, percent: 54 },
      { name: "CSS", color: LANG_COLORS.CSS, percent: 22 },
      { name: "HTML", color: LANG_COLORS.HTML, percent: 14 },
      { name: "TypeScript", color: LANG_COLORS.TypeScript, percent: 7 },
      { name: "Other", color: LANG_COLORS.Other, percent: 3 },
    ],
    calendar: {
      totalContributions,
      weeks,
      streaks: {
        longest,
        current: { count: 6, start: weeks[51][0].date, end: weeks[51][5].date },
      },
    },
  };
}

async function processAvatarGrid(config) {
  const avatarPath = path.join(rootDir, config.avatar || "profile/avatar.jpg");
  const meta = await sharp(avatarPath).metadata();
  const cropCfg = config.avatarCrop || { x: 0.12, y: 0.05, size: 0.8 };
  const minDim = Math.min(meta.width, meta.height);
  const cropSize = Math.max(40, Math.round(minDim * cropCfg.size));
  const left = Math.max(0, Math.min(meta.width - cropSize, Math.round(meta.width * cropCfg.x)));
  const top = Math.max(0, Math.min(meta.height - cropSize, Math.round(meta.height * cropCfg.y)));

  const { data } = await sharp(avatarPath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(40, 40, { kernel: sharp.kernel.lanczos3 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sample border pixels to detect background color (handles plain light, dark, or solid red studio backdrops)
  const borderSamples = [];
  for (let i = 0; i < 40; i++) {
    for (const [bx, by] of [
      [i, 0],
      [i, 39],
      [0, i],
      [39, i],
    ]) {
      const idx = (by * 40 + bx) * 3;
      borderSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  }
  const avgBg = borderSamples
    .reduce((acc, c) => [acc[0] + c[0], acc[1] + c[1], acc[2] + c[2]], [0, 0, 0])
    .map((v) => v / borderSamples.length);

  const rawGrid = [];
  const fgLums = [];

  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const idx = (y * 40 + x) * 3;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const distToBg = Math.hypot(r - avgBg[0], g - avgBg[1], b - avgBg[2]);
      const isRedBackdrop = avgBg[0] - avgBg[1] > 50 && r > 120 && r - g > 55 && r - b > 55 && distToBg < 65;
      const isLightPlainBg = avgBg[0] > 210 && avgBg[1] > 210 && avgBg[2] > 210 && r > 225 && g > 225 && b > 225;
      const isSolidBg = isRedBackdrop || isLightPlainBg || distToBg < 24;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      rawGrid.push({ x, y, lum, isBg: isSolidBg });
      if (!isSolidBg) fgLums.push(lum);
    }
  }

  fgLums.sort((a, b) => a - b);
  const pLow = fgLums[Math.floor(fgLums.length * 0.04)] ?? 20;
  const pHigh = fgLums[Math.floor(fgLums.length * 0.96)] ?? 235;
  const span = Math.max(20, pHigh - pLow);

  return rawGrid.map((cell) => {
    if (cell.isBg) {
      return { x: cell.x, y: cell.y, lightShade: 0, darkShade: 0 };
    }
    const norm = Math.max(0, Math.min(1, (cell.lum - pLow) / span));
    // Light mode: darker pixels get higher shade (7 = deepest red); Dark mode: brighter pixels get higher shade (7 = brightest red)
    const lightShade = Math.max(1, Math.min(7, Math.round((1 - norm) * 6) + 1));
    const darkShade = Math.max(1, Math.min(7, Math.round(norm * 6) + 1));
    return { x: cell.x, y: cell.y, lightShade, darkShade };
  });
}

async function loadFontBuffers() {
  const fontDir = path.join(rootDir, "node_modules/@fontsource/jetbrains-mono/files");
  const [regular, bold] = await Promise.all([
    fs.readFile(path.join(fontDir, "jetbrains-mono-latin-400-normal.woff2")),
    fs.readFile(path.join(fontDir, "jetbrains-mono-latin-700-normal.woff2")),
  ]);
  return { regular, bold };
}

async function buildFontStyle(fontBuffers, textUsed) {
  const uniqueChars = [...new Set(("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:-_+/>()@#&↗…$~" + textUsed).split(""))].join("");
  const [subReg, subBold] = await Promise.all([
    subsetFont(fontBuffers.regular, uniqueChars, { targetFormat: "woff2" }),
    subsetFont(fontBuffers.bold, uniqueChars, { targetFormat: "woff2" }),
  ]);
  return `
    @font-face {
      font-family: "JetBrains Mono";
      font-style: normal;
      font-weight: 400;
      src: url("data:font/woff2;base64,${subReg.toString("base64")}") format("woff2");
    }
    @font-face {
      font-family: "JetBrains Mono";
      font-style: normal;
      font-weight: 700;
      src: url("data:font/woff2;base64,${subBold.toString("base64")}") format("woff2");
    }
  `;
}

function wrapSvg({ width, height, fontCss, theme, animCss, body }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${fontCss}
    text {
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
      }
    }
    ${animCss}
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${theme.card}" stroke="${theme.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

function cardHeaderBar(title, cmd, theme, extraRight = "") {
  return `
    <g>
      <rect x="28" y="24" width="10" height="10" rx="2" fill="${theme.accent}"/>
      <text x="46" y="33" font-size="13" font-weight="700" fill="${theme.text}">${esc(title)}</text>
      <text x="${58 + title.length * 8.2}" y="33" font-size="12" fill="${theme.secondary}">${esc(cmd)}</text>
      ${extraRight}
    </g>
  `;
}

function sampleBadge(width, theme, isSample) {
  if (!isSample) return "";
  const w = 96;
  const x = width - w - 24;
  return `
    <g>
      <rect x="${x}" y="19" width="${w}" height="20" rx="5" fill="${theme.tile}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${x + w / 2}" y="32.5" font-size="10" text-anchor="middle" fill="${theme.secondary}">Sample data</text>
    </g>
  `;
}

function renderHeaderCard(config, avatarGrid, theme, fontCss) {
  const width = 1280;
  const height = 420;
  const name = (config.headerName || config.username).toUpperCase().slice(0, 8);

  // Left: 40x40 avatar grid
  const avX = 36;
  const avY = 30;
  const avStep = 9;
  const avSq = 7.6;

  const avatarRects = avatarGrid
    .map((c) => {
      const shadeIdx = theme.isDark ? c.darkShade : c.lightShade;
      const fill = theme.avatarShades[shadeIdx];
      const rx = avX + c.x * avStep;
      const ry = avY + c.y * avStep;
      if (shadeIdx === 0) {
        return `<rect x="${rx}" y="${ry}" width="${avSq}" height="${avSq}" rx="1.6" fill="${fill}" opacity="0.55"/>`;
      }
      const wave = ((c.x + c.y) / 78) * 0.22; // spreads ripple inside 6%..28% of loop
      const animDelay = (wave * LOOP_SECONDS).toFixed(2);
      return `<rect class="av-sq" style="animation-delay:${animDelay}s" x="${rx}" y="${ry}" width="${avSq}" height="${avSq}" rx="1.6" fill="${fill}"/>`;
    })
    .join("");

  // Right: 5x7 name grid with surrounding padding
  const chars = name.split("");
  const gridCols = chars.length * 6 + 1; // 1 col margin + (5+1)*len
  const gridRows = 11; // 2 top/bottom padding + 7 font rows
  const areaX = 434;
  const areaW = 810;
  const step = Math.min(17, Math.floor(areaW / gridCols));
  const sq = Math.max(9, step - 3);
  const offsetX = areaX + Math.floor((areaW - gridCols * step) / 2);
  const offsetY = 48;

  const nameActiveSet = new Set();
  chars.forEach((ch, ci) => {
    const glyph = FONT_5X7[ch] || FONT_5X7[" "];
    const startCol = 1 + ci * 6;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === "1") {
          nameActiveSet.add(`${startCol + c},${r + 2}`);
        }
      }
    }
  });

  const nameRects = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const x = offsetX + c * step;
      const y = offsetY + r * step;
      const key = `${c},${r}`;
      const isActive = nameActiveSet.has(key);
      const rand = deterministicHash(`hdr-${c}-${r}-${name}`);
      const randShade = rand > 0.65 ? theme.squares[2] : rand > 0.3 ? theme.squares[1] : theme.squares[0];
      const delay = ((c / gridCols) * 1.9).toFixed(2);
      if (isActive) {
        nameRects.push(
          `<rect class="nm-on" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.2" fill="${theme.squares[3]}" data-idle="${randShade}"/>`
        );
      } else {
        nameRects.push(
          `<rect class="nm-bg" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.2" fill="${theme.squares[0]}" opacity="0.65"/>`
        );
      }
    }
  }

  // Light sweep overlay across active name area
  const sweepY = offsetY + 2 * step - 4;
  const sweepH = 7 * step + 8;

  const animCss = `
    @keyframes avPop {
      0%, 100% { opacity: 1; transform: scale(1); }
      3%, 7% { opacity: 0.08; transform: scale(0.35); }
      14%, 92% { opacity: 1; transform: scale(1); }
    }
    .av-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: avPop ${LOOP_SECONDS}s ease-in-out infinite;
    }
    @keyframes nmLight {
      0%, 100% { fill: ${theme.squares[3]}; opacity: 1; transform: scale(1); }
      3%, 9% { fill: ${theme.squares[1]}; opacity: 0.35; transform: scale(0.82); }
      18% { fill: ${theme.squares[4]}; opacity: 1; transform: scale(1.06); }
      25%, 92% { fill: ${theme.squares[3]}; opacity: 1; transform: scale(1); }
    }
    .nm-on {
      transform-box: fill-box;
      transform-origin: center;
      animation: nmLight ${LOOP_SECONDS}s ease-in-out infinite;
    }
    @keyframes nmBgPulse {
      0%, 100% { fill: ${theme.squares[0]}; opacity: 0.55; }
      4%, 11% { fill: ${theme.squares[2]}; opacity: 0.85; }
      22%, 92% { fill: ${theme.squares[0]}; opacity: 0.55; }
    }
    .nm-bg {
      animation: nmBgPulse ${LOOP_SECONDS}s ease-in-out infinite;
    }
    @keyframes sweepGlow {
      0%, 18%, 100% { opacity: 0; transform: translateX(-180px); }
      23% { opacity: 0.35; }
      34% { opacity: 0; transform: translateX(820px); }
    }
    .sweep {
      opacity: 0;
      animation: sweepGlow ${LOOP_SECONDS}s ease-in-out infinite;
    }
  `;

  const roleY = offsetY + gridRows * step + 54;
  const body = `
    <defs>
      <linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${theme.text}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${theme.text}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="${theme.text}" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="nameClip">
        <rect x="${offsetX}" y="${sweepY}" width="${gridCols * step}" height="${sweepH}" rx="4"/>
      </clipPath>
    </defs>
    ${avatarRects}
    ${nameRects.join("")}
    <g clip-path="url(#nameClip)">
      <rect class="sweep" x="${offsetX}" y="${sweepY}" width="120" height="${sweepH}" fill="url(#sweepGrad)"/>
    </g>
    <text x="${offsetX + 4}" y="${roleY}" font-size="21" font-weight="700" fill="${theme.text}">${esc(config.role)}</text>
    <rect x="${offsetX + 4}" y="${roleY + 22}" width="9" height="9" rx="2" fill="${theme.accent}"/>
    <text x="${offsetX + 22}" y="${roleY + 31}" font-size="15" fill="${theme.secondary}">${esc(config.location)}</text>
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function renderAboutCard(config, theme, fontCss) {
  const width = 1280;
  const commits = config.about || [];
  const rowH = 38;
  const startY = 74;
  const height = startY + commits.length * rowH + 22;
  const lineX = 48;
  const lineStartY = startY + 6;
  const lineEndY = startY + (commits.length - 1) * rowH + 6;
  const lineLen = Math.max(10, lineEndY - lineStartY);

  const animCss = `
    @keyframes drawLine {
      0%, 100% { stroke-dashoffset: 0; }
      3%, 7% { stroke-dashoffset: ${lineLen}; }
      24%, 92% { stroke-dashoffset: 0; }
    }
    .branch-line {
      stroke-dasharray: ${lineLen};
      animation: drawLine ${LOOP_SECONDS}s ease-out infinite;
    }
    @keyframes rowIn {
      0%, 100% { opacity: 1; transform: translateX(0); }
      3%, 8% { opacity: 0; transform: translateX(-10px); }
      15%, 92% { opacity: 1; transform: translateX(0); }
    }
    .commit-row {
      animation: rowIn ${LOOP_SECONDS}s ease-out infinite;
    }
  `;

  const rows = commits
    .map((c, idx) => {
      const y = startY + idx * rowH;
      const sha = shortSha(`${idx}-${c.message}-${c.date}`);
      const delay = (idx * 0.28).toFixed(2);
      const isHead = idx === 0;
      const headTag = isHead ? `<tspan fill="${theme.accent}"> (HEAD -&gt; main)</tspan>` : "";
      const node = isHead
        ? `<circle cx="${lineX}" cy="${y + 6}" r="5.5" fill="${theme.card}" stroke="${theme.accent}" stroke-width="2.5"/>`
        : `<circle cx="${lineX}" cy="${y + 6}" r="4.5" fill="${theme.accent}"/>`;
      return `
        <g class="commit-row" style="animation-delay:${delay}s">
          ${node}
          <text x="76" y="${y + 10}" font-size="14" xml:space="preserve">
            <tspan fill="${theme.secondary}">${sha}</tspan>${headTag}<tspan fill="${theme.text}">  ${esc(c.message)}</tspan>
          </text>
          <text x="1244" y="${y + 10}" font-size="13" text-anchor="end" fill="${theme.secondary}">${esc(c.date)}</text>
        </g>
      `;
    })
    .join("");

  const body = `
    ${cardHeaderBar("about", "git log --graph", theme)}
    <line class="branch-line" x1="${lineX}" y1="${lineStartY}" x2="${lineX}" y2="${lineEndY}" stroke="${theme.accent}" stroke-width="2.5" stroke-linecap="round"/>
    ${rows}
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function renderStackCard(config, theme, fontCss) {
  const width = 1280;
  const stack = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rowsCount = Math.ceil(stack.length / cols);
  const gap = 14;
  const padX = 28;
  const tileW = Math.floor((width - padX * 2 - gap * (cols - 1)) / cols);
  const tileH = 104;
  const startY = 58;
  const height = startY + rowsCount * tileH + Math.max(0, rowsCount - 1) * gap + 26;

  const animCss = `
    @keyframes tileFlip {
      0%, 100% { opacity: 1; transform: scaleX(1) scaleY(1); }
      3%, 7% { opacity: 0; transform: scaleX(0.05) scaleY(0.88); }
      14%, 92% { opacity: 1; transform: scaleX(1) scaleY(1); }
    }
    .stack-tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tileFlip ${LOOP_SECONDS}s ease-out infinite;
    }
  `;

  const tiles = stack
    .map((item, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = padX + c * (tileW + gap);
      const y = startY + r * (tileH + gap);
      const delay = (idx * 0.14).toFixed(2);
      const iconMarkup = renderIconMarkup(item.icon, x + tileW / 2 - 18, y + 18, 36, theme);
      return `
        <g class="stack-tile" style="animation-delay:${delay}s">
          <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.tile}" stroke="${theme.border}" stroke-width="1"/>
          ${iconMarkup}
          <text x="${x + tileW / 2}" y="${y + 82}" font-size="12" text-anchor="middle" fill="${theme.text}">${esc(item.name)}</text>
        </g>
      `;
    })
    .join("");

  const body = `
    ${cardHeaderBar("stack", `ls ~/stack | wc -l  ${stack.length}`, theme)}
    ${tiles}
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function renderStatsCard(data, theme, fontCss) {
  const width = 630;
  const height = 350;
  const s = data.stats;
  const metrics = [
    { label: "Commits", value: s.commits },
    { label: "PRs", value: s.prs },
    { label: "Issues", value: s.issues },
    { label: "Stars", value: s.stars },
    { label: "Repos", value: s.repos },
  ];

  const maxBlocks = 10;
  const blockW = 46;
  const blockH = 14;
  const blockGap = 4;
  const baseY = 278;
  const colSpan = 112;
  const startX = 68;

  const animCss = `
    @keyframes dropBlock {
      0%, 100% { opacity: 1; transform: translateY(0); }
      3%, 7% { opacity: 0; transform: translateY(-28px); }
      14%, 92% { opacity: 1; transform: translateY(0); }
    }
    .tower-blk {
      animation: dropBlock ${LOOP_SECONDS}s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
  `;

  const maxLog = Math.max(Math.log10(Math.max(...metrics.map((m) => m.value), 10) + 1), 1.5);

  const columns = metrics
    .map((m, ci) => {
      const cx = startX + ci * colSpan;
      // Log scale so small numbers still show nicely
      const count = m.value <= 0 ? 1 : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / maxLog) * maxBlocks)));
      const blocks = [];
      for (let b = 0; b < count; b++) {
        const by = baseY - (b + 1) * (blockH + blockGap);
        const shadeIdx = m.value === 0 ? 0 : Math.min(4, 1 + Math.floor((b / Math.max(1, count - 1)) * 3));
        const fill = theme.squares[shadeIdx];
        const delay = (ci * 0.16 + b * 0.08).toFixed(2);
        blocks.push(
          `<rect class="tower-blk" style="animation-delay:${delay}s" x="${cx}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${fill}"/>`
        );
      }
      const numY = baseY - count * (blockH + blockGap) - 10;
      const numDelay = (ci * 0.16 + count * 0.08).toFixed(2);
      return `
        <g>
          ${blocks.join("")}
          <text class="tower-blk" style="animation-delay:${numDelay}s" x="${cx + blockW / 2}" y="${numY}" font-size="15" font-weight="700" text-anchor="middle" fill="${theme.text}">${m.value}</text>
          <text x="${cx + blockW / 2}" y="${baseY + 22}" font-size="12" text-anchor="middle" fill="${theme.secondary}">${esc(m.label)}</text>
        </g>
      `;
    })
    .join("");

  const body = `
    ${cardHeaderBar("stats", `followers: ${s.followers}`, theme, sampleBadge(width, theme, data.isSample))}
    <line x1="36" y1="${baseY + 2}" x2="${width - 36}" y2="${baseY + 2}" stroke="${theme.border}" stroke-width="1"/>
    ${columns}
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function allocate100Squares(languages) {
  if (!languages.length) {
    return [{ name: "Other", color: LANG_COLORS.Other, count: 100, percent: 100 }];
  }
  const exact = languages.map((l) => ({
    ...l,
    raw: (l.percent / 100) * 100,
    count: Math.floor(l.percent),
    rem: l.percent - Math.floor(l.percent),
  }));
  let sum = exact.reduce((a, b) => a + b.count, 0);
  const byRem = [...exact].sort((a, b) => b.rem - a.rem);
  let i = 0;
  while (sum < 100 && byRem.length > 0) {
    byRem[i % byRem.length].count += 1;
    sum += 1;
    i += 1;
  }
  while (sum > 100 && byRem.length > 0) {
    const target = byRem.find((x) => x.count > 1);
    if (!target) break;
    target.count -= 1;
    sum -= 1;
  }
  return exact;
}

function renderLanguagesCard(data, theme, fontCss) {
  const width = 630;
  const height = 350;
  const allocated = allocate100Squares(data.languages);

  const cellPalette = allocated.flatMap((lang, li) => {
    // Use accent red for top language or distinct readable colors
    const color = li === 0 ? theme.accent : lang.color || LANG_COLORS[lang.name] || theme.squares[3];
    return Array.from({ length: lang.count }, () => color);
  });

  const gridX = 36;
  const gridY = 72;
  const sq = 20;
  const gap = 4;

  const animCss = `
    @keyframes langSq {
      0%, 100% { opacity: 1; transform: scale(1); }
      3%, 7% { opacity: 0.08; transform: scale(0.4); }
      14%, 92% { opacity: 1; transform: scale(1); }
    }
    .lang-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: langSq ${LOOP_SECONDS}s ease-out infinite;
    }
  `;

  const squares = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * (sq + gap);
    const y = gridY + r * (sq + gap);
    const delay = (i * 0.022).toFixed(2);
    squares.push(
      `<rect class="lang-sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${cellPalette[i] || theme.squares[0]}"/>`
    );
  }

  const legendX = 312;
  const legendStartY = 98;
  const legend = allocated
    .map((l, idx) => {
      const y = legendStartY + idx * 42;
      const swatch = idx === 0 ? theme.accent : l.color || LANG_COLORS[l.name] || theme.squares[3];
      return `
        <g>
          <rect x="${legendX}" y="${y - 12}" width="14" height="14" rx="3" fill="${swatch}"/>
          <text x="${legendX + 24}" y="${y}" font-size="14" font-weight="700" fill="${theme.text}">${esc(l.name)}</text>
          <text x="${width - 36}" y="${y}" font-size="14" text-anchor="end" fill="${theme.secondary}">${l.count}%</text>
          <rect x="${legendX + 24}" y="${y + 8}" width="${Math.max(6, Math.round((l.count / 100) * 240))}" height="4" rx="2" fill="${swatch}" opacity="0.75"/>
        </g>
      `;
    })
    .join("");

  const body = `
    ${cardHeaderBar("languages", "1 square = 1%", theme, sampleBadge(width, theme, data.isSample))}
    ${squares.join("")}
    ${legend}
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function formatShortDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function renderStreakCard(data, theme, fontCss) {
  const width = 1280;
  const height = 276;
  const cal = data.calendar;
  const weeks = cal.weeks.slice(-53);
  const longest = cal.streaks.longest;
  const current = cal.streaks.current;

  const gridX = 32;
  const gridY = 66;
  const sq = 13.5;
  const step = 16.5;

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  let streakDayIndex = 0;
  const animCss = `
    @keyframes calIn {
      0%, 100% { opacity: 1; }
      3%, 7% { opacity: 0.12; }
      14%, 92% { opacity: 1; }
    }
    .cal-sq {
      animation: calIn ${LOOP_SECONDS}s ease-out infinite;
    }
    @keyframes streakLit {
      0%, 100% { fill: ${theme.squares[4]}; stroke: ${theme.text}; stroke-width: 1; }
      3%, 15% { fill: ${theme.squares[1]}; stroke: none; }
      24%, 92% { fill: ${theme.squares[4]}; stroke: ${theme.text}; stroke-width: 1; }
    }
    .streak-sq {
      animation: streakLit ${LOOP_SECONDS}s ease-out infinite;
    }
  `;

  const dayRects = [];
  weeks.forEach((week, wi) => {
    week.forEach((day, di) => {
      const x = gridX + wi * step;
      const y = gridY + di * step;
      const lvl = levelMap[day.level] ?? (day.count > 0 ? 2 : 0);
      const inLongest = longest.start && longest.end && day.date >= longest.start && day.date <= longest.end;
      if (inLongest) {
        const delay = (0.8 + streakDayIndex * 0.08).toFixed(2);
        streakDayIndex += 1;
        dayRects.push(
          `<rect class="streak-sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${theme.squares[4]}"/>`
        );
      } else {
        const delay = ((wi / weeks.length) * 0.9).toFixed(2);
        dayRects.push(
          `<rect class="cal-sq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${theme.squares[lvl]}"/>`
        );
      }
    });
  });

  // Right stats panel
  const panelX = gridX + weeks.length * step + 28;
  const panelW = width - panelX - 28;
  const rowW = panelW;
  const metrics = [
    { label: "Total Contributions", value: `${cal.totalContributions}`, sub: "last 12 months", accent: false },
    {
      label: "Current Streak",
      value: `${current.count} days`,
      sub: current.count > 0 ? `${formatShortDate(current.start)} – ${formatShortDate(current.end)}` : "no active streak",
      accent: false,
    },
    {
      label: "Longest Streak",
      value: `${longest.count} days`,
      sub: longest.count > 0 ? `${formatShortDate(longest.start)} – ${formatShortDate(longest.end)}` : "—",
      accent: true,
    },
  ];

  const metricBoxes = metrics
    .map((m, idx) => {
      const my = 62 + idx * 62;
      return `
        <g>
          <rect x="${panelX}" y="${my}" width="${rowW}" height="52" rx="8" fill="${theme.tile}" stroke="${m.accent ? theme.accent : theme.border}" stroke-width="1"/>
          <text x="${panelX + 14}" y="${my + 22}" font-size="11" fill="${theme.secondary}">${esc(m.label)}</text>
          <text x="${panelX + 14}" y="${my + 41}" font-size="12" fill="${theme.secondary}">${esc(m.sub)}</text>
          <text x="${panelX + rowW - 14}" y="${my + 33}" font-size="18" font-weight="700" text-anchor="end" fill="${m.accent ? theme.accent : theme.text}">${esc(m.value)}</text>
        </g>
      `;
    })
    .join("");

  const body = `
    ${cardHeaderBar("streak", "git shortlog -sn", theme, sampleBadge(width, theme, data.isSample))}
    ${dayRects.join("")}
    ${metricBoxes}
    <text x="${gridX}" y="${gridY + 7 * step + 22}" font-size="11" fill="${theme.secondary}">Less</text>
    ${theme.squares
      .map((c, i) => `<rect x="${gridX + 36 + i * 16}" y="${gridY + 7 * step + 12}" width="11" height="11" rx="2" fill="${c}"/>`)
      .join("")}
    <text x="${gridX + 36 + 5 * 16 + 6}" y="${gridY + 7 * step + 22}" font-size="11" fill="${theme.secondary}">More</text>
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function renderProjectsHeadingCard(theme, fontCss) {
  const width = 1280;
  const height = 56;
  const body = `
    <rect x="28" y="23" width="10" height="10" rx="2" fill="${theme.accent}"/>
    <text x="46" y="33" font-size="13" font-weight="700" fill="${theme.text}">projects</text>
    <text x="124" y="33" font-size="12" fill="${theme.secondary}">ls ~/repos | head -4</text>
    <text x="1248" y="33" font-size="12" text-anchor="end" fill="${theme.secondary}">click any card to open repo ↗</text>
  `;
  return wrapSvg({ width, height, fontCss, theme, animCss: "", body });
}

function renderProjectCard(project, index, theme, fontCss) {
  const width = 630;
  const height = 186;
  const lines = wrapText(project.description, 56, 2);
  const langColor = LANG_COLORS[project.language] || theme.accent;
  const delay = (index * 0.22).toFixed(2);

  const animCss = `
    @keyframes projPop {
      0%, 100% { opacity: 1; transform: translateY(0); }
      3%, 7% { opacity: 0.15; transform: translateY(6px); }
      14%, 92% { opacity: 1; transform: translateY(0); }
    }
    .proj-in {
      animation: projPop ${LOOP_SECONDS}s ease-out infinite;
    }
  `;

  let tagX = width - 28;
  const tagsMarkup = [...(project.tags || [])]
    .reverse()
    .map((t) => {
      const tw = Math.max(46, t.length * 7.6 + 18);
      tagX -= tw;
      const g = `
        <g>
          <rect x="${tagX}" y="136" width="${tw}" height="24" rx="6" fill="${theme.tile}" stroke="${theme.border}" stroke-width="1"/>
          <text x="${tagX + tw / 2}" y="152" font-size="11" text-anchor="middle" fill="${theme.secondary}">${esc(t)}</text>
        </g>
      `;
      tagX -= 8;
      return g;
    })
    .join("");

  const body = `
    <g class="proj-in" style="animation-delay:${delay}s">
      <rect x="26" y="26" width="10" height="10" rx="2" fill="${theme.accent}"/>
      <text x="44" y="36" font-size="18" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>
      <text x="${width - 28}" y="36" font-size="16" font-weight="700" text-anchor="end" fill="${theme.accent}">↗</text>
      <text x="26" y="72" font-size="13.5" fill="${theme.secondary}">${esc(lines[0] || "")}</text>
      <text x="26" y="94" font-size="13.5" fill="${theme.secondary}">${esc(lines[1] || "")}</text>
      <circle cx="32" cy="148" r="5" fill="${langColor}"/>
      <text x="44" y="152" font-size="12.5" font-weight="700" fill="${theme.text}">${esc(project.language)}</text>
      ${tagsMarkup}
    </g>
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function renderLinkCard(link, index, theme, fontCss) {
  const width = 305;
  const height = 88;
  const delay = (index * 0.18).toFixed(2);
  const animCss = `
    @keyframes linkPop {
      0%, 100% { opacity: 1; transform: scale(1); }
      3%, 7% { opacity: 0.2; transform: scale(0.95); }
      14%, 92% { opacity: 1; transform: scale(1); }
    }
    .link-in {
      transform-box: fill-box;
      transform-origin: center;
      animation: linkPop ${LOOP_SECONDS}s ease-out infinite;
    }
  `;

  const icon = renderIconMarkup(link.icon, 24, 26, 32, theme);
  const handle = link.handle.length > 22 ? link.handle.slice(0, 21) + "…" : link.handle;

  const body = `
    <g class="link-in" style="animation-delay:${delay}s">
      ${icon}
      <text x="70" y="39" font-size="15" font-weight="700" fill="${theme.text}">${esc(link.label)}</text>
      <text x="70" y="59" font-size="11.5" fill="${theme.secondary}">${esc(handle)}</text>
      <text x="${width - 20}" y="48" font-size="14" font-weight="700" text-anchor="end" fill="${theme.accent}">↗</text>
    </g>
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function renderFooterCard(theme, fontCss) {
  const width = 1280;
  const height = 96;
  const numSquares = 32;
  const startX = 276;
  const sq = 16;
  const step = 21;

  const animCss = `
    @keyframes pushSq {
      0%, 100% { fill: ${theme.squares[3]}; opacity: 1; }
      3%, 7% { fill: ${theme.squares[0]}; opacity: 0.5; }
      16%, 92% { fill: ${theme.squares[3]}; opacity: 1; }
    }
    .push-sq {
      animation: pushSq ${LOOP_SECONDS}s ease-out infinite;
    }
    @keyframes doneText {
      0%, 100% { opacity: 1; }
      3%, 22% { opacity: 0.15; }
      28%, 92% { opacity: 1; }
    }
    .done-txt {
      animation: doneText ${LOOP_SECONDS}s ease-out infinite;
    }
  `;

  const bar = Array.from({ length: numSquares }, (_, i) => {
    const x = startX + i * step;
    const delay = (0.3 + i * 0.055).toFixed(2);
    return `<rect class="push-sq" style="animation-delay:${delay}s" x="${x}" y="40" width="${sq}" height="${sq}" rx="3" fill="${theme.squares[3]}"/>`;
  }).join("");

  const body = `
    <rect x="28" y="43" width="10" height="10" rx="2" fill="${theme.accent}"/>
    <text x="48" y="53" font-size="14" font-weight="700" fill="${theme.text}">$ git push origin main</text>
    ${bar}
    <text class="done-txt" x="1248" y="53" font-size="14" font-weight="700" text-anchor="end" fill="${theme.accent}">Everything up-to-date</text>
  `;

  return wrapSvg({ width, height, fontCss, theme, animCss, body });
}

function pictureBlock(name, alt, widthAttr) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${widthAttr}"></picture>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const pair1 = projects
    .slice(0, 2)
    .map((p, i) => `<a href="${esc(p.url)}">${pictureBlock(`project-${i + 1}`, `${p.name} repository card`, "49%")}</a>`)
    .join(" ");

  const pair2 = projects
    .slice(2, 4)
    .map((p, i) => `<a href="${esc(p.url)}">${pictureBlock(`project-${i + 3}`, `${p.name} repository card`, "49%")}</a>`)
    .join(" ");

  const linksRow = links
    .map((l, i) => `<a href="${esc(l.url)}">${pictureBlock(`link-${i + 1}`, `${l.label} link button`, "23%")}</a>`)
    .join(" ");

  return `<p align="center">
  ${pictureBlock("header", `${config.headerName || config.username} animated pixel header`, "100%")}
</p>
<p align="center">
  ${pictureBlock("about", "About me git log graph", "100%")}
</p>
<p align="center">
  ${pictureBlock("stack", "Tech stack grid", "100%")}
</p>
<p align="center">
  ${pictureBlock("stats", "GitHub stats towers", "49%")}
  ${pictureBlock("languages", "Language breakdown 10x10 grid", "49%")}
</p>
<p align="center">
  ${pictureBlock("streak", "Contribution calendar and streak", "100%")}
</p>
<p align="center">
  ${pictureBlock("projects-heading", "Projects section heading", "100%")}
</p>
<p align="center">
  ${pair1}
</p>
<p align="center">
  ${pair2}
</p>
<p align="center">
  ${linksRow}
</p>
<p align="center">
  ${pictureBlock("footer", "git push origin main footer", "100%")}
</p>
`;
}

function buildPreviewHtml(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const renderColumn = (mode) => `
    <section class="col ${mode}">
      <div class="col-title">${mode.toUpperCase()} MODE (GitHub README width: 896px)</div>
      <div class="readme">
        <div class="row"><img src="cards/header-${mode}.svg" class="w100" alt="Header"/></div>
        <div class="row"><img src="cards/about-${mode}.svg" class="w100" alt="About"/></div>
        <div class="row"><img src="cards/stack-${mode}.svg" class="w100" alt="Stack"/></div>
        <div class="row pair">
          <img src="cards/stats-${mode}.svg" class="w49" alt="Stats"/>
          <img src="cards/languages-${mode}.svg" class="w49" alt="Languages"/>
        </div>
        <div class="row"><img src="cards/streak-${mode}.svg" class="w100" alt="Streak"/></div>
        <div class="row"><img src="cards/projects-heading-${mode}.svg" class="w100" alt="Projects"/></div>
        <div class="row pair">
          ${projects
            .slice(0, 2)
            .map((p, i) => `<a href="${esc(p.url)}" target="_blank" class="w49"><img src="cards/project-${i + 1}-${mode}.svg" class="w100" alt="${esc(p.name)}"/></a>`)
            .join("")}
        </div>
        <div class="row pair">
          ${projects
            .slice(2, 4)
            .map((p, i) => `<a href="${esc(p.url)}" target="_blank" class="w49"><img src="cards/project-${i + 3}-${mode}.svg" class="w100" alt="${esc(p.name)}"/></a>`)
            .join("")}
        </div>
        <div class="row links">
          ${links
            .map((l, i) => `<a href="${esc(l.url)}" target="_blank" class="w23"><img src="cards/link-${i + 1}-${mode}.svg" class="w100" alt="${esc(l.label)}"/></a>`)
            .join("")}
        </div>
        <div class="row"><img src="cards/footer-${mode}.svg" class="w100" alt="Footer"/></div>
      </div>
    </section>
  `;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${esc(config.username)} — GitHub Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #1c1917; color: #f5f5f4; padding: 24px; }
    .grid { display: flex; flex-direction: column; gap: 36px; align-items: center; }
    .col { width: 100%; max-width: 944px; border-radius: 14px; padding: 24px; }
    .col.dark { background: #0d1117; border: 1px solid #30363d; color: #e6edf3; }
    .col.light { background: #ffffff; border: 1px solid #d0d7de; color: #1f2328; }
    .col-title { font-size: 13px; font-weight: 600; letter-spacing: 0.04em; margin-bottom: 16px; opacity: 0.75; }
    .readme { width: 100%; max-width: 896px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; }
    .row { width: 100%; }
    .pair { display: flex; justify-content: space-between; align-items: stretch; gap: 1.5%; }
    .links { display: flex; justify-content: space-between; align-items: stretch; gap: 2%; }
    .w100 { width: 100%; display: block; }
    .w49 { width: 49.2%; display: block; }
    .w23 { width: 23.5%; display: block; }
    a { text-decoration: none; }
  </style>
</head>
<body>
  <div class="grid">
    ${renderColumn("dark")}
    ${renderColumn("light")}
  </div>
</body>
</html>
`;
}

async function main() {
  const configPath = path.join(rootDir, "profile", "config.json");
  const config = JSON.parse(await fs.readFile(configPath, "utf8"));

  let data;
  try {
    const raw = await fs.readFile(path.join(rootDir, "profile", "data", "github.json"), "utf8");
    data = { ...JSON.parse(raw), isSample: false };
    console.log("Using fetched GitHub data from profile/data/github.json.");
  } catch {
    data = createSampleData(config);
    console.log("No profile/data/github.json found; rendering with sample data.");
  }

  const palette = ACCENT_PALETTES[config.accent] || ACCENT_PALETTES.red;
  const themes = {
    light: { ...palette.light, isDark: false },
    dark: { ...palette.dark, isDark: true },
  };

  const [avatarGrid, fontBuffers] = await Promise.all([processAvatarGrid(config), loadFontBuffers()]);

  // Build card definitions (name + text corpus + render fn)
  const cardDefs = [
    {
      name: "header",
      text: `${config.headerName}${config.role}${config.location}`,
      render: (t, f) => renderHeaderCard(config, avatarGrid, t, f),
    },
    {
      name: "about",
      text: `about git log --graph HEAD main ${(config.about || []).map((a) => a.message + a.date).join("")}`,
      render: (t, f) => renderAboutCard(config, t, f),
    },
    {
      name: "stack",
      text: `stack ls ~/stack | wc -l ${(config.stack || []).map((s) => s.name).join("")}`,
      render: (t, f) => renderStackCard(config, t, f),
    },
    {
      name: "stats",
      text: `stats followers Commits PRs Issues Stars Repos Sample data ${Object.values(data.stats).join("")}`,
      render: (t, f) => renderStatsCard(data, t, f),
    },
    {
      name: "languages",
      text: `languages 1 square = 1% Sample data ${data.languages.map((l) => l.name + l.percent).join("")}`,
      render: (t, f) => renderLanguagesCard(data, t, f),
    },
    {
      name: "streak",
      text: `streak git shortlog -sn Total Contributions Current Streak Longest Streak days last 12 months Less More Sample data ${data.calendar.totalContributions}`,
      render: (t, f) => renderStreakCard(data, t, f),
    },
    {
      name: "projects-heading",
      text: `projects ls ~/repos | head -4 click any card to open repo`,
      render: (t, f) => renderProjectsHeadingCard(t, f),
    },
    ...(config.projects || []).slice(0, 4).map((p, i) => ({
      name: `project-${i + 1}`,
      text: `${p.name}${p.description}${p.language}${(p.tags || []).join("")}`,
      render: (t, f) => renderProjectCard(p, i, t, f),
    })),
    ...(config.links || []).slice(0, 4).map((l, i) => ({
      name: `link-${i + 1}`,
      text: `${l.label}${l.handle}`,
      render: (t, f) => renderLinkCard(l, i, t, f),
    })),
    {
      name: "footer",
      text: `$ git push origin main Everything up-to-date`,
      render: (t, f) => renderFooterCard(t, f),
    },
  ];

  const cardsDir = path.join(rootDir, "profile", "cards");
  await fs.mkdir(cardsDir, { recursive: true });

  const written = [];
  for (const def of cardDefs) {
    const fontCss = await buildFontStyle(fontBuffers, def.text);
    for (const mode of ["light", "dark"]) {
      const svg = def.render(themes[mode], fontCss);
      const outPath = path.join(cardsDir, `${def.name}-${mode}.svg`);
      await fs.writeFile(outPath, svg, "utf8");
      written.push(outPath);
    }
  }

  await fs.writeFile(path.join(rootDir, "README.md"), buildReadme(config), "utf8");
  await fs.writeFile(path.join(rootDir, "profile", "preview.html"), buildPreviewHtml(config), "utf8");

  console.log(`Rendered ${written.length} SVG cards, README.md, and profile/preview.html.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
