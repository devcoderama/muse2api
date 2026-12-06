/* ================= Basics ================= */
const $ = id => document.getElementById(id);
const KEY_STORE = 'muse2api_key';
let KEY = localStorage.getItem(KEY_STORE) || new URLSearchParams(location.search).get('key') || '';
$('key').value = KEY;
$('dBase').textContent = location.origin + '/v1';

/* Login state: controls the notice bar and Key input highlight */
let authOK = null;
function setAuth(ok){
  if (authOK === ok) return;
  authOK = ok;
  $('authBanner').classList.toggle('show', !ok);
  $('keyBox').classList.toggle('ok', ok);
  $('keyBox').classList.toggle('miss', !ok);
  $('keyLbl').textContent = ok ? '✓ Logged in' : 'API Key required';
}

function saveKey(){
  KEY = $('key').value.trim();
  localStorage.setItem(KEY_STORE, KEY);
  if (!KEY){ setAuth(false); toast('API Key cleared', 'warn'); return; }
  toast('API Key saved in this browser — it will be filled in automatically next time', 'ok');
  authOK = null;                 // force re-check
  refreshAll();
}

function toast(msg, kind){
  const d = document.createElement('div');
  d.className = 'toast ' + (kind || '');
  d.textContent = msg;
  $('toasts').appendChild(d);
  setTimeout(() => { d.style.opacity = '0'; d.style.transition = '.3s'; }, 3600);
  setTimeout(() => d.remove(), 4000);
}

async function api(path, opts){
  opts = opts || {};
  opts.headers = Object.assign({'Content-Type':'application/json'}, opts.headers || {});
  if (KEY) opts.headers['Authorization'] = 'Bearer ' + KEY;
  const r = await fetch(path, opts);
  const txt = await r.text();
  let data; try { data = JSON.parse(txt); } catch(e){ data = null; }
  if (r.status === 401){
    setAuth(false);
    throw new Error('API Key missing or incorrect');
  }
  setAuth(true);
  if (!r.ok) {
    let msg = '';
    if (data) {
      if (typeof data.detail === 'string') msg = data.detail;
      else if (Array.isArray(data.detail)) msg = data.detail.map(e => e.msg || 'Invalid value').join('; ');
      else if (typeof data.message === 'string') msg = data.message;
      else if (data.error) msg = typeof data.error === 'string' ? data.error : (data.error.message || JSON.stringify(data.error));
    }
    if (!msg && txt) {
      const statusHints = {
        400: 'Bad request parameters (HTTP 400), please check your input',
        403: 'Server rejected the request (HTTP 403), please confirm your login state and access permissions',
        404: 'Endpoint not found (HTTP 404), possibly a version mismatch — refresh the page or update the server',
        409: 'Account or task is busy, please try again later (HTTP 409)',
        405: 'Server does not support this request method (HTTP 405), please refresh the page or update the server',
        413: 'Submitted content too large (HTTP 413), please reduce the data in this submission and retry',
        429: 'Requests too frequent (HTTP 429), please wait a moment and retry',
        500: 'Server internal error (HTTP 500), please try again later or check the server logs',
        502: 'Gateway error returned by the service (HTTP 502), please try again later; if it keeps failing, check the server logs',
        503: 'Service temporarily unavailable (HTTP 503), it may be restarting or overloaded — please try again later',
        504: 'Gateway timeout (HTTP 504), upstream took too long — please try again later or adjust the reverse-proxy timeout',
      };
      msg = statusHints[r.status] || ('Service returned an unparsable response (HTTP ' + r.status + '), please try again later or check the server logs');
    }
    throw new Error(msg || ('HTTP ' + r.status));
  }
  return data;
}

