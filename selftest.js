import { loadLibs, N, bytesFromHex, concatBytes, bytesToBig } from './libs.js';
import { randomPrivateKey, parsePrivateKey, derive } from './key.js';

// ---- self-test hook (no secrets, only public known vectors) ----
async function runSelfTests() {
  const L = await loadLibs();
  const results = {};
  const one = await derive(1n);
  results.key1_pub = one.pubCompressed === '0x0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798';
  results.key1_legacy = one.legacy === '1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH';
  results.key1_wif = one.wif === 'KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn';
  results.key1_evm = one.evm === '0x7E5F4552091A69125d5DfCb7b8C2659029395Bdf';
  results.key1_segwit = one.segwit === 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4';
  // Well-known key 2
  const two = await derive(2n);
  results.key2_legacy = two.legacy === '1cMh228HTCiwS8ZsaakH8A8wze1JR5ZsP';
  // BIP86 internal key -> taproot output key/address vector
  try {
    const sha256 = L.sha256;
    const internal = bytesFromHex('cc8a4bc64d897bddc5fbc2f670f7a8ba0b386779106cf1223c6fc5d7cd6fc115');
    const tagHash = sha256(new TextEncoder().encode('TapTweak'));
    const t = bytesToBig(sha256(concatBytes(tagHash, tagHash, internal)));
    const Pt = L.secp256k1.ProjectivePoint.fromHex(concatBytes(new Uint8Array([0x02]), internal));
    const Q = Pt.add(L.secp256k1.ProjectivePoint.BASE.multiply(t));
    const outKey = Q.toRawBytes(true).slice(1);
    const addr = L.base.bech32m.encode('bc', [1, ...L.base.bech32m.toWords(outKey)]);
    results.taproot_bip86 = addr === 'bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr';
  } catch (e) { results.taproot_bip86 = false; results.taproot_err = String(e); }
  // validation checks
  const rejects = (fn) => { try { fn(); return false; } catch (e) { return true; } };
  results.reject_zero = rejects(() => parsePrivateKey('0')) && rejects(() => parsePrivateKey('0x' + '0'.repeat(64)));
  results.reject_n = rejects(() => parsePrivateKey(N.toString(10))) && rejects(() => parsePrivateKey('0x' + N.toString(16)));
  results.reject_bad = rejects(() => parsePrivateKey('hello'));
  results.accept_n_minus_1 = parsePrivateKey((N - 1n).toString(16)) === N - 1n;
  results.accept_dec = parsePrivateKey('1') === 1n;
  // random key range
  let rndOk = true;
  for (let i = 0; i < 50; i++) { const k = randomPrivateKey(); if (!(k >= 1n && k < N)) rndOk = false; }
  results.random_in_range = rndOk;
  return results;
}

export { runSelfTests };
