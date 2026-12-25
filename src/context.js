'use strict';
// The context is the only way collectors touch the machine. Tests swap it for a fake.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

// The only programs this tool ever starts, each by its full system path. A program with the same
// name somewhere else on the PATH is never used, and anything not listed here is refused.
const COMMANDS = {
  darwin: {
    defaults: ['/usr/bin/defaults'],
    mdfind: ['/usr/bin/mdfind'],
    ioreg: ['/usr/sbin/ioreg'],
    ps: ['/bin/ps'],
  },
  linux: {
    ps: ['/bin/ps', '/usr/bin/ps'],
  },
};

function resolveCommand(platform, name) {
  const candidates = (COMMANDS[platform] || {})[name] || [];
  return candidates.find((file) => fs.existsSync(file)) || null;
}

function makeContext(overrides = {}) {
  const home = os.homedir();
  const platform = overrides.platform || process.platform;
  return {
    platform,
    home,
    root: path.parse(home).root,
    now: Date.now(),
    fs,
    uptimeSeconds: () => os.uptime(),
    // Runs one of the read-only system programs above and returns its text, or null if it fails.
    run(cmd, args = []) {
      const file = resolveCommand(platform, cmd);
      if (!file) return null;
      try {
        return execFileSync(file, args, {
          encoding: 'utf8',
          timeout: 8000,
          maxBuffer: 16 * 1024 * 1024,
          stdio: ['ignore', 'pipe', 'ignore'],
          shell: false,
          // A small fixed environment, so nothing inherited from the shell can steer these programs.
          env: { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', HOME: home, LC_ALL: 'C' },
        });
      } catch {
        return null;
      }
    },
    ...overrides,
  };
}

module.exports = { makeContext, resolveCommand, COMMANDS };
