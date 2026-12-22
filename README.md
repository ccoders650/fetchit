FetchIt 2.0 is a desktop download manager built to ease the process of downloading files or media online with fast speed and free of use (PRO MODE FOREVER).

The dashboard opens on the mint layout from the design: greeting, the four stat cards, and the active-transfer list with the Ubuntu image, VS Code installer, project archive, movie, queued zip, and paused music collection. Those sample transfers move on their own so the speeds, progress bars, and speed chart stay live. Completed history starts with the 24 transfers from the design.

Real downloads work from the green plus in the search bar, or with Ctrl+N:

Paste one or more http or https links.
FetchIt saves into your Downloads folder, using up to 16 connections when the server allows it.
Pause, resume, and the queue respect the limit of 4 active transfers.
A row opens the detail view: progress, speed chart, segments, connections, and file settings.
The bell, clipboard watch, speed limit, and folder picker are in Settings.
Run it again later with npm run dev from the project folder.  

Building the installer yourself
You only need Node.js, which is already on your machine.

Close FetchIt if it's running.
Open PowerShell in the project folder:

cd "fetchit"
Install dependencies. This is only needed the first time, or after copying the project to another PC:

npm install
Build:

npm run dist
This regenerates the icons, builds the interface, and packages everything. The first run takes about 5 minutes because it downloads the packaging tools. Later runs are faster.
Collect the installer from release\FetchIt-Setup-2.0.0.exe. That one file is all you share. The installer lets the user choose the install folder and creates the desktop and Start-menu shortcuts.
Other files in release\ aren't needed: win-unpacked\ is the app without an installer, which is handy for quick tests, and the .blockmap file is only used for auto-updates.

Good to know:

Windows SmartScreen will show a warning on other PCs, because the installer isn't signed with a code-signing certificate. Users click "More info", then "Run anyway". Removing the warning requires buying a certificate.
New versions: change "version" in package.json (for example to 2.0.1) before running npm run dist. The installer name follows the version.
