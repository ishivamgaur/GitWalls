# Running GitWall Mobile On Windows

This app is a bare React Native Android project. That is the right setup for GitWall because the app needs native Android wallpaper APIs.

## 1. Open The Correct Folder

Open this folder in your terminal:

```powershell
cd C:\Users\1by20\Desktop\GitWall\GitWallMobile
```

Do not run app commands from:

```powershell
C:\Users\1by20\Desktop\GitWall
```

The React Native app lives inside `GitWallMobile`.

## 2. Use `npm.cmd` In PowerShell

On this laptop, plain `npm` can fail because PowerShell script execution is disabled.

Use:

```powershell
npm.cmd install
npm.cmd start
npm.cmd run android
```

Instead of:

```powershell
npm install
npm start
npm run android
```

## 3. Install Android Requirements

React Native Android builds need:

- Android Studio
- Android SDK
- Android SDK Platform Tools
- Android emulator or a real Android phone
- JDK available on PATH

Install Android Studio, then in Android Studio install:

- Android SDK Platform
- Android SDK Build-Tools
- Android SDK Platform-Tools
- Android Emulator

## 4. Set Environment Variables

Set these in Windows Environment Variables.

Common Android SDK path:

```text
C:\Users\1by20\AppData\Local\Android\Sdk
```

Variables:

```text
ANDROID_HOME=C:\Users\1by20\AppData\Local\Android\Sdk
ANDROID_SDK_ROOT=C:\Users\1by20\AppData\Local\Android\Sdk
```

Add these to `Path`:

```text
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\emulator
%ANDROID_HOME%\cmdline-tools\latest\bin
```

For Java, use Android Studio's bundled JDK if available:

```text
JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
```

Add this to `Path`:

```text
%JAVA_HOME%\bin
```

Close and reopen the terminal after changing environment variables.

## 5. Verify The Laptop Setup

Run:

```powershell
java -version
adb devices
```

Expected:

- `java -version` prints a Java version
- `adb devices` prints a device list

If `adb devices` is empty, start an emulator from Android Studio or connect a phone with USB debugging enabled.

## 6. Run The App

Terminal 1:

```powershell
cd C:\Users\1by20\Desktop\GitWall\GitWallMobile
npm.cmd start
```

Terminal 2:

```powershell
cd C:\Users\1by20\Desktop\GitWall\GitWallMobile
npm.cmd run android
```

## 7. Check The App Code

These commands currently pass:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test -- --runInBand
```

If VS Code shows TypeScript errors, open the `GitWallMobile` folder directly and run:

```powershell
npm.cmd install
```

Then restart the TypeScript server from the command palette.

