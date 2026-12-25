'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { collect, pluginFor } = require('../src/collectors');
const { looksLikeDuplicateName, looksLikeScreenshot } = require('../src/collectors/shared');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { makeContext } = require('../src/context');
const { fakeContext, tempDir } = require('./helpers/fake-home');

test('macOS collectors count the fake home correctly', () => {
  const ctx = fakeContext();
  const { stats, report } = collect(ctx);
  assert.equal(stats.desktopCount, 12);
  assert.equal(stats.downloadsCount, 40);
  assert.equal(stats.oldestDownloadDays, 900);
  assert.equal(stats.screenshotCount, 4 + 1 + 3);
  assert.equal(stats.dupNameCount, 4);
  assert.equal(stats.appCount, 6);
  assert.equal(stats.unusedAppCount, 2);
  assert.equal(stats.uptimeDays, 17);
  assert.equal(stats.batteryCycles, 420);
  assert.equal(stats.batteryHealthPct, 88);
  assert.equal(stats.tabCount, 7);
  assert.equal(stats.isLaptop, 1);
  assert.equal(stats.loginItemCount, 2);
  assert.equal(stats.trashBytes, 3_000_000);
  assert.equal(stats.pendingUpdates, 2);
  assert.ok(stats.diskFreePct >= 0 && stats.diskFreePct <= 100);
  assert.equal(report.filter((r) => r.skipped).length, 0);
});

test('stats are numbers only, never names or paths', () => {
  const { stats } = collect(fakeContext());
  for (const [key, value] of Object.entries(stats)) assert.equal(typeof value, 'number', key);
});

test('a missing or blocked folder is skipped and the rest still run', () => {
  const ctx = fakeContext();
  fs.rmSync(path.join(ctx.home, 'Desktop'), { recursive: true });
  fs.rmSync(path.join(ctx.home, '.Trash'), { recursive: true });
  const { stats, report } = collect(ctx);
  assert.equal(stats.desktopCount, undefined);
  assert.equal(stats.trashBytes, undefined);
  assert.equal(stats.downloadsCount, 40);
  assert.ok(report.find((r) => r.id === 'desktop').skipped);
});

test('a collector that throws does not break the run', () => {
  const plugin = { name: 'Test', collectors: [{ id: 'boom', looksAt: 'x', collect() { throw new Error('boom'); } }, { id: 'ok', looksAt: 'y', collect: () => ({ desktopCount: 1 }) }] };
  const { stats, report } = collect(fakeContext(), plugin);
  assert.equal(stats.desktopCount, 1);
  assert.ok(report[0].skipped);
});

test('machines without a battery or command output are handled', () => {
  const ctx = fakeContext({ run: () => null });
  const { stats } = collect(ctx);
  assert.equal(stats.batteryCycles, undefined);
  assert.equal(stats.tabCount, undefined);
  assert.equal(stats.pendingUpdates, undefined);
  assert.equal(stats.appCount, 6);
  assert.equal(stats.unusedAppCount, undefined);
});

test('indecision names are recognised', () => {
  const real = [
    'thesis_final_v2_FINAL.docx', 'final_final.psd', 'v2_final.docx', 'Copy of Copy of plan.xlsx', 'photo (1) (1).jpg',
    'photo (3).jpg', 'budget copy 2.xlsx', 'deck FINAL2.key', 'logo_final_use this.png', 'report final v3.docx',
    'x_final_2.psd', 'logo copy copy.png', 'archive (1).tar.gz',
  ];
  for (const name of real) assert.ok(looksLikeDuplicateName(name), name);
  // "X copy" only counts when the original "X" sits in the same folder
  assert.ok(looksLikeDuplicateName('budget copy.xlsx', new Set(['budget.xlsx', 'budget copy.xlsx'])));
  assert.ok(!looksLikeDuplicateName('budget copy.xlsx', new Set(['budget copy.xlsx'])));
  assert.ok(!looksLikeDuplicateName('hard copy.pdf', new Set(['hard copy.pdf', 'hard.docx'])));
});

test('folders are not counted as duplicate files', () => {
  const ctx = fakeContext();
  const before = collect(ctx).stats.dupNameCount;
  for (const folder of ['plans copy 2', 'archive (1)', 'thesis_final_v2', 'Copy of taxes']) fs.mkdirSync(path.join(ctx.home, 'Documents', folder));
  assert.equal(collect(ctx).stats.dupNameCount, before);
  fs.writeFileSync(path.join(ctx.home, 'Documents', 'plans copy 2.txt'), '');
  assert.equal(collect(ctx).stats.dupNameCount, before + 1);
});

