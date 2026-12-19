# Kaisha Letter

**Kaisha Letter — Every Message Has a Story.**

Kaisha Letter is a personalized digital letter and message platform by **Aldwin Padronia**. Write in a five-step wizard, style the envelope and letter, optionally add a soundtrack, then share it publicly, by private link, or with an access code. Creators can edit, expire, revoke, or delete letters without making an account.

Built with Node.js, Express, MongoDB, Mongoose, Node crypto, Helmet, and vanilla HTML, CSS, and JavaScript.

## 1. Install the prerequisites

- Node.js **v26.15.0** (exact project runtime) and its bundled npm.
- A MongoDB Atlas account and cluster, or your own MongoDB server.
- Git if cloning or deploying, a code editor, and an internet connection.

Install the pinned release from the [official Node.js downloads](https://nodejs.org/en/download/), or run `nvm install 26.15.0` and `nvm use 26.15.0` if you already use a version manager. Open a new terminal and verify:

```sh
node -v
npm -v
```

`node -v` must print `v26.15.0`. Do not choose a different version just because it carries an LTS label; startup checks the exact pin.

## 2. Download and install the project

Extract `kaisha-letter.zip` and open a terminal in its `kaisha-letter` directory, or clone your repository:

```sh
git clone https://github.com/whajqqbqkwjuw-oss/Kaisha-letter.git kaisha-letter
cd kaisha-letter
npm install
```

Use the branch containing the finished source if it isn't on your default branch yet. `npm install` installs Express and the other locked dependencies. `npm ci` is the clean, lockfile-based installation used for deployment.

## 3. Configure your own MongoDB

1. Create or select a MongoDB cluster. In Atlas, create a database user, distinct from your Atlas login, and give it read/write access to the application database. In Network Access, allow connections from your own IP for local development.
2. Copy `.env.example` to `.env` in the same directory as `package.json`. On macOS/Linux: `cp .env.example .env`. In PowerShell: `Copy-Item .env.example .env`.
3. Open `.env` in your editor. Paste the connection string **you obtain from MongoDB** immediately after `MONGODB_URI=`. Specify the application database in that URI. If you substitute a password into the URI, percent-encode special characters in the password; do not encode the entire URI. Do not commit or share `.env`.
4. Start the app and visit `/api/health`. HTTP 200 and `{"status":"ok"}` indicate an active connection. Startup intentionally fails when the URI is absent, unreachable, or indexes cannot be initialized. There is no fallback database.

`config/database.js` handles connection validation, reuse, and disconnect events. `server.js` waits for the model indexes before listening and closes MongoDB on shutdown. A custom expiration blocks recipients. Only letters explicitly marked for retention are automatically deleted; see §12.

## 4. Add music (optional)

Copy your own authorized files into either folder:

```text
public/music/
├── README.md
├── romantic-piano.mp3
└── custom/
    ├── README.md
    └── special-song.mp3
```

The server discovers tracks on request; you do not edit JavaScript. See the [complete music guide](public/music/README.md) for filenames, codecs, testing, and redeployment. The app also works with no music files.

## 5. Start locally

```sh
npm start
```

Open [the website](http://localhost:3000/) and [the health check](http://localhost:3000/api/health). For automatic restart when imported server files change, use `npm run dev`. Stop either with Ctrl+C. Public links are generated from the origin the creator is visiting, so publish or copy links from the deployed HTTPS site when sharing outside your machine.

## 6. Test the application

```sh
npm test
```

The tests exercise validation, cryptography, catalog discovery, HTTP status codes, static files, and letter lifecycle and authorization through a test-only in-memory model adapter. They do not replace checking persistence on MongoDB. To run the live integration test, set `TEST_MONGODB_URI` in the test shell to a **non-production** MongoDB connection with permission to create and drop a temporary database; run `npm test` again. The test uses a random database name and drops that database afterward. This variable is not read by the production server.

Manual acceptance checklist after connecting your database and adding a track:

1. Open Home, Gallery, About, and Manage on a desktop and phone. Confirm the layout stays within the viewport.
2. Start creating a letter. Try continuing with blank fields, then fill them and go back and forward. Check live previews and reload to verify the draft is restored. Use line breaks and literal `<`/`>` characters to test safe plain-text rendering.
3. Preview and pause a track; start another and check only the new track plays. Test No Music as well. Publish once and save the management key somewhere private.
4. Open a public letter with gallery listing enabled. Search by title and filter by category. Turn off listing and confirm the direct link still works while the gallery entry disappears.
5. Publish a Private Link letter and open its full link in another browser window. Try the link without its `#` portion; it must not reveal content. Regenerate the link and verify the old one fails.
6. Publish an Only One Person letter, enter an incorrect code, then the correct code. Opening the envelope must not start audio. Press play, then pause. Test with a deleted soundtrack file; the letter should still open.
7. In Manage, try a wrong key, then the right one. Edit the letter, change privacy/code/expiration, revoke it, and check that the recipient cannot reopen it. Delete it and verify it is gone.

## 7. Deploy to Render

1. Create or open a GitHub repository. Push the complete source, lockfile, and version files to the branch you intend to deploy. Confirm `.env` and `node_modules` are not tracked.
2. Commit authorized audio files under `public/music/` if you want them hosted. Do not add a placeholder that points only to your local file. For large audio collections, check GitHub/Render size limits first.
3. In Render, create a **Web Service** and connect the GitHub repository and deployment branch. Choose the Node runtime. Alternatively, create a Blueprint from `render.yaml` and provide the secret when prompted.
4. Use repository root as the service root, `npm ci` as the build command, and `npm start` as the start command. Set health check path to `/api/health`.
5. In **Environment**, set `NODE_VERSION=26.15.0`, `NODE_ENV=production`, and `MONGODB_URI` to your own connection string. Set `TRUST_PROXY_HOPS=1` for a direct single trusted proxy; verify this against your actual ingress topology, especially if adding another reverse proxy. Do not use unrestricted forwarded-header trust. Render supplies `PORT`; the server binds it on `0.0.0.0`.
6. In MongoDB Atlas, allow your service's outbound addresses or use a private connectivity option as available. Avoid opening database access to all addresses. Confirm your database user's permissions include index creation on the application database.
7. Deploy and inspect the build and startup logs. Open the Render HTTPS URL and check `/api/health`, `/api/music`, and the acceptance checklist above. The included Blueprint is configuration, not a claim that an instance has been deployed.
8. To add music later, commit it to the deployed branch and deploy the new commit. Render's normal runtime filesystem is not permanent storage; uploading into a running instance is not the music installation workflow.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `MONGODB_URI` | Server (required) | Your MongoDB connection string, including the database name. |
| `PORT` | Server | HTTP listen port; defaults to `3000`; supplied by Render in production. |
| `NODE_ENV` | Server | Use `development` locally and `production` behind HTTPS to enable production HTTPS browser policies. |
| `TRUST_PROXY_HOPS` | Server | Trusted reverse proxy hop count for client IP detection; defaults to `0`. Set to your verified topology. |
| `NODE_VERSION` | Render build/runtime selection | Requests the project's exact Node version on Render. The application checks the actual runtime. |
| `TEST_MONGODB_URI` | Test shell only | Enables the optional live integration test against a randomly named temporary database. |

## 8. API reference

The API is same-origin. JSON requests with a body require `Content-Type: application/json`, up to 96 KiB. All letter IDs are 32 lowercase hexadecimal characters. Management endpoints require `Authorization: Bearer <managementToken>` and bind the key to that letter. Do not put an authorization value in a URL. JSON errors are `{"error":{"message":"…"}}`, except the health check which always returns its status object. Clients should honor rate-limit headers and handle `429`.

| Method and route | Input | Success |
|---|---|---|
| `GET /api/health` | None | `200 {status:"ok"}` or `503 {status:"database-unavailable"}`. |
| `GET /api/music` | None | `200 {tracks:[{id,title,url,collection,format}]}`. |
| `GET /api/music/:id` | Catalog ID (64 lowercase hex); optional `Range` header | `200` audio or `206` partial audio. `404` if unavailable, `416` if range is unsatisfiable. |
| `POST /api/letters` | Full content and privacy, described below | `201 {letter,managementToken,shareToken?}`; save the management token immediately. |
| `GET /api/letters/public` | Optional `q` (100 characters), `category`, `page` (1–9999), `sort` | `200 {letters,page,hasNext}`; up to nine cards without message bodies. |
| `GET /api/letters/:id` | None | `200` reader view for public letters; `401` if protected. |
| `POST /api/letters/:id/access` | Exactly one of `{shareToken}` or `{accessCode}` | `200` reader view; `403` for incorrect credentials, `410` for revoked/expired letters. |
| `GET /api/letters/:id/manage` | Management authorization | `200` creator view including privacy, expiration, revocation status, and editable content. |
| `PATCH /api/letters/:id` | Management authorization; subset of content fields | `200` updated creator view. |
| `PATCH /api/letters/:id/privacy` | Management authorization; subset of privacy fields | `200 {letter,shareToken?}`; a fresh token when switching into private mode. |
| `PATCH /api/letters/:id/schedule` | Management authorization; `{publicationLocal, timezone?}`. Set `publicationLocal: null` to cancel the schedule and publish immediately. | `200` updated creator view; `409` if no longer pending. |
| `POST /api/letters/:id/regenerate-link` | Management authorization; no body | `200 {shareToken}`; invalidates previous link; `409` if not non-revoked and private. |
| `POST /api/letters/:id/revoke` | Management authorization; no body | `200` creator view; revocation cannot be undone. |
| `DELETE /api/letters/:id` | Management authorization; no body | `204` with no body. |

**Content:** `sender` and `recipient` (1–80 characters), `title` (1–120), optional `description` (0–240), `message` (1–12,000, plain text with line breaks), `category` (any value from the [category library](public/js/options.js), including the original values), `theme` (`Rose`, `Lavender`, `Sage`), `font` (`Serif`, `Classic`, `Modern`), `animation` (`Float`, `Fade`, `None`), `envelope` (`Blush`, `Cream`, `Lilac`), optional `music` (catalog ID or `null`), `alignment` (`Left`, `Center`, `Right`), and `background` (`Plain`, `Lined`, `Tinted`). A reader view includes `track` (catalog item or `null`).

**Privacy:** `privacy` is `public`, `private`, or `code`. Optional `gallery` is a boolean effective only for `public`. Optional `expiresAt` is a future ISO timestamp or `null`. Supply `accessCode` (8–128 characters) when entering `code` mode; on subsequent edits omit it to retain the existing code. Private-mode links use `/letter?id=<publicId>#<shareToken>`. Code-mode links omit the fragment; give the recipient the code separately.

Invalid data produces `400`, missing management credentials `401`, incorrect management credentials `403`, unknown letters `404`, conflicting updates `409`, unavailable recipient letters `410`, oversized bodies `413`, wrong content type `415`, and unavailable MongoDB `503`.

## 9. Source structure

- `server.js`, `app.js`: production startup/shutdown and the Express application factory.
- `config/`: MongoDB connection, music root and types, HTTP security headers.
- `routes/`, `controllers/`, `middleware/`: routing, request handling, validation, error mapping, rate limits.
- `models/`, `services/`, `utils/`: storage schema and indexes, letter and music logic, crypto and validation.
- `public/`: HTML pages, accessible responsive CSS, browser modules, hero artwork, music instructions and owner-supplied audio.
- `tests/`: Node test runner, isolated HTTP/service fixture, and opt-in real MongoDB integration test.
- `.nvmrc`, `.node-version`, `package.json`, `package-lock.json`, `render.yaml`: pinned runtime, reproducible install, deployment configuration.

## 10. Troubleshooting

| Problem | What to check |
|---|---|
| Node version mismatch | Run `node -v` in the same shell as npm. Activate `26.15.0` and reinstall dependencies if needed. |
| npm install fails | Check network access to the npm registry, the runtime pin, and that you are in the folder with `package.json`. For a clean install from the lockfile use `npm ci`. |
| Missing `MONGODB_URI` | Confirm the file is named `.env`, not `.env.txt`, at project root; on Render use Environment settings. |
| MongoDB rejects the connection | Check URI format, percent-encoded password, database user, outbound network allowlist, DNS, and whether the cluster is running. |
| Render startup fails | Check branch/root settings, `NODE_VERSION`, `npm ci`, `npm start`, secrets, and `/api/health`. Fix configuration before redeploying. |
| Music missing or won't play | Check the catalog, exact filename, file's real codec, Git tracking, and deployed commit. An old music selection won't follow a renamed file. |
| Private link stops working | Ask for the current complete link (including `#` fragment). Reloading an opened private page may require reopening the original link. Rotation, revocation and expiration invalidate old access. |
| Access code rejected | Match case and spaces exactly; ask the sender if it changed. If rate limited, wait before retrying. |
| Assets missing | Serve the folder through `npm start`, not a `file://` URL; check case-sensitive paths and whether the assets were included in the deployed commit. |

## 11. Security and privacy notes

- **Public** means anyone with the URL can read the letter. Hiding it from the gallery is not access control. **Private Link** grants access to anyone who has the full link. **Only One Person** protects the letter with a shared code, not an identity check, single-use restriction, or guarantee against forwarding.
- The private share secret is carried in the URL fragment, which the browser does not send as part of an HTTP request URL. The app removes it from the address bar and submits it in a JSON body. Copied links, messaging apps, browser extensions, and browser history can still expose it. Keep the original link for reopening.
- Access codes are salted and hashed with asynchronous scrypt. Use a strong, unique passphrase, not a reused password. Management and share tokens are random and only their hashes are persisted. Losing a management key means losing creator access; there is no account recovery. Anyone with the key can manage that specific letter.
- Management keys and access codes are not persisted in localStorage. Creator credentials are held in the open page; save them in your password manager. Drafts are saved to this browser's localStorage and include the text you type. Don't use a shared device for sensitive drafts (clear site data when finished). Letters are stored in readable form in MongoDB, not end-to-end encrypted. Recipients can copy what they've already seen; revocation cannot take that copy back.
- In production, use HTTPS at the proxy and do not log request bodies or Authorization headers. Keep dependency versions reviewed, back up MongoDB, restrict access, and test restores. Rate limits are IP-based and stored in process memory; use a shared limiter or an upstream abuse-control layer before scaling horizontally. The music catalog is public regardless of letter settings.

## 12. Studio upgrade: scheduling, retention, and device-local data

- **Scheduling does not send messages.** Copy the recipient link and send it yourself. A pending letter is excluded from the gallery and its recipient endpoint returns `404` until the scheduled time. Its creator can edit the schedule while it is pending. There is no worker or cron to restart: the server compares stored UTC instants on each read.
- **Timezone:** Asia/Manila is the initial default. Local date/time API values use `YYYY-MM-DDTHH:mm` with an IANA `timezone`. Creation accepts `publicationLocal` (or `null` for immediate publication). Creation and privacy updates accept `expirationLocal` or the existing UTC `expiresAt`, not both. Skipped or repeated local minutes during DST changes are rejected. A timezone setting does not change already stored timestamps on its own.
- **Five-hour retention:** The creation API opts in only with `retention: true`; the wizard shows the setting before publishing and enables it by default unless the creator changes their preferences. Immediate letters use server creation time plus **18,000,000 ms**. Scheduled letters use the current publication time plus that duration. Rescheduling moves this deadline; publishing a pending letter immediately starts its window then. Custom expiration cannot precede publication or go beyond that deadline.
- **MongoDB TTL:** `letters.cleanupAt` has a partial TTL index with `expireAfterSeconds: 0`, filtered on `retention: true`. At the exact deadline the API rejects access, including management access. MongoDB's asynchronous TTL monitor deletes the entire matching document, including credential hashes, on a later pass; physical deletion is not guaranteed at the exact millisecond. Backups have separate retention policies. Existing records are not backfilled and are not enrolled in cleanup. No other collection is covered.
- **Search:** The public search matches literal text across title, sender, recipient, category, and description; sort accepts `newest`, `oldest`, `alphabetical`, `updated`, `scheduled`, or `expiration`. Public results always exclude pending, revoked, and expired letters. The creator dashboard searches the local index rather than listing unowned records from MongoDB.
- **My Letters, drafts, settings, favorites, and recent history:** These are scoped to this browser. My Letters keeps a local index of letters created or authenticated on this device, which can be stale if changed elsewhere. Loading a letter with its management key refreshes it from MongoDB. Recently Viewed records public reveals only. This is not an account or cross-device sync system. No management key, share token, or access code is stored in local storage. The local index can still contain titles and names; clear site data on shared devices.
- **Browser test:** `tests/browser-smoke.mjs` runs against an isolated storage adapter and creates temporary WAV fixtures (removed on exit). Install Playwright tooling separately from production dependencies, for example on a machine with Chromium installed: `npm install --prefix /tmp/kaisha-browser playwright-core`; then run `KAISHA_BROWSER_DEPS=/tmp/kaisha-browser KAISHA_CHROMIUM_PATH=/path/to/chromium node tests/browser-smoke.mjs`. Device profiles emulate viewports and touch in Chromium; test on real Safari and Android hardware before rollout.

## Creator

Created by **Aldwin Padronia**

Facebook: https://www.facebook.com/Katagaki.n

**Kaisha Letter — Every Message Has a Story.**
