/**
 * S402 Wallet Setup Script
 * Run once: node src/setup-wallet.js
 *
 * - If SPARK_MNEMONIC is set in .env, loads that wallet
 * - If not, generates a brand new wallet and prints the mnemonic to SAVE
 * - Prints your Spark address and deposit address
 */

import 'dotenv/config';
import { SparkWallet } from '@buildonspark/spark-sdk';
import { writeFileSync, existsSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ENV_PATH = join(__dirname, '..', '.env');

async function setupWallet() {
  const network = process.env.SPARK_NETWORK || 'MAINNET';
  const existingMnemonic = process.env.SPARK_MNEMONIC;

  console.log('\n🔶 S402 Spark Wallet Setup');
  console.log('==========================');
  console.log(`Network: ${network}\n`);

  try {
    const initOptions = {
      options: { network },
    };

    if (existingMnemonic && existingMnemonic.trim()) {
      console.log('Loading existing wallet from SPARK_MNEMONIC...');
      initOptions.mnemonicOrSeed = existingMnemonic.trim();
    } else {
      console.log('No mnemonic found — generating a NEW wallet...\n');
    }

    const { wallet, mnemonic } = await SparkWallet.initialize(initOptions);

    const sparkAddress = await wallet.getSparkAddress();
    const depositAddress = await wallet.getStaticDepositAddress();
    const balance = await wallet.getBalance();

    console.log('✅ Wallet ready!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    if (!existingMnemonic || !existingMnemonic.trim()) {
      console.log('🔑 YOUR MNEMONIC (SAVE THIS — never share it!):');
      console.log(`   ${mnemonic}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    }

    console.log('📬 Your Spark Address (share this to receive sats):');
    console.log(`   ${sparkAddress}\n`);

    console.log('🏦 Your Bitcoin Deposit Address (to fund from L1):');
    console.log(`   ${depositAddress}\n`);

    console.log(`💰 Current Balance: ${balance.balance} sats\n`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Auto-update .env file with mnemonic and address
    let envContent = '';

    if (existsSync(ENV_PATH)) {
      envContent = readFileSync(ENV_PATH, 'utf8');
    } else {
      // Copy from example
      const examplePath = join(__dirname, '..', '.env.example');
      if (existsSync(examplePath)) {
        envContent = readFileSync(examplePath, 'utf8');
      }
    }

    // Update or add SPARK_MNEMONIC
    if (mnemonic && (!existingMnemonic || !existingMnemonic.trim())) {
      if (envContent.includes('SPARK_MNEMONIC=')) {
        envContent = envContent.replace(/SPARK_MNEMONIC=.*/, `SPARK_MNEMONIC=${mnemonic}`);
      } else {
        envContent += `\nSPARK_MNEMONIC=${mnemonic}`;
      }
    }

    // Update or add SPARK_ADDRESS
    if (envContent.includes('SPARK_ADDRESS=')) {
      envContent = envContent.replace(/SPARK_ADDRESS=.*/, `SPARK_ADDRESS=${sparkAddress}`);
    } else {
      envContent += `\nSPARK_ADDRESS=${sparkAddress}`;
    }

    writeFileSync(ENV_PATH, envContent);
    console.log('✅ .env file updated with your wallet details.\n');
    console.log('➡️  Next step: fund your wallet, then run: npm start\n');

  } catch (err) {
    console.error('❌ Error setting up wallet:', err.message);
    process.exit(1);
  }
}

setupWallet();
