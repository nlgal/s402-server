/**
 * ENDPOINT: /api/wallet (public — no payment)
 * Returns server wallet info and current balance
 * Useful for clients to know where to send payments
 */

import { Router } from 'express';
import { getWallet, getSparkAddress } from '../spark-provider.js';

const router = Router();

// Public: show spark address + available endpoints + pricing
router.get('/info', async (req, res) => {
  const sparkAddress = getSparkAddress();

  res.json({
    server: 'S402 BTC API Server',
    version: '1.0.0',
    spark_address: sparkAddress,
    endpoints: [
      {
        path: '/api/echo',
        method: 'POST',
        description: 'Echo any JSON payload back — for testing',
        price_sats: 100,
      },
      {
        path: '/api/price',
        method: 'POST',
        description: 'Live crypto prices (BTC, ETH, SOL, etc.)',
        price_sats: 200,
      },
      {
        path: '/api/text',
        method: 'POST',
        description: 'AI text generation (GPT-4o-mini)',
        price_sats: 500,
      },
    ],
    payment_instructions: {
      step1: 'POST to any endpoint without X-Spark-Payment to get a quote',
      step2: 'Send the quoted amount in sats to spark_address via Spark wallet',
      step3: 'Retry with headers: X-Spark-Payment: <txId> and "quote_id" in body',
      quote_ttl_minutes: 5,
    },
  });
});

// Public: current balance (so you can track earnings)
router.get('/balance', async (req, res) => {
  try {
    const wallet = getWallet();
    const balance = await wallet.getBalance();

    res.json({
      balance_sats: balance.balance,
      balance_btc: (balance.balance / 100_000_000).toFixed(8),
      spark_address: getSparkAddress(),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
