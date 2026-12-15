<div align="center">

<a href="https://santas-ransom.vercel.app">
  <img src="docs/hero-banner.svg" alt="Santa's Ransom: Keep Your Promise, or Santa Leaks Your Secret" width="100%" />
</a>

<br /><br />

<a href="https://santas-ransom.vercel.app">
  <img src="https://img.shields.io/badge/LIVE_APP-santas--ransom.vercel.app-0a0f1e?style=flat-square&labelColor=e11d48&color=0a0f1e" alt="Live App" />
</a>
<a href="https://santas-ransom.vercel.app/ransom/SR-1042">
  <img src="https://img.shields.io/badge/LIVE_DOSSIER-Case_SR--1042-0a0f1e?style=flat-square&labelColor=fbbf24&color=0a0f1e" alt="Live Dossier Demo" />
</a>
<a href="https://santas-ransom.vercel.app/api/health">
  <img src="https://img.shields.io/badge/HEALTH_%26_REDIS-200_OK_%2F_PONG-0a0f1e?style=flat-square&labelColor=34d399&color=0a0f1e" alt="Live Health and Redis Status" />
</a>
<img src="https://img.shields.io/badge/HACKATHON-Merry_Shipmas_2026_(Linq_%2B_Shelled_AI)-0a0f1e?style=flat-square&labelColor=38bdf8&color=0a0f1e" alt="Merry Shipmas 2026 Hackathon" />

<br />

