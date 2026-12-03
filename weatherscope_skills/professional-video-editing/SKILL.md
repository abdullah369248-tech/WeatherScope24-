---
id: professional-video-editing
name: Professional Video Editing
version: 1.0.0
author: WeatherScope 24 + Jake Schincariol (MIT Adapter)
source: adapter:Jakeschincariol/youtube-agent-skill/skills/yt-edit
security_risk: low
---

# Professional Video Editing

Generates non-destructive Edit Decision Lists, dead-air detection, and 9:16 / 16:9 timeline plans.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: TypeScript Pure Adapter
- Notes: Safe TS port of deadair.py transcript EDL logic.

## Required Permissions (Least Privilege)
- `read:transcript`
- `propose:edit_timeline`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ transcriptText: string, floorSeconds: number }`
- Output Schema: `{ cuts: Array<{ type: string, start: string, end: string }>, timeSavedSec: number }`
- Allowed Tools: `analyzeTranscriptDeadAir`
