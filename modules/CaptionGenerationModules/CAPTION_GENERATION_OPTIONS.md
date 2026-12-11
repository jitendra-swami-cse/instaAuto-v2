# Caption generation options

Add these settings to your existing `.env` file. They are optional; the defaults below are used when omitted.

```env
# Optional response fields. Disabled by default to reduce generated output tokens.
CAPTION_INCLUDE_POST_CATEGORY=false
CAPTION_INCLUDE_VISUAL_SUMMARY=false
CAPTION_INCLUDE_REASON=false

# Supported values:
# allEnglishCaptions
# allHinglishCaptions
# randomEnglishOrHinglish
CAPTION_LANGUAGE_MODE=randomEnglishOrHinglish
```

## Language modes

- `allEnglishCaptions`: every suggestion and the recommended caption must be natural English.
- `allHinglishCaptions`: every suggestion and the recommended caption must be natural Roman-script Hinglish.
- `randomEnglishOrHinglish`: the model independently chooses English or Hinglish for each suggestion. A single caption should stay coherent in its chosen language; it should not awkwardly mix both just to satisfy the mode.

The recommended caption is required to match one of the generated suggestions.

## Optional response fields

| Setting | Default | When enabled |
|---|---:|---|
| `CAPTION_INCLUDE_POST_CATEGORY` | `false` | Adds `postCategory` to the returned object |
| `CAPTION_INCLUDE_VISUAL_SUMMARY` | `false` | Adds `visualSummary` to the returned object |
| `CAPTION_INCLUDE_REASON` | `false` | Adds `reason` to each caption suggestion |

When disabled, the corresponding properties are omitted from the returned JSON rather than being returned as empty strings. `mood`, `captionSuggestions`, `recommendedCaption`, and API diagnostics remain present.

The same options can be overridden for an individual call to `generateCaptionSuggestions()` using boolean properties `includePostCategory`, `includeVisualSummary`, `includeReason`, and a `captionLanguageMode` string.

## Compatibility note

Consumers of `captionGeneration` should treat the three optional properties as optional and not assume they always exist. The original caption context is still provided to the model so its meaning and useful details can be preserved.
