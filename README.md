# WeatherScope 24 AI CEO

Autonomous Global Weather Newsroom, Professional Video Editor, Voice Studio & YouTube Growth Intelligence built exclusively for **WeatherScope 24** (`@weatherscope24` · Channel ID `UCKbTLYwThc5mbGC2XlhVePA`).

## Permanent Project Guardrails
- **One-Channel Lock**: Permanently locked to `UCKbTLYwThc5mbGC2XlhVePA` across shared constants, Express backend routes, and Firestore security rules. No channel switcher exists.
- **Owner Approval Mandatory**: Publishing, scheduling, metadata edits, thumbnail swaps, and any billable operation require explicit owner approval. Auto-publishing is permanently disabled.
- **Zero-Cost-First**: Uses free-tier-first Gemini models (`gemini-4-hydrogen`, `gemini-3.8-flash-lite-tts`), browser-first editing when supported, and blocks paid services without explicit owner approval.
- **Honest Telemetry**: Unavailable analytics (YouTube Analytics, vidIQ) are displayed as unavailable rather than fabricated.

## Setup & Environment Variables
Copy `.env.example` to `.env` or configure secrets in **AI Studio Settings > Secrets**:
- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser).
- `APP_URL`: Hosted application URL.
- `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET` / `YOUTUBE_REDIRECT_URI`: Optional OAuth 2.0 credentials for Phase 7/8 YouTube Data & Analytics APIs.
- `VIDIQ_API_KEY`: Optional server-side credential for vidIQ Remote MCP (`https://mcp.vidiq.com/mcp`).

## Commands
- `npm run dev` — Start Express + Vite full-stack server on port 3000.
- `npm run build` — Build frontend bundle to `dist/`.
- `npm start` — Run production Node server (`node server.ts`).
- `npm run lint` — TypeScript verification (`tsc --noEmit`).
- `npm run lint:rules` — Audit `firestore.rules` with `@firebase/eslint-plugin-security-rules`.
- `node tests/phase1.test.ts` — Run Phase 1 security, One-Channel Lock, and Orchestrator verification tests.
