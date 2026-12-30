# Chaldea Farm Tracker

Desktop and web *Fate/Grand Order* farming tracker, Servant material calculator, Free Quest advisor, and AP completion schedule planner built with Next.js 15, React 19, TypeScript, Tailwind CSS v4, and Electron.

## Features

- **My Servants (`01`)**: Search Servants from the Atlas Academy API (`NA` or `JP`) with automatic offline fallback sample data, edit Ascension (`0` to `4`), Active Skills (`1` to `10`), and Append Skills (`0` to `10`), use `NumericField` draft editing, apply quick presets, and click `Apply Upgrade` to sync levels and deduct used materials and QP.
- **Materials & Inventory (`02`)**: Track `Owned QP` and real `QP Deficit`, aggregate material needs across your roster, filter deficits, inspect progress lines, and view per-Servant breakdowns.
- **Farming Advisor (`03`)**:
  - **Target Focus**: Switch between `All Servants` or any single Servant in your roster to view quests and AP totals strictly for that Servant.
  - AP and completion schedule planner (current AP, daily regen default `288 AP/day`, bonus AP, target event deadlines, and Golden Apple equivalent).
  - Multi-material overlap Free Quest recommendations and single-material lowest APD rankings with `+1 Drop` logging.
  - Party and node planner suggesting class advantages, 3-turn archetypes, and backline Bond targets.
- **Desktop App & In-App Updates**: Packaged for Windows via Electron and `electron-builder` using a fixed `app://chaldea` origin so `localStorage` data persists across launches and updates. Includes `electron-updater` integration with GitHub Releases.
- **Local Persistence & Backups**: Saved locally in `localStorage` with JSON export and validated import (`chaldea-tracker-backup.json`). No backend, database, or AI API key is required.

## Getting Started (Web)

**Prerequisites:** Node.js (tested with Node 24) and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Desktop App (Windows)

```bash
# Build static export (out/) and launch Electron locally
npm run desktop:dev

# Create an unpacked build in release/win-unpacked
npm run desktop:pack

# Build the Windows NSIS installer (.exe) + latest.yml in release/
npm run desktop:build
```

### Publishing an In-App Update (GitHub Releases)

The desktop app automatically checks `Tsalendah/Chaldea-Farm-tracker` GitHub Releases on startup (and manually from the header version button).

1. Bump `"version"` in `package.json` (for example `0.1.0` to `0.2.0`).
2. Commit and push your changes to `main`.
3. Create and push a matching `v*` tag:

```bash
git tag v0.2.0
git push --tags
```

The GitHub Actions workflow in [`.github/workflows/release.yml`](./.github/workflows/release.yml) builds the Windows installer, `latest.yml`, and `.blockmap` and publishes them to GitHub Releases. Installed desktop apps will detect the new version, let you download it with a progress bar, and install on restart.

## Scripts

- `npm run dev` - Start the Next.js development server
- `npm run build` - Create the static production export in `out/`
- `npm run lint` - Run ESLint
- `npx tsc --noEmit` - Run TypeScript type checking
- `npm run desktop:dev` - Build static export and open Electron
- `npm run desktop:build` - Build Windows NSIS installer in `release/`

## Data & Credits

- Live Servant index, icons, and material costs are fetched client-side from the [Atlas Academy API](https://api.atlasacademy.io/).
- Free Quest drop rates in `data/freeQuests.ts` are curated community averages.
- Visual tokens and layout conventions are documented in [DESIGN.md](./DESIGN.md).
