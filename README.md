# 🔥 roastmymac

**I let my laptop roast me.** One command takes a read-only look at your Mac, roasts your habits in the terminal, and saves a card you can share.

```bash
npx github:prawalpokharel/roastmymac
```

![roastmymac typing out a roast in the terminal, then showing the share card](https://raw.githubusercontent.com/prawalpokharel/roastmymac/HEAD/docs/demo.gif)

macOS only for now. No account, and nothing to set up beyond Node.js. The command above fetches the tool from this GitHub repository (that one download is the only time the internet is involved). The roast itself works offline, sends nothing anywhere, and only looks at counts and sizes.

Once the package is published to npm, the shorter `npx roastmymac` will do the same thing. The demo above and the examples below use that short form.

```text
🔥 roastmymac

  It is your laptop. I have seen things. Let us go through them together.

  ▸ 2,318 items in your Downloads folder. That is a museum of things you needed
    for one afternoon.
  ▸ I have not restarted in 63 days. Sailors on long voyages get more shore
    leave than this.
  ▸ 486 screenshots! Cmd+Shift+4 should send you a loyalty card.

  The numbers are in. Chaos score 87/100. Title earned: Digital Hoarder, Level 9.

  Your card is saved: roastmymac-card.png
```

## Never used a terminal before?

1. Install Node.js from [nodejs.org](https://nodejs.org) (pick the big green button).
2. Open the **Terminal** app (press Cmd+Space, type "Terminal", press Return).
3. Type `npx github:prawalpokharel/roastmymac` and press Return. If it asks "Ok to proceed?", press Return again.

The card is saved as `roastmymac-card.png` in the folder your terminal is in (usually your home folder). It is 1080 x 1350, the right size for an Instagram post.

## Options

Options go at the end of the command, for example `npx github:prawalpokharel/roastmymac --savage`.

| Add this after the command | What it does |
| --- | --- |
| nothing | The standard roast and a card |
| `--gentle` | Goes easy on you |
| `--savage` | Does not hold back |
| `--help-me` | Adds a real, one-line fix under every roast line |
| `--explain` | Shows exactly what gets looked at and what was found, then stops |
| `--demo` | Uses made-up numbers, so you can record a video without showing your own Mac |
| `--all` | Roasts every finding (the default is the top six) |
| `--out ~/Desktop/roast.png` | Chooses where the card is saved (a `.png` name or a folder). A picture that is already there is kept unless you add `--overwrite` |
| `--no-card` | Terminal roast only |
| `--fast` | Prints at once, without the typing effect |
| `--seed friday` | The same seed gives the same roast every time |
| `--json` | Prints the numbers and the roast as JSON |
| `--experimental` | Tries the early, untested Linux and Windows support |
| `--version` | Shows the version number |
| `--help` | Shows this list in the terminal |

Every run picks its lines at random. There are six or more variants for every finding at every roast level, and four for every compliment, so a second run on the same Mac reads differently.

## Privacy: what it looks at

Add `--explain` to the command to see this list with your own numbers.

It looks at **counts and sizes only**:

- how many items are on the Desktop and in Downloads, and the date of the oldest download
- how many files are named like screenshots, in any language macOS names them in
- how many file names at the top of Desktop, Downloads and Documents look like `final_v2_FINAL`, `budget copy 2` or `photo (3)` (the names are matched and thrown away)
- how full the disk is
- how many apps are installed and how many have not been opened in six months
- how long since the last restart
- battery cycle count and health (skipped if macOS does not report both)
- an estimate of open tabs in Chrome-family browsers (Chrome, Edge, Brave, Arc), from counting their tab helper processes. Safari and Firefox cannot be estimated this way, so they are left out
- how many background helpers apps have added for your account (entries in `~/Library/LaunchAgents` only, nothing system-wide)
- the size of the Trash, when macOS allows it
- how many software updates macOS already knows are waiting

It **never**:

- opens or reads the contents of any file
- looks at browser history, bookmarks, messages, mail or photos
- keeps, prints or puts on the card any file name, folder path or user name
- uses the internet (there is no network code in it, and a test checks that)
- asks for your password or administrator rights
- changes, moves or deletes anything

macOS may ask whether your terminal can access the Desktop, Downloads or Documents folder. That is this tool counting the items there. If you say no, that folder is skipped and the roast carries on. The Trash is usually skipped for the same reason.

To get these numbers it runs four programs that come with macOS, each by its full path: `/usr/bin/defaults`, `/usr/bin/mdfind`, `/usr/sbin/ioreg` and `/bin/ps`. Nothing else is ever started.

Two honest notes. The tab count is an estimate and only covers Chrome-family browsers, because reading real tabs would need extra permissions. "Background helpers" counts the entries in the LaunchAgents folder of your own Library, which is close to, but not the same as, the Login Items list in System Settings. System-wide items are not counted, because you did not choose them.

The card location is printed with `~` in place of your home folder, so a screen recording does not show your user name.

## The roast

Nothing is generated when you run it and no online service is involved. Every line comes from a fixed template bank in [src/roast/templates.js](src/roast/templates.js): more than 360 lines across 13 findings and 5 heat levels (in that file and [src/roast/more-lines.js](src/roast/more-lines.js)), plus fix tips for each finding. The jokes are about habits such as hoarding downloads and avoiding restarts. Nothing is about who you are.

## Windows and Linux

Collectors are plugins. Each operating system has one file in [src/collectors](src/collectors) that lists its collectors, and a collector is a small object:

```js
const trash = {
  id: 'trash',
  looksAt: 'The total size of the Trash (sizes only)',   // shown by --explain
  collect(ctx) {
    return { trashBytes: 123456 };                        // numbers only
  },
};
```

macOS is complete. On Linux and Windows the command stops with a friendly "macOS only for now" message. Starter plugins with the portable collectors (Desktop, Downloads, screenshots, file names, disk, uptime) exist and run with `--experimental`, but they have not been tested on real machines, and the rest are waiting for someone to add them. `--demo` works everywhere. Pull requests are welcome, and so are new roast lines.

## Development

```bash
git clone https://github.com/prawalpokharel/roastmymac.git && cd roastmymac && npm install && npm test
```

The tests build a fake home folder in a temporary directory, run the collectors against it, and check the roast engine with fixed seeds. They also check that the card is 1080 x 1350 and that no file name, path or user name reaches the output.

The demo GIF is made by `node scripts/make-demo.js <frames-folder>`, which runs the command against the same fake home folder with a fixed seed and prints the ffmpeg line to join the frames.

## Licence

MIT. See [LICENSE](LICENSE).
