'use strict';
/* History metadata and explicitly requested Drive backups. */
(() => {
  let user = null, config = {};
  const node = (tag, text) => { const n = document.createElement(tag); if (text != null) n.textContent = text; return n; };
  const button = (text, action) => { const b = node('button', text); b.type = 'button'; b.className = 'btn'; b.onclick = action; return b; };
  const api = async (url, options) => { const response = await fetch(url, { credentials: 'same-origin', ...options }); if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); };
  function dialog(id, title) {
    const d = node('dialog'); d.id = id;
    d.append(node('h3', title));
    const content = node('div'); d.append(content, button('關閉', () => d.close()));
    document.body.append(d); return { d, content };
  }
  function listSessions(container, sessions, allSessions) {
    container.replaceChildren();
    if (!sessions.length) container.append(node('p', '尚無紀錄'));
    for (const s of sessions) {
      const row = node('section'); row.className = 'cloud-session';
      const heading = node('p', new Date(s.createdAt).toLocaleString() + ' · ' + s.folderName + ' · ' + s.opType + ' · ' + s.itemCount + ' 項 · ' + s.totalBytes + ' bytes');
      const details = node('details'); details.append(node('summary', '查看路徑'));
      for (const e of s.entries || []) details.append(node('p', e.fromPath + ' → ' + e.toPath));
      row.append(heading, details); if (allSessions) row.append(button("還原至此時間點之前", () => restoreHistory(s, allSessions))); container.append(row);
    }
  }
  function renderAccount() {
    const bar = document.getElementById('cloudAccount'); bar.replaceChildren();
    if (!user) { document.getElementById('driveDone').hidden = true; bar.append(button('登入', () => auth.d.showModal())); return; }
    if (user.avatarUrl) {
      try { const url = new URL(user.avatarUrl); if (url.protocol === 'https:') { const avatar = node('img'); avatar.src = url.href; avatar.alt = ''; avatar.width = 28; avatar.height = 28; avatar.referrerPolicy = 'no-referrer'; bar.append(avatar); } } catch (_) { /* Ignore invalid provider URL. */ }
    }
    bar.append(node('span', user.displayName || ''), button('整理紀錄', showHistory), button('備份到我的 Google Drive', showDrive));
    const done = document.getElementById('driveDone'); done.hidden = false; done.onclick = showDrive;
    if (user.isOwner === true) bar.append(button('站長後台', showAdmin));
    bar.append(button('登出', async () => { try { await api('/api/auth/logout', { method: 'POST' }); user = null; renderAccount(); } catch (_) { alert('登出失敗，請稍後再試。'); } }));
  }
  async function showHistory() {
    historyDlg.d.showModal(); historyDlg.content.replaceChildren(node('p', '載入中…'));
    try {
      const data = await api('/api/history');
      const note = node('p', '每人保留最近 50 次操作，最長 90 天');
      const search = node('input'); search.type = 'search'; search.placeholder = '搜尋資料夾、操作或路徑'; search.setAttribute('aria-label', search.placeholder);
      const results = node('div');
      const update = () => { const q = search.value.trim().toLocaleLowerCase(); listSessions(results, (data.sessions || []).filter(s => [s.folderName, s.opType, ...(s.entries || []).flatMap(e => [e.fromPath, e.toPath])].some(v => String(v || '').toLocaleLowerCase().includes(q))), data.sessions || []); };
      search.oninput = update; historyDlg.content.replaceChildren(note, search, results); update();
    } catch (_) { historyDlg.content.replaceChildren(node('p', '無法載入紀錄，請檢查網路後再試。')); }
  }
  async function restoreHistory(selected, sessions) {
    const index = sessions.findIndex(s => s.id === selected.id);
    const chosen = sessions.slice(0, index + 1).filter(s => s.folderName === selected.folderName);
    const entries = chosen.flatMap(s => (s.entries || []).slice().reverse());
    if (!confirm('將反向處理 ' + chosen.length + ' 次操作、' + entries.length + ' 筆搬移或複製。繼續？')) return;
    try {
      let root = await window.AlbumCloudContext.getRoot();
      if (!root) root = await window.showDirectoryPicker({ mode: 'readwrite' });
      if (root.name !== selected.folderName) { alert('選取的資料夾名稱與紀錄不符。'); return; }
      if (await root.queryPermission({ mode: 'readwrite' }) !== 'granted' && await root.requestPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('permission');
      const dir = async (parts, create) => { let d = root; for (const p of parts) d = await d.getDirectoryHandle(p, { create }); return d; };
      const split = path => { const parts = path.split('/'); if (parts.some(p => !p || p === '.' || p === '..' || p.includes('\\'))) throw new Error('path'); return parts; };
      const restored = []; let skipped = 0;
      for (const e of entries) {
        try {
          if (!['move', 'copy'].includes(e.action)) throw new Error('unsupported action');
          const to = split(e.toPath), toName = to.pop(), toDir = await dir(to, false), handle = await toDir.getFileHandle(toName), file = await handle.getFile();
          if (Number.isFinite(e.size) && file.size !== e.size) throw new Error('changed');
          if (e.action === 'copy') await toDir.removeEntry(toName);
          else {
            const from = split(e.fromPath), name = from.pop(), target = await dir(from, true);
            try { await target.getFileHandle(name); throw new Error('occupied'); } catch (err) { if (err.name !== 'NotFoundError') throw err; }
            const h = await target.getFileHandle(name, { create: true });
            try { const w = await h.createWritable(); try { await w.write(file); await w.close(); } catch (err) { await w.abort(); throw err; } if ((await h.getFile()).size !== file.size) throw new Error('size'); }
            catch (err) { await target.removeEntry(name).catch(() => {}); throw err; }
            await toDir.removeEntry(toName);
          }
          restored.push({ fromPath: e.toPath, toPath: e.fromPath, action: e.action === 'copy' ? 'remove-copy' : 'move', size: e.size || 0 });
        } catch (_) { skipped++; }
      }
      const recorded = !restored.length || await recordSession({ folderName: selected.folderName, opType: 'restore', summary: { skipped }, entries: restored });
      window.AlbumCloudContext.toast('已還原 ' + restored.length + ' 筆，略過 ' + skipped + ' 筆' + (recorded ? '' : '；雲端紀錄儲存失敗'));
    } catch (_) { window.AlbumCloudContext.toast('無法取得資料夾寫入權限或完成還原'); }
  }
  async function showDrive() {
    driveDlg.d.showModal(); driveDlg.content.replaceChildren(node('p', '連接中…'));
    let token;
    try {
      const response = await fetch('/api/drive/token', { credentials: 'same-origin' });
      if (response.status === 401) {
        const a = node('a', '連接 Google Drive'); a.href = '/api/auth/google/start?drive=1';
        driveDlg.content.replaceChildren(a, node('p', '僅授權建立本工具專屬資料夾，無法讀取你 Drive 其他檔案')); return;
      }
      if (!response.ok) throw new Error('token'); token = (await response.json()).accessToken;
    } catch (_) { driveDlg.content.replaceChildren(node('p', '無法連接 Google Drive，請稍後再試。')); return; }
    const root = await window.AlbumCloudContext.getRoot();
    if (!root) { driveDlg.content.replaceChildren(node('p', '請先選擇資料夾並完成分析。')); return; }
    const select = node('select');
    for (const [value, label] of [['all','目前資料夾所有保留項目'], ['view','目前檢視清單'], ['classified','已分類項目']]) { const option = node('option', label); option.value = value; select.append(option); }
    const date = new Date(), day = date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2,'0') + '-' + String(date.getDate()).padStart(2,'0');
    const destination = node('p', 'Album Keeper Backup/' + day + '_' + root.name + '/<category>/');
    const progress = node('progress'); progress.max = 1; progress.value = 0; const status = node('p'); let controller;
    const cancel = button('取消備份', () => controller?.abort()); cancel.disabled = true; driveDlg.d.onclose = () => controller?.abort();
    const start = button('開始備份', async () => {
      const items = window.AlbumCloudContext.getItems(select.value); if (!items.length) { status.textContent = '此範圍沒有可備份的項目。'; return; }
      controller = new AbortController(); const signal = controller.signal; start.disabled = true; select.disabled = true; cancel.disabled = false;
      const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
      const createFolder = async (name, parent) => { const res = await fetch('https://www.googleapis.com/drive/v3/files', { method:'POST', headers, body:JSON.stringify({name, mimeType:'application/vnd.google-apps.folder', ...(parent ? {parents:[parent]} : {})}), signal }); if (!res.ok) throw new Error('folder'); return (await res.json()).id; };
      let completed = 0;
      try {
        const base = await createFolder('Album Keeper Backup'), dated = await createFolder(day + '_' + root.name, base), categories = new Map();
        for (const it of items) {
          const category = it.categories?.[0] || '未分類'; if (!categories.has(category)) categories.set(category, await createFolder(category, dated));
          status.textContent = it.name + ' · ' + completed + ' / ' + items.length;
          const file = it.handle ? await it.handle.getFile() : it.file;
          const init = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', { method:'POST', headers: { ...headers, 'X-Upload-Content-Type': file.type || 'application/octet-stream', 'X-Upload-Content-Length': String(file.size) }, body:JSON.stringify({name:it.name, parents:[categories.get(category)]}), signal });
          if (!init.ok) throw new Error('upload start'); const location = init.headers.get('Location');
          if (!location || new URL(location).protocol !== 'https:' || new URL(location).hostname !== 'www.googleapis.com') throw new Error('upload URL');
          const upload = await fetch(location, { method:'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body:file, signal }); if (!upload.ok) throw new Error('upload');
          completed++; progress.value = completed / items.length; status.textContent = it.name + ' · ' + completed + ' / ' + items.length;
        }
        status.textContent = '備份完成 ' + completed + ' / ' + items.length;
      } catch (e) { status.textContent = (e.name === 'AbortError' ? '已取消備份' : '備份失敗，請重新連接或再試一次') + ' · ' + completed + ' / ' + items.length; }
      finally { start.disabled = false; select.disabled = false; cancel.disabled = true; controller = null; }
    });
    driveDlg.content.replaceChildren(select, destination, start, cancel, progress, status);
  }
  async function showAdmin() {
    admin.d.showModal(); admin.content.replaceChildren(node('p', '載入中…'));
    try {
      const data = await api('/api/admin/users'); const list = node('div'), timeline = node('div');
      for (const u of data.users || []) {
        const label = [u.provider, u.display_name, u.email || u.provider_user_id, new Date(u.last_active_at).toLocaleString(), u.op_count + ' 次'].join(' · ');
        list.append(button(label, async () => { try { const h = await api('/api/admin/user-history?userId=' + encodeURIComponent(u.id)); listSessions(timeline, h.sessions || []); } catch (_) { timeline.replaceChildren(node('p', '無法載入使用者紀錄。')); } }));
      }
      admin.content.replaceChildren(list, timeline);
    } catch (_) { admin.content.replaceChildren(node('p', '無法載入站長後台。')); }
  }
  const driveDlg = dialog('driveDlg', '備份到我的 Google Drive');
  const auth = dialog('authDlg', '登入'), historyDlg = dialog('historyDlg', '我的整理紀錄'), admin = dialog('adminDlg', '站長後台');
  auth.content.append(node('p', '未登入可完全免費離線使用全部本機功能。登入後，系統只會將你的「操作路徑與時間點紀錄」同步至雲端（每人保留最近 50 次或 90 天），照片與影片只會在你啟動 Google Drive 備份時上傳至你的 Drive。'));
  const loginButtons = {};
  for (const provider of ['google', 'line']) { const b = button('使用 ' + (provider === 'google' ? 'Google' : 'LINE') + ' 登入', () => { location.href = '/api/auth/' + provider + '/start'; }); b.disabled = true; loginButtons[provider] = b; auth.content.append(b); }
  const note = node('p', '伺服器尚未設定 OAuth 金鑰，本機功能完全不受影響'); auth.content.append(note);
  async function init() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.has('auth_ok') || params.has('auth_error')) { const message = params.has('auth_ok') ? '登入成功' : '登入失敗，請稍後再試。'; history.replaceState(history.state, '', location.pathname + location.search); const toast = document.getElementById('toast'); if (toast) { toast.textContent = message; toast.hidden = false; setTimeout(() => { toast.hidden = true; }, 3500); } }
    const results = await Promise.allSettled([api('/api/auth/config'), api('/api/auth/me')]);
    if (results[0].status === 'fulfilled') config = results[0].value;
    if (results[1].status === 'fulfilled') user = results[1].value.user;
    for (const provider of ['google', 'line']) loginButtons[provider].disabled = !config[provider];
    note.hidden = !!(config.google && config.line); renderAccount();
  }
  async function recordSession(session) {
    if (!user || !session.entries || !session.entries.length) return false;
    try { await api('/api/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(session) }); return true; } catch (_) { return false; }
  }
  window.AlbumCloud = { recordSession, setLanguage() {} };
  renderAccount(); init();
})();
