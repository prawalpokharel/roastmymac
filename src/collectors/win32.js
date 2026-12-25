'use strict';
// Windows starter plugin: only the portable collectors so far. Add more collectors here.
const s = require('./shared').collectors;

module.exports = {
  name: 'Windows',
  experimental: true,
  collectors: [s.desktop, s.downloads, s.screenshots, s.duplicateNames, s.disk, s.uptime],
};
