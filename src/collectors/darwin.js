'use strict';
// macOS collectors. Read-only commands only, none of them need sudo or touch the network.
const path = require('node:path');
const shared = require('./shared');
const { skip, whyBlocked, list, countScreenshots, folderSize } = shared;
const s = shared.collectors;

const screenshots = {
  id: 'screenshots',
  looksAt: 'How many files are named like screenshots on the Desktop, in Downloads, in Pictures/Screenshots and in your chosen screenshot folder (that folder setting is read with "defaults read com.apple.screencapture location")',
  collect(ctx) {
    const custom = (ctx.run('defaults', ['read', 'com.apple.screencapture', 'location']) || '').trim();
    const extra = custom ? [custom.replace(/^~(?=\/|$)/, ctx.home)] : [];
    return countScreenshots(ctx, extra);
  },
};

const apps = {
  id: 'apps',
  looksAt: 'How many apps are in the Applications folders, and how many Spotlight says were last opened over six months ago (asked with "mdfind")',
  collect(ctx) {
    const roots = [path.join(ctx.root, 'Applications'), path.join(ctx.home, 'Applications')];
    let appCount = 0;
    let readAny = false;
    for (const root of roots) {
      const res = list(ctx, root);
      if (res.error) continue;
      readAny = true;
      appCount += res.names.filter((n) => n.endsWith('.app')).length;
    }
    if (!readAny) return skip('Applications folder could not be read');
    const out = { appCount };
    const query = 'kMDItemContentType == "com.apple.application-bundle" && kMDItemLastUsedDate < $time.today(-180)';
    let unused = 0;
    let asked = false;
    for (const root of roots) {
      const found = ctx.run('mdfind', ['-onlyin', root, query]);
      if (found === null) continue;
      asked = true;
      const prefix = root.endsWith('/') ? root : root + '/';
      unused += found
        .split('\n')
        .filter((p) => p.startsWith(prefix) && p.endsWith('.app') && !p.slice(prefix.length).includes('/')).length;
    }
    if (asked) out.unusedAppCount = unused;
    return out;
  },
};

// Also tells the roast whether this Mac is a laptop: a Mac with a battery is one.
const battery = {
  id: 'battery',
  looksAt: 'Battery cycle count and health percentage (asked with "ioreg"). Health is only reported when both capacity figures can be read',
  collect(ctx) {
    const out = ctx.run('ioreg', ['-rn', 'AppleSmartBattery']);
    if (out === null) return skip('battery details unavailable');
    const num = (key) => {
      const m = out.match(new RegExp(`"${key}" = (\\d+)`));
      return m ? Number(m[1]) : null;
    };
    const cycles = num('CycleCount');
    if (cycles === null) return { isLaptop: 0 }; // no battery: a desktop Mac
    const result = { isLaptop: 1, batteryCycles: cycles };
    const raw = num('AppleRawMaxCapacity');
    const design = num('DesignCapacity');
    if (raw && design) result.batteryHealthPct = Math.min(100, Math.round((raw / design) * 100));
    return result;
  },
};

// Only the user's own folder is counted. The system-wide LaunchAgents and LaunchDaemons folders
// are full of items the user never chose, so they are not read and not held against anyone.
const loginItems = {
  id: 'loginItems',
  looksAt: 'How many background helpers apps have added for your account (a count of the .plist entries in Library/LaunchAgents inside your home folder, nothing system-wide)',
  collect(ctx) {
    const res = list(ctx, path.join(ctx.home, 'Library', 'LaunchAgents'));
    if (res.error) return res.error.code === 'ENOENT' ? { loginItemCount: 0 } : skip(whyBlocked(res.error));
    return { loginItemCount: res.names.filter((n) => n.endsWith('.plist')).length };
  },
};

const trash = {
  id: 'trash',
  looksAt: 'The total size of the Trash folder in your home (file sizes added up, and only if macOS allows it)',
  collect(ctx) {
    const res = folderSize(ctx, path.join(ctx.home, '.Trash'));
    return res.error ? skip(whyBlocked(res.error)) : { trashBytes: res.bytes };
  },
};

const updates = {
  id: 'updates',
  looksAt: 'How many software updates macOS already knows are waiting (one saved number read with "defaults read", no checking online)',
  collect(ctx) {
    const out = ctx.run('defaults', ['read', path.join(ctx.root, 'Library', 'Preferences', 'com.apple.SoftwareUpdate'), 'LastRecommendedUpdatesAvailable']);
    if (out === null) return skip('update status unavailable');
    const n = parseInt(out.trim(), 10);
    return Number.isFinite(n) ? { pendingUpdates: n } : skip('update status unavailable');
  },
};

module.exports = {
  name: 'macOS',
  collectors: [s.desktop, s.downloads, screenshots, s.duplicateNames, s.disk, apps, s.uptime, battery, s.tabs, loginItems, trash, updates],
};
