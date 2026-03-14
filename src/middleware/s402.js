/**
 * S402 Payment Middleware
 *
 * Usage:
 *   router.post('/my-endpoint', requirePayment({ sats: 500 }), handler)
 *
 * Flow:
 *   1. Client POSTs without X-Spark-Payment → gets 402 + quote
 *   2. Client pays quote via Spark, gets txId
 *   3. Client POSTs again with X-Spark-Payment: <txId> and quote_id in body
 *   4. Middleware verifies payment, attaches quote to req.payment
 *   5. Handler runs normally
 */

import { createQuote, verifyAndConsumePayment } from '../payment-store.js';
import { getWallet, getSparkAddress } from '../spark-provider.js';

export function requirePayment({ sats }) {
  return async (req, res, next) => {
    const paymentHeader = req.headers['x-spark-payment'];
    const quoteId = req.body?.quote_id;

    // Step 2: Payment provided — verify it
    if (paymentHeader && quoteId) {
      try {
        const wallet = getWallet();
        const quote = await verifyAndConsumePayment(wallet, quoteId, paymentHeader);
        req.payment = quote;
        return next();
      } catch (err) {
        return res.status(402).json({
          error: err.message,
          code: err.message.split(':')[0],
        });
      }
    }

    // Step 1: No payment — issue a quote
    const sparkAddress = getSparkAddress();
    const quote = createQuote({
      amountSats: sats,
      sparkAddress,
      endpoint: req.path,
    });

    return res.status(402).json({
      error: 'Payment Required',
      payment: {
        quote_id: quote.quoteId,
        amount_sats: sats,
        spark_address: sparkAddress,
        expires_at: quote.expiresAt,
        instructions: [
          `1. Send ${sats} sats to: ${sparkAddress}`,
          `2. Get the transaction ID from your Spark wallet`,
          `3. Retry this request with headers:`,
          `   X-Spark-Payment: <txId>`,
          `   And add "quote_id": "${quote.quoteId}" to your request body`,
        ].join('\n'),
      },
    });
  };
}
