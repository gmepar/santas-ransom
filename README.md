# Santa's Ransom

Risk a real promise and a sealed confession on a deadline. Text real photo proof over iMessage before zero, or Santa and Rudolph unseal your confession and drop a custom AI diss track (and alert your live iMessage witness).

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Public Endpoints

- `GET /` - Full-width 3-column festive cockpit with iMessage tester, social ransom form, live redacted wiretap, and Wall of Shame.
- `GET /ransom/[id]` - Public case dossier with live countdown, witness join code, AI Vision proof check, and Diss Tape player.
- `GET /api/health` - Service status and public visit / unique sender counts.
- `POST /api/brain` - Shared natural-language Gemini + social ransom brain for web and iMessage.
- `GET /api/turns` - Last 5 conversation turns with phones, emails, names, and confessions redacted.
- `POST /api/visit` - Increments the public page visit counter.
- `POST /api/linq/webhook` - Linq Partner API v3 (`version=2026-02-03`) webhook with Standard Webhooks verification, media attachment Vision verification, outbound iMessage replies, and Error 2008 guard.
- `POST /api/diss-audio` - Optional ElevenLabs TTS audio endpoint with built-in Web Audio fallback.
