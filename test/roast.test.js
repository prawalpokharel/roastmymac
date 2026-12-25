'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const bank = require('../src/roast/templates');
const { buildRoast, rules, fill, deviceWords, countTemplateLines, formatAge, formatSize } = require('../src/roast/engine');
const fs = require('node:fs');
const path = require('node:path');
const demo = require('../src/demo');

const SHELVES = ['clean', 'mild', 'medium', 'spicy', 'savage'];
const text = (roast) => [roast.intro, ...roast.lines.map((l) => l.text), roast.verdict, roast.outro].join('\n');

test('the template bank has at least 150 lines with several variants each', () => {
  assert.ok(countTemplateLines() >= 150, `only ${countTemplateLines()} lines`);
  for (const finding of bank.findings) {
    assert.ok(rules[finding.id], `no rule for ${finding.id}`);
    for (const shelf of SHELVES) assert.ok(finding[shelf].length >= 2, `${finding.id}.${shelf}`);
    assert.ok(finding.tips.length >= 1);
    const all = SHELVES.flatMap((s) => finding[s]);
    assert.equal(new Set(all).size, all.length, `duplicate line in ${finding.id}`);
  }
});

test('every template fills completely, with no placeholder left behind', () => {
  for (const finding of bank.findings) {
    const { vars } = rules[finding.id](demo);
    for (const line of [...SHELVES.flatMap((s) => finding[s]), finding.chip]) {
      const filled = fill(line, { ...vars, ...deviceWords(demo) });
      assert.ok(!/[{}]|undefined|NaN/.test(filled), `${finding.id}: ${filled}`);
    }
  }
});

test('the same seed always gives the same roast', () => {
  const a = buildRoast(demo, { seed: 'reel-take-1' });
  const b = buildRoast(demo, { seed: 'reel-take-1' });
  assert.deepEqual(a, b);
});

test('different seeds give different roasts', () => {
  const seen = new Set();
  for (let seed = 0; seed < 25; seed++) seen.add(text(buildRoast(demo, { seed })));
  assert.ok(seen.size >= 20, `only ${seen.size} distinct roasts out of 25`);
});

test('a known seed produces a known score, title and line count', () => {
  const roast = buildRoast(demo, { seed: 42 });
  assert.equal(roast.score, 87);
  assert.equal(roast.level, 9);
  assert.match(roast.title, /, Level 9$/);
  assert.equal(roast.lines.length, 6);
  assert.equal(roast.checked, 13);
});

test('tones read from the right shelves', () => {
  const stats = { downloadsCount: 5000 }; // severity 3
  const finding = bank.findings.find((f) => f.id === 'downloads');
  const expected = { gentle: 'medium', normal: 'spicy', savage: 'savage' };
  for (const [tone, shelf] of Object.entries(expected)) {
    for (let seed = 0; seed < 10; seed++) {
      const roast = buildRoast(stats, { tone, seed });
      const options = finding[shelf].map((t) => fill(t, { n: 5000, ...deviceWords(stats) }));
      assert.ok(options.includes(roast.lines[0].text), `${tone}: ${roast.lines[0].text}`);
      assert.ok(bank.intros[tone].map((t) => fill(t, deviceWords(stats))).includes(roast.intro));
    }
  }
});

test('a tidy machine gets compliments, score 0 and the organised title', () => {
  const tidy = { desktopCount: 2, downloadsCount: 5, oldestDownloadDays: 3, screenshotCount: 0, diskFreePct: 70, uptimeDays: 1, pendingUpdates: 0, dupNameCount: 0 };
  const roast = buildRoast(tidy, { seed: 1 });
  assert.equal(roast.score, 0);
  assert.equal(roast.title, 'Suspiciously Organised, Level 1');
  assert.ok(roast.lines.length >= 1 && roast.lines.every((l) => l.severity === 0));
});

test('no data at all still produces a roast', () => {
  const roast = buildRoast({}, { seed: 1 });
  assert.equal(roast.lines.length, 1);
  assert.equal(roast.score, 0);
});

test('worst findings come first and every roast line has a fix tip', () => {
  const roast = buildRoast({ ...demo, desktopCount: 15 }, { seed: 5, maxLines: 13 });
  const severities = roast.lines.map((l) => l.severity);
  assert.deepEqual(severities, [...severities].sort((a, b) => b - a));
  for (const line of roast.lines.filter((l) => l.severity > 0)) assert.ok(line.tip && line.tip.length > 20);
});

