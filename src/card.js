'use strict';
// Builds the shareable 1080x1350 card. The card only ever receives roast text, a score and a title:
// no user name, no file names and no paths are passed in, so none can appear on it.
const WIDTH = 1080;
const HEIGHT = 1350;

const esc = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Greedy word wrap using an average letter width, which is close enough for a sans-serif face.
function wrap(text, fontSize, maxWidth, widthFactor = 0.5) {
  const maxChars = Math.max(8, Math.floor(maxWidth / (fontSize * widthFactor)));
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if (line && (line + ' ' + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? line + ' ' + word : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function buildCardSvg(roast) {
  const FONT = "'Helvetica Neue', Helvetica, Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif";
  const MONO = "Menlo, Monaco, Consolas, 'DejaVu Sans Mono', monospace";
  const parts = [];
  const cx = WIDTH / 2;

  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17110f"/><stop offset="1" stop-color="#0b0b10"/></linearGradient>
  <radialGradient id="glow" cx="50%" cy="22%" r="60%"><stop offset="0" stop-color="#ff5a1f" stop-opacity="0.38"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient>
  <linearGradient id="fire" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc24a"/><stop offset="0.55" stop-color="#ff6a2b"/><stop offset="1" stop-color="#ff2d55"/></linearGradient>
</defs>
<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)"/>
<rect x="24" y="24" width="${WIDTH - 48}" height="${HEIGHT - 48}" rx="44" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="2"/>`);

  parts.push(
    `<text x="${cx}" y="112" text-anchor="middle" font-family="${FONT}" font-size="34" font-weight="700" letter-spacing="7" fill="url(#fire)">I LET MY ${esc(String(roast.device || 'Mac').toUpperCase())} ROAST ME</text>`
  );

  // Score ring
  const cy = 300;
  const r = 128;
  const circumference = 2 * Math.PI * r;
  const filled = (Math.min(100, Math.max(0, roast.score)) / 100) * circumference;
  // A zero score draws no arc at all. A zero-length rounded stroke would still leave a dot.
  const arc =
    filled > 0
      ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="url(#fire)" stroke-width="22" stroke-linecap="round" stroke-dasharray="${filled.toFixed(1)} ${circumference.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`
      : '';
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#000000" fill-opacity="0.25" stroke="#ffffff" stroke-opacity="0.1" stroke-width="22"/>
${arc}
<text x="${cx}" y="${cy + 26}" text-anchor="middle" font-family="${FONT}" font-size="108" font-weight="800" fill="#ffffff">${roast.score}</text>
<text x="${cx}" y="${cy + 66}" text-anchor="middle" font-family="${FONT}" font-size="20" font-weight="600" letter-spacing="4" fill="#ffffff" fill-opacity="0.6">CHAOS / 100</text>`);

  // Title, with the level as a pill underneath
  const [titleName] = roast.title.split(', Level ');
  const titleSize = titleName.length > 22 ? 58 : 70;
  const titleLines = wrap(titleName, titleSize, 940, 0.56).slice(0, 2);
  let y = 528;
  for (const line of titleLines) {
    parts.push(`<text x="${cx}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="${titleSize}" font-weight="800" fill="#ffffff">${esc(line)}</text>`);
    y += titleSize + 8;
  }
  y -= titleSize - 6;
  parts.push(`<rect x="${cx - 110}" y="${y}" width="220" height="52" rx="26" fill="url(#fire)"/>
<text x="${cx}" y="${y + 36}" text-anchor="middle" font-family="${FONT}" font-size="26" font-weight="800" letter-spacing="4" fill="#1a0f0a">LEVEL ${roast.level}</text>`);
  y += 52 + 36;

  // Roast quotes: as many of the top three as fit above the stat chips
  const chips = roast.lines.filter((l) => l.chip && l.severity > 0).slice(0, 4);
  const chipRows = Math.ceil(chips.length / 2);
  const chipsTop = HEIGHT - 118 - chipRows * 66;
  // Fewer quotes get bigger type, and the block is centred in the space it has,
  // so a card with one or two findings does not look half empty.
  const picked = roast.lines.slice(0, 3);
  const quoteSize = picked.length <= 1 ? 38 : picked.length === 2 ? 32 : 28;
  const lineHeight = Math.round(quoteSize * 1.36);
  const bottom = (chips.length ? chipsTop : HEIGHT - 118) - 14;
  const boxes = [];
  let used = 0;
  for (const line of picked) {
    const wrapped = wrap(line.text, quoteSize, 880, 0.47);
    const boxHeight = wrapped.length * lineHeight + 40;
    if (y + used + boxHeight > bottom) break;
    boxes.push({ wrapped, boxHeight });
    used += boxHeight + 16;
  }
  y += Math.max(0, Math.floor((bottom - y - (used - 16)) / 2));
  for (const { wrapped, boxHeight } of boxes) {
    parts.push(`<rect x="60" y="${y}" width="${WIDTH - 120}" height="${boxHeight}" rx="24" fill="#ffffff" fill-opacity="0.06"/>
<rect x="60" y="${y + 20}" width="6" height="${boxHeight - 40}" rx="3" fill="url(#fire)"/>`);
    wrapped.forEach((text, i) => {
      parts.push(`<text x="96" y="${y + 20 + quoteSize + i * lineHeight}" font-family="${FONT}" font-size="${quoteSize}" font-weight="500" fill="#ffffff" fill-opacity="0.92">${esc(text)}</text>`);
    });
    y += boxHeight + 16;
  }

  // Stat chips, two per row
  chips.forEach((line, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const alone = i === chips.length - 1 && col === 0; // a last chip on its own sits in the middle
    const x = alone ? (WIDTH - 472) / 2 : 60 + col * 488;
    const top = chipsTop + row * 66;
    const label = line.chip.length > 34 ? line.chip.slice(0, 33) + '…' : line.chip;
    parts.push(`<rect x="${x}" y="${top}" width="472" height="52" rx="26" fill="none" stroke="#ff8a3d" stroke-opacity="0.55" stroke-width="2"/>
<text x="${x + 236}" y="${top + 34}" text-anchor="middle" font-family="${FONT}" font-size="23" font-weight="600" fill="#ffd9b8">${esc(label)}</text>`);
  });

  parts.push(`<text x="${cx}" y="${HEIGHT - 66}" text-anchor="middle" font-family="${MONO}" font-size="30" font-weight="700" fill="#ffffff">npx roastmymac</text>`);
  parts.push('</svg>');
  return parts.join('\n');
}

// Turns the SVG into PNG bytes. Returns null when the renderer is not installed.
function renderPng(svg) {
  let Resvg;
  try {
    ({ Resvg } = require('@resvg/resvg-js'));
  } catch {
    return null;
  }
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: WIDTH },
    font: { loadSystemFonts: true, defaultFontFamily: 'Helvetica Neue' },
  });
  return resvg.render().asPng();
}

module.exports = { buildCardSvg, renderPng, wrap, WIDTH, HEIGHT };