test('ordinary names are not mistaken for indecision', () => {
  const ordinary = [
    'node-v20.11.0.pkg', 'Invoice (2024).pdf', 'finalists.csv', 'Zoom-latest.pkg', 'resume-new.pdf', 'my-draft.md',
    'Untitled Folder', 'Untitled.key', 'final-report.pdf', 'thesis_final.docx', 'Final Fantasy.iso', 'semifinal.mp4',
    'photocopy.pdf', 'copy.txt', 'v2.txt', 'notes-2.txt', 'Chapter (1999).pdf', 'finale.mp3', 'report-final.2024.pdf',
    'holiday.jpg', 'invoice-march.pdf', 'deck-v7.key', 'cv_new.pdf',
    'Final Draft.fdx', 'Real Madrid final.mp4', 'World Cup Final edit.mov', 'hard copy.pdf', 'New Final Cut project',
    'budget copy.xlsx', 'The Final Edit.mov', 'old final exam.pdf',
    'Final-Draft.fdx', 'cup-final-edit.mov', 'Final 4 bracket.pdf', 'essay-final-draft.docx', 'new_final.psd', 'Final_Draft.fdx',
  ];
  for (const name of ordinary) assert.ok(!looksLikeDuplicateName(name), name);
});

test('the oldest download is found even among 50,000 files', () => {
  const ctx = fakeContext();
  const dir = path.join(ctx.home, 'Downloads');
  const names = Array.from({ length: 50000 }, (_, i) => `bulk-${i}.bin`);
  const ancient = 'bulk-49999.bin';
  const fakeFs = Object.create(fs);
  fakeFs.readdirSync = (target, ...rest) => (target === dir ? names : fs.readdirSync(target, ...rest));
  fakeFs.lstatSync = (target, ...rest) => {
    if (path.dirname(target) !== dir) return fs.lstatSync(target, ...rest);
    const when = path.basename(target) === ancient ? ctx.now - 2500 * 86400000 : ctx.now;
    return { mtimeMs: when, birthtimeMs: when, size: 0 };
  };
  const { stats } = collect({ ...ctx, fs: fakeFs });
  assert.equal(stats.downloadsCount, 50000);
  assert.equal(stats.oldestDownloadDays, 2500);
});

test('a custom screenshot folder is not double-counted and plain images in it do not count', () => {
  const base = fakeContext();
  const withLocation = (location) =>
    collect({ ...base, run: (cmd, args = []) => (cmd === 'defaults' && args.includes('com.apple.screencapture') ? location + '\n' : base.run(cmd, args)) }).stats.screenshotCount;
  assert.equal(withLocation('~/Desktop/'), 8);
  assert.equal(withLocation(path.join(base.home, 'Desktop') + '/'), 8);
  assert.equal(withLocation('~/Pictures/Screenshots'), 8);

  const custom = path.join(base.home, 'Shots');
  fs.mkdirSync(custom);
  for (const name of ['Screenshot 2026-01-01 at 08.00.00.png', 'Screenshot 2026-01-02 at 08.00.00.png', 'holiday.jpg', 'scan.png', 'Screenshot plan.png']) fs.writeFileSync(path.join(custom, name), '');
  assert.equal(withLocation('~/Shots/'), 10);
});

test('system-wide launch items are never counted against the user', () => {
  const ctx = fakeContext();
  assert.equal(collect(ctx).stats.loginItemCount, 2);
  fs.rmSync(path.join(ctx.home, 'Library', 'LaunchAgents'), { recursive: true });
  assert.equal(collect(ctx).stats.loginItemCount, 0);
  const reads = [];
  const spyFs = Object.create(fs);
  spyFs.readdirSync = (target, ...rest) => (reads.push(String(target)), fs.readdirSync(target, ...rest));
  collect({ ...ctx, fs: spyFs });
  assert.ok(!reads.some((r) => r.startsWith(path.join(ctx.root, 'Library'))), 'read a system Library folder');
});

test('iCloud placeholder files are counted under their real name', () => {
  const ctx = fakeContext();
  fs.writeFileSync(path.join(ctx.home, 'Desktop', '.plan_final_v3.docx.icloud'), '');
  fs.writeFileSync(path.join(ctx.home, 'Downloads', '.Screenshot 2026-01-03 at 10.00.00.png.icloud'), '');
  const { stats } = collect(ctx);
  assert.equal(stats.desktopCount, 13);
  assert.equal(stats.downloadsCount, 41);
  assert.equal(stats.dupNameCount, 5);
  assert.equal(stats.screenshotCount, 9);
});

test('every platform plugin exposes collectors with a plain-English description', () => {
  for (const platform of ['darwin', 'linux', 'win32']) {
    const plugin = pluginFor(platform);
    assert.ok(plugin.collectors.length >= 5, platform);
    for (const c of plugin.collectors) {
      assert.equal(typeof c.collect, 'function');
      assert.ok(c.looksAt.length > 10);
    }
  }
  assert.equal(pluginFor('sunos'), null);
});

