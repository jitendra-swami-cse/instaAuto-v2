# Insta Auto — Sequential Workflow Update

## What changed

The main entry point (`index.js`) now runs these phases in order and waits for each phase to finish:

1. Scrape all available posts for `INSTAGRAM_USERNAME` (or `Jitendra_goswami132` by default).
2. Scan the `data/` directory and edit every original image/video that is not fully edited and synchronized with its JSON metadata.
3. Scan the `data/` directory and generate captions for every eligible original image/video that does not already have a synchronized caption.

No background worker timers are started by `npm start`.

## Error handling

- Individual post/media download failures are logged with the post URL and full error stack; scraping continues to the next media/post where navigation remains possible.
- Individual media-editing failures are logged with the file path and stack; editing continues with the next file.
- Individual caption-generation or metadata-sync failures are logged with the file path and stack; caption generation continues with the next file.
- A fatal error in one whole phase is logged, but the following phases are still attempted against files already present on disk.
- Each phase prints a summary with discovered, skipped, successful and failed counts, plus elapsed time.

## Run

Keep your existing `.env` file in the project root (it is intentionally not included in this ZIP) and run:

```bash
npm install
npm start
```

Optional: set `INSTAGRAM_MAX_POSTS` in `.env` to cap the number of posts. If omitted, the scraper uses the profile's reported post count.

## Groq rate-limit settings

The updated Groq caption generator retains the request spacing/retry behavior from the previous update. Optional settings:

```env
GROQ_MIN_REQUEST_INTERVAL_MS=15000
GROQ_RATE_LIMIT_RETRIES=2
```

Daily-limit rotation/handling has not been added.

## Files changed

- `index.js`
- `modules/InstagramModules/InstagramScraper.js`
- `modules/MediaEditingModules/MediaEditingBackgroundWorker.js`
- `modules/CaptionGenerationModules/CaptionGenerationBackgroundWorker.js`
- `modules/CaptionGenerationModules/GroqCaptionGenerator.js`

The existing worker module filenames are retained for compatibility, but `index.js` now calls their one-shot `runBatch()` methods instead of starting background workers.

## Important

The archive excludes `.env`, `data/`, and runtime logs so that API keys, account-specific media, metadata and logs are not overwritten or redistributed. Copy the updated source over your existing project while keeping your own `.env` and `data/` directories.
