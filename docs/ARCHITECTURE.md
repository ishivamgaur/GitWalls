# GitWall Mobile Architecture

GitWall uses a feature-first React Native structure. The goal is to keep product domains isolated while sharing only stable primitives across the app.

## Project Shape

```text
src/
  app/
    RootApp.tsx
    store.ts
  features/
    dashboard/
    github/
    goals/
    onboarding/
    wallpaper/
  navigation/
  services/
    storage/
    wallpaper/
  shared/
    theme/
    types/
    ui/
```

## Boundaries

### `app`

Owns global providers and app-wide setup:

- Redux provider
- Safe area provider
- Navigation container
- Store configuration

### `features`

Each product area owns its own screens, components, state, API helpers, and utilities.

Current features:

- `github`: GitHub API client, GitHub types, profile stats helpers
- `onboarding`: username entry flow
- `dashboard`: profile analytics screen
- `wallpaper`: theme state, preview screen, wallpaper preview components
- `goals`: daily coding goal state

### `services`

Keeps native and infrastructure concerns behind stable app-facing functions.

Current services:

- `storage/mmkvStorage.ts`: MMKV instance and storage keys
- `wallpaper/wallpaperService.ts`: placeholder boundary for Skia PNG generation and Android `WallpaperManager`

### `shared`

Only reusable low-level pieces live here:

- Theme tokens
- UI primitives
- Shared TypeScript utility types

Feature-specific UI should stay inside the feature folder.

## Data Flow

GitHub data is fetched with RTK Query:

```text
Screen
  ↓
RTK Query hook
  ↓
githubApi
  ↓
GitHub REST API
  ↓
Feature utility builds app-ready stats
```

Public username lookup currently uses unauthenticated GitHub REST endpoints. OAuth and GraphQL contribution queries can be added inside `features/github` without changing screen ownership.

## Wallpaper Flow

The current UI previews wallpaper themes. Native generation is intentionally behind a service boundary:

```text
WallpaperPreviewScreen
  ↓
PhoneWallpaperPreview
  ↓
generateWallpaperPng()
  ↓
applyWallpaper()
  ↓
Android WallpaperManager native module
```

This keeps the first app usable while leaving a clean place for Skia rendering and native Android integration.

## Verification

Use these checks before shipping changes:

```bash
npm run typecheck
npm run lint
npm test -- --runInBand
```
