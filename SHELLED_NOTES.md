# Shelled AI Power-Up Notes (Santa's Ransom)

Keep private product bugs inside the private Merry Shipmas submission feedback box (never in public gallery cards).

## Isolated Module Boundary
- Backend adapter: `lib/shelled.ts` (`evaluateProofWithShelled`, `generateDissTrackWithShelled`, `buildNaughtyReceipt`)
- Frontend exhibit: `components/DissReceipt.tsx` (Rudolph's retro cassette Diss Tape player with optional ElevenLabs audio + built-in 92 BPM Web Audio / Web Speech fallback and downloadable parchment thermal Naughty/Nice receipt slip)

## 1. Exact Request (Ready to Run in `app.shelled.ai` for Verifiable Proof)
Paste this prompt into `app.shelled.ai` to produce a verifiable Shelled preview link (`app.shelled.ai/share/...`), screenshot, or replacement commit for `components/DissReceipt.tsx`:

```text
Build a single self-contained React/TypeScript component called DissReceipt for "Santa's Ransom" in a Warm Cozy Pixel Noir style (mahogany #1E140E cassette deck, warm parchment #F7EAD7 receipt slip, antique brass #8C6239 / #D9A05B borders with 4px 4px 0 #070402 pixel shadows, crimson #D9383A, amber gold #F5B841, mint #4CD4A9, Silkscreen display headers, IBM Plex Mono tabular numerals, zero gradients, zero emojis).

Props:
- ransomId: string
- dissTrack?: { title: string; bpm: number; bars: string[]; summaryLine: string; engine: "gemini-2.5-flash" | "shelled-ai" | "local-fallback"; audioUrl?: string }
- receipt?: { receiptNo: string; issuedAt: string; verdict: "NICE" | "NAUGHTY"; goal: string; heatLevel: "MILD" | "SPICY" | "NUCLEAR"; outcomeLine: string; santaNote: string; engine: "gemini-2.5-flash" | "shelled-ai" | "local-fallback" }

Required interactive states & edge cases:
1. Playable audio engine: try POST /api/diss-audio for voice audio if available, otherwise synthesize a 92 BPM boom-bap drum + sleigh-bell beat in Web Audio API synchronized with Web Speech API vocal delivery of each bar.
2. Live bar highlighting (01..08), Beat Only vs Beat+Voice toggle, clean Stop cleanup on unmount, graceful error state if browser blocks autoplay.
3. Perforated thermal receipt slip with verdict badge (NICE LIST / NAUGHTY LIST), heat level, outcome summary, and a working Download Receipt (.txt) button.
```

## 2. What Worked in v1
- Keeping Shelled logic strictly behind `lib/shelled.ts` and `components/DissReceipt.tsx` cleanly decouples the diss receipt UI from the Gemini + Linq Partner API v3 backend.
- Built-in Web Audio 92 BPM procedural beat + Web Speech fallback and downloadable `.txt` thermal receipt work cleanly even when optional external audio keys are unset.

## 3. Reproducible Issue / Environment Notes
- Public unauthenticated API/MCP endpoints for Shelled AI (`app.shelled.ai`) require signing into an interactive ASI:One account inside `app.shelled.ai`.
- Before final submission, run the prompt in Section 1 inside `https://app.shelled.ai`, capture a share link / commit / screenshot, and complete the 3-field private receipt inside `app.merryshipmas.com`.
