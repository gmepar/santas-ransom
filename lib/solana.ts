import { randomBytes } from "node:crypto";
import { renderQrSvg } from "./qr";
import type { SolanaReceipt, SolanaStakeIntent } from "./types";

const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

const DEFAULT_ESCROW_PUBKEY =
  process.env.SOLANA_ESCROW_PUBKEY ||
  "SntRnsm7xQ4vK9pL2mN8wB5cD6fG3hJ1kM4nP9qR2vX";

function randomBase58(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += BASE58_ALPHABET[bytes[i] % BASE58_ALPHABET.length];
  }
  return out;
}

export function createStakeIntent(params: {
  goal: string;
  stakeSol: number;
  ransomId?: string;
}): SolanaStakeIntent {
  const amount = Math.max(0.01, Number(params.stakeSol) || 0.1);
  const reference = randomBase58(32);
  const intentId = `INT-${randomBase58(8).toUpperCase()}`;
  const label = encodeURIComponent("Santa's Ransom");
  const shortGoal = params.goal.trim().slice(0, 40) || "Deadline Pact";
  const message = encodeURIComponent(
    `${params.ransomId ? `${params.ransomId}: ` : ""}${shortGoal}`
  );
  const payUrl = `solana:${DEFAULT_ESCROW_PUBKEY}?amount=${amount}&reference=${reference}&label=${label}&message=${message}`;

  return {
    mode: process.env.SOLANA_ESCROW_PUBKEY ? "devnet-live" : "devnet-mock",
    intentId,
    escrowPubkey: DEFAULT_ESCROW_PUBKEY,
    amountSol: amount,
    payUrl,
    qrSvg: renderQrSvg(payUrl, 184),
    reference,
    createdAt: new Date().toISOString(),
  };
}

export function confirmEscrowLock(params: {
  intentId?: string;
  stakeSol: number;
  goal: string;
  ransomId: string;
}): SolanaReceipt {
  const intent = createStakeIntent({
    goal: params.goal,
    stakeSol: params.stakeSol,
    ransomId: params.ransomId,
  });
  const txSignature = randomBase58(64);

  return {
    mode: intent.mode,
    intentId: params.intentId || intent.intentId,
    escrowPubkey: intent.escrowPubkey,
    payUrl: intent.payUrl,
    txSignature,
    status: "LOCKED",
    amountSol: intent.amountSol,
    recipientLabel: "North Pole Escrow Vault (Devnet Mock)",
    timestamp: new Date().toISOString(),
    explorerUrl: `https://solscan.io/tx/${txSignature}?cluster=devnet`,
  };
}

export function refundToUser(receipt: SolanaReceipt): SolanaReceipt {
  const txSignature = randomBase58(64);
  return {
    ...receipt,
    txSignature,
    status: "REFUNDED",
    recipientLabel: "Original Staker Wallet (Devnet Mock)",
    timestamp: new Date().toISOString(),
    explorerUrl: `https://solscan.io/tx/${txSignature}?cluster=devnet`,
  };
}

export function slashToFriend(
  receipt: SolanaReceipt,
  friendName: string
): { receipt: SolanaReceipt; claimCode: string } {
  const txSignature = randomBase58(64);
  const claimCode = `CLM-${randomBase58(6).toUpperCase()}`;
  return {
    receipt: {
      ...receipt,
      txSignature,
      status: "SLASHED",
      recipientLabel: `${friendName} (Escrow Payout)`,
      timestamp: new Date().toISOString(),
      explorerUrl: `https://solscan.io/tx/${txSignature}?cluster=devnet`,
    },
    claimCode,
  };
}
