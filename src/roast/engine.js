'use strict';
// Turns the collected numbers into a roast: severity per finding, a line for each, a score and a title.
const bank = require('./templates');
const { makeRng } = require('./rng');

// Picks 0..3 by comparing a value with three rising limits.
const band = (value, limits) => limits.filter((limit) => value > limit).length;

function formatAge(days) {
  if (days >= 730) return `${Math.floor(days / 365)} years`;
  if (days >= 365) return 'over a year';
  if (days >= 60) return `${Math.floor(days / 30)} months`;
  if (days < 1) return 'a few hours';
  return `${days} day${days === 1 ? '' : 's'}`;
}

function formatSize(bytes) {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
  if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`;
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}

const num = (v) => typeof v === 'number' && Number.isFinite(v);

// For each finding: which numbers it needs, how bad they are, and what goes into the placeholders.
const rules = {
  desktop: (s) => num(s.desktopCount) && { severity: band(s.desktopCount, [10, 30, 80]), vars: { n: s.desktopCount } },
  downloads: (s) => num(s.downloadsCount) && { severity: band(s.downloadsCount, [25, 100, 400]), vars: { n: s.downloadsCount } },
  oldDownload: (s) =>
    num(s.oldestDownloadDays) && {
      severity: band(s.oldestDownloadDays, [30, 180, 730]),
      vars: { n: s.oldestDownloadDays, days: s.oldestDownloadDays, age: formatAge(s.oldestDownloadDays) },
    },
  screenshots: (s) => num(s.screenshotCount) && { severity: band(s.screenshotCount, [5, 30, 150]), vars: { n: s.screenshotCount } },
  disk: (s) =>
    num(s.diskFreePct) && {
      severity: band(100 - s.diskFreePct, [60, 80, 90]),
      vars: { n: s.diskFreePct, free: s.diskFreePct, used: 100 - s.diskFreePct },
    },
  apps: (s) =>
    num(s.unusedAppCount) && {
      severity: band(s.unusedAppCount, [2, 8, 20]),
      vars: { n: s.unusedAppCount, total: num(s.appCount) ? s.appCount : s.unusedAppCount },
    },
  uptime: (s) => num(s.uptimeDays) && { severity: band(s.uptimeDays, [3, 10, 30]), vars: { n: s.uptimeDays, days: s.uptimeDays } },
  // Needs both figures. A health figure that was not read is never invented.
  battery: (s) => {
    if (!num(s.batteryCycles) || !num(s.batteryHealthPct)) return false;
    const health = s.batteryHealthPct;
    const severity = Math.max(band(s.batteryCycles, [299, 599, 999]), band(100 - health, [10, 15, 20]));
    return { severity, vars: { n: s.batteryCycles, cycles: s.batteryCycles, health } };
  },
  tabs: (s) => num(s.tabCount) && { severity: band(s.tabCount, [8, 25, 60]), vars: { n: s.tabCount } },
  loginItems: (s) => num(s.loginItemCount) && { severity: band(s.loginItemCount, [3, 8, 15]), vars: { n: s.loginItemCount } },
  trash: (s) =>
    num(s.trashBytes) && { severity: band(s.trashBytes, [100e6, 1e9, 10e9]), vars: { n: s.trashBytes, size: formatSize(s.trashBytes) } },
  duplicateNames: (s) => num(s.dupNameCount) && { severity: band(s.dupNameCount, [1, 5, 20]), vars: { n: s.dupNameCount } },
  updates: (s) => num(s.pendingUpdates) && { severity: band(s.pendingUpdates, [0, 1, 3]), vars: { n: s.pendingUpdates } },
};

// Numbers get thousands separators, so 2318 reads as 2,318.
const show = (value) => (typeof value === 'number' ? value.toLocaleString('en-US') : String(value));

function fill(template, vars) {
  const withPlural = { s: vars.n === 1 ? '' : 's', are: vars.n === 1 ? 'is' : 'are', ...vars };
  const text = template.replace(/\{(\w+)\}/g, (whole, key) => (key in withPlural ? show(withPlural[key]) : whole));
  // A placeholder can open the sentence ("{age}. That is how long..."), so capitalise what lands first.
  return template.startsWith('{') ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

// What the machine calls itself: "laptop" only when a battery was found, otherwise "Mac"
// (or "computer" on other systems).
function deviceWords(stats, platform = 'darwin') {
  const device = stats.isLaptop === 1 ? 'laptop' : platform === 'darwin' ? 'Mac' : 'computer';
  return { device, devices: device + 's' };
}

// Which shelf of lines a finding reads from, by tone and severity (1..3).
const SHELVES = {
  gentle: ['mild', 'mild', 'medium'],
  normal: ['mild', 'medium', 'spicy'],
  savage: ['medium', 'spicy', 'savage'],
};

function levelFor(score) {
  return Math.min(10, Math.max(1, Math.ceil(score / 10)));
}

/**
 * @param {object} stats  numbers from the collectors
 * @param {object} options  { tone: 'gentle'|'normal'|'savage', seed, maxLines }
 */
function buildRoast(stats, options = {}) {
  const tone = SHELVES[options.tone] ? options.tone : 'normal';
  const seed = options.seed === undefined || options.seed === null ? Date.now() : options.seed;
  const rng = makeRng(seed);
  const maxLines = options.maxLines || 6;
  const words = deviceWords(stats, options.platform);

  const judged = [];
  for (const finding of bank.findings) {
    const verdict = rules[finding.id](stats);
    if (verdict) judged.push({ finding, ...verdict });
  }

  // Shuffle first so ties between equally bad findings change from run to run.
  const ranked = rng.shuffle(judged).sort((a, b) => b.severity - a.severity);
  const guilty = ranked.filter((j) => j.severity > 0).slice(0, maxLines);
  const spotless = ranked.filter((j) => j.severity === 0).slice(0, options.maxLines ? 13 : guilty.length ? 1 : 3);

  const toLine = (j, shelf) => ({
    id: j.finding.id,
    severity: j.severity,
    text: fill(rng.pick(j.finding[shelf]), { ...j.vars, ...words }),
    tip: j.severity > 0 ? rng.pick(j.finding.tips) : null, // a compliment needs no fix
    // A chip is a small stat on the card. Compliments get none ("0 days since last restart" is not a boast).
    chip: j.severity > 0 ? fill(j.finding.chip, j.vars) : null,
  });

  const lines = [
    ...guilty.map((j) => toLine(j, SHELVES[tone][j.severity - 1])),
    ...spotless.map((j) => toLine(j, 'clean')),
  ];

  const total = judged.reduce((sum, j) => sum + j.severity, 0);
  // With only a few readings, one bad habit should not mean 100, so the scale never shrinks below six findings.
  const score = judged.length ? Math.round((total / (Math.max(judged.length, 6) * 3)) * 100) : 0;
  const level = levelFor(score);
  const top = guilty[0];
  const titleName = top ? top.finding.title : bank.cleanTitle;
  const title = `${titleName}, Level ${level}`;

  return {
    seed,
    tone,
    device: words.device,
    intro: fill(rng.pick(bank.intros[tone]), words),
    lines: lines.length ? lines : [{ id: 'none', severity: 0, text: rng.pick(bank.nothingToRoast), tip: null, chip: null }],
    verdict: fill(rng.pick(bank.verdicts), { score, title }),
    outro: rng.pick(bank.outros[tone]),
    score,
    level,
    title,
    checked: judged.length,
  };
}

function countTemplateLines() {
  let n = 0;
  for (const f of bank.findings) n += f.clean.length + f.mild.length + f.medium.length + f.spicy.length + f.savage.length;
  return n;
}

module.exports = { buildRoast, rules, fill, deviceWords, formatAge, formatSize, countTemplateLines, SHELVES };