test('the bank has the variety the README promises: six per roast level, four per compliment', () => {
  for (const finding of bank.findings) {
    for (const shelf of ['mild', 'medium', 'spicy', 'savage']) assert.ok(finding[shelf].length >= 6, `${finding.id}.${shelf}`);
    assert.ok(finding.clean.length >= 4, `${finding.id}.clean`);
  }
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  assert.match(readme, /six or more variants for every finding at every roast level, and four for every compliment/);
});

test('two runs on the same machine mostly use different lines', () => {
  let shared = 0;
  let total = 0;
  for (let seed = 0; seed < 40; seed += 2) {
    const a = new Set(buildRoast(demo, { seed, maxLines: 13 }).lines.map((l) => l.text));
    const b = buildRoast(demo, { seed: seed + 1, maxLines: 13 }).lines.map((l) => l.text);
    shared += b.filter((t) => a.has(t)).length;
    total += b.length;
  }
  assert.ok(shared / total < 0.3, `${Math.round((shared / total) * 100)}% of lines repeated`);
});

test('every finished line starts with a capital letter or a number', () => {
  for (const days of [3, 45, 200, 400, 729, 900]) {
    for (const tone of ['gentle', 'normal', 'savage']) {
      for (let seed = 0; seed < 30; seed++) {
        for (const line of buildRoast({ oldestDownloadDays: days }, { tone, seed }).lines) assert.match(line.text, /^[A-Z0-9]/, line.text);
      }
    }
  }
  assert.equal(fill('{age}. That is how long.', { age: 'over a year' }), 'Over a year. That is how long.');
});

test('lines tease habits, not the person', () => {
  const all = bank.findings.flatMap((f) => SHELVES.flatMap((s) => f[s])).join('\n');
  for (const phrase of ['photographed you', 'never finished anything', 'different personality', 'you are lazy', 'you are a mess', 'stupid', 'ugly', 'loser', 'pathetic']) {
    assert.ok(!all.toLowerCase().includes(phrase), phrase);
  }
});

test('one bad finding on its own does not score 100', () => {
  const roast = buildRoast({ downloadsCount: 5000 }, { seed: 1 });
  assert.ok(roast.score < 40, `score ${roast.score}`);
  assert.equal(buildRoast(demo, { seed: 1 }).score, 87);
});

test('singular and plural read properly', () => {
  assert.equal(fill('{n} update{s} {are} waiting', { n: 1 }), '1 update is waiting');
  assert.equal(fill('{n} update{s} {are} waiting', { n: 3 }), '3 updates are waiting');
  assert.equal(formatAge(900), '2 years');
  assert.equal(formatAge(400), 'over a year');
  assert.equal(formatAge(90), '3 months');
  assert.equal(formatAge(1), '1 day');
  assert.equal(formatAge(0), 'a few hours');
  assert.equal(formatSize(23.4e9), '23.4 GB');
  assert.equal(formatSize(3e6), '3 MB');
});

const everyLine = () => bank.findings.flatMap((f) => [...SHELVES.flatMap((s) => f[s]), ...f.tips]).concat(Object.values(bank.intros).flat(), Object.values(bank.outros).flat());

test('a desktop Mac is never called a laptop, in the roast or on the card', () => {
  const { buildCardSvg } = require('../src/card');
  const desktopMac = { ...demo, isLaptop: 0, batteryCycles: undefined, batteryHealthPct: undefined };
  for (const tone of ['gentle', 'normal', 'savage']) {
    for (let seed = 0; seed < 60; seed++) {
      const roast = buildRoast(desktopMac, { tone, seed, maxLines: 13 });
      const all = [roast.intro, ...roast.lines.map((l) => l.text), roast.outro].join('\n');
      assert.ok(!/laptop/i.test(all), all.match(/.*laptop.*/i));
      assert.ok(!/\{\w+\}/.test(all));
      assert.equal(roast.device, 'Mac');
      if (seed === 0) assert.ok(buildCardSvg(roast).includes('I LET MY MAC ROAST ME'));
    }
  }
  const laptop = buildRoast(demo, { seed: 1 });
  assert.equal(laptop.device, 'laptop');
  assert.ok(require('../src/card').buildCardSvg(laptop).includes('I LET MY LAPTOP ROAST ME'));
  assert.equal(deviceWords({}, 'linux').device, 'computer');
  // outside the battery finding, the word must come from the placeholder
  for (const f of bank.findings.filter((x) => x.id !== 'battery')) for (const s of SHELVES) for (const line of f[s]) assert.ok(!/laptop/i.test(line), line);
});

