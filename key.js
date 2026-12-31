import { loadLibs, N, hex, concatBytes, bigTo32, bytesToBig } from './libs.js';

// ---- 1. secure random key with rejection sampling: 1 <= k < n ----
function randomPrivateKey() {
  const buf = new Uint8Array(32);
  while (true) {
    crypto.getRandomValues(buf);
    const k = bytesToBig(buf);
    if (k >= 1n && k < N) return k;
  }
}

// ---- 2. parse and validate user key (hex or decimal) ----
function parsePrivateKey(input) {
  const s = input.trim();
  if (!s) throw new Error('Private key daalo pehle (hex ya decimal).');
  let k;
  if (/^0x[0-9a-fA-F]+$/.test(s) || /^[0-9a-fA-F]{64}$/.test(s)) {
    const h = s.replace(/^0x/i, '');
    if (h.length > 64) throw new Error('Hex key 64 characters se lambi nahi honi chahiye.');
    k = BigInt('0x' + h);
  } else if (/^[0-9]+$/.test(s)) {
    k = BigInt(s);
  } else {
    throw new Error('Format galat hai. 64-character hex (0x optional) ya decimal number daalo.');
  }
  if (k < 1n) throw new Error('Key 1 se choti hai. Valid key 1 <= k < n hoti hai.');
  if (k >= N) throw new Error('Key secp256k1 order n ke barabar ya usse badi hai. Valid key 1 <= k < n hoti hai.');
  return k;
}

// ---- 3. derive everything ----
async function derive(k) {
  const L = await loadLibs();
  const privBytes = bigTo32(k);
  const pubCompressed = L.secp256k1.getPublicKey(privBytes, true);
  const pubUncompressed = L.secp256k1.getPublicKey(privBytes, false);

  // WIF compressed: base58check(0x80 || key || 0x01)
  const wif = L.b58c.encode(concatBytes(new Uint8Array([0x80]), privBytes, new Uint8Array([0x01])));

  // Bitcoin P2PKH (legacy, 1...)
  const h160 = L.ripemd160(L.sha256(pubCompressed));
  const legacy = L.b58c.encode(concatBytes(new Uint8Array([0x00]), h160));

  // Bitcoin P2WPKH (native SegWit, bc1q...)
  const segwit = L.base.bech32.encode('bc', [0, ...L.base.bech32.toWords(h160)]);

  // Bitcoin P2TR (Taproot, bc1p...): key-path with no script tree
  let taproot = null;
  try {
    const internal = pubCompressed.slice(1); // x-only, 32 bytes
    const tagHash = L.sha256(new TextEncoder().encode('TapTweak'));
    const tweakHash = L.sha256(concatBytes(tagHash, tagHash, internal));
    const t = bytesToBig(tweakHash);
    if (t < N) {
      const Q = L.secp256k1.ProjectivePoint.fromHex(pubCompressed).add(L.secp256k1.ProjectivePoint.BASE.multiply(t));
      if (!Q.equals(L.secp256k1.ProjectivePoint.ZERO)) {
        const outKey = Q.toRawBytes(true).slice(1);
        taproot = L.base.bech32m.encode('bc', [1, ...L.base.bech32m.toWords(outKey)]);
      }
    }
  } catch (e) { taproot = null; }

  // Ethereum / EVM address: keccak256(uncompressed pubkey without 0x04), last 20 bytes, EIP-55 checksum
  const evmLower = '0x' + hex(L.keccak_256(pubUncompressed.slice(1)).slice(-20));
  const evmHash = hex(L.keccak_256(new TextEncoder().encode(evmLower.slice(2))));
  let evm = '0x';
  for (let i = 0; i < 40; i++) {
    const c = evmLower[2 + i];
    evm += parseInt(evmHash[i], 16) >= 8 ? c.toUpperCase() : c;
  }

  return {
    privHex: hex(privBytes),
    privDec: k.toString(10),
    wif,
    pubCompressed: '0x' + hex(pubCompressed),
    pubUncompressed: '0x' + hex(pubUncompressed),
    legacy, segwit, taproot, evm,
  };
}

export { randomPrivateKey, parsePrivateKey, derive };
