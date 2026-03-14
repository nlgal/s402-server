/**
 * ENDPOINT: /api/text
 * Price: 500 sats
 *
 * AI text generation — takes a prompt, returns a completion
 * Uses OpenAI if OPENAI_API_KEY is set, otherwise falls back to a template response
 */

import { Router } from 'express';
import { requirePayment } from '../middleware/s402.js';

const router = Router();

router.post('/', requirePayment({ sats: 500 }), async (req, res) => {
  const { prompt, max_tokens = 500, quote_id } = req.body;

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid "prompt" field' });
  }

  try {
    let result;

    if (process.env.OPENAI_API_KEY) {
      // Real AI completion
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          max_tokens,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error?.message || 'OpenAI API error');
      }

      result = data.choices[0].message.content;
    } else {
      // Demo mode — no API key needed
      result = `[DEMO MODE — set OPENAI_API_KEY for real completions]\n\nYou asked: "${prompt}"\n\nThis is a placeholder response. Your payment of ${req.payment.amountSats} sats was verified successfully!`;
    }

    res.json({
      success: true,
      prompt,
      result,
      model: process.env.OPENAI_API_KEY ? 'gpt-4o-mini' : 'demo',
      paid_sats: req.payment.amountSats,
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
