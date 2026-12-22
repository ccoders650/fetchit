# FetchIt 2.0

A free, open-source desktop download manager designed to make downloading files and media from direct HTTP/HTTPS links simple. FetchIt includes a live dashboard, multi-connection downloads where supported by the server, and controls for managing active and queued transfers.

> **PRO MODE FOREVER:** FetchIt is free to use. No paid upgrade is required.

## Features

- **Add downloads quickly:** Paste one or more HTTP or HTTPS links using the green **+** button or press `Ctrl+N`.
- **Download faster:** FetchIt can use up to 16 connections per download when the server supports it.
- **Manage transfers:** Pause, resume, and queue downloads. Up to four transfers can be active at once.
- **Inspect a download:** Open a transfer to view its progress, speed chart, segments, connections, and file settings.
- **Choose where files go:** By default, downloads are saved to your Downloads folder. Use the folder picker in Settings to change the destination.
- **Configure your experience:** Settings also include notifications, clipboard monitoring, and speed limits.
- **Track activity:** The dashboard shows transfer statistics, active downloads, and completed-download history.

The dashboard includes example transfers for previewing the interface. These are sample data, not actual downloads. Real downloads begin when you add a link.

## Requirements

- Node.js
- Windows to build the provided Windows installer

## Run FetchIt from source

From the project folder, install dependencies and start the development app:

```bash
npm install
npm run dev
```

## Build the Windows installer

1. Close FetchIt if it is running.
2. Open PowerShell in the project folder.
3. Install dependencies if you haven't already:

   ```powershell
   npm install
   ```

4. Build the installer:

   ```powershell
   npm run dist
   ```

The build regenerates the icons, builds the interface, and packages the app. The first build may take about five minutes while packaging tools are downloaded; later builds are usually faster.

When the build finishes, find the installer at:

```text
release\FetchIt-Setup-2.0.0.exe
```

Share the `FetchIt-Setup-2.0.0.exe` installer. It lets users choose an installation folder and creates desktop and Start-menu shortcuts. The `win-unpacked` folder contains an unpackaged app for testing; the `.blockmap` file is used for auto-updates. These are not needed to distribute the installer.

## Windows SmartScreen

Because the installer is not signed with a code-signing certificate, Windows SmartScreen may display a warning. Users may see **More info** and **Run anyway** as options. Signing the installer with a certificate can help prevent this warning.

## Release a new version

Before building a release, update the `version` field in `package.json` (for example, change it to `2.0.1`), then run:

```bash
npm run dist
```

The installer filename will use the version set in `package.json`.

## Contributing

FetchIt is open source, and contributions are welcome. Fork the repository, make your changes on a branch, and open a pull request with a clear description of what you changed and how you tested it. Please check the repository’s issues and contribution guidance before starting larger changes.
