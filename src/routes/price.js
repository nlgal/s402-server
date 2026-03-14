/**
 * ENDPOINT: /api/price
 * Price: 200 sats
 *
 * Returns current crypto prices — BTC, ETH, SOL, and any symbol you request
 * Uses CoinGecko's free public API (no key needed)
 */

import { Router } from 'express';
import { requirePayment } from '../middleware/s402.js';

const router = Router();

const COINGECKO_IDS = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  SOL: 'solana',
  DOGE: 'dogecoin',
  ADA: 'cardano',
  MATIC: 'matic-network',
  AVAX: 'avalanche-2',
  LINK: 'chainlink',
};

router.post('/', requirePayment({ sats: 200 }), async (req, res) => {
  const { symbols = ['BTC', 'ETH'], currency = 'usd', quote_id } = req.body;

  const symbolList = Array.isArray(symbols) ? symbols : [symbols];
  const unknownSymbols = symbolList.filter(s => !COINGECKO_IDS[s.toUpperCase()]);

  if (unknownSymbols.length > 0) {
    return res.status(400).json({
      error: `Unknown symbols: ${unknownSymbols.join(', ')}`,
      supported: Object.keys(COINGECKO_IDS),
    });
  }

  try {
    const ids = symbolList.map(s => COINGECKO_IDS[s.toUpperCase()]).join(',');
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=${currency}&include_24hr_change=true&include_last_updated_at=true`;

    const response = await fetch(url);
    const data = await response.json();

    // Reshape response to use symbols instead of CoinGecko IDs
    const prices = {};
    symbolList.forEach(symbol => {
      const geckoId = COINGECKO_IDS[symbol.toUpperCase()];
      prices[symbol.toUpperCase()] = {
        price: data[geckoId]?.[currency],
        change_24h: data[geckoId]?.[`${currency}_24h_change`],
        last_updated: data[geckoId]?.last_updated_at
          ? new Date(data[geckoId].last_updated_at * 1000).toISOString()
          : null,
      };
    });

    res.json({
      success: true,
      currency: currency.toUpperCase(),
      prices,
      paid_sats: req.payment.amountSats,
      timestamp: new Date().toISOString(),
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
