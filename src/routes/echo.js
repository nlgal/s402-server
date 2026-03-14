/**
 * ENDPOINT: /api/echo
 * Price: 100 sats (~free tier, good for testing)
 *
 * Echoes back any JSON you send it — useful to prove the payment flow works
 */

import { Router } from 'express';
import { requirePayment } from '../middleware/s402.js';

const router = Router();

router.post('/', requirePayment({ sats: 100 }), async (req, res) => {
  const { quote_id, ...userPayload } = req.body;

  res.json({
    success: true,
    message: 'Payment verified — here is your echo!',
    you_sent: userPayload,
    paid_sats: req.payment.amountSats,
    quote_id: req.payment.quoteId,
    tx_id: req.payment.txId,
  });
});

export default router;
