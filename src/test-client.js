/**
 * S402 Test Client
 * Tests the full payment flow locally (REGTEST mode)
 *
 * Usage: node src/test-client.js
 *
 * This simulates what an AI agent or API caller would do:
 * 1. Hit endpoint → get 402 + quote
 * 2. Pay via Spark
 * 3. Retry with payment proof
 */

import 'dotenv/config';
import { SparkWallet } from '@buildonspark/spark-sdk';

const SERVER = `http://localhost:${process.env.PORT || 3000}`;
const NETWORK = process.env.SPARK_NETWORK || 'MAINNET';

async function testFlow() {
  console.log('\n🧪 S402 Test Client');
  console.log('===================');
  console.log(`Server: ${SERVER}`);
  console.log(`Network: ${NETWORK}\n`);

  // ── Step 1: Check server info ──────────────────────────────────────────
  console.log('1️⃣  Fetching server info...');
  const infoRes = await fetch(`${SERVER}/api/wallet/info`);
  const info = await infoRes.json();
  console.log('   Server Spark address:', info.spark_address);
  console.log('   Endpoints:', info.endpoints.map(e => `${e.path} (${e.price_sats} sats)`).join(', '));

  // ── Step 2: Hit /api/price without payment ──────────────────────────────
  console.log('\n2️⃣  Calling /api/price without payment (should get 402)...');
  const step1Res = await fetch(`${SERVER}/api/price`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbols: ['BTC', 'ETH'] }),
  });

  console.log('   Status:', step1Res.status, '(expected: 402)');
  const step1Data = await step1Res.json();
  console.log('   Quote ID:', step1Data.payment?.quote_id);
  console.log('   Amount:', step1Data.payment?.amount_sats, 'sats');
  console.log('   Pay to:', step1Data.payment?.spark_address);

  if (step1Res.status !== 402) {
    console.error('   ❌ Expected 402, got', step1Res.status);
    process.exit(1);
  }

  const { quote_id, spark_address, amount_sats } = step1Data.payment;

  // ── Step 3: Pay from a test wallet ──────────────────────────────────────
  console.log('\n3️⃣  Setting up payer wallet...');

  if (NETWORK !== 'REGTEST') {
    console.log('\n   ⚠️  MAINNET mode detected.');
    console.log('   To test the full flow, either:');
    console.log('     a) Set SPARK_NETWORK=REGTEST in .env for free testnet sats');
    console.log(`     b) Use your real Spark wallet to send ${amount_sats} sats to:`);
    console.log(`        ${spark_address}`);
    console.log(`        Then run with txId: node src/pay-and-call.js <txId> ${quote_id}`);
    return;
  }

  // REGTEST only — create a fresh payer wallet
  const { wallet: payerWallet } = await SparkWallet.initialize({
    options: { network: 'REGTEST' },
  });

  const payerBalance = await payerWallet.getBalance();
  console.log('   Payer balance:', payerBalance.balance, 'sats');

  if (payerBalance.balance < amount_sats) {
    console.log(`\n   ⚠️  Payer wallet needs ${amount_sats} sats.`);
    console.log('   Fund it using the Spark REGTEST faucet first.');
    console.log('   Payer address:', await payerWallet.getSparkAddress());
    return;
  }

  console.log('   Sending payment...');
  const transfer = await payerWallet.transfer({
    receiverSparkAddress: spark_address,
    amountSats: amount_sats,
  });

  const txId = transfer.id;
  console.log('   ✅ Payment sent! txId:', txId);

  // ── Step 4: Retry with payment proof ──────────────────────────────────
  console.log('\n4️⃣  Retrying /api/price with payment proof...');
  const step2Res = await fetch(`${SERVER}/api/price`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Spark-Payment': txId,
    },
    body: JSON.stringify({
      symbols: ['BTC', 'ETH'],
      quote_id,
    }),
  });

  console.log('   Status:', step2Res.status, '(expected: 200)');
  const step2Data = await step2Res.json();
  console.log('   Response:', JSON.stringify(step2Data, null, 2));

  if (step2Res.status === 200) {
    console.log('\n✅ Full payment flow working! You earned', amount_sats, 'sats.');
  } else {
    console.error('\n❌ Payment verification failed:', step2Data);
  }
}

testFlow().catch(console.error);
