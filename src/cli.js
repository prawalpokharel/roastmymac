'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { makeContext } = require('./context');
const { pluginFor, collect } = require('./collectors');
const { buildRoast } = require('./roast/engine');
const { buildCardSvg, renderPng } = require('./card');
const pkg = require('../package.json');

const HELP = `
roastmymac - let your Mac roast you

  npx roastmymac            roast me, then save a card to share
  npx roastmymac --gentle   go easy on me
  npx roastmymac --savage   do not hold back
  npx roastmymac --help-me  add a real fix under every roast line
  npx roastmymac --explain  show exactly what gets looked at, then stop
  npx roastmymac --demo     use made-up numbers (good for recording a video)

More options
  --out <file>   where to save the card (default: roastmymac-card.png in this folder)
  --overwrite    with --out, replace a picture that is already there
  --no-card      skip the card
  --all          roast every finding instead of the top six
  --fast         print everything at once instead of typing it out
  --seed <text>  same seed, same roast
  --json         print the numbers and the roast as JSON
  --experimental try the early, untested Linux and Windows support
  --version      show the version

Privacy: counts and sizes only. No file contents, no browser history,
no messages, no network, no admin password. Nothing leaves this computer.
`;

class FriendlyError extends Error {}

const DEFAULT_CARD = 'roastmymac-card.png';

function parseArgs(argv) {
  const opts = { tone: 'normal', card: true };
  for (let i = 0; i < argv.length; i++) {
    // "--out=card.png" is the same as "--out card.png"
    const eq = /^(--[a-z-]+)=(.*)$/s.exec(argv[i]);
    const arg = eq ? eq[1] : argv[i];
    const value = () => {
      const what = arg === '--seed' ? 'a word or number' : 'a file name';
      const example = `npx roastmymac ${arg} ${arg === '--seed' ? 'friday' : 'my-card.png'}`;
      if (eq) {
        if (eq[2] === '') throw new FriendlyError(`"${arg}=" needs ${what} after the equals sign. For example: ${example}`);
        return eq[2];
      }
      const next = argv[i + 1];
      // A seed may be a negative number. Anything else that starts with a dash is another option.
      const isOption = next !== undefined && next.startsWith('-') && !(arg === '--seed' && /^-\d/.test(next));
      if (next === undefined || isOption) throw new FriendlyError(`"${arg}" needs ${what} right after it. For example: ${example}`);
      i++;
      return next;
    };
    if (eq && !['--out', '--seed'].includes(arg)) {
      throw new FriendlyError(`"${arg}" does not take a value, so "${argv[i]}" is not something I understand. Run "npx roastmymac --help" to see the options.`);
    }
    if (arg === '--gentle') opts.tone = 'gentle';
    else if (arg === '--savage') opts.tone = 'savage';
    else if (arg === '--help-me' || arg === '--helpme') opts.helpMe = true;
    else if (arg === '--explain') opts.explain = true;
    else if (arg === '--demo') opts.demo = true;
    else if (arg === '--no-card') opts.card = false;
    else if (arg === '--fast') opts.fast = true;
    else if (arg === '--all') opts.all = true;
    else if (arg === '--experimental') opts.experimental = true;
    else if (arg === '--overwrite') opts.overwrite = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--out' || arg === '-o') opts.out = value();
    else if (arg === '--seed') opts.seed = value();
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--version' || arg === '-v') opts.version = true;
    else throw new FriendlyError(`I do not know the option "${arg}". Run "npx roastmymac --help" to see what I understand.`);
  }
  return opts;
}

// Works out where the card goes. A folder gets the default file name inside it,
// a name without an ending gets ".png", and any other picture type is refused up front.
// A file you named yourself is never replaced unless you add --overwrite. The default
// "roastmymac-card.png" is this tool's own file, so a new run simply refreshes it.
function resolveCardPath(out, { overwrite = false, fsApi = fs } = {}) {
  let target = path.resolve(out || DEFAULT_CARD);
  let isFolder = false;
  try {
    isFolder = fsApi.statSync(target).isDirectory();
  } catch {
    /* does not exist yet, which is fine */
  }
  if (isFolder) return path.join(target, DEFAULT_CARD);
  const ext = path.extname(target).toLowerCase();
  if (ext === '') target += '.png';
  else if (ext !== '.png') {
    throw new FriendlyError(`The card is a PNG picture, so its name has to end in .png, not ${ext}. For example: npx roastmymac --out ${path.basename(target, path.extname(target))}.png`);
  }
  if (out && !overwrite && path.basename(target) !== DEFAULT_CARD && fsApi.existsSync(target)) {
    throw new FriendlyError(
      `There is already a file called ${path.basename(target)} there, and I will not replace it without being asked.\nPick another name, or add --overwrite to replace it.`
    );
  }
  return target;
}

