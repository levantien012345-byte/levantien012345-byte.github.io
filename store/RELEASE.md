# Chinese SayHi — what you do yourself

The web app, icons, splash, privacy page (`/privacy/`), listing copy (`store/LISTING.md`), and screenshots (`store/screenshots/`) are in this repo. Nothing has been submitted to Apple or Google. No paid account was created.

Reuse the Apple Developer account and the Google Play Console account you already used for Cóc Nhảy. Chinese SayHi needs its **own** bundle id. This repo uses `com.levantien.chinesesayhi`. Do not reuse the Cóc Nhảy application id.

## 1. Signing keys (you create these; do not commit them)

Android:

1. On your computer: `keytool -genkeypair -v -keystore sayhi-upload.jks -alias sayhi -keyalg RSA -keysize 2048 -validity 10000`
2. Keep the keystore and passwords offline. Play App Signing can hold the app key; you still need this upload key.
3. Copy `store/keystore.properties.example` to `android/keystore.properties`. `storeFile` is read from the app module, so `../sayhi-upload.jks` means the file `android/sayhi-upload.jks`. That properties file is gitignored.

iOS:

1. In the Apple Developer site (the Cóc Nhảy team), register the App ID `com.levantien.chinesesayhi`.
2. Create an iOS Distribution certificate and an App Store provisioning profile for that id.
3. Put the certificate `.p12` and the profile where the CI secrets tell you (below). Do not commit them.

## 2. Build the native projects

From the repo root, with Node 22:

```bash
npm ci
npm run build
npx cap add android
npx cap add ios
npx cap sync
python3 scripts/make-panda-icons.py   # only if you change resources/icon-source-panda.jpg; icons and splash are already committed
```

`npm run build` is the store web build: onboarding is on, lessons unlock in order, no paid speech service. `resources/icon-source-panda.jpg` is the source for every icon and splash (`scripts/make-panda-icons.py`). Ready-to-upload store icons are in `store/icons/` (`play-store-512.png`, `app-store-1024.png`).

Android App Bundle, on a machine with the Android SDK:

```bash
cd android && ./gradlew bundleRelease
```

The `.aab` is under `android/app/build/outputs/bundle/release/`. Upload that in Play Console. The first upload must be done by you in the console; this repo does not upload it.

## 3. Cloud CI

`.github/workflows/store-android.yml` builds a release bundle when `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` are set as GitHub Actions secrets. Without those secrets the workflow only checks that the project syncs.

`.github/workflows/store-ios.yml` runs on `macos-latest`. With `IOS_CERTIFICATE_P12_BASE64`, `IOS_CERTIFICATE_PASSWORD`, `IOS_PROVISIONING_PROFILE_BASE64`, `IOS_DEVELOPMENT_TEAM`, and `IOS_PROVISIONING_PROFILE_NAME` it signs an archive. Without them it compiles with code signing off so you can see that the project builds. GitHub-hosted macOS minutes are billed on private repos; a free Codemagic tier can run the same `xcodebuild` from `ios/App`.

Codemagic, if you prefer it: add this repo, pick the iOS workflow, and set the same three secrets. Do not start an Apple or Google paid plan from here.

The Android and iOS workflows read GitHub **variables** `AUDIO_PACKS`, `SLOW_PACKS`, `CLIP_L1`, `CLIP_L2`, `CLIP_L3`, and `CLIP_L4`. Point them at hosts you control. The ShipStatic media links used for review expire after a few days.

## 4. Hosting the privacy URL

The page is part of the static app at `/privacy/` in Vietnamese, English, and Thai. The store forms need a public `https` URL.

The free host that fits is GitHub Pages. `.github/workflows/pages.yml` builds the app and the audio and pictures into one site. It is not turned on yet. The phone steps are in `store/HOSTING.md`.

The permanent privacy address will be `https://levantien012345-byte.github.io/privacy/` after the steps in `store/HOSTING.md`. The repository must be named `levantien012345-byte.github.io` so the app is served from the start of that address.

A ShipStatic preview is only for review. It expires in about three days. Do not paste that link into the stores.

## 5. Listing and screenshots

Copy the name, subtitles, descriptions, and keywords from `store/LISTING.md`. Respect the character counts written there.

Screenshots already captured from this app:

- `store/screenshots/iphone-6.7/` — 1290×2796
- `store/screenshots/iphone-6.5/` — 1284×2778
- `store/screenshots/android-phone/` — 1080×1920

Upload those sets yourself. You can replace any frame after you sign in on a device.

## 6. Submit

You submit. Create the app records in App Store Connect and Play Console, answer the age questionnaire with the notes in `store/LISTING.md` (Education, 4+ / Everyone), set the privacy URL, upload the bundle and screenshots, and send them for review when you are ready.