test('numbers read naturally: thousands separators, "1 cycle", and no "0 days"', () => {
  const big = buildRoast({ downloadsCount: 2318 }, { seed: 1 });
  assert.match(big.lines[0].text, /2,318/);
  assert.match(big.lines[0].chip, /2,318/);
  for (let seed = 0; seed < 40; seed++) {
    for (const tone of ['gentle', 'normal', 'savage']) {
      const one = buildRoast({ batteryCycles: 1, batteryHealthPct: 70, isLaptop: 1 }, { seed, tone }).lines[0];
      assert.ok(!/\b1 (battery |charge )?cycles\b|\b1 times\b/.test(one.text + one.chip), one.text);
      const fresh = buildRoast({ oldestDownloadDays: 0, uptimeDays: 0, batteryCycles: 1, batteryHealthPct: 100, isLaptop: 1 }, { seed, tone });
      // chips are only drawn for findings that are roasted, so only those are checked
      for (const line of fresh.lines) assert.ok(!/\b0 days?\b|\b1 (battery |charge )?cycles\b/.test(line.text + ' ' + (line.severity > 0 ? line.chip : '')), line.text);
    }
  }
});

test('battery health is never printed unless it was read', () => {
  for (let seed = 0; seed < 20; seed++) {
    const roast = buildRoast({ batteryCycles: 700, isLaptop: 1, downloadsCount: 500 }, { seed, maxLines: 13 });
    assert.ok(!roast.lines.some((l) => l.id === 'battery'));
    assert.ok(!roast.lines.some((l) => /health|100%/.test(l.text)));
  }
});

test('lines do not state made-up specifics, blame the user for what apps add, or push bulk deleting', () => {
  const all = everyLine().join('\n');
  const banned = ['I checked', '3%', '4%', '1%', 'never deleted a file', 'power user', 'to-do app', 'Hackers thank', 'Who raised you', 'You clearly do not', 'on your CV', 'if your life depended', 'Including you', '90%', 'Nothing has left this folder', 'spoken for', 'may never be read', 'None of them was ever finished', "You have clicked 'Later'", 'you no longer run', 'Not one of them is the one', 'longer than its contents', 'always watching', 'cry for help', 'Commitment issues', 'said yes to every', 'delete everything', 'select all, and delete', 'You will not miss it', 'Half of them', 'A third are', 'Most of them are', 'Most of them exist'];
  for (const phrase of banned) assert.ok(!all.includes(phrase), phrase);
});

test('compliments carry no stat chip, so nothing reads "0 days" or "1 screenshots"', () => {
  const tidy = { uptimeDays: 0, screenshotCount: 1, pendingUpdates: 1, downloadsCount: 1, desktopCount: 1, dupNameCount: 1 };
  for (let seed = 0; seed < 10; seed++) {
    const roast = buildRoast(tidy, { seed, maxLines: 13 });
    for (const line of roast.lines) {
      if (line.severity === 0) {
        assert.equal(line.chip, null, line.id);
        assert.equal(line.tip, null, line.id); // a compliment needs no fix
      }
      else assert.ok(!/\b1 \w+s\b|\b0 days\b/.test(line.chip), line.chip);
    }
    assert.ok(!/"chip": "(0 days|1 screenshots)/.test(JSON.stringify(roast, null, 1)));
  }
});

test('the README sample output matches how numbers are printed', () => {
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  assert.ok(!/▸ \d{4,}\b/.test(readme), 'a four-digit number without a separator');
  assert.match(readme, /2,318 items/);
});

test('the README leads with an install line that works from GitHub, and names the real repository', () => {
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  const repo = pkg.repository.url.match(/github\.com\/([\w-]+\/[\w-]+?)(\.git)?$/)[1];
  const firstCommand = readme.match(/```bash\n(.+)\n```/)[1];
  assert.equal(firstCommand, `npx github:${repo}`);
  assert.match(readme, /Once the package is published to npm/);
  assert.ok(readme.includes(`git clone https://github.com/${repo}.git`));
  assert.ok(!/<this repo>|TODO/.test(readme));
});
