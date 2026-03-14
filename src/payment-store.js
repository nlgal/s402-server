/**
 * In-memory quote/payment store
 * In production, swap this for Redis or a database
 */

import { randomUUID } from 'crypto';

// Map of quoteId -> quote object
const quotes = new Map();

// Track used tx IDs to prevent replay attacks
const usedTxIds = new Set();

const QUOTE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export function createQuote({ amountSats, sparkAddress, endpoint }) {
  const quoteId = `q_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const expiresAt = Date.now() + QUOTE_TTL_MS;

  const quote = {
    quoteId,
    amountSats,
    sparkAddress,
    endpoint,
    status: 'pending',
    createdAt: Date.now(),
    expiresAt,
    txId: null,
  };

  quotes.set(quoteId, quote);

  // Auto-expire
  setTimeout(() => {
    const q = quotes.get(quoteId);
    if (q && q.status === 'pending') {
      quotes.delete(quoteId);
    }
  }, QUOTE_TTL_MS + 1000);

  return quote;
}

export function getQuote(quoteId) {
  return quotes.get(quoteId) || null;
}

export async function verifyAndConsumePayment(wallet, quoteId, txId) {
  const quote = getQuote(quoteId);

  if (!quote) throw new Error('QUOTE_NOT_FOUND');
  if (quote.status !== 'pending') throw new Error('QUOTE_ALREADY_USED');
  if (Date.now() > quote.expiresAt) throw new Error('QUOTE_EXPIRED');
  if (usedTxIds.has(txId)) throw new Error('TX_ALREADY_USED');

  // Verify on-chain via Spark SDK
  try {
    const tx = await wallet.getTransfer(txId);

    if (!tx) throw new Error('PAYMENT_NOT_FOUND');

    // Check recipient matches our spark address
    if (tx.receiverSparkAddress && tx.receiverSparkAddress !== quote.sparkAddress) {
      throw new Error('PAYMENT_WRONG_RECIPIENT');
    }

    // Check amount — must be at least what we quoted
    const paidSats = tx.totalValue ?? tx.amountSats ?? 0;
    if (paidSats < quote.amountSats) {
      throw new Error(`PAYMENT_INSUFFICIENT — expected ${quote.amountSats} sats, got ${paidSats}`);
    }

  } catch (err) {
    // If the error is ours, rethrow it; otherwise wrap it
    if (err.message.startsWith('PAYMENT_') || err.message.startsWith('QUOTE_') || err.message.startsWith('TX_')) {
      throw err;
    }
    throw new Error(`PAYMENT_VERIFY_FAILED: ${err.message}`);
  }

  // Mark as consumed
  quote.status = 'paid';
  quote.txId = txId;
  usedTxIds.add(txId);

  return quote;
}

export function getStats() {
  const all = [...quotes.values()];
  return {
    totalQuotes: all.length,
    pendingQuotes: all.filter(q => q.status === 'pending').length,
    paidQuotes: all.filter(q => q.status === 'paid').length,
    totalTxIds: usedTxIds.size,
  };
}
