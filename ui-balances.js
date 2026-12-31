import { EVM_CHAINS, USDC, fmtUnits, btcBalance, evmBalance } from './balances.js';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function loadBalances(d, isCurrent) {
const setBal = (id, main, sub, zero) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = 'bal' + (zero ? ' zero' : '');
  el.innerHTML = esc(main) + (sub ? `<small>${esc(sub)}</small>` : '');
};

// BTC balances
for (const [type, id, addr] of [['legacy', 'b-legacy', d.legacy], ['segwit', 'b-segwit', d.segwit], ['taproot', 'b-taproot', d.taproot]]) {
  if (!addr) continue;
  btcBalance(addr).then(r => {
    if (!isCurrent()) return;
    if (r.sats > 0) setBal(id, r.btc.toFixed(8).replace(/0+$/, '').replace(/\.$/, '') + ' BTC', r.sats + ' sats', false);
    else setBal(id, 'No balance', '0 BTC', true);
  }).catch(e => {
    if (!isCurrent()) return;
    const el = document.getElementById(id);
    if (el) { el.className = 'bal err'; el.textContent = 'error: ' + (e.message || 'failed'); }
  });
}

// EVM chains
const tbl = document.getElementById('evm-table');
EVM_CHAINS.forEach(chain => {
  const tr = document.createElement('tr');
  tr.innerHTML = `<td class="chain">${esc(chain.name)}</td><td class="addr"><a href="${esc(chain.exp)}${esc(d.evm)}" target="_blank" rel="noopener">${esc(d.evm.slice(0, 10) + '...' + d.evm.slice(-6))}</a></td><td class="bal">loading...</td>`;
  tbl.appendChild(tr);
  const td = tr.querySelector('td.bal');
  evmBalance(chain, d.evm).then(r => {
    if (!isCurrent()) return;
    const sym = chain.sym;
    const cfg = USDC[chain.name];
    const native = fmtUnits(r.nativeRaw, 18, 6);
    const nativeTxt = native + ' ' + sym;
    let usdcTxt;
    if (!cfg) usdcTxt = '';
    else if (r.usdcRaw == null) usdcTxt = 'USDC error: ' + (r.usdcErr || 'failed');
    else usdcTxt = fmtUnits(r.usdcRaw, cfg.dec, 6) + ' USDC';
    const zero = r.nativeRaw === 0n && cfg && r.usdcRaw === 0n;
    if (zero) { td.className = 'bal zero'; td.innerHTML = 'No balance<small>0 ' + esc(sym) + ' + 0 USDC</small>'; }
    else {
      td.className = 'bal';
      td.innerHTML = esc(nativeTxt) + '<small>' + esc(usdcTxt) + '</small>';
    }
  }).catch(e => {
    if (!isCurrent()) return;
    td.className = 'bal err';
    td.textContent = 'error: ' + (e.message || 'failed');
  });
});
}

export { loadBalances };
