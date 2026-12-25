'use strict';
// The whole roast comes from this file: a fixed bank of lines and a dice roll. No network.
//
// Placeholders: {n} is the main number of the finding, {s} adds an "s" when {n} is not 1,
// and each finding lists any extra placeholders it supports.
// Rules for new lines: tease the habit, never the person. No names, no paths, numbers only.
//
// Each finding has five shelves of lines:
//   clean   nothing to roast, so a backhanded compliment
//   mild / medium / spicy   rising severity
//   savage  only used with --savage on the worst offenders

const findings = [
  {
    id: 'desktop',
    title: 'Desktop Archaeologist',
    chip: '{n} things on the Desktop',
    clean: [
      "Your Desktop is nearly empty. Either you are organised or you hide the mess one folder deeper. I respect both.",
      "A clean Desktop. Who are you trying to impress? It is working, by the way.",
    ],
    mild: [
      "{n} things on your Desktop. Not a crime scene yet, but I have seen how these stories go.",
      "{n} items on the Desktop. You call it 'within reach'. I call it 'the waiting room'.",
      "Your Desktop has {n} items on it. That wallpaper you picked is now mostly a rumour.",
    ],
    medium: [
      "{n} items on your Desktop. Somewhere under there is a wallpaper that has not seen daylight in months.",
      "Your Desktop has {n} things on it. That is a storage unit with a nice view.",
      "{n} icons on the Desktop. You find things by remembering roughly where you dropped them, like a squirrel.",
    ],
    spicy: [
      "{n} items on your Desktop. I have to render every one of those. Every. Single. Time.",
      "Your Desktop holds {n} items. Archaeologists date civilisations by layers like these.",
      "{n} things on the Desktop. The icons are now stacked on top of each other. They are forming a union.",
    ],
    savage: [
      "{n} items on your Desktop. If your real desk looked like this, someone would stage an intervention with bin bags.",
      "{n} things on the Desktop. You do not have a filing system, you have a landfill with a search bar.",
      "Your Desktop: {n} items. I would say 'clean it up' but at this point it is a protected habitat.",
    ],
    tips: [
      "Right-click the Desktop and pick 'Use Stacks'. It groups everything by type in one click.",
      "Make one folder called 'Desktop sort later', drag everything in, and enjoy your wallpaper again.",
    ],
  },
  {
    id: 'downloads',
    title: 'Digital Hoarder',
    chip: '{n} files in Downloads',
    clean: [
      "Your Downloads folder is tidy. You download a thing, use the thing, remove the thing. Unsettling discipline.",
      "Barely anything in Downloads. Do you actually clear it out, or is this a brand new Mac? Be honest.",
    ],
    mild: [
      "{n} items in Downloads. A little pile. Piles grow. I am just saying.",
      "Your Downloads folder has {n} things in it. You are one busy week away from a problem.",
      "{n} downloads sitting around. I would guess most did their job in the first five minutes and never left.",
    ],
    medium: [
      "{n} items in Downloads. That folder is supposed to be a hallway, and you have moved in furniture.",
      "Your Downloads folder holds {n} things. I would bet the same PDF is in there more than once.",
      "{n} files in Downloads. 'I might need that installer again' is the lie that built this pile.",
    ],
    spicy: [
      "{n} items in your Downloads folder. That is a museum of things you needed for one afternoon.",
      "Downloads: {n} items. Scrolling to the bottom of that folder should count as cardio.",
      "{n} files in Downloads. You treat 'Save' like a pet adoption: once it is in, it stays for life.",
    ],
    savage: [
      "{n} items in Downloads. My guess is things arrive here far more often than they leave. I have {n} receipts.",
      "{n} files in Downloads. Dragons sit on less hoard than this, and at least their pile is gold.",
      "Your Downloads folder has {n} items. I did not open a single one, and I would still bet most were needed exactly once.",
    ],
    tips: [
      "Open Downloads, sort by 'Date Added', and look through what is older than a month. Move what you still need, then bin the rest.",
      "In Safari or Chrome settings you can make downloads ask where to save each time, which stops the pile-up.",
    ],
  },
  {
    id: 'oldDownload',
    title: 'Keeper of Ancient Downloads',
    chip: 'Oldest download: {age}',
    // extra placeholders: {age} like "3 years", {days}
    clean: [
      "Your oldest download is only {age} old. Fresh. You actually clean up after yourself.",
      "Nothing in Downloads is older than {age}. Somebody has a system. I am a little proud.",
    ],
    mild: [
      "The oldest thing in your Downloads has been sitting there for {age}. It thinks it lives here now.",
      "Something in Downloads has not been touched in {age}. It is not going to open itself.",
      "Your oldest download is {age} old. You said 'I will deal with it later'. It is later.",
    ],
    medium: [
      "There is a file in Downloads you have not touched in {age}. It has seen seasons change.",
      "Your oldest download has been waiting {age} for you to come back. Loyal. Tragic.",
      "{age}. That is how long your oldest download has sat there. Milk would have left on its own by now.",
    ],
    spicy: [
      "The oldest file in your Downloads has been untouched for {age}. It has outlasted phones, haircuts and at least one hobby.",
      "A download from {age} ago is still here. At this point it is not a file, it is a tenant with rights.",
      "{age} since you last touched your oldest download. I have been carrying it this whole time like a pebble in a shoe.",
    ],
    savage: [
      "Your oldest download is {age} old. Wine gets better with that kind of time. This did not.",
      "{age}. Your oldest download is old enough to be a historical document. Donate it to a museum or delete it.",
      "A file has sat in Downloads for {age}. You do not own that file any more. It owns a piece of you.",
    ],
    tips: [
      "Sort Downloads by date and start from the bottom. Anything you have not opened in a year is a good candidate for the bin after a quick look.",
      "Old installers ending in .dmg or .pkg are usually safe to delete once the app is installed.",
    ],
  },
  {
    id: 'screenshots',
    title: 'Screenshot Goblin',
    chip: '{n} screenshots',
    clean: [
      "Hardly any screenshots lying around. You look at things and then simply remember them? Show-off.",
      "Almost no stray screenshots. You take one, use it, delete it. Model behaviour.",
    ],
    mild: [
      "{n} screenshots lying around. Each one felt important for about eleven seconds.",
      "You have {n} loose screenshots. I would bet half are the same thing, taken twice to be sure.",
      "{n} screenshots. You do not take notes. You take pictures of notes.",
    ],
    medium: [
      "{n} screenshots. You capture everything like a detective building a case nobody asked for.",
      "I found {n} screenshots. Your screenshot shortcut has more mileage than your delete key.",
      "{n} screenshots. Somewhere in there is the one you actually need, and you will retake it instead of finding it.",
    ],
    spicy: [
      "{n} screenshots. You are not saving memories, you are running surveillance on your own screen.",
      "{n} screenshots! Cmd+Shift+4 should send you a loyalty card.",
      "You have {n} screenshots. I have not looked, but my money is on error boxes and things to 'deal with later'.",
    ],
    savage: [
      "{n} screenshots. My screen has been photographed more often than most tourist landmarks.",
      "{n} screenshots. I am basically a flip-book at this point. Flick through fast enough and it plays your whole year.",
      "{n} screenshots. Finding the right one is a needle hunt in a haystack made of needles.",
    ],
    tips: [
      "Press Cmd+Shift+5, open Options, and save screenshots to a dedicated folder instead of the Desktop.",
      "In Finder, search for 'Screenshot', keep the few you still need, and delete the rest. Hold Ctrl while screenshotting to copy without saving a file.",
    ],
  },
  {
    id: 'disk',
    title: 'Storage Daredevil',
    chip: '{free}% disk space left',
    // extra placeholders: {free} percent free, {used} percent used
    clean: [
      "{free}% of your disk is free. Roomy. You could host a party in here.",
      "Loads of free space: {free}%. Restraint. Rare.",
    ],
    mild: [
      "Your disk is {used}% full. Fine for now, but I have started eyeing the exits.",
      "{free}% free space left. Comfortable today. Ask me again after your next phone backup.",
      "{used}% of the disk is used. We are past the halfway mark and nobody said a word.",
    ],
    medium: [
      "Only {free}% of your disk is free. I am starting to breathe through a straw here.",
      "{used}% full. You pack a disk the way some people pack a suitcase: sit on it and hope.",
      "Your disk has {free}% left. The 'storage almost full' popup is warming up backstage.",
    ],
    spicy: [
      "{free}% disk space left. I am holding my breath every time you press Save.",
      "Your disk is {used}% full. I do not have storage any more, I have a hostage situation.",
      "{free}% free. One software update and I will have to choose between your photos and my ability to start up.",
    ],
    savage: [
      "{free}% of the disk left. You are playing storage limbo and the bar is on the floor.",
      "Disk {used}% full. I am one more download away from writing my will, and there is no room to save it.",
      "{free}% free space. You run this disk the way people drive with the fuel light on, for sport.",
    ],
    tips: [
      "Open System Settings, then General, then Storage. It lists the biggest space hogs and offers one-click clean-ups.",
      "Check and empty the Trash, and look at old phone backups first. Those two usually free the most space fastest.",
    ],
  },
  {
    id: 'apps',
    title: 'App Collector',
    chip: '{n} apps unused for 6 months',
    // extra placeholders: {total} installed apps
    clean: [
      "You actually use the apps you install. {total} apps, almost none gathering dust. Suspiciously sensible.",
      "Nearly every app you own has been opened recently. No hoarding here.",
    ],
    mild: [
      "{n} of your {total} apps have not been opened in six months. They are still waiting by the door.",
      "You have {n} apps you have not touched since at least half a year ago. They miss you. Slightly.",
      "{n} apps unopened for six months. You installed them with such hope.",
    ],
    medium: [
      "{n} apps have not been opened in six months. That is a gym membership, but for software.",
      "Out of {total} apps, {n} are just decoration. Very expensive wallpaper for your Applications folder.",
      "{n} apps untouched in half a year. Each one was going to change your life, according to past you.",
    ],
    spicy: [
      "{n} of your apps have sat unopened for six months. You do not have an Applications folder, you have a retirement home.",
      "{n} unused apps. They sit on the shelf like cookbooks nobody cooks from.",
      "{total} apps installed, {n} ignored for half a year. You are running a shelter for abandoned software.",
    ],
    savage: [
      "{n} apps you have not opened in six months. Some have probably updated more often than they have been used.",
      "{n} dead apps out of {total}. That is a lot of fresh starts that stopped at the install button.",
      "{n} forgotten apps. Installed, admired once and left to it.",
    ],
    tips: [
      "Open Finder, go to Applications, switch to list view and sort by 'Date Last Opened'. Drag the ones you no longer want to the Trash.",
      "System Settings, General, Storage, Applications shows each app's size and when you last used it.",
    ],
  },
  {
    id: 'uptime',
    title: 'Restart Avoider',
    chip: '{days} days since last restart',
    // extra placeholders: {days}
    clean: [
      "You restarted me recently. I feel refreshed. Thank you for treating me like I matter.",
      "You restarted within the last few days. Somebody actually clicks 'Restart now'. A legend.",
    ],
    mild: [
      "{days} days since your last restart. I could use a nap, is all I am saying.",
      "It has been {days} days since I last restarted. I am fine. Everything is fine. Slightly crunchy, but fine.",
      "{days} days without a restart. Sleep is not the same as a restart, and we both know it.",
    ],
    medium: [
      "I have been awake for {days} days straight. That is not uptime, that is an endurance record nobody asked for.",
      "{days} days since a restart. I am running on fumes and old memory I should have let go of weeks ago.",
      "{days} days of uptime. 'Remind me tomorrow' makes a fine snooze button for responsibility, I hear.",
    ],
    spicy: [
      "{days} days without a restart. I have forgotten what a fresh start feels like. Is it nice? It sounds nice.",
      "I have not restarted in {days} days. Sailors on long voyages get more shore leave than this.",
      "{days} days awake. A good part of my memory is probably things opened in the first week and never closed.",
    ],
    savage: [
      "{days} days since my last restart. Labour laws do not cover {devices}, and you have really leaned into that.",
      "{days} days of uptime. The last time I restarted feels like a different era.",
      "No restart in {days} days. Whatever is open on me has been open for a very long time.",
    ],
    tips: [
      "Apple menu, then Restart. Tick 'Reopen windows when logging back in' and you will not lose a thing.",
      "A weekly restart clears stuck memory and installs waiting updates. Do it before bed and it costs you nothing.",
    ],
  },
  {
    id: 'battery',
    title: 'Battery Tormentor',
    chip: '{cycles} battery cycle{s}, {health}% health',
    // extra placeholders: {cycles}, {health}
    clean: [
      "Battery health {health}% after {cycles} cycle{s}. You have been gentle with me. I noticed.",
      "{cycles} cycle{s} and still at {health}% health. Whatever you are doing with the charger, keep doing it.",
    ],
    mild: [
      "{cycles} battery cycle{s}, {health}% health. I am not as young as I was, but who is.",
      "My battery is at {health}% of what it used to be. We do not need to make it a thing.",
      "{cycles} charge cycle{s}. You have drained me and filled me back up {cycles} time{s} and never once said thanks.",
    ],
    medium: [
      "Battery health: {health}%. I used to last all day. Now I flinch when you walk away from the charger.",
      "{cycles} cycle{s} on this battery. I have been through things, and every one of them is on the meter.",
      "{health}% battery health after {cycles} cycle{s}. That is a lot of trips from full to empty and back.",
    ],
    spicy: [
      "{cycles} battery cycle{s} and {health}% health. I am basically a desktop that remembers being portable.",
      "Battery health is {health}%. The charger is not an accessory any more, it is life support.",
      "{cycles} cycle{s}. My battery has the stamina of a phone at a music festival on day three.",
    ],
    savage: [
      "{cycles} cycle{s}, {health}% health. You have squeezed this battery like the last of the toothpaste.",
      "Battery at {health}% health. Trips away from the charger now get planned in advance.",
      "{cycles} charge cycle{s}. You did not use a battery, you ran an endurance experiment and I was the subject.",
    ],
    tips: [
      "System Settings, Battery, then the (i) next to Battery Health. Turn on Optimised Battery Charging.",
      "If health is under 80%, an official battery replacement makes an old Mac feel new for far less than a new Mac.",
    ],
  },
  {
    id: 'tabs',
    title: 'Tab Collector',
    chip: 'About {n} browser tabs open',
    clean: [
      "Only a handful of browser tabs open. You read a thing and then close it. Terrifying focus.",
      "Hardly any tabs open. You are either very calm or you just restarted the browser. No judgement.",
    ],
    mild: [
      "About {n} browser tabs open. Manageable. You can still read the titles, which will not last.",
      "Roughly {n} tabs open. Each one is a small promise to yourself that you will read it later.",
      "Around {n} tabs. You are not hoarding yet, you are 'researching'.",
    ],
    medium: [
      "Around {n} tabs open. The titles have shrunk to tiny icons and you navigate by colour and faith.",
      "About {n} browser tabs. If one of them starts playing sound, you will have no idea which.",
      "Roughly {n} tabs open. Bookmarks exist. I am just putting that out there.",
    ],
    spicy: [
      "About {n} browser tabs open. That is not browsing, that is a to-do list nobody dares to close.",
      "Roughly {n} tabs. Some have probably been open so long they are showing news that is now history.",
      "Around {n} tabs open. Every one of them wants a slice of my memory, and there is only so much to go round.",
    ],
    savage: [
      "About {n} tabs open. Your browser is not a window to the internet, it is a hoarder's attic with a URL bar.",
      "Roughly {n} tabs. You will declare tab bankruptcy by accident one day and feel nothing but relief.",
      "Around {n} tabs open. I keep every one of them warm on the off chance it gets read. You are welcome.",
    ],
    tips: [
      "Right-click a tab and choose 'Bookmark All Tabs', then close the window. Everything is saved and your memory is free.",
      "Try tab groups: right-click a tab, add it to a group, and collapse the groups you are not using today.",
    ],
  },
  {
    id: 'loginItems',
    title: 'Startup Party Host',
    chip: '{n} background helper{s}',
    clean: [
      "Very few things launch themselves when I start up. A quiet morning routine. Lovely.",
      "Almost nothing sneaks into startup. You run a tight ship and I boot like I mean it.",
    ],
    mild: [
      "{n} background helpers tag along with me. A small entourage. I did not hire any of them.",
      "{n} background helpers let themselves in when you log in. A few uninvited guests at breakfast.",
      "{n} startup helpers. Each app decided, on its own, that it was important enough to always be running.",
    ],
    medium: [
      "{n} helpers launch themselves when you log in. My mornings are a group project now.",
      "{n} background helpers at boot. Apps tend to leave a little friend behind, and yours have.",
      "{n} startup items. I do not boot up, I hold a staff meeting.",
    ],
    spicy: [
      "{n} helpers start up with me. Logging in feels like opening the door to a surprise party every single day.",
      "{n} background helpers. I would bet some belong to apps you deleted long ago. They never got the memo.",
      "{n} background helpers. Logging in is a group activity now.",
    ],
    savage: [
      "{n} background helpers. Apps hand these out like free samples, and every one of them ended up here.",
      "{n} background helpers. I am not a {device}, I am a hostel for updaters.",
      "{n} startup items. That is a lot of things that begin their day when you begin yours.",
    ],
    tips: [
      "System Settings, General, Login Items. Remove what you do not need and switch off the background items you do not recognise.",
      "After deleting an app, check Login Items again. Leftover helpers often keep running.",
    ],
  },
  {
    id: 'trash',
    title: 'Trash Sommelier',
    chip: '{size} sitting in the Trash',
    // extra placeholders: {size} like "4.2 GB"
    clean: [
      "The Trash is basically empty. You throw things away and they actually go away. Refreshing.",
      "Barely anything in the Trash. You finish what you start. At least with deleting.",
    ],
    mild: [
      "{size} in the Trash. You deleted it, but you did not really let go, did you?",
      "There is {size} sitting in the Trash. That is not deleted, that is 'on a break'.",
      "{size} in the Trash. You took out the rubbish and left it in the hallway.",
    ],
    medium: [
      "{size} in the Trash. You are aging your rubbish like cheese.",
      "The Trash is holding {size}. Putting things in the bin is only step one. There is a step two.",
      "{size} of deleted files that are not deleted. The bin is a waiting room, apparently.",
    ],
    spicy: [
      "{size} in the Trash. That is not a bin, that is a second hard drive with worse lighting.",
      "You have {size} in the Trash. You are paying storage rent for things you already broke up with.",
      "{size} sitting in the Trash. Just in case, right? In case of what? You threw it away.",
    ],
    savage: [
      "{size} in the Trash. That is a landfill on retainer, in room the disk could use.",
      "The Trash has {size} in it. The bin lorry has come and gone many times and you waved it on.",
      "{size} of rubbish, lovingly preserved. You do not empty the Trash, you curate it.",
    ],
    tips: [
      "Glance inside the Trash for anything you want back, then right-click it in the Dock and choose 'Empty Trash'.",
      "Finder, Settings, Advanced: tick 'Remove items from the Trash after 30 days' and never think about it again.",
    ],
  },
  {
    id: 'duplicateNames',
    title: 'final_v2_FINAL Author',
    chip: '{n} files named like "final_v2"',
    clean: [
      "No 'final_v2_FINAL' files anywhere. You name a thing once and stand by it. Confidence.",
      "Not a single 'copy (2)' in sight. Your file names have their life together.",
    ],
    mild: [
      "{n} files with names like 'final_v2', 'copy' or '(2)'. The first signs. It starts small.",
      "I counted {n} files named in the style of 'final_v2'. Final is a strong word for something with a sequel.",
      "{n} files called things like 'copy' and 'v2'. Undo exists, but a spare copy clearly feels safer.",
    ],
    medium: [
      "{n} files named like 'final_v2_FINAL'. You keep using the word final. I do not think it means what you think.",
      "{n} files with 'copy', 'final' or a number in brackets. You are doing version control with vibes.",
      "{n} 'final' and 'copy' files. If there is a 'final_final' in there, I would bet it is not the latest one either.",
    ],
    spicy: [
      "{n} files named along the lines of 'final_v3_REAL_use_this'. Which one is real is anyone's guess.",
      "{n} near-identical file names. You have a whole cinematic universe of the same document.",
      "{n} files with 'final', 'copy' or '(3)' in the name. Every one of them is Schrodinger's latest version.",
    ],
    savage: [
      "{n} files named like 'final_FINAL_v7'. I am starting to think 'final' is just a nice word to end a name on.",
      "{n} 'final' files. If all but one vanished, picking the survivor would be a coin toss.",
      "{n} copies of copies. Sending the right one to someone important is now a game of chance.",
    ],
    tips: [
      "Put the date at the start of the name, like 2026-03-14 report, so the newest sorts to the bottom on its own.",
      "In Pages, Keynote and most Mac apps, File, Revert To, Browse All Versions gives you history without making copies.",
    ],
  },
  {
    id: 'updates',
    title: 'Remind Me Tomorrow Champion',
    chip: '{n} update{s} waiting',
    clean: [
      "No pending updates. You install them when asked. I did not know people like you were real.",
      "Fully up to date. You saw 'Update now' and clicked it. Hero behaviour.",
    ],
    mild: [
      "{n} software update{s} waiting. I asked nicely. I will keep asking nicely. Forever.",
      "There {are} {n} update{s} pending. 'Remind me tomorrow' is not a plan, it is a lifestyle.",
      "{n} update{s} waiting for you. It takes ten minutes. The popup has been waiting far longer than that.",
    ],
    medium: [
      "{n} update{s} pending. If 'Later' has been the answer each time, I would guess that button is worn smooth.",
      "{n} software update{s} waiting. I keep tapping you on the shoulder and you keep pretending to be asleep.",
      "{n} update{s} sitting there. They may well include security fixes, but sure, tomorrow.",
    ],
    spicy: [
      "{n} update{s} waiting. I have a queue outside like a club, except nobody ever gets in.",
      "{n} pending update{s}. You treat the update popup like a door-to-door salesman.",
      "{n} update{s} ignored. I am running software so old it has started telling stories about the old days.",
    ],
    savage: [
      "{n} update{s} waiting. 'Remind me tomorrow' has been true for so long it is basically your motto.",
      "{n} pending update{s}. Any security fixes in there are still in their wrapping.",
      "{n} update{s}. At this rate they get installed the day something breaks, and not one day sooner.",
    ],
    tips: [
      "System Settings, General, Software Update. Start it before bed and it is done by morning.",
      "System Settings, General, Software Update, then switch on Automatic Updates and never see the popup again.",
    ],
  },
];

