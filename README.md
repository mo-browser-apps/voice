# MōVoice

Dictate on your Mac. Press a shortcut, speak, and MōVoice pastes the text into the app you're typing in. Speech
recognition runs on your Mac.

<img src=".github/assets/app-preview.webp" width="100%" alt="MōVoice dashboard while recording">

## Features

- Press a shortcut to start recording and again to stop. The text is pasted into the focused app.
- Speech models run locally. Download, switch and delete them in Settings.
- A menu bar icon for recording, settings and history.
- History of every transcription, with audio playback.
- A dashboard of words dictated, words per minute and time saved.
- Built with [MōBrowser](https://teamdev.com/mobrowser/), React and TypeScript.

## Download

Download MōVoice for Apple silicon Macs from [teamdev.com/mo-apps/movoice](https://teamdev.com/mo-apps/movoice/).

## Development

Requirements:

- macOS 14 or later on Apple silicon.
- [Node.js](https://nodejs.org/en/download/) 24.14.1 or later.
- Xcode Command Line Tools, for the native module: `xcode-select --install`.

```bash
npm install
npm run gen        # generate IPC code; run again after changing a .proto file
npm run dev        # run the app
npm test
npm run lint
npm run typecheck
npm run build      # production build
```

Pasting into other apps needs the Accessibility permission in System Settings.

## Releases

Drover builds, signs and publishes releases with [release.yml](.github/workflows/release.yml).
It also sets `app.updateServerUrl`, so builds from source don't check for updates.

## Project Layout

- `src/main/`: app lifecycle, menu bar icon, shortcuts, recording sessions, history and settings.
- `src/renderer/`: the React UI, speech recognition and model downloads.
- `src/native/`: macOS integration: pasting, restoring the focused app and the recording overlay.
- `test/`: unit tests.

## License

MIT. See [LICENSE](LICENSE).
