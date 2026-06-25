# GitWall Mobile

React Native Android app for turning a GitHub profile into a generated phone wallpaper.

## Stack

- React Native 0.86
- React 19
- TypeScript
- React Navigation
- Redux Toolkit
- RTK Query
- MMKV
- React Native SVG
- React Native Skia
- Lucide React Native icons

## Run

```bash
npm install
npm start
npm run android
```

On Windows PowerShell, use `npm.cmd` if plain `npm` is blocked:

```powershell
npm.cmd install
npm.cmd start
npm.cmd run android
```

Windows setup guide: `docs/RUNNING_ON_WINDOWS.md`.

## Checks

```bash
npm run typecheck
npm run lint
npm test -- --runInBand
```

## Structure

```text
src/
  app/             App providers, store, root shell
  features/        Product features split by domain
  navigation/      Typed app navigation
  services/        Native and infrastructure service boundaries
  shared/          Theme tokens, UI primitives, shared types
```

More detail: `docs/ARCHITECTURE.md`.

## Current Flow

1. Enter a GitHub username.
2. Fetch the public GitHub profile and repositories.
3. Show a profile snapshot dashboard.
4. Preview AMOLED, Matrix, and Glass wallpaper themes.
5. Keep PNG generation and Android wallpaper application behind service boundaries for the next native implementation pass.
