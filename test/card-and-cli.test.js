'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { collect } = require('../src/collectors');
const { buildRoast } = require('../src/roast/engine');
const { buildCardSvg, renderPng } = require('../src/card');
const { main, parseArgs, resolveCardPath, displayPath, FriendlyError } = require('../src/cli');
const { spawnSync } = require('node:child_process');
const BIN = path.join(__dirname, '..', 'bin', 'roastmymac.js');
const { fakeContext, tempDir, SECRET_NAMES, USER } = require('./helpers/fake-home');

function capture() {
  const chunks = [];
  return { stream: { write: (s) => chunks.push(String(s)), isTTY: false, columns: 80 }, text: () => chunks.join('') };
}

function assertNoLeaks(text, ctx) {
  assert.ok(!text.includes(USER), 'user name leaked');
  assert.ok(!text.includes(ctx.home), 'home path leaked');
  for (const name of SECRET_NAMES) assert.ok(!text.includes(name), `file name leaked: ${name}`);
  assert.ok(!/installer-\d|notes-\d|\.dmg|\.docx|\.xlsx/.test(text), 'file name leaked');
}

test('the card is a 1080x1350 PNG and shows no user name, file name or path', () => {
  const ctx = fakeContext();
  const roast = buildRoast(collect(ctx).stats, { seed: 9, tone: 'savage' });
  const svg = buildCardSvg(roast);
  assertNoLeaks(svg, ctx);
  assert.ok(!svg.includes('/Users/'));
  assert.ok(svg.includes(`LEVEL ${roast.level}`));

  const png = renderPng(svg);
  assert.ok(png, 'renderer should be installed for tests');
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 1080);
  assert.equal(png.readUInt32BE(20), 1350);
});

test('the full command prints a roast, saves the card and leaks nothing', async () => {
  const ctx = fakeContext();
  const out = capture();
  const target = path.join(tempDir('out'), 'card.png');
  const result = await main(['--seed', '4', '--help-me', '--out', target], { stdout: out.stream, context: ctx });
  const printed = out.text().replace(target, '');
  assert.ok(fs.statSync(target).size > 10000);
  assert.ok(printed.includes(result.roast.verdict.slice(0, 20)));
  assert.ok(printed.includes('Fix:'));
  assertNoLeaks(printed, ctx);
});

test('--explain lists what was looked at and writes no card', async () => {
  const ctx = fakeContext();
  const out = capture();
  const cwd = process.cwd();
  const dir = tempDir('explain');
  process.chdir(dir);
  try {
    await main(['--explain'], { stdout: out.stream, context: ctx });
  } finally {
    process.chdir(cwd);
  }
  assert.match(out.text(), /What I look at/);
  assert.match(out.text(), /What I never do/);
  assert.match(out.text(), /downloadsCount = 40/);
  assert.deepEqual(fs.readdirSync(dir), []);
  assertNoLeaks(out.text(), ctx);
});

test('--json and --no-card work together', async () => {
  const out = capture();
  await main(['--demo', '--json', '--no-card', '--seed', '1'], { stdout: out.stream });
  const data = JSON.parse(out.text());
  assert.equal(data.card, null);
  assert.equal(data.roast.score, 87);
});

test('unknown options get a plain-English message', () => {
  assert.throws(() => parseArgs(['--wat']), FriendlyError);
  assert.throws(() => parseArgs(['--out']), FriendlyError);
});

test('other systems get a friendly "macOS only for now" message', async () => {
  for (const platform of ['linux', 'win32', 'sunos']) {
    const out = capture();
    await assert.rejects(
      main(['--no-card'], { stdout: out.stream, context: fakeContext({ platform }) }),
      (err) => err instanceof FriendlyError && /macOS only for now/.test(err.message) && /--demo/.test(err.message)
    );
    assert.equal(out.text(), '');
  }
});

test('--demo works on any system, and --experimental opts in to the starter plugins', async () => {
  const demo = capture();
  await main(['--demo', '--no-card', '--seed', '1'], { stdout: demo.stream, context: fakeContext({ platform: 'win32' }) });
  assert.match(demo.text(), /Chaos|chaos/);
  const early = capture();
  await main(['--experimental', '--explain'], { stdout: early.stream, context: fakeContext({ platform: 'linux' }) });
  assert.match(early.text(), /early support/);
  await assert.rejects(main(['--experimental'], { stdout: capture().stream, context: fakeContext({ platform: 'sunos' }) }), FriendlyError);
});

