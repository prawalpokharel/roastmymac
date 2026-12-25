'use strict';
// Collectors that only need the home folder and Node itself, so they work on any OS.
// Every collector returns plain numbers. Names are matched against patterns and then thrown away.
const path = require('node:path');

const DAY = 24 * 60 * 60 * 1000;
const NOISE = new Set(['desktop.ini', 'Thumbs.db', '$RECYCLE.BIN', 'Icon\r']);

function skip(reason) {
  return { skipped: reason };
}

function whyBlocked(err) {
  if (!err) return 'could not be read';
  if (err.code === 'ENOENT') return 'folder not found';
  if (err.code === 'EPERM' || err.code === 'EACCES') return 'your privacy settings said no, which is fair';
  return 'could not be read';
}

// iCloud keeps a file that is not downloaded yet as a hidden ".name.icloud" placeholder.
// It is still the user's file, so it is counted under its real name.
const ICLOUD = /^\.(.+)\.icloud$/;

// Lists visible entries of a folder. Returns { names } or { error }.
// Each item is { name, entry, isFile }: `name` is what to match patterns against, `entry` is what is on disk.
function listEntries(ctx, dir) {
  try {
    const items = [];
    for (const dirent of ctx.fs.readdirSync(dir, { withFileTypes: true })) {
      const entry = typeof dirent === 'string' ? dirent : dirent.name;
      const isFile = typeof dirent === 'string' ? true : dirent.isFile();
      const cloud = entry.match(ICLOUD);
      if (cloud) items.push({ name: cloud[1], entry, isFile: true });
      else if (!entry.startsWith('.') && !NOISE.has(entry)) items.push({ name: entry, entry, isFile });
    }
    return { items, names: items.map((i) => i.name) };
  } catch (error) {
    return { error };
  }
}
const list = listEntries;

const SCREENSHOT_PREFIXES = require('./screenshot-names');

// Tidies a name before matching: accents in one consistent form (macOS may store them split in two),
// soft hyphens removed, curly apostrophes made plain, lower case.
function tidyName(name) {
  return String(name).normalize('NFC').replace(/\u00ad/g, '').replace(/[\u2019\u02bc]/g, "'").toLowerCase();
}

// The whole shape macOS gives a screenshot, not just the first word:
//   "<Screenshot in some language> <date> <at> <time>.png", for example "Screenshot 2026-01-15 at 10.30.00.png".
// The joining words differ by language, so a few characters are allowed between the parts.
// A folder called "Screenshots" or a file called "screenshot-tool-setup.dmg" does not fit.
const SHOT_TAIL = /^[^\d]{0,12}\d{4}-\d{2}-\d{2}[^\d]{0,12}(\d{1,2}[.:\-]\d{2}[.:\-]\d{2}|\d{6})[^/]{0,24}\.(png|jpe?g|heic|tiff?|gif|bmp|pdf|mov|mp4)$/;
const WINDOWS_SHOT = /^screenshot \(\d+\)\.png$/;

function looksLikeScreenshot(name) {
  const tidy = tidyName(name);
  if (WINDOWS_SHOT.test(tidy)) return true;
  return SCREENSHOT_PREFIXES.some((prefix) => tidy.startsWith(prefix) && SHOT_TAIL.test(tidy.slice(prefix.length)));
}

// "Indecision" names: the same thing saved again under a slightly different name.
// Kept deliberately strict. Everyday words next to "final" ("Final-Draft.fdx", "cup-final-edit.mov",
// "Final 4 bracket.pdf") are ordinary titles, so only unmistakable markers count.
const FINAL = /(?<![a-z])final(?![a-z])/gi;
const FINAL_NUMBERED = /(?<![a-z])final[_-]?\d{1,2}(?![\d.a-z])/i; // "final2", "final_3", but not "Final 4 bracket"
const VERSION = /(?<![a-z])v\d+(?![a-z\d.])/i;
const USE_THIS = /(?<![a-z])use[ _-]?this(?![a-z])/i;
const EXTENSION = /(\.[A-Za-z][A-Za-z0-9]{0,7})+$/;

// `siblings` is the set of lower-cased names in the same folder. "budget copy.xlsx" only counts
// when "budget.xlsx" sits next to it, which is what Finder's Duplicate command leaves behind.
// A copy of a copy ("logo copy copy.png") needs no such proof.
function looksLikeDuplicateName(name, siblings) {
  const text = String(name);
  const ext = (text.match(EXTENSION) || [''])[0];
  const base = text.slice(0, text.length - ext.length).trim();
  if (/\(\d{1,2}\)$/.test(base)) return true; // "photo (3)", "report (1) (1)"
  if (/ copy \d+$/i.test(base)) return true; // "budget copy 2"
  if (/ copy copy$/i.test(base)) return true; // "logo copy copy"
  if (/^copy of /i.test(base)) return true; // "Copy of Copy of plan"
  const copy = base.match(/^(.+) copy$/i);
  if (copy && siblings && siblings.has((copy[1] + ext).toLowerCase())) return true;
  const finals = (base.match(FINAL) || []).length;
  if (finals >= 2) return true; // "final_final"
  if (finals === 1 && (FINAL_NUMBERED.test(base) || VERSION.test(base) || USE_THIS.test(base))) return true; // "final_v2", "final2"
  return false;
}