function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function fmtBytes(n){
  if (!n && n !== 0) return '—';
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n/1024).toFixed(1) + ' KB';
  return (n/1048576).toFixed(2) + ' MB';
}
function fmtTime(ts){
  if (!ts) return '—';
  const d = new Date(ts * 1000);
  const p = n => String(n).padStart(2,'0');
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
function ago(ts){
  if (!ts) return 'Never';
  const s = Math.max(0, Math.floor(Date.now()/1000) - ts);
  if (s < 60) return s + 's ago';
  if (s < 3600) return Math.floor(s/60) + 'm ago';
  if (s < 86400) return Math.floor(s/3600) + 'h ago';
  return Math.floor(s/86400) + 'd ago';
}
function cp(el){
  const t = el.parentElement.innerText.replace(/^(Copy)\n?/, '');
  navigator.clipboard.writeText(t).then(() => toast('Copied', 'ok'));
}

/* ================= Tabs ================= */
function goTab(name){
  const b = document.querySelector(`nav.tabs button[data-t="${name}"]`);
  if (b) b.click();
}
function setCookieOpt(opt){
  document.querySelectorAll('.subtab[data-copt]').forEach(b => {
    const on = b.dataset.copt === opt;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.querySelectorAll('.copt-panel[data-copt-panel]').forEach(p => {
    p.classList.toggle('active', p.dataset.coptPanel === opt);
  });
  document.querySelectorAll('.copt-meta[data-copt-meta]').forEach(m => {
    m.classList.toggle('active', m.dataset.coptMeta === opt);
  });
  if (opt === 'cli' && $('inBase')) $('cmdText').textContent = buildCmd($('inBase').value);
}
document.querySelectorAll('nav.tabs button').forEach(b => {
  b.onclick = () => {
    closeMediaPreview();
    document.querySelectorAll('nav.tabs button').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    $('tab-' + b.dataset.t).classList.add('active');
    if (b.dataset.t === 'tasks') loadTasks();
    if (b.dataset.t === 'media') loadMedia();
    if (b.dataset.t === 'cookie') $('cmdText').textContent = buildCmd($('inBase').value);
  };
});
(() => {
  const hdr = document.querySelector('body > header');
  if (!hdr) return;
  const sync = () => document.documentElement.style.setProperty('--header-h', Math.ceil(hdr.getBoundingClientRect().height) + 'px');
  sync();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sync).observe(hdr);
  window.addEventListener('resize', sync);
})();

/* ================= Access info / API Key ================= */
let realKey = '';
let keyShown = false;

async function loadApikey(){
  try{
    const d = await api('/admin/apikey');
    realKey = d.api_key || '';
    $('inBase').value = d.base_url || (location.origin + '/v1');
    renderKey();
    fillExtFields(d.base_url);
    $('cmdText').textContent = buildCmd(d.base_url);
  }catch(e){
    $('inBase').value = location.origin + '/v1';
    fillExtFields(location.origin);
    $('cmdText').textContent = '(Enter your API Key at the top right first — the full command will be generated here)';
  }
}

function maskKey(k){
  if (!k) return '';
  return k.length <= 14 ? k : k.slice(0, 8) + '••••••••••••••' + k.slice(-4);
}
function renderKey(){
  $('inKey').value = keyShown ? realKey : maskKey(realKey);
  $('keyEye').textContent = keyShown ? 'Hide' : 'Show';
}
function toggleKey(){ keyShown = !keyShown; renderKey(); }

function buildCmd(baseUrl){
  const root = (baseUrl || location.origin).replace(/\/v1\/?$/, '').replace(/\/+$/, '');
  return `python get_muse_cookie.py --base ${root} --key ${realKey || 'YOUR_API_KEY'} --label muse-01`;
}

async function copyText(v){
  if (!v) return toast('Nothing to copy', 'warn');
  try{
    await navigator.clipboard.writeText(v);
    toast('Copied to clipboard', 'ok');
  }catch(e){
    const ta = document.createElement('textarea');   // fallback for non-https
    ta.value = v; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Copied to clipboard', 'ok'); }
    catch(_){ toast('Copy failed — please select and copy manually', 'warn'); }
    ta.remove();
  }
}
async function copyEl(id){ await copyText($(id).value); }
async function copyKey(){ await copyText(realKey); }
async function copyCmd(){ await copyText($('cmdText').textContent); }
async function copyExKey(){ await copyText($('exKey').value); }

/* Extension approach: fill the copy boxes on the page with BASE URL / API Key */
function fillExtFields(baseUrl){
  const root = (baseUrl || location.origin)
    .replace(/\/v1\/?$/i, '').replace(/\/+$/, '');
  if ($('exBase')) $('exBase').value = root;
  if ($('exKey')) $('exKey').value = realKey || '';
}
async function loadExtFiles(){
  const el = $('extFiles');
  if (!el) return;
  el.textContent = 'Loading…';
  try{
    const d = await api('/admin/extension/files');
    const files = d.files || [];
    el.innerHTML = files.length
      ? `Contains ${files.length} file(s): ` + files.map(f => `<code>${esc(f)}</code>`).join(', ')
      : '(Extension directory is empty — please check the deployment)';
  }catch(e){
    el.textContent = 'Load failed: ' + e.message;
  }
}

async function rotateKey(){
  if (!confirm('Regenerate the API Key?\n\nThe old key stops working immediately — downstream projects already connected must update it too, or they will get 401 errors.')) return;
  try{
    const d = await api('/admin/apikey/rotate', {method:'POST'});
    realKey = d.api_key;
    KEY = d.api_key;
    localStorage.setItem(KEY_STORE, KEY);
    $('key').value = KEY;
    keyShown = true; renderKey();
    $('cmdText').textContent = buildCmd($('inBase').value);
    toast('New key generated and active immediately — this page has been updated automatically', 'ok');
  }catch(e){ toast('Generation failed: ' + e.message, 'bad'); }
}