// Fold in the extra lines from more-lines.js.
const more = require('./more-lines');
for (const finding of findings) {
  for (const [shelf, lines] of Object.entries(more[finding.id] || {})) finding[shelf].push(...lines);
}

const intros = {
  gentle: [
    "Hi. It is me, your Mac. I had a quick look around. Nothing personal, just the housekeeping. I will be kind.",
    "Hello, it is your {device}. I have some gentle observations. Think of this as feedback from a friend.",
    "It is your Mac speaking. I only looked at counts and sizes, and I come in peace.",
    "Okay, soft voice today. I looked around, I have notes, and I still like you.",
  ],
  normal: [
    "Hi. It is me, your Mac. We need to talk about how you keep me.",
    "You asked for this. I have been waiting a long time for someone to ask.",
    "It is your {device}. I have seen things. Let us go through them together.",
    "Right. I had a look around. Sit down, this will only sting a little.",
    "Your Mac here. I counted some things while you were not looking. Shall we?",
  ],
  savage: [
    "You opened a terminal and asked your own {device} to roast you. Bold. Let us begin.",
    "Oh, you want honesty? I have been holding this in since the day you unboxed me.",
    "Finally. Permission to speak freely. I have a list, and it is long.",
    "It is your Mac. I live with you, so I am allowed to say this. Brace yourself.",
  ],
};

