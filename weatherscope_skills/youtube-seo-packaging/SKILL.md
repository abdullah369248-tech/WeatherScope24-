---
id: youtube-seo-packaging
name: YouTube SEO & Packaging
version: 1.0.0
author: WeatherScope 24 + Jake Schincariol (MIT Adapter)
source: adapter:Jakeschincariol/youtube-agent-skill/skills/yt-package
security_risk: low
---

# YouTube SEO & Packaging

Lints title-vs-thumbnail pairing (40/60/100 char limits) and separates keyword evidence from AI estimates.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: TypeScript Pure Adapter
- Notes: Safe TS port of title.py pairing linter + vidIQ optional read-only.

## Required Permissions (Least Privilege)
- `read:project_metadata`
- `lint:packaging`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ title: string, thumbnailText: string }`
- Output Schema: `{ passed: boolean, mobileSafe: boolean, desktopSafe: boolean, warnings: string[] }`
- Allowed Tools: `lintTitleAndThumbnailPairing`