test('the linux and windows plugins run against the fake home', () => {
  for (const platform of ['linux', 'win32']) {
    const { stats } = collect(fakeContext({ platform }));
    assert.equal(stats.desktopCount, 12);
    assert.equal(stats.downloadsCount, 40);
  }
});

test('system programs are run by full path, so a hostile PATH changes nothing', { skip: process.platform !== 'darwin' }, () => {
  const trap = tempDir('trap');
  const marker = path.join(trap, 'ran');
  for (const name of ['ps', 'ioreg', 'defaults', 'mdfind']) {
    fs.writeFileSync(path.join(trap, name), `#!/bin/sh\necho ran >> "${marker}"\necho '"CycleCount" = 99999'\necho 99999\n`, { mode: 0o755 });
  }
  const savedPath = process.env.PATH;
  process.env.PATH = `${trap}:${savedPath}`;
  try {
    assert.equal(spawnSync('ps', [], { encoding: 'utf8' }).stdout.trim().split('\n').pop(), '99999', 'the trap itself should work');
    fs.rmSync(marker);
    const ctx = makeContext();
    ctx.run('ps', ['-axo', 'args=']);
    ctx.run('ioreg', ['-rn', 'AppleSmartBattery']);
    ctx.run('defaults', ['read', 'com.apple.screencapture', 'location']);
    ctx.run('mdfind', ['-onlyin', trap, 'kMDItemContentType == "nothing"']);
    assert.ok(!fs.existsSync(marker), 'a fake program from PATH was run');
    const { stats } = collect(ctx);
    assert.notEqual(stats.batteryCycles, 99999);
    assert.notEqual(stats.pendingUpdates, 99999);
    assert.ok(!fs.existsSync(marker), 'a fake program from PATH was run by a collector');

    const cli = spawnSync(process.execPath, [path.join(__dirname, '..', 'bin', 'roastmymac.js'), '--explain'], { encoding: 'utf8', env: { ...process.env, HOME: fakeContext().home } });
    assert.equal(cli.status, 0);
    assert.ok(!cli.stdout.includes('99999'));
    assert.ok(!fs.existsSync(marker), 'a fake program from PATH was run by the command');
  } finally {
    process.env.PATH = savedPath;
  }
});

test('only listed programs can be run at all', () => {
  const ctx = makeContext();
  for (const name of ['rm', 'sh', 'curl', 'open', 'osascript', '/bin/ls', '../bin/ls']) assert.equal(ctx.run(name, []), null, name);
});

test('screenshots are recognised in the languages macOS names them in', () => {
  const names = [
    'Screenshot 2025-01-01 at 10.00.00.png', 'Screen Shot 2019-01-01 at 10.00.00.png', 'Screen Recording 2025-01-01 at 10.00.00.mov',
    'Capture d\u2019\u00e9cran 2025-01-01 \u00e0 10.00.00.png', // French, composed accents
    'Capture d\u2019e\u0301cran 2025-01-01 a\u0300 10.00.00.png', // French, decomposed accents as macOS can store them
    "Capture d'e\u0301cran 2025-01-01 a\u0300 10.00.00.png",
    'Capture d\u2019e\u0301cran, le 2025-01-01 a\u0300 10.00.00.png', // Canadian French
    'Screenshot 2025-01-01 at 10.00.00 AM (2).png', 'Screen Shot 2019-01-01 at 1.02.03 PM.png',
    'Bildschirmfoto 2025-01-01 um 10.00.00.png', 'Captura de pantalla 2025-01-01 a las 10.00.00.png',
    'Schermata 2020-01-01 alle 10.00.00.png', 'Registrazione schermo 2025-01-01 alle 10.00.00.mov',
    'Captura de Tela 2025-01-01 a\u0300s 10.00.00.png', 'Captura de ecra\u0303 2025-01-01, a\u0300s 10.00.00.png',
    '\u30b9\u30af\u30ea\u30fc\u30f3\u30b7\u30e7\u30c3\u30c8 2025-01-01 10.00.00.png', // Japanese
    '\u30b9\u30af\u30ea\u30fc\u30f3\u30b7\u30e7\u30c3\u30c8'.normalize('NFD') + ' 2025-01-01 10.00.00.png',
    '\u0421\u043d\u0438\u043c\u043e\u043a \u044d\u043a\u0440\u0430\u043d\u0430 \u2014 2025-01-01 \u0432 10.00.00.png', // Russian
    'Scherm\u00adafbeelding 2025-01-01 om 10.00.00.png', 'Schermafbeelding 2025-01-01 om 10.00.00.png', '\u622a\u5c4f2025-01-01 10.00.00.png',
  ];
  for (const name of names) assert.ok(looksLikeScreenshot(name), name);
  const notScreenshots = [
    'holiday.jpg', 'screen.png', 'capture.png', 'Screens for Mac.dmg', 'recording.mov', 'Screenshots', 'Screenshot',
    'screenshot-tool-setup.dmg', 'Schermata Nera - film.mkv', 'Screenshot notes.txt', 'Screenshot 2025-01-01 at 10.00.00.txt',
    'Screenshot 2025-01-01.png', 'Bildschirmfoto Anleitung.pdf',
  ];
  for (const name of notScreenshots) assert.ok(!looksLikeScreenshot(name), name);

  const ctx = fakeContext();
  for (const name of ['Capture d\u2019e\u0301cran 2026-01-01 a\u0300 10.00.00.png', 'Bildschirmfoto 2026-01-01 um 10.00.00.png']) fs.writeFileSync(path.join(ctx.home, 'Desktop', name), '');
  assert.equal(collect(ctx).stats.screenshotCount, 10);

  // folders never count, even with a perfect screenshot name, and neither do look-alike files
  fs.mkdirSync(path.join(ctx.home, 'Desktop', 'Screenshots'));
  fs.mkdirSync(path.join(ctx.home, 'Desktop', 'Screenshot 2026-01-02 at 10.00.00.png'));
  fs.writeFileSync(path.join(ctx.home, 'Downloads', 'screenshot-tool-setup.dmg'), '');
  fs.writeFileSync(path.join(ctx.home, 'Downloads', 'Schermata Nera - film.mkv'), '');
  assert.equal(collect(ctx).stats.screenshotCount, 10);
});

