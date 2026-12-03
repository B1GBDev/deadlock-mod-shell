# Deadlock Command Shell (Mods + Tracklock)

A unified, lightweight personal desktop/web shell combining **[Deadlock Mod Manager](https://deadlockmods.app/)** + **[Tracklock](https://tracklock.gg/)** into one customizable workspace — wired to real local `.vpk` & `gameinfo.gi` file management and live `api.deadlock-api.com` + `api.deadlockmods.app` feeds.

## Quick Start

```bash
git pull   # or git clone https://github.com/B1GBDev/deadlock-mod-shell.git
npm install
npm run dev
```

## Unified Feature Set

### 1. Unified Command Center (`src/pages/DashboardView.tsx`)
- **Pinned Personal Tracker Snapshot** (your recent W/L streak, KDA, Souls/min, and last matches) side-by-side with your **Active Mod Loadout & `gameinfo.gi` Disk Readiness**.
- **Patch Meta Leaders** (click any S+ hero to jump straight into their Unified Hero Hub) + **Trending Community Mods**.

### 2. Tracklock & Meta Suite (`server/tracker.ts`)
- **Player Tracker & Friends Watchlist** (`src/pages/PlayerTrackerView.tsx`): Search by Steam username, Steam64 ID, or Account ID; pin your own account so it loads automatically on startup; save friends/rivals to your 1-click Watchlist; inspect last 25 matches and personal per-hero winrate/KDA/accuracy.
- **Hero Hub & Live Tier List** (`src/pages/HeroHubView.tsx`): Live S+..C Tier List plus a cross-linked **Hero Dossier** uniting Top Weapon/Vitality/Spirit Items, Popular Skill Upgrade Sequence, Best Synergies & Toughest Counters, your **Personal Matchup & Build Scratchpad**, and your **Equipped Hero Skin / Store Skins**.
- **Shop Item Analytics** (`src/pages/ItemsMetaView.tsx`): Filter Weapon, Vitality, and Spirit upgrades by tier, winrate, pick volume, and average purchase timing.
- **Leaderboards & Rank Distribution** (`src/pages/LeaderboardsView.tsx`): Regional & Hero-specific Top 50 ladders + Community Rank Distribution curve (`Initiate` -> `Eternus`).
- **Match Timings & Live Companion Clock** (`src/pages/TimersReferenceView.tsx`): Syncable second-monitor match clock with countdown alerts for Mid-Boss, Soul Urn, Bridge Buffs, Sinners Sacrifice, Neutral Camps, and Flex Slot unlock rules.

### 3. Local `.vpk` & `gameinfo.gi` Mod Engine (`server/modEngine.ts`)
- Auto-detects Steam Deadlock installs (or runs safely inside `data/sandbox-deadlock`).
- Deploys enabled profile mods sequentially (`pak01_dir.vpk`, `pak02_dir.vpk`...) into `game/citadel/addons`.
- Automatically backs up `gameinfo.gi.bak` and patches/strips `citadel/addons` in `SearchPaths` for **Modded** vs. **Vanilla** launches.
- Includes **Mods Store**, **Mods Library & Profiles**, **Hero Skins Wardrobe**, **Crosshair Studio** (`autoexec.cfg` writer), and **Themes & Custom HSL Builder**.

## Architecture Map (Where to Customize)

| File | Purpose |
| --- | --- |
| `server/modEngine.ts` | VPK staging, `pakNN_dir.vpk` deployment, `gameinfo.gi` patching, `autoexec.cfg` writer, state schema |
| `server/tracker.ts` | Live `api.deadlock-api.com` analytics, player lookup, hero dossiers, leaderboards & disk cache |
| `server/catalog.ts` | Upstream `api.deadlockmods.app` mod catalog client & cache |
| `server/index.ts` | Express REST API routes (`/api/state`, `/api/tracker/*`, `/api/catalog/*`, `/api/mods/*`) |
| `src/pages/HeroHubView.tsx` | Unified Hero Tier List + cross-linked Builds, Counters, Personal Notes & Skins view |
| `src/pages/PlayerTrackerView.tsx` | Player search, Pinned Personal ID, Friends Watchlist & Match History |
| `src/themes.ts` & `src/index.css` | Vanilla CSS HSL token design system & custom theme presets |
| `data/state.json` | Plain JSON persistence for profiles, mods, pinned account, watchlist & hero notes |
