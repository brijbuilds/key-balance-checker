// ---- 4. balance helpers (same public RPCs and USDC contracts as the seed site) ----
const EVM_CHAINS = [
  { name: 'Ethereum', rpcs: ['https://ethereum-rpc.publicnode.com', 'https://eth.llamarpc.com'], sym: 'ETH', exp: 'https://etherscan.io/address/' },
  { name: 'BNB Chain', rpcs: ['https://bsc-rpc.publicnode.com', 'https://bsc-dataseed.binance.org'], sym: 'BNB', exp: 'https://bscscan.com/address/' },
  { name: 'Polygon', rpcs: ['https://polygon-bor-rpc.publicnode.com', 'https://polygon-rpc.com'], sym: 'POL', exp: 'https://polygonscan.com/address/' },
  { name: 'Arbitrum', rpcs: ['https://arbitrum-one-rpc.publicnode.com', 'https://arb1.arbitrum.io/rpc'], sym: 'ETH', exp: 'https://arbiscan.io/address/' },
  { name: 'Optimism', rpcs: ['https://optimism-rpc.publicnode.com', 'https://mainnet.optimism.io'], sym: 'ETH', exp: 'https://optimistic.etherscan.io/address/' },
  { name: 'Base', rpcs: ['https://base-rpc.publicnode.com', 'https://mainnet.base.org'], sym: 'ETH', exp: 'https://basescan.org/address/' },
];
const USDC = {
  Ethereum: { addr: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', dec: 6 },
  'BNB Chain': { addr: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', dec: 18 },
  Polygon: { addr: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', dec: 6 },
  Arbitrum: { addr: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', dec: 6 },
  Optimism: { addr: '0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', dec: 6 },
  Base: { addr: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', dec: 6 },
};

async function rpcOne(url, method, params) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (j.error) throw new Error(j.error.message || 'rpc error');
  return j.result;
}
async function rpc(urls, method, params) {
  if (typeof urls === 'string') urls = [urls];
  let lastErr;
  for (const u of urls) {
    try { return await rpcOne(u, method, params); } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

// format raw integer units as decimal string with up to `maxFrac` decimals, no float rounding
function fmtUnits(raw, dec, maxFrac) {
  let v = BigInt(raw);
  if (v === 0n) return '0';
  const base = 10n ** BigInt(dec);
  const whole = v / base;
  let frac = (v % base).toString().padStart(dec, '0');
  // keep maxFrac digits but do not round; if any non-zero digit is cut, mark dust as < min
  const cut = frac.slice(maxFrac);
  frac = frac.slice(0, maxFrac).replace(/0+$/, '');
  if (whole === 0n && frac === '' && cut) return '<0.' + '0'.repeat(maxFrac - 1) + '1';
  return whole.toString() + (frac ? '.' + frac : '');
}

async function btcBalance(addr) {
  const r = await fetch(`https://mempool.space/api/address/${addr}`);
  if (!r.ok) throw new Error('mempool.space error (HTTP ' + r.status + ')');
  const j = await r.json();
  const sats = j.chain_stats.funded_txo_sum - j.chain_stats.spent_txo_sum;
  return { btc: sats / 1e8, sats, txs: j.chain_stats.tx_count };
}

async function evmBalance(chain, addr) {
  const hexBal = await rpc(chain.rpcs, 'eth_getBalance', [addr, 'latest']);
  const out = { nativeRaw: BigInt(hexBal) };
  if (USDC[chain.name]) {
    try {
      const data = '0x70a08231' + addr.slice(2).toLowerCase().padStart(64, '0');
      const res = await rpc(chain.rpcs, 'eth_call', [{ to: USDC[chain.name].addr, data }, 'latest']);
      out.usdcRaw = BigInt(res === '0x' || !res ? '0x0' : res);
    } catch (e) { out.usdcRaw = null; out.usdcErr = e.message || 'error'; }
  }
  return out;
}

export { EVM_CHAINS, USDC, fmtUnits, btcBalance, evmBalance };
