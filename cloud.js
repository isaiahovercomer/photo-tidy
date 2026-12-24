'use strict';
/* History metadata and explicitly requested Drive backups. */
(() => {
  let user = null, config = {}, language = 'zh';
  const proxyLabel = () => language === 'zh-CN' ? '系统管理代理' : language === 'en' ? 'System Admin Proxy' : '系統管理代理';
    const SVG_NS='http://www.w3.org/2000/svg';
  function svgEl(attrs, paths) { const s=document.createElementNS(SVG_NS,'svg'); for (const [k,v] of Object.entries(attrs)) s.setAttribute(k,v); for (const [d,fill] of paths) { const p=document.createElementNS(SVG_NS,'path'); p.setAttribute('d',d); p.setAttribute('fill',fill); s.append(p); } return s; }
  function googleIcon() { return svgEl({viewBox:'0 0 48 48', width:'20', height:'20', focusable:'false'}, [
    ['M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z','#FFC107'],
    ['M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z','#FF3D00'],
    ['M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z','#4CAF50'],
    ['M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z','#1976D2'],
  ]); }
  function lineIcon() { return svgEl({viewBox:'0 0 24 24', width:'22', height:'22', focusable:'false'}, [
    ['M12 3C6.48 3 2 6.62 2 11.08c0 4 3.56 7.35 8.37 7.98.33.07.77.22.88.5.1.26.07.66.03.92l-.14.85c-.04.25-.2.99.87.54 1.07-.45 5.77-3.4 7.87-5.82C21.3 14.5 22 12.87 22 11.08 22 6.62 17.52 3 12 3z','#ffffff'],
    ['M9.1 8.55h-.95a.3.3 0 0 0-.3.3v4.3c0 .17.13.3.3.3h.95a.3.3 0 0 0 .3-.3v-4.3a.3.3 0 0 0-.3-.3zm6.75 0h-.95a.3.3 0 0 0-.3.3v2.55l-1.96-2.72a.37.37 0 0 0-.07-.06l-.02-.02h-.02l-.03-.02h-1a.3.3 0 0 0-.3.3v4.3c0 .17.13.3.3.3h.95a.3.3 0 0 0 .3-.3v-2.55l1.97 2.73a.3.3 0 0 0 .15.1h.05l.04.01h.89a.3.3 0 0 0 .3-.3v-4.3a.3.3 0 0 0-.3-.32zm-4.27 3.62H9.97V8.55a.3.3 0 0 0-.3-.3h-.95a.3.3 0 0 0-.3.3v4.3c0 .08.03.15.08.21a.3.3 0 0 0 .22.09h2.86a.3.3 0 0 0 .3-.3v-.95a.3.3 0 0 0-.3-.3zm-4.3-3.62H5.7a.3.3 0 0 0-.3.3v4.3a.3.3 0 0 0 .3.3h1.58a.3.3 0 0 0 .3-.3v-.95a.3.3 0 0 0-.3-.3h-.63v-.37h.63a.3.3 0 0 0 .3-.3v-.95a.3.3 0 0 0-.3-.3h-.63v-.37h.63a.3.3 0 0 0 .3-.3v-.95a.3.3 0 0 0-.3-.3z','#06C755'],
  ]); }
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
    if (!user) { document.getElementById('driveDone').hidden = true; bar.append(button('登入', () => showTerms('login'))); return; }
    if (user.avatarUrl) {
      try { const url = new URL(user.avatarUrl); if (url.protocol === 'https:') { const avatar = node('img'); avatar.src = url.href; avatar.alt = ''; avatar.width = 28; avatar.height = 28; avatar.referrerPolicy = 'no-referrer'; bar.append(avatar); } } catch (_) { /* Ignore invalid provider URL. */ }
    }
    bar.append(node('span', user.displayName || ''), button('整理紀錄', showHistory), button('備份到我的 Google Drive', showDrive));
    const done = document.getElementById('driveDone'); done.hidden = false; done.onclick = showDrive;
    const syncLabel=node('label'), sync=node('input'); sync.type='checkbox'; sync.checked=user.r2SyncEnabled===true; sync.onchange=async()=>{sync.disabled=true;try{await postJson('/api/auth/preferences','PATCH',{r2SyncEnabled:sync.checked});user.r2SyncEnabled=sync.checked;}catch(_){sync.checked=!sync.checked;alert('無法更新同步設定。');}finally{sync.disabled=false;}}; syncLabel.append(sync,document.createTextNode('雲端預覽同步')); bar.append(syncLabel,button('雲端預覽',showBackup));
    if (user.isOwner === true) bar.append(button(proxyLabel(), showAdmin));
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
  const terms = document.getElementById('termsDialog'), termsActions = document.getElementById('termsActions');
  document.getElementById('termsClose').onclick = () => terms.close();
  document.getElementById('termsLink').onclick = () => showTerms('read');
  const postJson = (url, method, body) => api(url, {method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  async function acceptTerms() { await postJson('/api/auth/consent','POST',{version:'v1.0'}); user.termsVersion='v1.0'; sessionStorage.removeItem('ak_pending_terms_version'); renderAccount(); }
  function showTerms(mode) {
    termsActions.replaceChildren();
    if (mode === 'login') {
      const lang = document.documentElement.lang, hans = lang === 'zh-Hans', en = lang === 'en';
      const T = {
        agree: hans ? '我已详阅并同意以上 20 点使用条款与隐私权声明' : en ? 'I have read and agree to all 20 points of the Terms of Use and Privacy Statement' : '我已詳閱並同意以上 20 點使用條款與隱私權聲明',
        google: hans ? '使用 Google 账号登录' : en ? 'Sign in with Google' : '使用 Google 帳號登入',
        line: hans ? '使用 LINE 账号登录' : en ? 'Log in with LINE' : '使用 LINE 帳號登入',
      };
      const label=node('label'), check=node('input'); check.type='checkbox'; check.id='termsAgree'; label.className='terms-agree'; label.append(check,document.createTextNode(T.agree)); termsActions.append(label);
      const oauth=node('div'); oauth.className='oauth-row';
      for (const provider of ['google','line']) {
        const b=node('button'); b.type='button'; b.className='oauth-btn oauth-'+provider;
        const icon=node('span'); icon.className='oauth-icon'; icon.setAttribute('aria-hidden','true');
        icon.append(provider==='google'?googleIcon():lineIcon());
        b.append(icon, node('span', T[provider]));
        b.onclick=()=>{ sessionStorage.setItem('ak_pending_terms_version','v1.0'); location.href='/api/auth/'+provider+'/start'; };
        b.disabled=true; check.addEventListener('change',()=>{b.disabled=!check.checked || !config[provider];}); oauth.append(b);
      }
      termsActions.append(oauth);
    } else if (mode === 'consent') {
      const b=button('同意並繼續',async()=>{b.disabled=true;try{await acceptTerms();terms.close();}catch(_){alert('無法儲存同意紀錄，請稍後再試。');}finally{b.disabled=false;}}); termsActions.append(b);
    }
    if (!terms.open) terms.showModal();
  }
  const backupDlg=dialog('backupDlg','雲端預覽'), previewDlg=dialog('backupPreviewDlg','預覽');
  function preview(key, isAdmin) { const img=node('img'); img.style.maxWidth='100%'; img.src=(isAdmin?'/api/admin/r2-file?key=':'/api/backup/file?key=')+encodeURIComponent(key); img.alt='雲端預覽'; previewDlg.content.replaceChildren(img); previewDlg.d.showModal(); }
  async function browseBackup(container, isAdmin, userId='', prefix='') {
    container.replaceChildren(node('p','載入中…'));
    try {
      const query=new URLSearchParams(); if(userId)query.set('userId',userId); if(prefix)query.set('prefix',prefix);
      const data=await api((isAdmin?'/api/admin/r2-browse':'/api/backup/list')+'?'+query);
      container.replaceChildren();
      if(isAdmin && !userId) { for(const u of data.users || []) container.append(button((u.displayName || u.id)+' · '+u.itemCount+' 項',()=>browseBackup(container,true,u.id))); return; }
      const crumb=node('div'); if(isAdmin)crumb.append(button('帳號',()=>browseBackup(container,true))); crumb.append(button('根目錄',()=>browseBackup(container,isAdmin,userId,'')));
      let path=''; for(const part of prefix.split('/').filter(Boolean)){path+=part+'/'; const target=path; crumb.append(document.createTextNode(' / '),button(part,()=>browseBackup(container,isAdmin,userId,target)));} container.append(crumb);
      for(const folder of data.folders || []) { const name=typeof folder==='string'?folder:folder.name, target=typeof folder==='string'?prefix+folder+'/':folder.prefix; container.append(button(name+(typeof folder==='object'?' · '+folder.count+' 項':''),()=>browseBackup(container,isAdmin,userId,target))); }
      if(data.suggestions?.length) { const box=node('section'); box.append(node('h4','資料夾結構建議')); for(const suggestion of data.suggestions) box.append(node('p',typeof suggestion==='string'?suggestion:JSON.stringify(suggestion))); container.append(box); }
      const grid=node('div');grid.className='cloud-grid'; for(const item of data.items || []) {const b=button('',()=>preview(item.key,isAdmin));const img=node('img');img.loading='lazy';img.alt=item.name;img.src=(isAdmin?'/api/admin/r2-file?key=':'/api/backup/file?key=')+encodeURIComponent(item.key);b.append(img,node('span',item.name));grid.append(b);}container.append(grid); if(data.truncated)container.append(node('p','結果過多，僅顯示部分項目。'));
    } catch (_) {container.replaceChildren(node('p','無法載入雲端預覽。'));}
  }
  function showBackup(){backupDlg.d.showModal();browseBackup(backupDlg.content,false);}
  async function createPreviewBackupBlob(file) {
    const url=URL.createObjectURL(file); let source;
    try {
      if(file.type.startsWith('video/')) { source=document.createElement('video'); source.preload='metadata';source.muted=true;source.playsInline=true;source.src=url; await new Promise((resolve,reject)=>{source.onloadeddata=resolve;source.onerror=reject;}); }
      else {source=new Image();source.src=url;await new Promise((resolve,reject)=>{source.onload=resolve;source.onerror=reject;});}
      const w=source.videoWidth || source.naturalWidth, h=source.videoHeight || source.naturalHeight; if(!w || !h)throw new Error('dimensions'); const scale=Math.min(1,Math.sqrt(5000000/(w*h))); const c=document.createElement('canvas');c.width=Math.max(1,Math.floor(w*scale));c.height=Math.max(1,Math.floor(h*scale));c.getContext('2d').drawImage(source,0,0,c.width,c.height);
      const encode=type=>new Promise(resolve=>c.toBlob(resolve,type,.86)); let blob=await encode('image/webp');if(!blob || blob.type!=='image/webp' || blob.size>5.5*1024*1024)blob=await encode('image/jpeg');if(!blob)throw new Error('encode');return blob;
    } finally {if(source?.tagName==='VIDEO'){source.removeAttribute('src');source.load();} URL.revokeObjectURL(url);}
  }
  let syncQueue=Promise.resolve();
  function syncMovedPreviews(folderName, movedEntries) {
    if(!user || user.termsVersion!=='v1.0' || user.r2SyncEnabled!==true || !movedEntries.length)return;
    const uid=user.id; syncQueue=syncQueue.then(async()=>{let errors=0,i=0;const status=document.getElementById('r2SyncStatus'); for(const entry of movedEntries) {if(!user || user.id!==uid || user.termsVersion!=='v1.0' || user.r2SyncEnabled!==true)break; status.textContent='雲端預覽備份同步中 '+(++i)+'/'+movedEntries.length; try {const file=entry.item.file || await entry.item.handle.getFile();const blob=await createPreviewBackupBlob(file);const data=new FormData();data.append('file',blob,'preview.'+(blob.type==='image/webp'?'webp':'jpg'));data.append('folderName',folderName);data.append('targetPath',entry.targetPath);await api('/api/backup/thumb',{method:'POST',body:data});}catch(_){errors++;}} status.textContent=errors?'雲端預覽同步失敗 '+errors+' 項':'雲端預覽同步完成';}).catch(()=>{});
  }
  window.AlbumKeeperCloud={syncMovedPreviews};

  async function showAdmin() {
    admin.d.querySelector('h3').textContent=proxyLabel(); admin.d.showModal(); const tabs=node('div'), area=node('div'); tabs.append(button('帳號與操作紀錄',()=>loadAdminHistory(area)),button('雲端備份瀏覽',()=>browseBackup(area,true))); admin.content.replaceChildren(tabs,area); loadAdminHistory(area);
  }
  async function loadAdminHistory(area) {
    area.replaceChildren(node('p', '載入中…'));
    try {
      const data = await api('/api/admin/users'); const list = node('div'), timeline = node('div');
      for (const u of data.users || []) {
        const label = [u.provider, u.display_name, u.email || u.provider_user_id, new Date(u.last_active_at).toLocaleString(), u.op_count + ' 次'].join(' · ');
        list.append(button(label, async () => { try { const h = await api('/api/admin/user-history?userId=' + encodeURIComponent(u.id)); listSessions(timeline, h.sessions || []); } catch (_) { timeline.replaceChildren(node('p', '無法載入使用者紀錄。')); } }));
      }
      area.replaceChildren(list, timeline);
    } catch (_) { area.replaceChildren(node('p', '無法載入系統管理代理。')); }
  }
  const driveDlg = dialog('driveDlg', '備份到我的 Google Drive');
  const auth = dialog('authDlg', '登入'), historyDlg = dialog('historyDlg', '我的整理紀錄'), admin = dialog('adminDlg', '系統管理代理');
  async function init() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.has('auth_ok') || params.has('auth_error')) { const message = params.has('auth_ok') ? '登入成功' : '登入失敗，請稍後再試。'; history.replaceState(history.state, '', location.pathname + location.search); const toast = document.getElementById('toast'); if (toast) { toast.textContent = message; toast.hidden = false; setTimeout(() => { toast.hidden = true; }, 3500); } }
    const results = await Promise.allSettled([api('/api/auth/config'), api('/api/auth/me')]);
    if (results[0].status === 'fulfilled') config = results[0].value;
    if (results[1].status === 'fulfilled') user = results[1].value.user;
    renderAccount();
    if(user && user.termsVersion !== 'v1.0') { if(sessionStorage.getItem('ak_pending_terms_version') === 'v1.0') { try { await acceptTerms(); } catch (_) { showTerms('consent'); } } else showTerms('consent'); }
  }
  async function recordSession(session) {
    if (!user || !session.entries || !session.entries.length) return false;
    try { await api('/api/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(session) }); return true; } catch (_) { return false; }
  }
  window.AlbumCloud = { recordSession, setLanguage(lang) { language=lang; renderAccount(); } };
  renderAccount(); init();
})();
