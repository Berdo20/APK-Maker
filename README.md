# APK Maker

Arabic, mobile-friendly PWA that locally packages an HTML or ZIP website into a Capacitor Android project ZIP. GitHub Actions builds a debug APK.

## Run
```bash
npm install
npm run dev
```
## Deploy
Deploy this Vite app to any static HTTPS host (GitHub Pages, Cloudflare Pages, Netlify, etc.). The PWA can be installed from the browser.
## Build generated Android project
Upload the generated ZIP contents to a GitHub repository, then run **Android APK Build** in Actions. Download `APK-debug` artifact.

> MVP note: custom icon file is included in the generated bundle; native launcher-icon generation and runtime permission prompts are follow-up enhancements. Android manifest declarations alone do not trigger runtime permission dialogs.
