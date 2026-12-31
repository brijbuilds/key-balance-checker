import { parsePrivateKey, derive } from './key.js';
import { loadBalances } from './ui-balances.js';

// ---- UI ----
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let runId = 0;

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent; btn.textContent = 'copied'; setTimeout(() => { btn.textContent = old; }, 1200);
  } catch (e) { btn.textContent = 'copy failed'; }
}
window.__copy = copyText;

function keyRow(label, id, value) {
  return `<tr><td class="chain">${esc(label)}</td><td class="key" id="${id}">${esc(value)}</td>
    <td><button class="copy" data-copy="${id}">copy</button></td></tr>`;
}

async function run(input) {
  const status = $('status'), out = $('out');
  const my = ++runId;
  out.innerHTML = '';
  status.className = 'status';
  status.textContent = 'key check kar raha hoon...';
  let k;
  try {
    k = parsePrivateKey(input);
    const d = await derive(k);
    if (my !== runId) return;
    status.className = 'status ok';
    status.textContent = 'Key valid hai (1 <= k < n). Addresses niche hain, balances load ho rahe hain...';

    const html = [];
    html.push(`<div class="card"><div class="group-title">Private key (kisi ko mat batao)</div>
      <table>
        <tr><th>Format</th><th>Value</th><th></th></tr>
        ${keyRow('Hex', 'k-hex', d.privHex)}
        ${keyRow('Decimal', 'k-dec', d.privDec)}
        ${keyRow('WIF (compressed)', 'k-wif', d.wif)}
        ${keyRow('Public key (compressed)', 'k-pub', d.pubCompressed)}
      </table></div>`);

    html.push(`<div class="card"><div class="group-title">Bitcoin addresses</div>
      <table>
        <tr><th>Type</th><th>Address</th><th>Balance</th></tr>
        <tr><td class="chain">Legacy P2PKH</td><td class="addr"><a href="https://mempool.space/address/${esc(d.legacy)}" target="_blank" rel="noopener">${esc(d.legacy)}</a></td><td class="bal" id="b-legacy">loading...</td></tr>
        <tr><td class="chain">SegWit P2WPKH</td><td class="addr"><a href="https://mempool.space/address/${esc(d.segwit)}" target="_blank" rel="noopener">${esc(d.segwit)}</a></td><td class="bal" id="b-segwit">loading...</td></tr>
        <tr><td class="chain">Taproot P2TR</td><td class="addr">${d.taproot ? `<a href="https://mempool.space/address/${esc(d.taproot)}" target="_blank" rel="noopener">${esc(d.taproot)}</a>` : 'not available for this key'}</td><td class="bal" id="b-taproot">${d.taproot ? 'loading...' : '-'}</td></tr>
      </table></div>`);

    html.push(`<div class="card"><div class="group-title">Ethereum / EVM address</div>
      <table>
        <tr><th>Address</th><th>Explorer</th></tr>
        <tr><td class="addr">${esc(d.evm)}<button class="copy" data-copy="evm-addr">copy</button><span id="evm-addr" style="display:none">${esc(d.evm)}</span></td>
        <td><a href="https://etherscan.io/address/${esc(d.evm)}" target="_blank" rel="noopener">etherscan</a></td></tr>
      </table>
      <div class="group-title" style="margin-top:16px">EVM chain balances (native + USDC)</div>
      <table id="evm-table">
        <tr><th>Chain</th><th>Address</th><th>Balance</th></tr>
      </table></div>`);

    out.innerHTML = html.join('');
    out.querySelectorAll('button.copy[data-copy]').forEach(b => {
      b.addEventListener('click', () => {
        const el = document.getElementById(b.dataset.copy);
        copyText(el ? el.textContent : '', b);
      });
    });

    loadBalances(d, () => my === runId);

  } catch (e) {
    status.className = 'status err';
    status.textContent = e.message || String(e);
  }
}

export { run };
