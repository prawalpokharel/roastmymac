'use strict';
// Builds a throwaway fake computer on disk: a root with Applications and Library, and a home folder.
// File names here are invented. Tests check that none of them ever reach the roast or the card.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const DAY = 86400000;
const NOW = Date.UTC(2026, 0, 15, 12);
const USER = 'zz-secret-tester';

const SECRET_NAMES = [
  'taxes-PRIVATE-2019.pdf',
  'thesis_final_v2_FINAL.docx',
  'thesis_final.docx',
  'budget copy.xlsx',
  'budget copy 2.xlsx',
  'photo (3).jpg',
  'Untitled.key',
];

function touch(file, ageDays = 0, bytes = 0) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes ? Buffer.alloc(bytes) : '');
  const when = new Date(NOW - ageDays * DAY);
  fs.utimesSync(file, when, when);
}

// Every temporary folder the tests make is removed when the test process ends.
const made = [];
process.on('exit', () => {
  for (const dir of made) fs.rmSync(dir, { recursive: true, force: true });
});

function tempDir(label = 'tmp') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `roastmymac-${label}-`));
  made.push(dir);
  return dir;
}

function makeFakeComputer() {
  const root = tempDir('test');
  const home = path.join(root, 'Users', USER);

  // Desktop: 12 visible items, 4 of them screenshots, 1 hidden file that must be ignored
  for (let i = 0; i < 6; i++) touch(path.join(home, 'Desktop', `notes-${i}.txt`), 3);
  for (let i = 0; i < 4; i++) touch(path.join(home, 'Desktop', `Screenshot 2025-11-0${i + 1} at 10.00.00.png`), 20);
  touch(path.join(home, 'Desktop', 'thesis_final_v2_FINAL.docx'), 9);
  touch(path.join(home, 'Desktop', 'thesis_final.docx'), 9);
  touch(path.join(home, 'Desktop', '.DS_Store'));

  // Downloads: 40 items, the oldest one 900 days old
  for (let i = 0; i < 34; i++) touch(path.join(home, 'Downloads', `installer-${i}.dmg`), 10 + i);
  touch(path.join(home, 'Downloads', 'budget.xlsx'), 60); // the original that "budget copy" was duplicated from
  touch(path.join(home, 'Downloads', 'taxes-PRIVATE-2019.pdf'), 900);
  touch(path.join(home, 'Downloads', 'budget copy.xlsx'), 50);
  touch(path.join(home, 'Downloads', 'budget copy 2.xlsx'), 50);
  touch(path.join(home, 'Downloads', 'photo (3).jpg'), 50);
  touch(path.join(home, 'Downloads', 'Screen Recording 2025-01-01 at 09.00.00.mov'), 50);

  // Documents: one more duplicate-style name
  touch(path.join(home, 'Documents', 'Untitled.key'), 5);
  touch(path.join(home, 'Documents', 'plain.txt'), 5);

  // Dedicated screenshot folder: 3 screenshots and 1 ordinary picture that must not count
  for (let i = 0; i < 3; i++) touch(path.join(home, 'Pictures', 'Screenshots', `Screenshot 2025-12-0${i + 1} at 09.00.00.png`), 2);
  touch(path.join(home, 'Pictures', 'Screenshots', 'holiday.jpg'), 2);

  // Trash: 3 MB in total, some of it nested
  touch(path.join(home, '.Trash', 'old.bin'), 1, 1_000_000);
  touch(path.join(home, '.Trash', 'folder', 'older.bin'), 1, 2_000_000);

  // Apps: 5 system-wide and 1 personal
  for (const app of ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon']) fs.mkdirSync(path.join(root, 'Applications', `${app}.app`), { recursive: true });
  fs.mkdirSync(path.join(home, 'Applications', 'Zeta.app'), { recursive: true });

  // Launch items: 2 belong to the user. The 3 + 2 system-wide ones must never be counted.
  for (let i = 0; i < 2; i++) touch(path.join(home, 'Library', 'LaunchAgents', `com.example.a${i}.plist`));
  for (let i = 0; i < 3; i++) touch(path.join(root, 'Library', 'LaunchAgents', `com.example.b${i}.plist`));
  for (let i = 0; i < 2; i++) touch(path.join(root, 'Library', 'LaunchDaemons', `com.example.c${i}.plist`));

  return { root, home };
}

// Stands in for the real read-only commands with canned replies.
function fakeRun(root) {
  return (cmd, args = []) => {
    if (cmd === 'defaults' && args.includes('com.apple.screencapture')) return null;
    if (cmd === 'defaults' && args.includes('LastRecommendedUpdatesAvailable')) return '2\n';
    if (cmd === 'mdfind') {
      const where = args[1];
      if (where === path.join(root, 'Applications')) {
        return [
          path.join(where, 'Alpha.app'),
          path.join(where, 'Beta.app'),
          path.join(where, 'Gamma.app', 'Contents', 'Helper.app'), // nested helper, must not count
          '',
        ].join('\n');
      }
      return '';
    }
    if (cmd === 'ioreg') {
      return '      "MaxCapacity" = 100\n      "DesignCapacity" = 5000\n      "CycleCount" = 420\n      "AppleRawMaxCapacity" = 4400\n';
    }
    if (cmd === 'ps') {
      const chrome = '/Applications/Google Chrome.app/Contents/Frameworks/Helper (Renderer).app/Contents/MacOS/Google Chrome Helper (Renderer) --type=renderer';
      return [
        ...Array(7).fill(chrome),
        chrome + ' --extension-process',
        '/Applications/SomeEditor.app/Contents/MacOS/Helper --type=renderer',
        '/Applications/Safari.app/Contents/MacOS/Safari',
        ...Array(3).fill('/System/Library/Frameworks/WebKit.framework/XPCServices/com.apple.WebKit.WebContent.xpc/Contents/MacOS/com.apple.WebKit.WebContent'),
      ].join('\n');
    }
    return null;
  };
}

function fakeContext(extra = {}) {
  const { root, home } = makeFakeComputer();
  const { makeContext } = require('../../src/context');
  return makeContext({
    platform: 'darwin',
    root,
    home,
    now: NOW,
    uptimeSeconds: () => 17 * 86400 + 5,
    run: fakeRun(root),
    ...extra,
  });
}

module.exports = { tempDir, fakeContext, makeFakeComputer, fakeRun, SECRET_NAMES, USER, NOW };
