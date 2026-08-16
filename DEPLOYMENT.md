# Chronos Calendar Shipping

## Vercel

The repository includes `vercel.json` with the production build configuration:

- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `www`
- Framework preset: Other / static site

No environment variables are required for the current local-first calendar. Event data is stored on-device and synchronized between open tabs. Do not add secrets to client-side variables.

Deploy a preview:

```bash
npx vercel deploy -y
```

After validating the preview, deploy production:

```bash
npx vercel deploy --prod -y
```

Attach a custom domain after replacing the example with the domain you own:

```bash
npx vercel domains add calendar.example.com
npx vercel alias set <production-deployment-url> calendar.example.com
```

Configure any future server-side sync credentials in Vercel Project Settings → Environment Variables for Production, Preview, and Development. Cross-device synchronization requires an authenticated API and database; it is intentionally not represented as a public browser secret.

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