test('--out and --seed do not swallow the next option', () => {
  assert.throws(() => parseArgs(['--out', '--demo']), FriendlyError);
  assert.throws(() => parseArgs(['--seed', '--json']), FriendlyError);
  assert.throws(() => parseArgs(['--seed']), FriendlyError);
  assert.throws(() => parseArgs(['--out', '-5']), FriendlyError);
  assert.throws(() => parseArgs(['--out=']), FriendlyError);
  assert.throws(() => parseArgs(['--gentle=yes']), FriendlyError);
  assert.equal(parseArgs(['--seed', '-5']).seed, '-5');
  assert.equal(parseArgs(['--seed=-5']).seed, '-5');
  assert.equal(parseArgs(['--seed=--x']).seed, '--x');
  assert.equal(parseArgs(['--out=x.png', '--demo']).out, 'x.png');
  assert.deepEqual(parseArgs(['--out', 'a.png', '--seed', 'x', '--demo']), { tone: 'normal', card: true, out: 'a.png', seed: 'x', demo: true });
});

test('--out accepts a folder, adds .png when missing, and refuses other picture types', () => {
  const dir = tempDir('out');
  assert.equal(resolveCardPath(dir), path.join(dir, 'roastmymac-card.png'));
  assert.equal(resolveCardPath(path.join(dir, 'mine')), path.join(dir, 'mine.png'));
  assert.equal(resolveCardPath(path.join(dir, 'Mine.PNG')), path.join(dir, 'Mine.PNG'));
  assert.throws(() => resolveCardPath(path.join(dir, 'card.jpg')), /end in \.png/);
});

test('a card that cannot be saved is reported and makes the command exit with 1', async () => {
  const out = capture();
  const missing = path.join(os.tmpdir(), 'roastmymac-no-such-folder-' + process.pid, 'card.png');
  const result = await main(['--demo', '--seed', '1', '--out', missing], { stdout: out.stream });
  assert.equal(result.cardFailed, true);
  assert.match(out.text(), /could not save the card/);
  assert.match(out.text(), /Chaos|chaos/);
  const run = spawnSync(process.execPath, [BIN, '--demo', '--fast', '--out', missing], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  const bad = spawnSync(process.execPath, [BIN, '--demo', '--fast', '--out', 'card.jpg'], { encoding: 'utf8', cwd: os.tmpdir() });
  assert.equal(bad.status, 1);
  assert.ok(!fs.existsSync(path.join(os.tmpdir(), 'card.jpg')));
});

test('the printed card location never shows the home folder or user name', async () => {
  const sep = path.sep;
  assert.equal(displayPath(`${sep}Users${sep}someone${sep}Desktop${sep}roast.png`, [`${sep}Users${sep}someone`], `${sep}elsewhere`), `~${sep}Desktop${sep}roast.png`);
  assert.equal(displayPath(`${sep}Users${sep}someone${sep}work${sep}card.png`, [`${sep}Users${sep}someone`], `${sep}Users${sep}someone${sep}work`), 'card.png');
  // from a folder above the home folder, a relative path would spell out the user name
  assert.equal(displayPath(`${sep}Users${sep}someone${sep}Desktop${sep}r.png`, [`${sep}Users${sep}someone`], `${sep}Users`), `~${sep}Desktop${sep}r.png`);
  assert.equal(displayPath(`${sep}Users${sep}someone${sep}r.png`, [`${sep}Users${sep}someone`], sep), `~${sep}r.png`);
  assert.equal(displayPath(`${sep}Users${sep}someone${sep}r.png`, [`${sep}Users${sep}someone${sep}`], `${sep}Users${sep}someone`), 'r.png');
  assert.equal(displayPath(`${sep}Volumes${sep}someone-disk${sep}card.png`, [`${sep}Users${sep}someone`], `${sep}elsewhere`), `${sep}Volumes${sep}someone-disk${sep}card.png`);

  const ctx = fakeContext();
  const out = capture();
  const target = path.join(ctx.home, 'Desktop', 'my-roast.png');
  await main(['--seed', '2', '--out', target], { stdout: out.stream, context: ctx });
  assert.ok(fs.existsSync(target));
  assert.match(out.text(), /Your card is saved: ~[\\/]Desktop[\\/]my-roast\.png/);
  assertNoLeaks(out.text(), ctx);

  // --json reports the same shortened location
  const json = capture();
  await main(['--seed', '2', '--json', '--overwrite', '--out', target], { stdout: json.stream, context: ctx });
  assert.equal(JSON.parse(json.text()).card, `~${sep}Desktop${sep}my-roast.png`);
  assertNoLeaks(json.text(), ctx);
});

test('a home folder reached through a link never puts the user folder name on screen', { skip: process.platform === 'win32' }, () => {
  const base = fs.realpathSync(tempDir('link'));
  const users = path.join(base, 'Users');
  const realHome = path.join(users, 'zz-secret-person');
  fs.mkdirSync(path.join(realHome, 'Desktop'), { recursive: true });
  const linkedHome = path.join(base, 'home-link');
  fs.symlinkSync(realHome, linkedHome);
  const sep = path.sep;
  // working folder above the real home, HOME given as the link
  const viaReal = displayPath(path.join(realHome, 'Desktop', 'r.png'), [linkedHome], users);
  assert.equal(viaReal, `~${sep}Desktop${sep}r.png`);
  const viaLink = displayPath(path.join(linkedHome, 'Desktop', 'r.png'), [linkedHome], users);
  assert.equal(viaLink, `~${sep}Desktop${sep}r.png`);
  const fromBase = displayPath(path.join(realHome, 'r.png'), [linkedHome], base);
  assert.equal(fromBase, `~${sep}r.png`);
  for (const shown of [viaReal, viaLink, fromBase]) assert.ok(!shown.includes('zz-secret-person'));
  // inside the home folder a plain relative path is still used
  assert.equal(displayPath(path.join(realHome, 'Desktop', 'r.png'), [linkedHome], path.join(realHome, 'Desktop')), 'r.png');
});

test('a picture you named yourself is not replaced without --overwrite', async () => {
  const dir = tempDir('keep');
  const precious = path.join(dir, 'wedding.png');
  fs.writeFileSync(precious, 'precious');
  assert.throws(() => resolveCardPath(precious), /already a file called wedding\.png/);
  await assert.rejects(main(['--demo', '--out', precious], { stdout: capture().stream }), FriendlyError);
  assert.equal(fs.readFileSync(precious, 'utf8'), 'precious');
  assert.equal(resolveCardPath(precious, { overwrite: true }), precious);
  await main(['--demo', '--seed', '1', '--overwrite', `--out=${precious}`], { stdout: capture().stream });
  assert.ok(fs.statSync(precious).size > 10000);
  // the tool's own default file is refreshed on every run
  const own = path.join(dir, 'roastmymac-card.png');
  fs.writeFileSync(own, 'old card');
  assert.equal(resolveCardPath(dir), own);
  assert.equal(resolveCardPath(own), own);
});

test('piping into a reader that stops early ends quietly', () => {
  const run = spawnSync('/bin/sh', ['-c', `"${process.execPath}" "${BIN}" --demo --fast --all --no-card | head -1`], { encoding: 'utf8' });
  assert.equal(run.status, 0);
  assert.ok(!/EPIPE|Unhandled|at .*\(node:/.test(run.stderr), run.stderr);
});

test('--help lists every option the command accepts', async () => {
  const out = capture();
  await main(['--help'], { stdout: out.stream });
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'cli.js'), 'utf8');
  const flags = new Set([...source.matchAll(/arg === '(--[a-z-]+)'/g)].map((m) => m[1]));
  flags.delete('--helpme');
  assert.ok(flags.size >= 12);
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  for (const flag of flags) {
    assert.ok(out.text().includes(flag), `--help does not mention ${flag}`);
    assert.ok(readme.includes(flag), `README does not mention ${flag}`);
  }
});

