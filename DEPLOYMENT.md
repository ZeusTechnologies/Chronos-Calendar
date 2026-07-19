# Chronos Calendar Shipping

## Web site package

Run:

```bash
npm run package:web
```

Upload either of these to a static host such as Netlify, Vercel, Cloudflare Pages, GitHub Pages, or a cPanel file manager:

- `dist/chronos-calendar-site`
- `dist/chronos-calendar-site.zip`

## Android APK download

Install Android Studio with the Android SDK, or set `ANDROID_HOME` / `ANDROID_SDK_ROOT` to an existing SDK, then run:

```bash
npm run ship
```

That command builds the web app, syncs Capacitor, builds the Android APK, copies it to `www/downloads/chronos-calendar-android.apk`, and creates a zipped site in `dist/chronos-calendar-site.zip`.

When the APK exists on the hosted site, the sidebar shows the Android download link automatically. If the APK is missing, the link stays hidden.
