# Add your own music to Kaisha Letter

1. Copy files you have permission to share into `public/music/`. Use `public/music/custom/` for a second group of tracks. Discovery scans both folders, not nested subfolders.
2. Use a name starting with an ASCII letter or digit, followed by up to 99 ASCII letters, digits, spaces, underscores, or hyphens. End with `.mp3`, `.wav`, or `.ogg` (case-insensitive). Example: `custom/special-song.mp3`. Names become display titles automatically. Hidden files, README files, symlinks, and unsupported filenames are ignored.
3. MP3 is the safest choice across browsers. WAV and Ogg are served with their correct media types; playback still depends on the codec and browser. Renaming a file does not convert it. Avoid very large WAV files for mobile users.
4. Run `npm start` after configuring MongoDB. Visit `http://localhost:3000/api/music` and check that your track appears. In Create → Background music, preview, pause, and select it. Publish a letter and test playback after opening its envelope. The recipient must press play; nothing autoplays.
5. To add another track, copy it into either folder and reload the creation page. No JavaScript edits are needed. Discovery runs on request. Renaming or moving an existing file changes its identifier; existing letters then show that the soundtrack is unavailable until the creator selects a replacement.
6. For Render, commit and push tracks you own or are authorized to distribute. Deploy that commit and check `/api/music` on the live URL. Render's normal application filesystem is not permanent storage: copying a track into a running instance does not survive redeployment. New music must be included in the GitHub repository and redeployed.

Tracks are publicly discoverable and playable through the catalog API. Do not put private recordings, secrets, or unrelated files in these folders. No tracks are included with the project.
