BACKGROUND MEDIA EDITOR INTEGRATION

Files:
1. index.js (replace existing project-root index.js)
2. modules/MediaEditingModules/MediaEditingBackgroundWorker.js (new file)

No changes are required to the working MediaEditor.js, imageEditor Python script,
videoEditor Python script, package.json, or package-lock.json.

ENVIRONMENT:
Add this line to your existing project-root .env file:

backGroundEditorProcess=true

Set it to false to disable the worker.

Optional settings (defaults shown):
MEDIA_EDITOR_SCAN_INTERVAL_MS=15000
MEDIA_EDITOR_MINIMUM_FILE_AGE_MS=10000
MEDIA_EDITOR_REQUIRED_STABLE_SCANS=2
MEDIA_EDITOR_RETRY_DELAY_MS=60000

Behavior:
- Recursively scans all directories under <project-root>/data.
- Supports image extensions: jpg, jpeg, png, webp, bmp, tif, tiff, gif, avif.
- Supports video extensions: mp4, m4v, mov, webm, mkv, avi.
- Ignores files whose names begin with edited_.
- Ignores temporary directories whose names begin with media_edit_.
- Requires stable size/mtime across at least two scans and minimum file age.
- Skips a source when its expected edited output already exists and is non-empty.
- Processes one file at a time.
- Retries failed files after the configured cooldown.
- Does not change scraper metadata or the original downloaded files.

Run:
npm start

Important:
The .env file is not included in this package so your existing API_URL and browser
settings are not overwritten. Add the environment line manually to your current .env.
