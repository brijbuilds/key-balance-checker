import { bigTo32 } from './libs.js';
import { randomPrivateKey } from './key.js';
import { run } from './ui.js';
import { runSelfTests } from './selftest.js';

const $ = (id) => document.getElementById(id);

$('gen').addEventListener('click', () => {
  $('keyin').value = '';
  try {
    const k = randomPrivateKey();
    run(bigTo32(k));
  } catch (e) {
    $('status').className = 'status err';
    $('status').textContent = 'Random key generate nahi hui: ' + (e.message || e);
  }
});
$('use').addEventListener('click', () => run($('keyin').value));
$('keyin').addEventListener('keydown', (e) => { if (e.key === 'Enter') run($('keyin').value); });

window.__selfTest = runSelfTests;
