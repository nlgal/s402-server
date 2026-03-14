/**
 * Spark wallet singleton — initialized once at startup
 */

import { SparkWallet } from '@buildonspark/spark-sdk';

let _wallet = null;
let _sparkAddress = null;

export async function initSpark() {
  const mnemonic = process.env.SPARK_MNEMONIC;
  const network = process.env.SPARK_NETWORK || 'MAINNET';

  if (!mnemonic) {
    throw new Error(
      'SPARK_MNEMONIC not set. Run: node src/setup-wallet.js first.'
    );
  }

  const { wallet } = await SparkWallet.initialize({
    mnemonicOrSeed: mnemonic,
    options: { network },
  });

  _wallet = wallet;
  _sparkAddress = await wallet.getSparkAddress();

  console.log(`⚡ Spark wallet loaded — address: ${_sparkAddress}`);
  return { wallet: _wallet, sparkAddress: _sparkAddress };
}

export function getWallet() {
  if (!_wallet) throw new Error('Spark wallet not initialized');
  return _wallet;
}

export function getSparkAddress() {
  if (!_sparkAddress) throw new Error('Spark address not initialized');
  return _sparkAddress;
}
