# Shelled AI Power-Up Notes (Santa's Ransom)

Keep private product bugs inside the private Merry Shipmas submission feedback box (never in public gallery cards).

## Isolated Module Boundary
- Backend adapter: `lib/shelled.ts` (`evaluateProofWithShelled`, `generateDissTrackWithShelled`, `buildNaughtyReceipt`)
- Frontend exhibit: `components/DissReceipt.tsx` (playable 92 BPM boom-bap Web Audio + Web Speech diss track player and downloadable thermal Naughty/Nice receipt slip)

## 1. Exact Request (Ready to Run in `app.shelled.ai` for Verifiable Proof)
Paste this prompt into `app.shelled.ai` to produce a verifiable Shelled preview link (`app.shelled.ai/share/...`), screenshot, or replacement commit for `components/DissReceipt.tsx`:

```text
Build a single self-contained React/TypeScript component called DissReceipt for "Santa's Ransom" in a Warm Cozy Pixel Noir style (mahogany #1E140E cassette deck, warm parchment #F7EAD7 receipt slip, antique brass #8C6239 / #D9A05B borders with 4px 4px 0 #070402 pixel shadows, crimson #D9383A, amber gold #F5B841, mint #4CD4A9, Silkscreen display headers, IBM Plex Mono tabular numerals, zero gradients, zero emojis).

Props:
- ransomId: string
- dissTrack?: { title: string; bpm: number; bars: string[]; summaryLine: string; engine: "shelled-ai" | "local-fallback"; audioUrl?: string }
- receipt?: { receiptNo: string; issuedAt: string; verdict: "NICE" | "NAUGHTY"; goal: string; stakeSol: number; settlementLine: string; santaNote: string; engine: "shelled-ai" | "local-fallback" }
- solana: { txSignature: string; explorerUrl: string }

Required interactive states & edge cases:
1. Playable audio engine: if dissTrack.audioUrl is set render native audio controls; otherwise synthesize a 92 BPM boom-bap drum + sleigh-bell beat in Web Audio API synchronized with Web Speech API vocal delivery of each bar.
2. Live bar highlighting (01..08), Beat Only vs Beat+Voice toggle, clean Stop cleanup on unmount, graceful error state if browser blocks autoplay.
3. Perforated thermal receipt slip with verdict badge (NICE LIST / NAUGHTY LIST), itemized SOL settlement, Devnet Solscan link, and a working Download Receipt (.txt) button.
```

## 2. What Worked in v1
- Keeping Shelled logic strictly behind `lib/shelled.ts` and `components/DissReceipt.tsx` cleanly decouples Santa's verdict, diss track generation, and thermal receipt rendering from the Linq brain (`lib/brain.ts`) and Solana escrow adapter (`lib/solana.ts`).
- `lib/shelled.ts` supports any OpenAI-compatible `SHELLED_API_URL` + `SHELLED_API_KEY` plus optional `SHELLED_VOICE_MCP_URL` / `SHELLED_MUSIC_MCP_URL` hooks with short timeouts (3.5s-4.5s) and deterministic zero-failure fallbacks (`local-fallback`).
- Built-in Web Audio 92 BPM procedural beat + Web Speech vocal player and downloadable `.txt` thermal receipt work offline in any modern browser with zero API keys.

## 3. Reproducible Issue / Environment Notes
- Public unauthenticated API/MCP endpoints for Shelled AI (`app.shelled.ai`) and external Voice/Music MCP servers are not exposed without signing into an interactive ASI:One account inside `app.shelled.ai`.
- Action required before final submission to satisfy the Shelled Power-Up proof gate:
  1. Sign in at `https://app.shelled.ai` with your free ASI:One account.
  2. Run the spec in Section 1 to generate a live `app.shelled.ai/share/...` preview link (or commit the Shelled-generated update to `components/DissReceipt.tsx`).
  3. Record any concrete wins or bugs you observe during that browser session in the 3-field private feedback form inside `app.merryshipmas.com`.
