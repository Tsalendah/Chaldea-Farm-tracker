# Chaldea Farm Tracker

Client-side *Fate/Grand Order* farming tracker, Servant material calculator, Free Quest advisor, and AP completion schedule planner built with Next.js 15, React 19, TypeScript, and Tailwind CSS v4.

## Features

- **My Servants (`01`)**: Search Servants from the Atlas Academy API (`NA` or `JP`) with automatic offline fallback sample data, edit Ascension (`0` to `4`), Active Skills (`1` to `10`), and Append Skills (`0` to `10`), and apply quick presets (`Max Asc`, `9/9/9`, `10/10/10`, `Reset Appends`).
- **Materials & Inventory (`02`)**: Aggregate total QP and material requirements across your roster, track owned stock, filter deficits, monitor progress lines, and inspect per-Servant breakdowns.
- **Farming Advisor (`03`)**:
  - AP and completion schedule planner (current AP, daily regen default `288 AP/day`, bonus AP, target event deadlines, and Golden Apple equivalent).
  - Multi-material overlap Free Quest recommendations based on community average drop rates.
  - Single-material lowest APD rankings with quick `+1 Drop` logging.
  - Party and node planner suggesting class advantages, 3-turn archetypes, and backline Bond targets.
- **Local Persistence & Backups**: All data is saved locally in browser `localStorage` with JSON export and validated import (`chaldea-tracker-backup.json`). No backend, database, or AI API key is required.

## Getting Started

**Prerequisites:** Node.js (tested with Node 24) and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

- `npm run dev` - Start the development server
- `npm run build` - Create an optimized production build
- `npm run start` - Serve the production build
- `npm run lint` - Run ESLint
- `npx tsc --noEmit` - Run TypeScript type checking

## Data & Credits

- Live Servant index, icons, and material costs are fetched client-side from the [Atlas Academy API](https://api.atlasacademy.io/).
- Free Quest drop rates in `data/freeQuests.ts` are curated community averages.
- Visual tokens and layout conventions are documented in [DESIGN.md](./DESIGN.md).
