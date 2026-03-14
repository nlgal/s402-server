/**
 * S402 BTC-Earning API Server
 * Earns Bitcoin via pay-per-use endpoints on Spark Network
 *
 * Start: npm start
 * Dev:   npm run dev
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initSpark } from './spark-provider.js';
import { getStats } from './payment-store.js';

// Routes
import echoRouter from './routes/echo.js';
import textRouter from './routes/text.js';
import priceRouter from './routes/price.js';
import walletRouter from './routes/wallet.js';

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CORS_ORIGINS === '*'
    ? '*'
    : process.env.CORS_ORIGINS?.split(',') ?? '*',
}));

app.use(express.json());

// ── Routes ──────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    name: 'S402 BTC API Server',
    status: 'running',
    info: '/api/wallet/info',
    balance: '/api/wallet/balance',
    docs: 'https://github.com/utxodotfun/s402',
  });
});

app.use('/api/wallet', walletRouter);
app.use('/api/echo', echoRouter);
app.use('/api/text', textRouter);
app.use('/api/price', priceRouter);

// Stats endpoint (internal)
app.get('/api/stats', (req, res) => {
  res.json(getStats());
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Boot ────────────────────────────────────────────────────────────────────
async function start() {
  console.log('\n🔶 Starting S402 BTC API Server...');

  try {
    await initSpark();
  } catch (err) {
    console.error('\n❌ Failed to initialize Spark wallet:', err.message);
    console.error('   → Run: node src/setup-wallet.js\n');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`\n✅ Server running on http://localhost:${PORT}`);
    console.log(`   Info:    http://localhost:${PORT}/api/wallet/info`);
    console.log(`   Balance: http://localhost:${PORT}/api/wallet/balance\n`);
  });
}

start();
