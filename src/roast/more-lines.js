'use strict';
// Extra roast lines, merged into the bank in templates.js. Same rules: tease the habit, never the
// person, and use numbers only. Add yours to the right finding and heat level.

module.exports = {
  desktop: {
    clean: [
      "Your Desktop is almost bare. The wallpaper gets to do its job. Good for it.",
      "Next to nothing on the Desktop. I looked for something to tease and came back empty-handed.",
    ],
    mild: [
      "{n} items on the Desktop. It is not messy yet. It is 'pre-messy'.",
      "{n} things on your Desktop. Still countable on a slow afternoon.",
      "The Desktop has {n} items. A light dusting of files. Charming, for now.",
    ],
    medium: [
      "{n} items on the Desktop. Every one of them was put there 'just for a second'.",
      "Your Desktop: {n} items. It is the kitchen drawer of this computer.",
      "{n} things on the Desktop. If icons paid rent, you would be doing very well.",
    ],
    spicy: [
      "{n} items on your Desktop. Finding one is less a search and more an excavation.",
      "The Desktop has {n} things on it. New files now have to queue for a parking space.",
      "{n} Desktop items. I have seen tidier floors after a confetti cannon.",
    ],
    savage: [
      "{n} items on the Desktop. The wallpaper has filed a missing-person report on itself.",
      "{n} things on the Desktop. This is not a workspace, it is the lost property office.",
      "Your Desktop has {n} items. Even 'Sort By' looked at it and asked for a day off.",
    ],
  },
  downloads: {
    clean: [
      "Downloads is nearly empty. Things arrive, get used and leave. A healthy relationship.",
      "So little in Downloads that there is nothing in here to tease.",
    ],
    mild: [
      "{n} things in Downloads. A modest collection. Collections have a way of growing.",
      "Downloads has {n} items. Tidy enough that I only sighed once.",
      "{n} downloads. The folder is not full, it is just getting comfortable.",
    ],
    medium: [
      "{n} items in Downloads. I am guessing a good share are the same file with a (1) on the end.",
      "Downloads: {n} items. Every 'I will sort this at the weekend' is still in there.",
      "{n} files in Downloads. It is a guest room that the guests never left.",
    ],
    spicy: [
      "{n} items in Downloads. Odds are there are installers in there for apps that no longer exist.",
      "Your Downloads folder has {n} items. It is the junk drawer, the attic and the garage in one.",
      "{n} downloads. You have saved the internet a little at a time and kept all of it.",
    ],
    savage: [
      "{n} items in Downloads. That is not a folder, it is a sediment layer.",
      "{n} files in Downloads. I have not looked, but I would bet there is a boarding pass in there for a flight that landed years ago.",
      "Downloads holds {n} items. 'Save' has been clicked that many times. 'Delete' has had a much quieter life.",
    ],
  },
  oldDownload: {
    clean: [
      "The oldest thing in Downloads is {age} old. Nothing in there has had time to gather dust.",
      "Nothing stale in Downloads. The oldest item has only been there {age}.",
    ],
    mild: [
      "Your oldest download has been here {age}. It has started to feel at home.",
      "{age} since the oldest file in Downloads was touched. It is fine. It is patient.",
      "There is a download from {age} ago still waiting. A small one. Barely worth mentioning. And yet.",
    ],
    medium: [
      "The oldest thing in Downloads is {age} old. It was urgent once.",
      "{age} in the Downloads folder. That file has been 'temporary' for a very long time.",
      "A download has been sitting here for {age}. You have walked past it every single day.",
    ],
    spicy: [
      "Your oldest download is {age} old. I would bet it remembers an older operating system than this one.",
      "{age}. The oldest file in Downloads has been through more software updates than you have installed.",
      "Something in Downloads has been untouched for {age}. It is not clutter any more, it is a time capsule.",
    ],
    savage: [
      "The oldest download is {age} old. It has seniority over most of the apps on this machine.",
      "{age} of sitting in Downloads. That file is not waiting for you any more. It has moved on. You should too.",
      "A file from {age} ago is still in Downloads. Carbon dating was not needed, but it was considered.",
    ],
  },
  screenshots: {
    clean: [
      "Next to no screenshots. You see something, deal with it and move on. Remarkable.",
      "So few screenshots that the shortcut must be feeling neglected.",
    ],
    mild: [
      "{n} screenshots. A light habit. Easy to stop. You will not stop.",
      "{n} screenshots about the place. Each one is a note you were too busy to write.",
      "I count {n} screenshots. Most of them, I suspect, are of things you could have just bookmarked.",
    ],
    medium: [
      "{n} screenshots. My guess, without looking: a third receipts, a third memes, a third mysteries.",
      "{n} screenshots. You have a photographic memory, in the sense that it is all photographs.",
      "{n} screenshots lying around. I doubt one of them has ever been opened a second time.",
    ],
    spicy: [
      "{n} screenshots. The screenshot sound is basically the soundtrack of this {device}.",
      "{n} screenshots. You have built a second internet out of pictures of the first one.",
      "You have {n} screenshots. They all have the same name and a slightly different time, which helps nobody.",
    ],
    savage: [
      "{n} screenshots. If each one were printed you could wallpaper a small flat.",
      "{n} screenshots. You are one keyboard shortcut away from archiving everything you have ever seen.",
      "{n} screenshots, and the one you need is always the one you have to take again.",
    ],
  },
  disk: {
    clean: [
      "{free}% of the disk is free. I can stretch out in here.",
      "Plenty of room on the disk: {free}% free. No notes.",
    ],
    mild: [
      "{free}% of the disk is free. No alarm bells. A small, polite cough.",
      "The disk is {used}% full. Plenty of room, as long as nobody does anything ambitious.",
      "{free}% free. You are fine. This is me noting it for the record.",
    ],
    medium: [
      "{free}% of the disk left. I have started choosing my temporary files carefully.",
      "The disk is {used}% full. It is a wardrobe where the door needs a shoulder to close.",
      "{used}% used. The free space is now a thin strip, like the last bit of a toothpaste tube.",
    ],
    spicy: [
      "Only {free}% of the disk is free. I am doing my thinking in a broom cupboard.",
      "{used}% full. Every new file has to be let in one at a time, like a nightclub at capacity.",
      "{free}% free space. The 'Your disk is almost full' message and I are on first-name terms.",
    ],
    savage: [
      "{free}% left on the disk. That is not free space, that is a rounding error.",
      "The disk is {used}% full. The remaining space could not hold a decent holiday video.",
      "{free}% free. I am running an entire operating system in the gap behind the sofa.",
    ],
  },
  apps: {
    clean: [
      "The apps you have are apps you use. A short shelf, well thumbed.",
      "Hardly an unused app in sight. You install with intent.",
    ],
    mild: [
      "{n} apps have not been opened in six months. They are not angry. Just quiet.",
      "{n} apps unused for half a year. A small shelf of good intentions.",
      "Of {total} apps, {n} have not been opened lately. They keep updating anyway, bless them.",
    ],
    medium: [
      "{n} apps untouched for six months. Each one was 'the app that finally gets me organised'.",
      "{n} unused apps. Your Applications folder has a 'someday' section and it is growing.",
      "{n} of {total} apps have not been opened in half a year. They are basically houseplants.",
    ],
    spicy: [
      "{n} apps unopened for six months. That is a museum of free trials.",
      "{n} unused apps. You try software the way people try on hats: briefly, then back on the shelf.",
      "{total} apps, and {n} of them have not seen the light of a screen in half a year.",
    ],
    savage: [
      "{n} apps you never open. Some probably only ever wake up to announce an update.",
      "{n} unused apps out of {total}. The Applications folder is a car park where nobody comes back for the car.",
      "{n} apps gathering dust. Installing things is clearly the hobby. Using them is optional.",
    ],
  },
  uptime: {
    clean: [
      "A recent restart. I feel like I have had a full night's sleep.",
      "Restarted very recently. Fresh memory, clear head, no complaints.",
    ],
    mild: [
      "{days} days since a restart. I am only mentioning it. No pressure. Some pressure.",
      "{days} days awake. I have had worse. I have also had better.",
      "Last restart: {days} days ago. I am starting to hum a little.",
    ],
    medium: [
      "{days} days without a restart. I have programs open that have forgotten why they are open.",
      "{days} days of uptime. 'Sleep' is not rest. It is lying down with my eyes open.",
      "I have been running for {days} days. Things that should have been cleared out are now load-bearing.",
    ],
    spicy: [
      "{days} days since a restart. I am not running any more, I am sleepwalking.",
      "{days} days awake. There is a small memory leak in me that has become a lifestyle.",
      "{days} days of uptime. 'Restart to update' and I have stopped making eye contact.",
    ],
    savage: [
      "{days} days without a restart. I am held together by habit and one very old background process.",
      "{days} days awake. I would not be surprised if something from the first day is still open, wondering what happened.",
      "{days} days of uptime. A restart takes two minutes. This roast takes about as long.",
    ],
  },
  battery: {
    clean: [
      "{health}% battery health. Thank you for not running me into the ground.",
      "{cycles} cycle{s} in and the battery is at {health}%. We are ageing gracefully.",
    ],
    mild: [
      "{cycles} cycle{s} and {health}% health. A few laughter lines. Nothing dramatic.",
      "Battery health {health}%. Still good. I just get tired a little earlier now.",
      "{cycles} battery cycle{s}. Every one of them was a full day out.",
    ],
    medium: [
      "{health}% battery health. I would round that up, to be kind, but the number is the number.",
      "{cycles} cycle{s}. The charger and I have seen a great deal of each other.",
      "Battery at {health}% health after {cycles} cycle{s}. 'All-day battery' is now 'most-of-the-morning battery'.",
    ],
    spicy: [
      "{health}% battery health. I choose seats in cafes by where the sockets are.",
      "{cycles} cycle{s}. The low-battery warning and I are getting to know each other.",
      "{cycles} charge cycle{s} and {health}% health. My idea of a long day keeps getting shorter.",
    ],
    savage: [
      "{health}% health after {cycles} cycle{s}. This battery does not hold a charge, it briefly borrows one.",
      "{cycles} cycle{s}. I am a laptop on a lead.",
      "Battery health {health}%. Unplugging me is now a timed event.",
    ],
  },
  tabs: {
    clean: [
      "A tidy handful of tabs. You open, you read, you close. Textbook.",
      "So few tabs I can read every title. A rare treat.",
    ],
    mild: [
      "About {n} tabs open. Each one is a thought you put down and did not pick back up.",
      "Roughly {n} tabs. Tidy enough. You can still see where one ends and the next begins.",
      "Around {n} tabs open. A reading list, but louder.",
    ],
    medium: [
      "About {n} tabs. I would bet at least four are the same page, opened on different days.",
      "Roughly {n} tabs open. Odds are one is a search for something you already found, three tabs to the left.",
      "Around {n} tabs. Closing one feels like throwing away a to-do list, so here we are.",
    ],
    spicy: [
      "About {n} tabs open. The oldest one probably has a login that expired long ago.",
      "Roughly {n} tabs. I would bet there is a recipe in there for a dinner that has since been eaten.",
      "Around {n} tabs open. You use the browser as a memory, and it is a very expensive memory.",
    ],
    savage: [
      "About {n} tabs. If the browser crashed right now, most of them would never be missed.",
      "Roughly {n} tabs open. Each one costs me memory to preserve a page that may never be looked at again.",
      "Around {n} tabs. That is not multitasking. That is a queue.",
    ],
  },
  loginItems: {
    clean: [
      "Hardly any background helpers. It is peaceful back here.",
      "Next to nothing runs behind the scenes. I get to start the day in silence.",
    ],
    mild: [
      "{n} background helpers have signed themselves up. Quiet ones, so far.",
      "{n} little helpers run in the background for you. Nobody remembers inviting them.",
      "{n} background helpers. Each came with an app and decided to stay on duty.",
    ],
    medium: [
      "{n} background helpers. My guess is most of them exist to check for updates to apps you rarely open.",
      "{n} helpers running behind the scenes. It is busier back there than it looks.",
      "{n} background helpers. Installing an app here is like adopting a pet that brings a friend.",
    ],
    spicy: [
      "{n} background helpers. There is a small office of them back here and none of them report to you.",
      "{n} helpers start with me. I have not had a quiet moment to myself in a long time.",
      "{n} background helpers. Installers leave these behind like party favours.",
    ],
    savage: [
      "{n} background helpers. I spend the first minute of every day taking attendance.",
      "{n} helpers, probably all checking for updates, all the time, for apps you forgot you had.",
      "{n} background helpers. At this point the apps are using this {device} more than you are.",
    ],
  },
  trash: {
    clean: [
      "The Trash is close to empty. When you let go, you let go.",
      "Almost nothing in the Trash. Deleted means deleted around here.",
    ],
    mild: [
      "{size} in the Trash. A small pile by the door. It can wait. It has been waiting.",
      "The Trash has {size} in it. Thrown away in spirit only.",
      "{size} in the Trash. You said goodbye and then kept it in the hallway.",
    ],
    medium: [
      "{size} in the Trash. That space is yours. You could have it back in one click.",
      "The Trash holds {size}. It is less a bin and more a 'maybe' pile.",
      "{size} of things you decided you did not want, kept carefully, just in case.",
    ],
    spicy: [
      "{size} in the Trash. You are storing rubbish at the same price per gigabyte as your photos.",
      "The Trash has {size} in it. It is the fullest folder you never open.",
      "{size} in the Trash. Emptying it would be the most productive click of your week.",
    ],
    savage: [
      "{size} in the Trash. This bin is long overdue a visit from the lorry.",
      "{size} of deleted files, still here. You are running a rubbish archive.",
      "The Trash is holding {size}. Whole {devices} have shipped with less storage than that.",
    ],
  },
  duplicateNames: {
    clean: [
      "No pile of copies and finals. One file, one name. Elegant.",
      "Your file names are calm. Nothing is 'final' twice.",
    ],
    mild: [
      "{n} files with a 'copy' or a '(1)' on the end. Spares. You like having spares.",
      "{n} near-duplicate file names. A couple of 'just in case' copies never hurt. Much.",
      "{n} files named like 'copy 2'. The original is fine. You could trust it.",
    ],
    medium: [
      "{n} files with 'final', 'copy' or '(2)' in the name. Which one is current is anyone's guess.",
      "{n} near-identical names. You save a new copy the way other people press Cmd+S.",
      "{n} 'final' and 'copy' files. The word 'final' is doing a lot of work and getting nowhere.",
    ],
    spicy: [
      "{n} files named like 'final_v2_FINAL'. Each 'final' was true for about a day.",
      "{n} near-duplicates. Opening the right one is a game of chance with a deadline attached.",
      "{n} copies and finals. This is version control by adding words to the end.",
    ],
    savage: [
      "{n} files named like 'final_FINAL_use_this'. My guess: which one to use is not obvious to anyone.",
      "{n} near-identical files. The names keep getting longer. I can only guess whether the contents keep up.",
      "{n} finals. In this folder 'final' just means 'the one before the next one'.",
    ],
  },
  updates: {
    clean: [
      "Nothing waiting to be installed. I am as current as I can be. Thank you.",
      "Zero pending updates. The reminder popup has nothing to say to you.",
    ],
    mild: [
      "{n} update{s} waiting. No rush. Well, a little rush.",
      "{n} pending update{s}. I will ask again tomorrow. And the day after.",
      "{n} update{s} ready to go. All I need is ten minutes and a yes.",
    ],
    medium: [
      "{n} update{s} waiting. The reminder and you have a standing appointment that you keep cancelling.",
      "{n} pending update{s}. I have the download ready. I have had it ready for a while.",
      "{n} update{s} queued up. 'Tonight' has come and gone several times.",
    ],
    spicy: [
      "{n} update{s} waiting. The reminder popup has seen more of you than most of your apps.",
      "{n} pending update{s}. I am patching things in my imagination.",
      "{n} update{s} ignored. Those release notes are getting long.",
    ],
    savage: [
      "{n} update{s} waiting. 'Not now' has turned out to mean 'not ever'.",
      "{n} pending update{s}. Each one fixes something that is, for now, staying broken.",
      "{n} update{s}. If 'Later' has been the answer every time, it deserves its own shortcut.",
    ],
  },
};