// Shortens a path for the screen, so a screen recording does not show the user name.
// The home folder always becomes "~". A plain relative path is only used when the current
// folder is itself inside the home folder, because from above it (say /Users) it would name the user.
function displayPath(file, homes = [os.homedir()], cwd = process.cwd()) {
  const trim = (dir) => (dir.length > 1 ? dir.replace(/[\\/]+$/, '') : dir);
  const inside = (dir, target) => Boolean(dir) && (target === trim(dir) || target.startsWith(trim(dir) + path.sep));
  const real = (p) => {
    try {
      return fs.realpathSync(p);
    } catch {
      return p;
    }
  };
  // The home folder may be reached through a link, so each path is also checked in its resolved form.
  const allHomes = [...new Set(homes.filter(Boolean).flatMap((h) => [h, real(h)]))];
  const files = [...new Set([file, path.join(real(path.dirname(file)), path.basename(file))])];
  const cwds = [...new Set([cwd, real(cwd)])];
  for (const f of files) {
    for (const home of allHomes) {
      if (!inside(home, f)) continue;
      const within = cwds.find((c) => inside(c, f) && inside(home, c));
      if (within) return path.relative(within, f) || path.basename(f);
      return '~' + f.slice(trim(home).length);
    }
  }
  if (inside(cwd, file)) return path.relative(cwd, file);
  return file; // outside the home folder, so there is no user name in it to hide
}

function makePainter(stream) {
  const on = stream.isTTY && !process.env.NO_COLOR;
  const wrap = (code) => (text) => (on ? `\x1b[${code}m${text}\x1b[0m` : text);
  return { dim: wrap('2'), bold: wrap('1'), fire: wrap('38;5;208'), red: wrap('38;5;203'), green: wrap('38;5;114'), yellow: wrap('38;5;221') };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Wraps plain text to the terminal width so typed lines do not break mid-word.
function wrapText(text, width, indent) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && line.length + 1 + word.length > width) {
      out.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out.join('\n' + indent);
}

async function typeOut(stream, text, { fast, paint = (t) => t, delay = 9 }) {
  if (fast) {
    stream.write(paint(text) + '\n');
    return;
  }
  for (const ch of text) {
    stream.write(paint(ch));
    await sleep(/[.!?]/.test(ch) ? delay * 12 : delay);
  }
  stream.write('\n');
  await sleep(220);
}

function printExplain(out, c, plugin, report) {
  out.write(`\n${c.bold('What I look at')} ${c.dim(`(${plugin.name}${plugin.experimental ? ', early support' : ''})`)}\n\n`);
  for (const item of report) {
    const result = item.skipped
      ? c.yellow(`skipped: ${item.skipped}`)
      : c.green(Object.entries(item.found).map(([k, v]) => `${k} = ${v}`).join(', '));
    out.write(`  ${c.fire('•')} ${item.looksAt}\n      ${result}\n`);
  }
  out.write(`
${c.bold('What I never do')}

  ${c.fire('•')} Open or read the contents of any file
  ${c.fire('•')} Look at browser history, bookmarks, messages, mail or photos
  ${c.fire('•')} Keep, print or put on the card any file name, folder path or user name
  ${c.fire('•')} Use the internet, send statistics, or call any online service
  ${c.fire('•')} Ask for your password or administrator rights
  ${c.fire('•')} Change, move or delete anything

If macOS asks whether your terminal may access Desktop, Downloads or Documents,
that is this tool counting the items there. Say no and I simply skip that folder.
\n`);
}

