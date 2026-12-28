# Jihad app: test bench

Automated tests for the [Jihad app](https://github.com/Moatefemara/jihad-app) and its [website](https://jihad-app-dbi.pages.dev).

- `emulator`: rebuilds the APK under test from the last published release plus a patch, installs it on an Android emulator, opens the screens and keeps screenshots.
- `site`: fetches the website's public files, applies the changed ones and opens every screen in Chrome.
- `lab`: end-to-end tests of single features in Chrome and WebKit.

There is no app source, signing key or secret here, and nothing is published from this repository.
