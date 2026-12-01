# Deadlock Mod Shell

A lightweight, hackable local web/desktop shell inspired by [Deadlock Mod Manager](https://deadlockmods.app/), built specifically for **personal use and easy customization** without the 32-package monorepo, Postgres, Redis, or Rust/Tauri build overhead.

## Quick Start

```bash
npm install
npm run dev
```

- **Web UI**: `http://localhost:5173`
- **Local File & Catalog API**: `http://localhost:3001`

## What Works Out of the Box

1. **Real Local `.vpk` & `gameinfo.gi` Management** (`server/modEngine.ts`)
   - Auto-detects Steam Deadlock installs on Linux & Windows (or runs inside a built-in local **Sandbox Deadlock folder** at `data/sandbox-deadlock/game/citadel` when Steam Deadlock isn't present).
   - Deploys enabled profile mods sequentially as `pak01_dir.vpk`, `pak02_dir.vpk`, etc. into `game/citadel/addons`.
   - Safely backs up `gameinfo.gi` -> `gameinfo.gi.bak` and patches `SearchPaths` (`Game citadel/addons` + `Mod citadel`) when Modded, or strips it cleanly when launching Vanilla.
   - Detects unmanaged `.vpk` files already in `citadel/addons` and imports them in one click.
2. **Mod Store & Local Drag-and-Drop** (`server/catalog.ts`, `src/pages/StoreView.tsx`)
   - Fetches and caches the live `api.deadlockmods.app` GameBanana catalog (with an offline fallback catalog).
   - Supports 1-click download & extraction of `.zip` / `.vpk` archives, instant VPK v2 stub staging for testing, and drag-and-drop local `.vpk` / `.zip` uploads.
3. **Mod Library & Profiles** (`src/pages/LibraryView.tsx`)
   - Multiple profiles, priority load-order controls, enable/disable switches, and JSON profile export/import.
4. **Customization Suite**
   - **Hero Skins Wardrobe** (`src/pages/SkinsView.tsx`): Enforces 1 active skin per hero so VPK models don't collide.
   - **Crosshair Studio** (`src/pages/CrosshairView.tsx`): Live reticle preview over 3 lighting backdrops, console string parser/generator, and non-destructive `game/citadel/cfg/autoexec.cfg` writer.
   - **Themes & Token Builder** (`src/pages/ThemesView.tsx`): 6 Deadlock Mod Manager themes (Default Cursed Brass, Bloodmoon, Nightshift, OLED Pure, Deadlock API, Apothecary Jade) + live Custom HSL Theme Builder.

## Architecture Map (Where to Customize)

| File | Purpose |
| --- | --- |
| `server/modEngine.ts` | VPK staging, `pakNN_dir.vpk` deployment, `gameinfo.gi` patching, `autoexec.cfg` writer |
| `server/catalog.ts` | Upstream `api.deadlockmods.app` client, disk cache (`data/catalog-cache.json`), fallback mods |
| `server/index.ts` | Express REST API routes (`/api/state`, `/api/sync`, `/api/catalog`, `/api/mods/*`) |
| `src/themes.ts` | Theme definitions and HSL CSS custom property injector |
| `src/index.css` | Vanilla CSS design system (tokens, layout, cards, responsive rules) |
| `src/constants.ts` | Hero roster, categories, crosshair presets & console command parser |
| `data/state.json` | Plain JSON persistence for profiles, installed mods, settings, and themes |