// Counts files that are named like screenshots. Folders are compared after tidying their paths,
// so a custom location that is really the Desktop (or has a trailing slash) is not counted twice.
function countScreenshots(ctx, extraDirs = []) {
  const dirs = new Set(
    [path.join(ctx.home, 'Desktop'), path.join(ctx.home, 'Downloads'), path.join(ctx.home, 'Pictures', 'Screenshots'), ...extraDirs].map((d) =>
      path.resolve(d)
    )
  );
  let count = 0;
  let readAny = false;
  for (const dir of dirs) {
    const res = list(ctx, dir);
    if (res.error) continue;
    readAny = true;
    count += res.items.filter((item) => item.isFile && looksLikeScreenshot(item.name)).length;
  }
  return readAny ? { screenshotCount: count } : skip('no folders could be read');
}

// Adds up file sizes under a folder without opening any file. Stops after `cap` entries.
function folderSize(ctx, dir, cap = 20000) {
  let bytes = 0;
  let seen = 0;
  const stack = [dir];
  let first = true;
  while (stack.length && seen < cap) {
    const current = stack.pop();
    let entries;
    try {
      entries = ctx.fs.readdirSync(current, { withFileTypes: true });
    } catch (error) {
      if (first) return { error };
      continue;
    }
    first = false;
    for (const entry of entries) {
      if (++seen > cap) break;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else {
        try {
          bytes += ctx.fs.lstatSync(full).size;
        } catch {
          /* vanished mid-count, ignore */
        }
      }
    }
  }
  return { bytes };
}

const desktop = {
  id: 'desktop',
  looksAt: 'How many items are at the top level of your Desktop folder (a count, no names kept)',
  collect(ctx) {
    const res = list(ctx, path.join(ctx.home, 'Desktop'));
    return res.error ? skip(whyBlocked(res.error)) : { desktopCount: res.names.length };
  },
};

const downloads = {
  id: 'downloads',
  looksAt: 'How many items are at the top level of Downloads, and the modified date of the oldest one',
  collect(ctx) {
    const dir = path.join(ctx.home, 'Downloads');
    const res = list(ctx, dir);
    if (res.error) return skip(whyBlocked(res.error));
    let oldest = null;
    for (const { entry } of res.items) {
      try {
        const st = ctx.fs.lstatSync(path.join(dir, entry));
        const touched = Math.max(st.mtimeMs, st.birthtimeMs || 0);
        if (oldest === null || touched < oldest) oldest = touched;
      } catch {
        /* ignore */
      }
    }
    const out = { downloadsCount: res.names.length };
    if (oldest !== null) out.oldestDownloadDays = Math.max(0, Math.floor((ctx.now - oldest) / DAY));
    return out;
  },
};

const screenshots = {
  id: 'screenshots',
  looksAt: 'How many files are named like screenshots ("Screenshot ...", "Screen Recording ...") on the Desktop, in Downloads and in Pictures/Screenshots',
  collect: (ctx) => countScreenshots(ctx),
};

const duplicateNames = {
  id: 'duplicateNames',
  looksAt: 'How many file names at the top of Desktop, Downloads and Documents look like "final_v2_FINAL", "budget copy 2" or "photo (3)" (files only, not folders; matched, counted, then forgotten)',
  collect(ctx) {
    let count = 0;
    let readAny = false;
    for (const folder of ['Desktop', 'Downloads', 'Documents']) {
      const res = list(ctx, path.join(ctx.home, folder));
      if (res.error) continue;
      readAny = true;
      const siblings = new Set(res.names.map((n) => n.toLowerCase()));
      // files only: a folder called "plans copy 2" is not one of the "files" the roast talks about
      count += res.items.filter((item) => item.isFile && looksLikeDuplicateName(item.name, siblings)).length;
    }
    return readAny ? { dupNameCount: count } : skip('no folders could be read');
  },
};

const disk = {
  id: 'disk',
  looksAt: 'How full the disk holding your home folder is (one percentage)',
  collect(ctx) {
    try {
      const st = ctx.fs.statfsSync(ctx.home);
      if (!st.blocks) return skip('disk size unavailable');
      return { diskFreePct: Math.round((Number(st.bavail) / Number(st.blocks)) * 100) };
    } catch {
      return skip('disk size unavailable');
    }
  },
};

const uptime = {
  id: 'uptime',
  looksAt: 'How long since the last restart (the system uptime clock)',
  collect(ctx) {
    return { uptimeDays: Math.floor(ctx.uptimeSeconds() / 86400) };
  },
};

// An estimate of open tabs, for Chrome-family browsers only. Each open tab there normally has its
// own helper process, so counting those is a fair estimate. Safari and Firefox do not work that way
// (their helper processes cannot be tied to tabs), so they are left out and no number is made up.
// Only lines are counted. Nothing from the process list is kept.
const CHROMIUM = /(Google Chrome|Chromium|Brave Browser|Microsoft Edge|Arc\.app|Vivaldi|Opera|\/chrome|\/chromium|\/brave|msedge)/;
const tabs = {
  id: 'tabs',
  looksAt: 'An estimate of open tabs in Chrome-family browsers (Chrome, Edge, Brave, Arc and similar), by counting their tab helper processes in the "ps" process list. Safari and Firefox cannot be estimated this way, so they are not counted. No addresses, no history.',
  collect(ctx) {
    const out = ctx.run('ps', ['-axo', 'args=']);
    if (!out) return skip('process list unavailable');
    let count = 0;
    for (const line of out.split('\n')) {
      if (line.includes('--type=renderer') && CHROMIUM.test(line) && !line.includes('--extension-process')) count++;
    }
    return count > 0 ? { tabCount: count } : skip('no Chrome-family browser is open, and other browsers cannot be estimated');
  },
};

module.exports = {
  DAY,
  skip,
  whyBlocked,
  list,
  listEntries,
  countScreenshots,
  folderSize,
  looksLikeDuplicateName,
  looksLikeScreenshot,
  tidyName,
  collectors: { desktop, downloads, screenshots, duplicateNames, disk, uptime, tabs },
};
