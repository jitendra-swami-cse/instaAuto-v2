MEDIA EDITING REFACTOR UPDATE

Files included:
1. modules/MediaEditingModules/MediaEditingBackgroundWorker.js
2. modules/geminiCaptionGenerator.js
3. modules/InstagramModules/InstagramScraper.js

Installation:
- Back up the three existing files.
- Replace them with the files at the same relative paths from this package.
- Keep your existing MediaEditor.js, Python scripts, masks, index.js, and .env unchanged.
- Ensure .env contains GEMINI_API_KEY and backGroundEditorProcess=true.
- Optional settings:
  MEDIA_EDITOR_CAPTION_COUNT=5
  MEDIA_EDITOR_CAPTION_LANGUAGE=Natural Hinglish, Hindi or informal English

Workflow:
1. Worker waits for media files to become stable.
2. It edits media only when the expected edited output is missing.
3. It verifies that the edited output exists and is non-empty.
4. It updates the related media JSON with mediaEdited using Utils.getDateTime().
5. It generates a caption from the edited media using Gemini.
6. It saves the generated caption in the media JSON and updates the matching post in the profile JSON.
7. If caption generation or profile JSON update fails, later scans resume from the saved stage without editing the media again.

Video filenames:
Newly downloaded videos use:
  username-postCode.webm
or for carousel video items:
  username-postCode-imgIndex.webm
This makes the video filename match its JSON sidecar filename.

Important existing-data limitation:
Previously downloaded videos named username-timestamp.webm do not contain a postCode. The worker can edit those videos, but it cannot safely identify which post JSON they belong to. It logs this once and skips metadata/caption updates for those legacy files. New downloads use the consistent naming convention.

Gemini:
The caption generator is CommonJS-compatible and loads @google/genai dynamically. The configured GEMINI_MODEL value is retained; otherwise it uses the existing default from your previous file.