async function main(argv, io = {}) {
  const out = io.stdout || process.stdout;
  const opts = parseArgs(argv);
  const c = makePainter(out);

  if (opts.help) return void out.write(HELP);
  if (opts.version) return void out.write(pkg.version + '\n');

  const ctx = io.context || makeContext();
  const plugin = pluginFor(ctx.platform);
  const ready = plugin && (ctx.platform === 'darwin' || opts.experimental);
  if (!ready && !opts.demo) {
    throw new FriendlyError(
      'roastmymac is macOS only for now. Windows and Linux are on the way.\n' +
        'You can still see what it does with made-up numbers: npx roastmymac --demo' +
        (plugin ? '\nFeeling brave? Early, untested support: npx roastmymac --experimental' : '')
    );
  }

  // Checked before looking at anything, so a bad file name stops the run early.
  const cardTarget = opts.card && !opts.explain ? resolveCardPath(opts.out, { overwrite: opts.overwrite }) : null;

  const fast = opts.fast || opts.json || !out.isTTY;
  let stats;
  let report = [];
  if (opts.demo) {
    stats = require('./demo');
  } else {
    if (!opts.json && !opts.explain) out.write(c.dim('\nTaking a look around (counts and sizes only, nothing leaves this computer)...\n'));
    ({ stats, report } = collect(ctx, plugin));
  }

  if (opts.explain) {
    if (opts.demo) out.write('\nDemo mode uses made-up numbers and looks at nothing on this computer.\n');
    else printExplain(out, c, plugin, report);
    return;
  }

  const roast = buildRoast(stats, { tone: opts.tone, seed: opts.seed, maxLines: opts.all ? 13 : undefined, platform: opts.demo ? 'darwin' : ctx.platform });

  let cardPath = null;
  let cardNote = null;
  let cardFailed = false;
  if (opts.card) {
    const svg = buildCardSvg(roast);
    try {
      const png = renderPng(svg);
      if (png) {
        fs.writeFileSync(cardTarget, png);
        cardPath = cardTarget;
      } else {
        cardPath = cardTarget.replace(/\.png$/i, '') + '.svg';
        fs.writeFileSync(cardPath, svg);
        cardNote = 'The picture maker could not load, so I saved the card as an SVG file instead. Open it in a browser to see it.';
      }
    } catch (err) {
      cardPath = null;
      cardFailed = true;
      const shown = displayPath(cardTarget, [ctx.home, os.homedir()]);
      cardNote =
        err && ['EACCES', 'EPERM', 'ENOENT', 'EROFS', 'EISDIR', 'ENOTDIR'].includes(err.code)
          ? `I could not save the card to ${shown}. Check that the folder exists and that you can save files there, or try: npx roastmymac --out ~/Desktop/roast.png`
          : 'I could not draw the card this time, but the roast above still stands.';
    }
  }

  if (opts.json) {
    out.write(JSON.stringify({ stats, roast, card: cardPath ? displayPath(cardPath, [ctx.home, os.homedir()]) : null }, null, 2) + '\n');
    return { roast, cardPath, cardFailed };
  }

  const width = Math.min(Math.max((out.columns || 80) - 6, 40), 88);
  out.write(`\n${c.fire(c.bold('🔥 roastmymac'))}${opts.demo ? c.dim('  (demo numbers)') : ''}\n\n`);
  await typeOut(out, wrapText(roast.intro, width + 2, '  ').replace(/^/, '  '), { fast, paint: c.bold });
  out.write('\n');
  for (const line of roast.lines) {
    const bullet = line.severity >= 3 ? c.red('▸') : line.severity > 0 ? c.fire('▸') : c.green('▸');
    out.write(`  ${bullet} `);
    await typeOut(out, wrapText(line.text, width, '    '), { fast });
    if (opts.helpMe && line.tip && line.severity > 0) {
      out.write(c.green(`    ↳ Fix: ${wrapText(line.tip, width - 7, '           ')}\n`));
    }
  }
  out.write('\n');
  await typeOut(out, '  ' + wrapText(roast.verdict, width + 2, '  '), { fast, paint: (t) => c.bold(c.fire(t)) });
  await typeOut(out, '  ' + wrapText(roast.outro, width + 2, '  '), { fast, paint: c.dim });
  out.write('\n');
  if (cardPath) out.write(`  ${c.bold('Your card is saved:')} ${displayPath(cardPath, [ctx.home, os.homedir()])}\n`);
  if (cardNote) out.write(`  ${c.yellow(cardNote)}\n`);
  const hints = [];
  if (!opts.helpMe) hints.push('--help-me for real fixes');
  hints.push('--explain to see what I looked at');
  out.write(c.dim(`  Try: ${hints.join(', ')}\n\n`));
  return { roast, cardPath, cardFailed };
}

async function run(argv) {
  // If the reader goes away (for example "npx roastmymac | head"), stop quietly.
  process.stdout.on('error', (err) => {
    if (err && err.code === 'EPIPE') process.exit(0);
    throw err;
  });
  try {
    const result = await main(argv);
    if (result && result.cardFailed) process.exitCode = 1;
  } catch (err) {
    if (err instanceof FriendlyError) {
      process.stderr.write(`\n${err.message}\n\n`);
    } else {
      process.stderr.write(
        `\nSomething went wrong and it is not your fault.\nDetails: ${err && err.message ? err.message : err}\nYou can try again with: npx roastmymac --demo\n\n`
      );
    }
    process.exitCode = 1;
  }
}

module.exports = { main, run, parseArgs, resolveCardPath, displayPath, FriendlyError };
