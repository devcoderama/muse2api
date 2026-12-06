/* ================= Quota display ================= */
function quotaBadge(a){
  const q = a.quota;
  if (!q || !q.found){
    return '<span class="badge mute" title="Not checked yet. Click \'Quota\' under Actions to query it live">Unchecked</span>';
  }
  const pct = (q.weekly_used_pct != null) ? q.weekly_used_pct : null;
  const cls = pct == null ? 'info' : pct < 50 ? 'ok' : pct < 80 ? 'warn' : 'bad';
  const plan = (q.plan || '').replace(/\s*plan\s*$/i, '') || '—';
  let title = `Plan: ${q.plan || '?'}`;
  if (q.weekly_reset) title += `\nWeekly limit resets: ${q.weekly_reset}`;
  if (pct != null) title += `\nWeekly usage: ${pct}% used`;
  if (q.extra_left) title += `\nExtra tokens: ${q.extra_left} left (${q.extra_used_pct ?? '?'}% used)`;
  if (q.checked_at) title += `\nChecked at: ${fmtTime(q.checked_at)}`;
  if (q.checked_at && Date.now()/1000 - q.checked_at > 3600) title += '\nQuota data is over 1 hour old; please re-check';
  const main = pct != null ? `${plan} · ${pct}% used` : plan;
  const age = q.checked_at ? `<div class="mono" style="font-size:10px;color:var(--muted);margin-top:2px">Checked ${ago(q.checked_at)}</div>` : '';
  const sub = (q.extra_left ? `<div class="mono" style="font-size:11px;color:var(--muted);margin-top:2px">+${esc(q.extra_left)}</div>` : '') + age;
  return `<span class="badge ${cls}" title="${esc(title)}">${esc(main)}</span>${sub}`;
}

async function queryQuota(aid, btn){
  if (btn){ btn.disabled = true; btn.textContent = 'Checking…'; }
  try{
    const q = await api(`/admin/accounts/${aid}/quota`, {method:'POST'});
    if (q.found){
      const extra = q.extra_left ? `, extra left ${q.extra_left}` : '';
      toast(`Quota: ${q.plan || '?'}, weekly usage ${q.weekly_used_pct ?? '?'}% used${extra}`, 'ok');
    }else{
      toast('No quota data found in the settings panel (the page structure may have changed)', 'warn');
    }
    loadPool();
  }catch(e){
    toast('Quota check failed: ' + e.message, 'bad');
    if (btn){ btn.disabled = false; btn.textContent = 'Quota'; }
  }
}

/* ================= Expiry display ================= */
function expiryBadge(a){
  const ts = a && a.expires_at;
  if (!ts) return '<span class="badge mute" title="No expiry recorded">Unknown</span>';
  const est = a.expires_estimated
    ? ' (estimated from the ~2-day hatch_vml lifetime; exact expiry not available)'
    : ' (measured hatch_vml expiry)';
  const left = ts - Math.floor(Date.now() / 1000);
  if (left <= 0) return `<span class="badge bad" title="Expired at ${fmtTime(ts)}${est}">Expired</span>`;
  const days = left / 86400;
  // Keep one decimal so "1.9 days left" is not shown as "1 day left" (which looks like it is about to expire)
  const txt = days >= 1
    ? `${days >= 10 ? Math.round(days) : days.toFixed(1)} d left`
    : `${Math.max(1, Math.floor(left / 3600))} h left`;
  const cls = days < 1 ? 'bad' : days < 3 ? 'warn' : 'ok';
  return `<span class="badge ${cls}" title="Expires at: ${fmtTime(ts)}${est}">${txt}</span>`;
}

/* ================= Account Pool ================= */
let accounts = [];

