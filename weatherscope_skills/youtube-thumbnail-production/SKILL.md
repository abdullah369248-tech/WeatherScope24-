---
id: youtube-thumbnail-production
name: YouTube Thumbnail Production
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:src/pages/ProductionViews.tsx
security_risk: low
---

# YouTube Thumbnail Production

Designs honest, high-contrast WeatherScope 24 thumbnails without misleading disaster imagery.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Browser Canvas + Gemini Image
- Notes: Requires explicit approval for paid image models.

## Required Permissions (Least Privilege)
- `generate:thumbnail_concept`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ topic: string, format: "short" | "long_form", verifiedFacts: string[] }`
- Output Schema: `{ concepts: Array<{ headline: string, contrastSpec: string }> }`
- Allowed Tools: `proposeThumbnailConcepts`
