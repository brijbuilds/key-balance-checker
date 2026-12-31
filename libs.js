
const CDN = (p) => `https://esm.sh/${p}`;
let libs = null;
async function loadLibs() {
  if (libs) return libs;
  const [secpMod, sha256Mod, ripemdMod, sha3Mod, baseMod] = await Promise.all([
    import(CDN('@noble/curves@1.4.2/secp256k1')),
    import(CDN('@noble/hashes@1.5.0/sha256')),
    import(CDN('@noble/hashes@1.5.0/ripemd160')),
    import(CDN('@noble/hashes@1.5.0/sha3')),
    import(CDN('@scure/base@1.1.9')),
  ]);
  const sha256 = sha256Mod.sha256 || sha256Mod.default || sha256Mod;
  libs = {
    secp256k1: secpMod.secp256k1 || secpMod.default || secpMod,
    sha256,
    ripemd160: ripemdMod.ripemd160 || ripemdMod.default || ripemdMod,
    keccak_256: sha3Mod.keccak_256 || sha3Mod.default || sha3Mod,
    base: baseMod,
    b58c: baseMod.base58check(sha256),
  };
  return libs;
}

// ---- secp256k1 constants ----
const N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;
const P = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2Fn;

// ---- byte helpers ----
const hex = (bytes) => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
const bytesFromHex = (h) => {
  h = h.replace(/^0x/i, '');
  if (h.length % 2) h = '0' + h;
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
};
function concatBytes(...arrs) {
  const len = arrs.reduce((a, x) => a + x.length, 0);
  const r = new Uint8Array(len);
  let o = 0;
  for (const a of arrs) { r.set(a, o); o += a.length; }
  return r;
}
function bigTo32(n) {
  const out = new Uint8Array(32);
  for (let i = 31; i >= 0; i--) { out[i] = Number(n & 0xffn); n >>= 8n; }
  return out;
}
function bytesToBig(b) {
  let n = 0n;
  for (const x of b) n = (n << 8n) | BigInt(x);
  return n;
}

export { loadLibs, N, P, hex, bytesFromHex, concatBytes, bigTo32, bytesToBig };
