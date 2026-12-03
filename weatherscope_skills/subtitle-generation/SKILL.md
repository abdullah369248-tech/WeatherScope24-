---
id: subtitle-generation
name: Subtitle Generation
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:src/pages/ProductionViews.tsx
security_risk: low
---

# Subtitle Generation

Generates accurate SRT/VTT captions from verified spoken audio without silently inventing words.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: TypeScript + Gemini Transcribe
- Notes: Supports 9:16 and 16:9 safe areas.

## Required Permissions (Least Privilege)
- `read:audio_transcript`
- `export:srt_vtt`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ cues: Array<{ start: string, end: string, text: string }> }`
- Output Schema: `{ srt: string, vtt: string }`
- Allowed Tools: `formatSafeZoneCaptions`