test('the card for a spotless machine has no arc, and a single finding still fills the card', () => {
  const tidy = buildRoast({ desktopCount: 1, downloadsCount: 2, uptimeDays: 0, pendingUpdates: 0 }, { seed: 1 });
  assert.equal(tidy.score, 0);
  assert.ok(!buildCardSvg(tidy).includes('stroke-dasharray'));
  const single = buildCardSvg(buildRoast({ downloadsCount: 5000 }, { seed: 1 }));
  assert.ok(single.includes('stroke-dasharray'));
  assert.match(single, /font-size="38" font-weight="500"/);
  assert.ok(renderPng(single));
});

test('the source never loads a network module', () => {
  const banned = /require\(['"](node:)?(http|https|http2|net|tls|dgram|dns)['"]\)|\bfetch\(|XMLHttpRequest|WebSocket/;
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  for (const file of [...walk(path.join(__dirname, '..', 'src')), ...walk(path.join(__dirname, '..', 'bin'))]) {
    assert.ok(!banned.test(fs.readFileSync(file, 'utf8')), file);
  }
});

test('the package is ready to publish: pinned dependency, matching lockfile, links that work on npm', () => {
  const root = path.join(__dirname, '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const lock = JSON.parse(fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  for (const [name, range] of Object.entries(pkg.dependencies)) assert.match(range, /^\d+\.\d+\.\d+$/, `${name} is not pinned: ${range}`);
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
  assert.equal(lock.packages[''].license, pkg.license);
  assert.deepEqual(lock.packages[''].dependencies, pkg.dependencies);
  assert.match(pkg.repository.url, /github\.com\/[\w-]+\/roastmymac/);
  assert.ok(pkg.author);
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  assert.ok(!/<!--/.test(readme), 'README still has a maintainer comment');
  assert.match(readme, /!\[[^\]]*\]\(https:\/\/raw\.githubusercontent\.com\/[\w-]+\/roastmymac\/HEAD\/docs\/demo\.gif\)/);
  assert.ok(fs.statSync(path.join(root, 'docs', 'demo.gif')).size < 5_000_000);
});
