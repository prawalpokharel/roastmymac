#!/usr/bin/env node
'use strict';
const major = Number(process.versions.node.split('.')[0]);
if (major < 18) {
  console.error(`\nroastmymac needs Node.js 18 or newer, and this computer has ${process.versions.node}.\nGet the latest from https://nodejs.org and try again.\n`);
  process.exit(1);
}
require('../src/cli').run(process.argv.slice(2));