function proxyStatus(account){
  if (!account.proxy) return '';
  const status = account.proxy_status;
  const label = !status?.checked_at ? 'Proxy untested'
    : status.proxy_reachable === true ? 'Proxy reachable'
    : status.proxy_reachable === false ? 'Proxy failed' : 'Proxy unconfirmed';
  const title = status?.checked_at ? fmtTime(status.checked_at) : '';
  return '<div class="proxy-summary" title="' + esc(title) + '">' + esc(t(label)) + '</div>';
}

async function loadPool(){
  try{
    const d = await api('/admin/accounts');
    accounts = d.accounts || [];
    const st = d.stats || {};
    $('sTotal').textContent = st.total ?? accounts.length;
    $('sOk').textContent    = st.healthy ?? 0;
    $('sBad').textContent   = st.error ?? 0;
    $('sDis').textContent   = st.disabled ?? 0;
    $('poolCount').textContent = accounts.length;
    $('pAcc').className = 'pill ' + (accounts.length ? 'on' : 'off');
    $('pAcc').innerHTML = `<span class="led"></span>Accounts <b>${accounts.length}</b>`;

    // Expiring / expired warning. hatch_vml only lives about 2 days and is not extended by use,
    // so this is an essential warning, not a nice-to-have.
    const now = Math.floor(Date.now() / 1000);
    const soon = accounts.filter(a => a.enabled && a.expires_at &&
                                      a.expires_at - now < 12 * 3600);
    const bar = $('expWarn');
    if (soon.length){
      const dead = soon.filter(a => a.expires_at <= now).length;
      const names = soon.slice(0, 4).map(a => esc(a.label)).join(', ') +
                    (soon.length > 4 ? ` and ${soon.length} more` : '');
      $('expWarnText').innerHTML = dead
        ? `⚠️ <b>${dead} account(s) expired</b>, ${soon.length - dead ? `${soon.length - dead} more expiring soon (${names})` : names}. ` +
          `Expired accounts cannot generate; please log in again (about 30 seconds).`
        : `⏳ <b>${names}</b> expire(s) in less than 12 hours. muse.ai sessions expire in about 2 days and are not extended by use, ` +
          `so log in again now to avoid sudden failures during generation.`;
      bar.style.display = '';
    }else{
      bar.style.display = 'none';
    }

    if (!accounts.length){
      $('poolBody').innerHTML = '<tr><td colspan="10" class="empty">No accounts yet. Go to the "Get Cookie" tab and import one in three steps</td></tr>';
      return;
    }
    $('poolBody').innerHTML = accounts.map(a => {
      const ok = a.ok;
      const badge = !a.enabled ? '<span class="badge mute">Disabled</span>'
                  : ok === true  ? '<span class="badge ok">● Available</span>'
                  : ok === false ? '<span class="badge bad">● Error</span>'
                  : '<span class="badge warn">○ Untested</span>';
      const miss = a.essential_ok ? '' : ' <span class="badge bad" title="Core cookies missing; cannot generate">Missing core</span>';
      return `<tr>
        <td><b>${esc(a.label)}</b><div class="mono ellip proxy-summary" title="${esc(a.proxy?.server || 'Default network')}">${esc(a.proxy?.server || 'Default network')}</div>${proxyStatus(a)}</td>
        <td class="mono">${esc(a.id)}</td>
        <td>${badge}${miss}</td>
        <td>${expiryBadge(a)}</td>
        <td>${quotaBadge(a)}</td>
        <td><label class="switch" title="${a.enabled ? 'Click to disable' : 'Click to enable'}"><input type="checkbox" ${a.enabled ? 'checked' : ''} onchange="toggleAcc('${a.id}', this.checked)"><span class="slider"></span></label></td>
        <td class="mono">${a.cookie_count}</td>
        <td class="mono" title="${a.last_used ? fmtTime(a.last_used) : ''}">${ago(a.last_used)}</td>
        <td class="mono ellip" title="${esc(a.note||'')}">${esc(a.note || '—')}</td>
        <td><div class="acts">
          <button class="ghost mini act-btn" onclick="testAcc('${a.id}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg><span>Test</span></button>
          <button class="ghost mini act-btn" onclick="keepaliveOne('${a.id}')" title="Silently refresh the session token and expiry"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>Keep alive</span></button>
          <button class="ghost mini act-btn" onclick="queryQuota('${a.id}', this)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg><span>Quota</span></button>
          <div class="more-wrap">
            <button class="ghost mini more-trigger" type="button" aria-label="More actions" aria-expanded="false" onclick="toggleRowMenu(event, this)">···</button>
            <div class="more-menu" role="menu">
              <button type="button" role="menuitem" onclick="closeRowMenus();openProxy('${a.id}')">Proxy</button>
              <button type="button" role="menuitem" onclick="closeRowMenus();renameAcc('${a.id}','${esc(a.label)}')">Rename</button>
              <button type="button" role="menuitem" onclick="closeRowMenus();updateCookies('${a.id}')">Update cookies</button>
              <div class="menu-sep"></div>
              <button type="button" role="menuitem" class="danger-item" onclick="closeRowMenus();delAcc('${a.id}','${esc(a.label)}')">Delete</button>
            </div>
          </div>
        </div></td>
      </tr>`;
    }).join('');
  }catch(e){
    $('poolBody').innerHTML = authOK === false
      ? '<tr><td colspan="10" class="empty">🔑 Enter the API Key in the top-right corner and click "Save" first</td></tr>'
      : `<tr><td colspan="10" class="empty">Failed to load: ${esc(e.message)}</td></tr>`;
  }
}