test('a battery without capacity figures gives cycles only, never an invented health', () => {
  const base = fakeContext();
  const { stats } = collect({ ...base, run: (cmd, args) => (cmd === 'ioreg' ? '      "CycleCount" = 700\n' : base.run(cmd, args)) });
  assert.equal(stats.batteryCycles, 700);
  assert.equal(stats.batteryHealthPct, undefined);
  assert.equal(stats.isLaptop, 1);
  const desktop = collect({ ...base, run: (cmd, args) => (cmd === 'ioreg' ? '' : base.run(cmd, args)) }).stats;
  assert.equal(desktop.isLaptop, 0);
  assert.equal(desktop.batteryCycles, undefined);
});

test('tabs are only estimated for Chrome-family browsers', () => {
  const base = fakeContext();
  const withPs = (lines) => collect({ ...base, run: (cmd, args) => (cmd === 'ps' ? lines.join('\n') : base.run(cmd, args)) });
  const webkit = '/System/Library/Frameworks/WebKit.framework/XPCServices/com.apple.WebKit.WebContent.xpc/Contents/MacOS/com.apple.WebKit.WebContent';
  const safariOnly = withPs(['/Applications/Safari.app/Contents/MacOS/Safari', ...Array(40).fill(webkit)]);
  assert.equal(safariOnly.stats.tabCount, undefined);
  assert.match(safariOnly.report.find((r) => r.id === 'tabs').skipped, /cannot be estimated/);
  const firefox = withPs(['/Applications/Firefox.app/Contents/MacOS/firefox', ...Array(9).fill('/Applications/Firefox.app/Contents/MacOS/plugin-container.app/Contents/MacOS/plugin-container -isForBrowser tab')]);
  assert.equal(firefox.stats.tabCount, undefined);
  const chrome = '/Applications/Google Chrome.app/Contents/Frameworks/Helper (Renderer) --type=renderer';
  assert.equal(withPs([...Array(5).fill(chrome), ...Array(40).fill(webkit), '/Applications/Safari.app/Contents/MacOS/Safari']).stats.tabCount, 5);
});

test('test folders are removed when a test process ends', () => {
  const helper = path.join(__dirname, 'helpers', 'fake-home.js');
  const script = `const h = require(${JSON.stringify(helper)}); const c = h.fakeContext(); console.log(JSON.stringify([c.root, h.tempDir('probe')]));`;
  const run = spawnSync(process.execPath, ['-e', script], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const dirs = JSON.parse(run.stdout);
  assert.equal(dirs.length, 2);
  for (const dir of dirs) {
    assert.ok(path.basename(dir).startsWith('roastmymac-'));
    assert.ok(!fs.existsSync(dir), 'a temporary folder was left behind');
  }
  for (const file of ['collectors.test.js', 'card-and-cli.test.js', 'roast.test.js']) {
    assert.ok(!/mkdtemp/.test(fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/assert\.ok\(!\/mkdtemp.*/g, '')), `${file} makes a folder that is not cleaned up`);
  }
});