![Next.js](https://img.shields.io/badge/Next.js-0a0f1e?style=flat-square&logo=nextdotjs&logoColor=f8fafc)
![TypeScript](https://img.shields.io/badge/TypeScript-0a0f1e?style=flat-square&logo=typescript&logoColor=38bdf8)
![Vercel](https://img.shields.io/badge/Vercel-0a0f1e?style=flat-square&logo=vercel&logoColor=f8fafc)
![Upstash Redis](https://img.shields.io/badge/Upstash_Redis-0a0f1e?style=flat-square&logo=redis&logoColor=f43f5e)
![Gemini 3.5 Flash Lite](https://img.shields.io/badge/Gemini_3.5_Flash_Lite-0a0f1e?style=flat-square&logo=google&logoColor=fbbf24)
![ElevenLabs](https://img.shields.io/badge/ElevenLabs_TTS-0a0f1e?style=flat-square&logo=elevenlabs&logoColor=34d399)
![Linq API v3](https://img.shields.io/badge/Linq_API_v3-0a0f1e?style=flat-square&logo=apple&logoColor=38bdf8)

</div>

---

## What It Is

**Santa's Ransom** is a real-stakes social accountability game for daily deadlines and New Year's resolutions over real iMessage (`+1 (415) 294-6555`) and the web, with zero wallet or sign-in friction. Stake a promise and a real secret on a countdown, text photo proof for Gemini Vision inspection, or get exposed in a public dossier with a custom AI diss track.

<table>
  <tr>
    <td width="33%" valign="top">
      <strong>01. Stake a Secret</strong><br /><br />
      Lock a daily deadline or New Year's resolution alongside a real confession via iMessage or the web desk, with an optional live witness code (<code>JOIN SR-XXXX</code>).
    </td>
    <td width="33%" valign="top">
      <strong>02. Text Photo Proof</strong><br /><br />
      Send a real photo before the countdown hits zero. Gemini 3.5 Flash Lite Vision inspects the image to verify you actually did the work instead of faking it.
    </td>
    <td width="33%" valign="top">
      <strong>03. Pass or Get Roasted</strong><br /><br />
      Follow through and your confession stays sealed. Flake out, and Santa unseals your public dossier while Rudolph drops an ElevenLabs spoken-word diss track over a 92 BPM beat.
    </td>
  </tr>
</table>

<div align="center">
  <a href="https://santas-ransom.vercel.app">
    <img src="docs/preview.png" alt="Santa's Ransom 32-bit Midnight North Pole Noir live interface" width="100%" />
  </a>
  <br />
  <sub>Live production cockpit at <a href="https://santas-ransom.vercel.app">santas-ransom.vercel.app</a> (32-bit Midnight North Pole Noir v2)</sub>
</div>

---

## Meet the Enforcers

<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="docs/santa.svg" alt="Pixel Santa, Ransom Boss" width="120" />
      <br />
      <strong>Santa, Ransom Boss</strong>
      <br /><br />
      Handles two-way iMessage intake over Linq Partner API v3, parses natural-language pacts, tracks live countdowns, and runs Gemini 3.5 Vision anti-cheat photo verification before deciding whether your confession stays sealed.
    </td>
    <td align="center" width="50%" valign="top">
      <img src="docs/rudolph.svg" alt="Pixel Rudolph, Diss Lab" width="120" />
      <br />
      <strong>Rudolph, Diss Lab</strong>
      <br /><br />
      Runs the PII-redacted live wiretap, generates bespoke spoken-word roast lyrics targeting your missed promise and secret, and mixes ElevenLabs Callum vocals over a ducked 92 BPM Web Audio beat.
    </td>
  </tr>
</table>

---

## Hackathon Context & Ship Log (Merry Shipmas 2026)

Santa's Ransom was built for the **Merry Shipmas Hackathon** under the **Linq "One Text Away" Challenge** and the **Shelled AI Power-Up**.

- **v1:** Pivoted from crypto staking to zero-friction social stakes, wired end-to-end Linq Partner API v3 iMessage webhooks + Upstash Redis persistence + Gemini 3.5 Flash Lite LLM and Vision + ElevenLabs TTS, and shipped live to production on Vercel.
- **v2 (Feedback-Driven Overhaul):** Iterated directly on live builder feedback (`@pelin`), adding a 3-second above-the-fold hero strip explicitly framing daily deadlines and New Year's resolutions, eliminating blurry left-column pixel text with sharp monospace typography (`JetBrains Mono` >= 13px + clean `Silkscreen` sizes), and overhauling every view into its own 32-bit Midnight North Pole Noir design system.

---

## System Architecture

```mermaid
flowchart LR
  IM["iMessage (+1 415-294-6555)"] --> WH["Linq Partner API v3 Webhook (/api/linq/webhook)"]
  WEB["Web Cockpit (Next.js App Router on Vercel)"] --> BRAIN["Shared Agent Brain (/api/brain)"]
  WH -->|"Standard Webhooks HMAC + Redis SET NX EX 3600"| BRAIN

  BRAIN -->|"NLP Pact Extraction + Vision Check + Roast Lyrics"| GEM["Gemini 3.5 Flash Lite"]
  BRAIN <-->|"sr:case:* / sr:active:* / sr:turns / sr:senders / sr:visits"| REDIS["Upstash Redis REST"]
  BRAIN -->|"Outbound Reply + Witness Alert"| LINQ_OUT["Linq Partner API v3 Chats"]
  LINQ_OUT --> IM

  REDIS --> DOSSIER["Public Dossier (/ransom/[id]) & Wiretap (/api/turns)"]
  DOSSIER --> TTS["Diss Audio Route (/api/diss-audio)"]
  TTS --> EL["ElevenLabs multilingual_v2 (Callum)"]
  EL --> MIX["Web Audio API 92 BPM Ducked Beat Bus"]
```

---

## Tech Stack & Engineering Highlights

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Frontend & Routing** | Next.js App Router, TypeScript, Tailwind CSS | 32-bit Midnight North Pole Noir cockpit, dynamic `/ransom/[id]` dossiers, interactive pixel characters, soundboard, and API routes |
| **Hosting** | Vercel | Production serverless deployment (`https://santas-ransom.vercel.app`) with forced dynamic SSR and `no-store` API headers |
| **Messaging** | Linq Partner API v3 | Real two-way iMessage intake (`version=2026-02-03`), media attachment handling, Standard Webhooks verification, and outbound replies with Sandbox Error 2008 protection |
| **Shared State** | Upstash Redis (REST API) | Cross-lambda persistence for active cases, sender-to-case mapping, redacted live wiretap turns, visit/sender counters, and webhook deduplication |
| **AI Brain & Vision** | Google Gemini 3.5 Flash Lite | Natural-language pact extraction, multimodal photo proof inspection, and spoken-word diss track lyric generation |
| **Audio & Voice** | ElevenLabs TTS (`eleven_multilingual_v2`) + Web Audio API | Expressive Callum character voice (`mp3_44100_128`, George fallback) mixed over a synthesized 92 BPM beat with dynamic ducking |
| **Power-Up Module** | Shelled AI (`lib/shelled.ts`, `components/DissReceipt.tsx`) | Isolated Diss Tape + downloadable Naughty/Nice thermal receipt module with built-in local fallbacks |

### Key Engineering Decisions

- **Cross-Lambda Upstash Redis Persistence:** Migrated off isolated serverless `/tmp` storage to native-`fetch` Upstash Redis REST calls with single-retry resilience, loud `console.error` diagnostics, `Cache-Control: no-store` headers, and a live `PING` health check on `/api/health`.
- **Atomic Webhook Deduplication:** Locks inbound Linq webhook `event_id` values via Redis `SET sr:webhook:<id> 1 EX 3600 NX` so delivery retries hitting separate serverless instances never send duplicate replies.
- **Multimodal Vision Anti-Cheat:** Passes uploaded web photos and Linq iMessage media attachments directly into Gemini 3.5 Flash Lite (`inlineData`, `thinkingLevel: "minimal"`, thought-part filtering) to reject unrelated or fake photos and report what Santa actually saw.
- **Dynamic Web Audio Beat Ducking:** Routes the synthesized 92 BPM beat through a dedicated gain (`0.28`) and lowpass (`2400 Hz`) bus whenever ElevenLabs `mp3_44100_128` vocals play, keeping the spoken roast clear without overpowering percussion.
- **Automated PII Redaction:** Masks phone numbers, emails, witness names, and leaked confessions before persisting recent conversation turns to `sr:turns` for the public Live Wiretap feed (`/api/turns`).

---

## Production API Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | [`/`](https://santas-ransom.vercel.app) | 3-column 32-bit Midnight Noir cockpit with Hero pitch strip, iMessage tester, social ransom form, live wiretap, and Wall of Shame |
| `GET` | [`/ransom/[id]`](https://santas-ransom.vercel.app/ransom/SR-1042) | Public case dossier with live countdown, witness join code, Gemini Vision proof uploader, unsealed confession vault, and Diss Tape player |
| `GET` | [`/api/health`](https://santas-ransom.vercel.app/api/health) | Live service status, storage backend (`redis`), active Redis `PING` (`PONG`), and persisted visit / unique sender counts |
| `POST` | `/api/brain` | Shared natural-language Gemini + social ransom brain powering both the web tester and Linq iMessage flows |
| `GET` | [`/api/turns`](https://santas-ransom.vercel.app/api/turns) | Returns the 5 most recent conversation turns from Redis with all personal details redacted |
| `POST` | `/api/visit` | Atomically increments the persisted public page visit counter in Upstash Redis |
| `POST` | `/api/linq/webhook` | Linq Partner API v3 webhook receiver (`message.received`) with Standard Webhooks verification, atomic dedupe, media Vision check, and Error 2008 guard |
| `POST` | `/api/diss-audio` | Synthesizes spoken-word diss audio via ElevenLabs `eleven_multilingual_v2` (Callum with George fallback) and streams `audio/mpeg` |
| `POST` | `/api/ransoms/[id]/proof` | Evaluates uploaded photo proof against the case goal using Gemini 3.5 Vision (`CLEARED` or rejected while keeping `LOCKED`) |
| `POST` | `/api/ransoms/[id]/fail` | Transitions a locked case to `LEAKED`, unseals the confession, generates a bespoke diss track, and alerts verified live witnesses |

---

<details>
<summary><strong>Self-Hosting &amp; Environment Configuration (Optional)</strong></summary>

<br />

### Environment Variables

Configure these in Vercel Project Settings (or `.env.local` for local runs):

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `UPSTASH_REDIS_REST_URL` / `KV_REST_API_URL` | Recommended | Upstash Redis REST endpoint (falls back to `/tmp` locally if unset) |
| `UPSTASH_REDIS_REST_TOKEN` / `KV_REST_API_TOKEN` | Recommended | Upstash Redis REST bearer token |
| `NEXT_PUBLIC_LINQ_NUMBER` | Recommended | Public Linq iMessage number in E.164 format for `sms:` start links |
| `LINQ_API_KEY` | For live iMessage | Linq Partner API v3 bearer token for outbound chat replies |
| `LINQ_WEBHOOK_SECRET` | For live iMessage | Standard Webhooks signing secret (`whsec_...`) for `/api/linq/webhook` |
| `GEMINI_API_KEY` | Recommended | Google Gemini API key for NLP parsing, Vision checks, and diss lyrics |
| `GEMINI_MODEL` | Optional | Model override (defaults to `gemini-3.5-flash-lite`) |
| `ELEVENLABS_API_KEY` | Optional | Enables studio character voice on `/api/diss-audio` (falls back to Web Speech) |
| `ELEVENLABS_VOICE_ID` | Optional | Custom voice ID override (defaults to Callum `N2lVS1w4EtoT3dr4eOWO`, fallback George) |
| `MS_INGEST_KEY` | Optional | Merry Shipmas server-side unique sender telemetry key |
| `SHELLED_API_URL` / `SHELLED_API_KEY` | Optional | Optional Shelled AI completion endpoint override |

### Local Setup

```bash
git clone https://github.com/gmepar/santas-ransom.git
cd santas-ransom
npm install
cp .env.example .env.local
npm run dev
```

</details>

---

<div align="center">

Built by **Giorgi Meparishvili** ([@gmepar](https://github.com/gmepar)) for **Merry Shipmas 2026**.  
[Live App](https://santas-ransom.vercel.app) · [GitHub](https://github.com/gmepar)

</div>
