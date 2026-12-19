# Kaisha Letter — Studio redesign

## Interface

- Redesigned the home page and shared layout for small screens and desktops with a compact expandable menu, large touch targets, safe-area spacing, reduced-motion handling, consistent forms, and native confirmation/preview dialogs.
- Added Categories, Music Library, My Letters, Scheduled Letters, Favorites, Recently Viewed, Settings, and Help Center. Global public search is available from the navigation menu.
- Expanded the category library; retained existing category values. Linked each new category to the wizard. Added paper styles, alignment, draft controls, preview, scheduling, timezones, and an explicit cleanup choice.
- Added music search, format and collection labels, explicit play/pause, volume (browser permitting), and one active preview. No songs are bundled.

## Data and security

- Added optional `publishAt`, `timezone`, `retention`, and `cleanupAt` fields and a retention-scoped MongoDB TTL index. Existing records are unchanged. Added a gallery category index.
- Added authenticated `PATCH /api/letters/:id/schedule`; retained existing routes and bearer-key workflow. Scheduled, expired, revoked, and retention-ended letters are excluded from reader access and the gallery as applicable.
- The management UI displays status and deadlines. Dashboard, settings, favorites, drafts, and public browsing history use device-local storage. The dashboard routes protected actions through key-authenticated management; no credential is persisted in the browser.
- Preserved the Node.js pin, Atlas configuration, health check, and Render Blueprint. Deployment was not performed.

## Files

- Modified `app.js`, `controllers/letterController.js`, `models/Letter.js`, `routes/letters.js`, `routes/music.js`, `services/letterService.js`, `services/musicService.js`, and `utils/validators.js`.
- Modified the original six HTML pages, `public/css/style.css`, the Create/Gallery/Letter/Main/Manage/Options browser modules, `README.md`, and the storage fixture and opt-in Atlas test.
- Added eight HTML destinations, `public/assets/stationery.webp`, and the `categories`, `dashboard`, `library`, `music-picker`, `settings`, `storage`, and `time` modules under `public/js/`.
- Added `tests/upgrade.test.js` and `tests/browser-smoke.mjs`. No existing source files were removed.

## Verification

- Node.js v26.15.0: 10 automated tests passed; live MongoDB integration skipped without `TEST_MONGODB_URI`.
- Chromium smoke with iPhone and Pixel profiles plus 320 px and desktop widths: checked all 14 destinations for overflow, navigation, category handoff, draft reload, preview, WAV switching, schedule and publish-now, reveal, favorites, and public history. Not a real-device Mobile Safari/Android test.