function closeRowMenus(){
  document.querySelectorAll('.more-menu.open').forEach(m => m.classList.remove('open'));
  document.querySelectorAll('.more-trigger[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
}
function toggleRowMenu(ev, btn){
  ev.stopPropagation();
  const menu = btn.nextElementSibling;
  const wasOpen = menu.classList.contains('open');
  closeRowMenus();
  if (wasOpen) return;
  menu.classList.add('open');
  btn.setAttribute('aria-expanded', 'true');
  const r = btn.getBoundingClientRect();
  const mw = menu.offsetWidth || 142;
  const mh = menu.offsetHeight || 160;
  let left = r.right - mw;
  if (left < 8) left = 8;
  let top = r.bottom + 6;
  if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';
}
document.addEventListener('click', closeRowMenus);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeRowMenus(); });
window.addEventListener('scroll', closeRowMenus, true);

async function addAccount(fromManual){
  const labelEl = $(fromManual ? 'mLabel' : 'newLabel');
  const ckEl    = $(fromManual ? 'mCookie' : 'newCookie');
  const label = labelEl.value.trim();
  const raw = ckEl.value.trim();
  if (!raw) return toast('Please paste a cookie first', 'warn');
  const lines = raw.split('\n').map(s => s.trim()).filter(Boolean);
  const body = (lines.length > 1) ? {batch: raw} : {label: label, cookie_header: raw};
  try{
    const r = await api('/admin/accounts', {method:'POST', body: JSON.stringify(body)});
    if (r.warning) toast(r.warning, 'warn');
    else toast(`Imported ${r.count} account(s)`, 'ok');
    ckEl.value = ''; labelEl.value = '';
    loadPool();
  }catch(e){ toast('Import failed: ' + e.message, 'bad'); }
}

async function testAcc(id){
  toast('Opening muse.ai to verify the session…');
  try{
    const r = await api(`/admin/accounts/${id}/test`, {method:'POST'});
    const quotaStatus = r.quota_error ? `; quota read failed: ${r.quota_error}` : r.quota ? `; quota refreshed: ${r.quota.weekly_used_pct ?? '?'}%` : '';
    toast((r.ok ? '✓ ' : '✗ ') + r.message + quotaStatus, r.ok && !r.quota_error ? 'ok' : 'warn');
    loadPool();
  }catch(e){ toast('Test failed: ' + e.message, 'bad'); }
}

