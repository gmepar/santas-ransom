# Santa's Ransom

Stake SOL on a deadline. Text photo proof before time runs out, or an automated Santa sends the stake, your confession, and a custom diss track to your friend.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Public Endpoints

- `GET /` - Ransom composer, live browser tester, last 5 redacted turns, and Wall of Shame.
- `GET /ransom/[id]` - Public case dossier with countdown, mock iMessage thread, proof pass flow, and leaked diss track fail flow.
- `GET /api/health` - Service status and public visit / unique sender counts.
- `POST /api/brain` - Shared conversational brain for both the public browser tester and the Linq webhook.
- `GET /api/turns` - Last 5 conversation turns with phone numbers, emails, names, and confessions redacted.
- `POST /api/visit` - Increments the public page visit counter.
- `POST /api/linq/webhook` - Linq Standard Webhooks receiver (v2-ready, shares `POST /api/brain`).
