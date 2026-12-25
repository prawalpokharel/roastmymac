'use strict';
// Renders the frames for docs/demo.gif. It runs the real command against the fake home folder
// used by the tests (never this computer's own files) with a fixed seed, then draws terminal frames.
// Usage: node scripts/make-demo.js <frames-folder>   then see the ffmpeg line printed at the end.
const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require('@resvg/resvg-js');
const { main } = require('../src/cli');
const { fakeContext } = require('../test/helpers/fake-home');

const framesDir = path.resolve(process.argv[2] || 'demo-frames');
const SEED = 'demo';
const FPS = 10;
const W = 900;
const H = 700;
const FONT = 16;
const LINE = 22;
const PAD_X = 28;
const TOP = 74;
const COMMAND = 'npx roastmymac';

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function captureRun() {
  // A fixed disk reading, so even that number does not come from this computer.
  const realFs = require('node:fs');
  const fakeFs = Object.create(realFs);
  fakeFs.statfsSync = () => ({ blocks: 100, bavail: 12 });
  const ctx = fakeContext({ fs: fakeFs });
  const chunks = [];
  const cardFile = path.join(framesDir, 'card.png');
  await main(['--seed', SEED, '--out', cardFile], {
    stdout: { write: (s) => chunks.push(String(s)), isTTY: false, columns: 86 },
    context: ctx,
  });
  const text = chunks.join('').replace(cardFile, 'roastmymac-card.png').replace('🔥 ', '');
  return { lines: text.replace(/^\n/, '').replace(/\n+$/, '').split('\n'), cardFile };
}

function colourFor(line, state) {
  if (/^Taking a look/.test(line) || /^ {2}Try:/.test(line)) return { fill: '#7d8590' };
  if (/^roastmymac/.test(line)) return { fill: '#ff8a3d', bold: true };
  if (/^ {2}▸/.test(line)) return { fill: '#e6edf3', bullet: true };
  if (state.verdict) return { fill: '#ff8a3d', bold: true };
  if (/^ {2}Your card is saved/.test(line)) return { fill: '#7ee787', bold: true };
  return { fill: '#e6edf3' };
}

function frameSvg(promptText, shown, lines, cursor) {
  const out = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<rect width="${W}" height="${H}" rx="14" fill="#0d1117"/>
<rect width="${W}" height="44" rx="14" fill="#161b22"/><rect y="30" width="${W}" height="14" fill="#161b22"/>
<circle cx="26" cy="22" r="7" fill="#ff5f57"/><circle cx="48" cy="22" r="7" fill="#febc2e"/><circle cx="70" cy="22" r="7" fill="#28c840"/>
<text x="${W / 2}" y="27" text-anchor="middle" font-family="Menlo" font-size="13" fill="#7d8590">Terminal</text>`);
  let y = TOP;
  out.push(`<text x="${PAD_X}" y="${y}" font-family="Menlo" font-size="${FONT}" xml:space="preserve"><tspan fill="#7ee787">~ $</tspan><tspan fill="#e6edf3"> ${esc(promptText)}</tspan>${cursor && shown === 0 ? '<tspan fill="#e6edf3">▌</tspan>' : ''}</text>`);
  y += LINE;
  let left = shown;
  const state = { verdict: false };
  let seenBullets = false;
  for (const line of lines) {
    if (left <= 0) break;
    if (/^ {2}▸/.test(line)) seenBullets = true;
    else if (seenBullets && line === '') state.verdict = !state.verdictDone;
    else if (state.verdict && /^ {2}[A-Z]/.test(line) && /\.$/.test(line) === false) { /* verdict continues */ }
    const piece = line.slice(0, left);
    left -= line.length + 1;
    const style = colourFor(line, state);
    if (state.verdict && /Level \d+\.$/.test(line)) { state.verdict = false; state.verdictDone = true; }
    let body = esc(piece);
    if (style.bullet) body = body.replace('▸', '<tspan fill="#ff8a3d">▸</tspan>');
    out.push(`<text x="${PAD_X}" y="${y}" font-family="Menlo" font-size="${FONT}" ${style.bold ? 'font-weight="bold"' : ''} fill="${style.fill}" xml:space="preserve">${body}</text>`);
    y += LINE;
  }
  out.push('</svg>');
  return out.join('\n');
}

function cardSvg(cardFile, alpha) {
  const data = fs.readFileSync(cardFile).toString('base64');
  const h = H - 40;
  const w = Math.round((h * 1080) / 1350);
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">
<rect width="${W}" height="${H}" rx="14" fill="#0d1117"/>
<image x="${(W - w) / 2}" y="20" width="${w}" height="${h}" opacity="${alpha}" xlink:href="data:image/png;base64,${data}"/>
</svg>`;
}

function render(svg) {
  return new Resvg(svg, {
    font: { loadSystemFonts: false, fontFiles: ['/System/Library/Fonts/Menlo.ttc'], defaultFontFamily: 'Menlo' },
  }).render().asPng();
}

(async () => {
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  const { lines, cardFile } = await captureRun();
  const total = lines.reduce((n, l) => n + l.length + 1, 0);
  let n = 0;
  const save = (svg, repeat = 1) => {
    const png = render(svg);
    for (let i = 0; i < repeat; i++) fs.writeFileSync(path.join(framesDir, `f${String(n++).padStart(4, '0')}.png`), png);
  };

  save(frameSvg('', 0, lines, true), 5);
  for (let i = 1; i <= COMMAND.length; i++) save(frameSvg(COMMAND.slice(0, i), 0, lines, true));
  save(frameSvg(COMMAND, 0, lines, true), 4);
  const firstLine = lines[0].length + 1;
  save(frameSvg(COMMAND, firstLine, lines, false), 6);
  const typingFrames = FPS * 7;
  for (let i = 1; i <= typingFrames; i++) {
    save(frameSvg(COMMAND, firstLine + Math.ceil(((total - firstLine) * i) / typingFrames), lines, false));
  }
  save(frameSvg(COMMAND, total, lines, false), FPS * 1.5);
  save(cardSvg(cardFile, 0.5), 1);
  save(cardSvg(cardFile, 1), FPS * 3);

  console.log(`${n} frames, ${(n / FPS).toFixed(1)} s, ${lines.length} terminal lines`);
  console.log(`ffmpeg -y -framerate ${FPS} -i "${framesDir}/f%04d.png" -vf "split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" docs/demo.gif`);
})();