let proxyAccountId = null;
let proxyBusy = false;
function updateProxyMode(){
  const enabled = $('proxyMode').value === 'proxy';
  $('proxyFields').hidden = !enabled;
  for (const id of ['proxyServer', 'proxyUsername', 'proxyPassword']) $(id).disabled = !enabled || proxyBusy;
  $('proxyServer').required = enabled;
  $('proxyMode').disabled = proxyBusy;
  $('proxySave').disabled = proxyBusy;
  const saved = accounts.find(a => a.id === proxyAccountId)?.proxy;
  $('proxyRemove').disabled = proxyBusy || !saved;
  $('proxyTest').disabled = proxyBusy || !enabled || !$('proxyServer').value.trim();
}
function proxyHasChanges(){
  const saved = accounts.find(a => a.id === proxyAccountId)?.proxy;
  if ($('proxyMode').value !== (saved ? 'proxy' : 'default')) return true;
  return !!saved && ($('proxyServer').value.trim() !== saved.server
    || $('proxyUsername').value !== (saved.username || '') || !!$('proxyPassword').value);
}
function openProxy(id){
  const account = accounts.find(a => a.id === id);
  if (!account) return;
  proxyAccountId = id;
  proxyBusy = false;
  $('proxyForm').reset();
  $('proxyMode').value = account.proxy ? 'proxy' : 'default';
  $('proxyServer').value = account.proxy?.server || '';
  $('proxyUsername').value = account.proxy?.username || '';
  $('proxyError').textContent = '';
  $('proxyResult').textContent = '';
  updateProxyMode();
  $('proxyDialog').showModal();
  $(account.proxy ? 'proxyServer' : 'proxyMode').focus();
}
$('proxyDialog').addEventListener('close', () => {
  $('proxyForm').reset();
  proxyAccountId = null;
  proxyBusy = false;
});
$('proxyMode').addEventListener('change', updateProxyMode);
$('proxyForm').addEventListener('input', () => {
  $('proxyResult').textContent = '';
  $('proxyError').textContent = '';
  updateProxyMode();
});
async function saveProxy(remove){
  const id = proxyAccountId;
  if (!id || proxyBusy) return;
  let proxy = null;
  if (!remove && $('proxyMode').value === 'proxy'){
    proxy = {server: $('proxyServer').value.trim(), username: $('proxyUsername').value};
    if ($('proxyPassword').value) proxy.password = $('proxyPassword').value;
  }
  proxyBusy = true;
  updateProxyMode();
  $('proxyError').textContent = '';
  $('proxyResult').textContent = '';
  try{
    await api('/admin/accounts/' + encodeURIComponent(id), {method:'PATCH', body:JSON.stringify({proxy})});
    if (proxyAccountId === id) $('proxyDialog').close();
    toast(proxy ? 'Proxy saved; applies to the next request' : 'Proxy removed; default network restored', 'ok');
    await loadPool();
  }catch(e){
    if (proxyAccountId === id) $('proxyError').textContent = e.message;
  }finally{
    if (proxyAccountId === id) { proxyBusy = false; updateProxyMode(); }
  }
}
async function testProxy(){
  const id = proxyAccountId;
  if (!id || proxyBusy) return;
  $('proxyError').textContent = '';
  if (!$('proxyServer').value.trim()) {
    $('proxyError').textContent = 'Please enter a proxy URL';
    return;
  }
  const proxy = {server: $('proxyServer').value.trim(), username: $('proxyUsername').value};
  if ($('proxyPassword').value) proxy.password = $('proxyPassword').value;
  proxyBusy = true;
  updateProxyMode();
  $('proxyResult').textContent = 'Checking egress and Muse session through the entered proxy…';
  try{
    const r = await api('/admin/accounts/' + encodeURIComponent(id) + '/proxy/test', {method:'POST', body:JSON.stringify({proxy})});
    const label = value => value === true ? 'confirmed' : value === false ? 'failed' : 'unconfirmed';
    const lines = ['Proxy connectivity: ' + label(r.proxy_reachable)];
    if (r.exit_ip) lines.push('Egress IP: ' + r.exit_ip);
    if ('session_ok' in r) lines.push('Muse session: ' + label(r.session_ok));
    if (r.workspace_status) lines.push('Workspace status: ' + r.workspace_status);
    if (r.message) lines.push(r.message);
    if (proxyAccountId === id) {
      $('proxyResult').textContent = lines.join('\n');
      $('proxyResult').style.color = r.ok ? 'var(--ok)' : 'var(--warn)';
    }
    await loadPool();
  }catch(e){
    if (proxyAccountId === id) {
      $('proxyResult').textContent = '';
      $('proxyError').textContent = e.message;
    }
  }finally{
    if (proxyAccountId === id) { proxyBusy = false; updateProxyMode(); }
  }
}
$('proxyForm').addEventListener('submit', event => { event.preventDefault(); saveProxy(false); });
$('proxyRemove').addEventListener('click', () => saveProxy(true));
$('proxyTest').addEventListener('click', testProxy);