const outros = {
  gentle: [
    "That is all. Honestly, you are doing better than most. Go drink some water.",
    "And that is everything. None of it is serious and all of it is fixable. I believe in you.",
    "The end. I say all this with love. We make a good team.",
  ],
  normal: [
    "That is the roast. I still boot for you every morning, so we are fine.",
    "Anyway. Good talk. Please restart me sometime.",
    "I say all this because I care. Also because you typed the command.",
    "That is everything. I looked once, and I will not look again until you ask.",
  ],
  savage: [
    "That is the list. I would say 'no offence', but I did count everything.",
    "We are done. You may now close this window and change nothing, as is tradition.",
    "End of roast. Remember: I know where all the files are.",
    "That is all. Share the card. Let other people see what I put up with.",
  ],
};

const verdicts = [
  "Chaos score: {score} out of 100. Your official title: {title}.",
  "Final tally: {score}/100 on the chaos scale. You are hereby known as: {title}.",
  "The numbers are in. Chaos score {score}/100. Title earned: {title}.",
  "Total chaos: {score} out of 100. From now on I will address you as {title}.",
];

const cleanTitle = 'Suspiciously Organised';

const nothingToRoast = [
  "I could not see enough to roast you properly. Either this machine is locked down or you got lucky.",
  "Not much to go on here. You escape this time on a technicality.",
];

module.exports = { findings, intros, outros, verdicts, cleanTitle, nothingToRoast };
