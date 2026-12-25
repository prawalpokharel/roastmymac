'use strict';
// Plugin registry. To support a new OS, add a file that exports { name, collectors } and list it here.
const plugins = {
  darwin: () => require('./darwin'),
  linux: () => require('./linux'),
  win32: () => require('./win32'),
};

function pluginFor(platform) {
  return plugins[platform] ? plugins[platform]() : null;
}

// Runs every collector of a plugin. One broken collector never stops the others.
function collect(ctx, plugin = pluginFor(ctx.platform)) {
  const stats = {};
  const report = [];
  if (!plugin) return { stats, report };
  for (const collector of plugin.collectors) {
    let result;
    try {
      result = collector.collect(ctx) || { skipped: 'nothing found' };
    } catch {
      result = { skipped: 'could not be read' };
    }
    if (result.skipped) {
      report.push({ id: collector.id, looksAt: collector.looksAt, skipped: result.skipped });
    } else {
      Object.assign(stats, result);
      report.push({ id: collector.id, looksAt: collector.looksAt, found: result });
    }
  }
  return { stats, report };
}

module.exports = { pluginFor, collect, plugins };