async function keepaliveOne(id){
  toast('Silently renewing the session for this account…');
  try{
    const r = await api(`/admin/accounts/${id}/keepalive`, {method:'POST'});
    toast(r.ok ? `✓ Keep-alive succeeded; new expiry updated` : `✗ Keep-alive failed: ${r.error||'unknown error'}`, r.ok ? 'ok' : 'bad');
    loadPool();
  }catch(e){ toast('Keep-alive failed: ' + e.message, 'bad'); }
}

async function keepaliveAll(){
  const btn = $('btnKeepaliveAll');
  if (btn) { btn.disabled = true; btn.innerText = 'Keeping alive…'; }
  toast('Waking the headless browser to silently renew and keep the account pool alive…', 'warn');
  try{
    const r = await api('/admin/accounts/keepalive?force=true', {method:'POST'});
    if (r.status === 'busy') {
      toast('A keep-alive job is already running in the background; check back shortly', 'warn');
    } else {
      toast(`✓ Kept ${r.refreshed_count || 0} account(s) alive, skipped ${r.skipped_count || 0}`, 'ok');
    }
    loadPool();
  }catch(e){ toast('Keep-alive failed: ' + e.message, 'bad'); }
  finally{
    if (btn) { btn.disabled = false; btn.innerText = '⚡ Keep All Accounts Alive'; }
  }
}

async function toggleAcc(id, enabled){
  try{
    await api(`/admin/accounts/${id}`, {method:'PATCH', body: JSON.stringify({enabled})});
    toast(enabled ? 'Enabled' : 'Disabled', 'ok'); loadPool();
  }catch(e){ toast('Operation failed: ' + e.message, 'bad'); }
}

async function renameAcc(id, old){
  const label = prompt('New account label:', old);
  if (label === null || !label.trim()) return;
  try{
    await api(`/admin/accounts/${id}`, {method:'PATCH', body: JSON.stringify({label: label.trim()})});
    toast('Label updated', 'ok'); loadPool();
  }catch(e){ toast('Rename failed: ' + e.message, 'bad'); }
}

async function updateCookies(id){
  const v = prompt('Paste the latest cookie string for this account:');
  if (!v || !v.trim()) return;
  try{
    const r = await api(`/admin/accounts/${id}/cookies`, {method:'POST', body: JSON.stringify({cookie_header: v.trim()})});
    toast(`Cookies updated (${r.cookie_count})`, 'ok'); loadPool();
  }catch(e){ toast('Update failed: ' + e.message, 'bad'); }
}

async function delAcc(id, label){
  if (!confirm(`Delete account "${label}"? This cannot be undone.`)) return;
  try{
    await api(`/admin/accounts/${id}`, {method:'DELETE'});
    toast('Deleted', 'ok'); loadPool();
  }catch(e){ toast('Delete failed: ' + e.message, 'bad'); }
}
