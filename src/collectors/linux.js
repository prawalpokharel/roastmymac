'use strict';
// Linux starter plugin: the portable collectors plus the XDG trash. Add more collectors here.
const path = require('node:path');
const shared = require('./shared');
const s = shared.collectors;

const trash = {
  id: 'trash',
  looksAt: 'The total size of the Trash (sizes only)',
  collect(ctx) {
    const res = shared.folderSize(ctx, path.join(ctx.home, '.local', 'share', 'Trash', 'files'));
    return res.error ? shared.skip(shared.whyBlocked(res.error)) : { trashBytes: res.bytes };
  },
};

module.exports = {
  name: 'Linux',
  experimental: true,
  collectors: [s.desktop, s.downloads, s.screenshots, s.duplicateNames, s.disk, s.uptime, s.tabs, trash],
};
