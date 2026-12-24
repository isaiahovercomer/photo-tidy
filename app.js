'use strict';
/* 照片整理小幫手 Photo Tidy — everything runs on the device; nothing is uploaded. */
const VERSION = '1.0.0';
const CACHE_V = 1;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- words ---------- */
const I18N = {
  zh: {
    appName: '照片整理小幫手', st1: '選照片', st2: '分析', st3: '相似', st4: '人物', st5: '完成',
    pickTitle: '先選要整理的照片',
    pickLead: '照片全程留在這台裝置上處理，不會上傳。每次搬移之前都會先列出清單，等你確認才動手。',
    pickDir: '選擇資料夾', pickFiles: '選擇照片',
    noteDirOk: '選資料夾才能搬移檔案（例如手機的 DCIM／Camera）。只有在你按下搬移時，才會要求寫入權限。',
    noteNoDir: '這個瀏覽器不開放存取資料夾（iPhone 的瀏覽器都是這樣），所以可以看建議，但不能直接搬移。請照著清單到「照片」App 處理。',
    noteBlocked: '這個頁面不允許存取資料夾，請改用「選擇照片」。這裏可以看建議，但不能搬移檔案。',
    optLegend: '分析選項', optSub: '包含子資料夾', optFaces: '辨識人臉並分群（第一次會下載約 12 MB 的模型）',
    known: '已記住 {n} 位人物', manage: '管理',
    how1: '找出相似或重複的照片，建議留下最清楚的一張。',
    how2: '把同一張臉的照片歸在一起，你替每一群輸入一次名字。',
    how3: '確認後搬進以名字命名的資料夾；下次同一個人會自動帶入名字。',
    scanTitle: '正在分析', collecting: '正在找照片… 已找到 {n} 張', loadingModel: '正在載入人臉模型…',
    scanning: '第 {i}／{n} 張', grouping: '正在比對…', stop: '停止，先看目前的結果',
    scanNone: '沒有找到可以讀取的照片。', modelFail: '人臉模型載入失敗，這次只比對相似照片。',
    simTitle: '相似照片', simNone: '沒有找到相似的照片。', simSummary: '找到 {g} 組相似照片，共 {n} 張。',
    sens: '比對標準', strict: '嚴格', std: '標準', loose: '寬鬆',
    grp: '第 {i} 組 · {n} 張', exact: '完全相同', keepAll: '這組全部保留', keepBadge: '建議保留', moveOut: '移走',
    more: '再顯示 {n} 組', simAct: '把勾選的 {n} 張移到「{f}」', simActNone: '沒有勾選要移走的照片',
    next: '下一步', copyList: '複製要移走的檔名（{n}）', copied: '已複製', copyManual: '請長按選取後複製：',
    unreadable: '有 {n} 個檔案無法讀取（多半是 HEIC 或損毀），已略過。',
    confirmSimTitle: '確認搬移',
    confirmSimBody: '會把 {n} 張照片（{s}）移到「{f}」資料夾。照片不會被刪除；你檢查過後，再自己刪掉那個資料夾。',
    allDropWarn: '注意：有 {n} 組一張都沒有保留。',
    ok: '確定搬移', cancel: '取消', gotIt: '知道了',
    needPerm: '沒有取得寫入權限，沒有搬移任何檔案。', moving: '正在搬移 {i}／{n}',
    peopleTitle: '人物分類', peopleNone: '沒有找到人臉。',
    peopleOff: '這次沒有做人臉辨識。回到第一步勾選「辨識人臉並分群」，再分析一次。',
    peopleSummary: '找到 {f} 張臉，其中 {c} 位出現在兩張以上的照片。',
    faceSens: '分群標準', multiRule: '一張照片有好幾位已命名的人時',
    mGroup: '放進「合照」資料夾', mCopy: '每個人的資料夾各放一份', mLargest: '只放進臉最大的那個人的資料夾',
    nameLabel: '名字', namePh: '輸入名字', inPhotos: '出現在 {n} 張照片', autoChip: '依上次記住的名字帶入',
    check: '檢查這些臉', hide: '收起', belongs: '是這個人',
    showSingles: '顯示只出現一次的臉（{n}）',
    pplAct: '依名字搬移 {n} 張照片', pplActNone: '先替至少一群臉輸入名字', pplRemember: '只記住名字，不搬移',
    pplCopy: '複製分類清單',
    confirmPplTitle: '確認搬移到人物資料夾',
    confirmPplBody: '會建立下列資料夾並搬移照片；沒有名字的臉不會動。',
    planRow: '{f} ← {n} 張', planCopy: '另外複製 {n} 份到其他人的資料夾',
    remembered: '已記住 {n} 位人物，下次會自動帶入名字。',
    doneTitle: '完成', doneNothing: '這次沒有搬移任何檔案。',
    doneDel: '移到「{f}」：{n} 張', donePpl: '搬進人物資料夾：{n} 張', doneCopies: '另外複製：{n} 份',
    doneErr: '{n} 個檔案搬移失敗，留在原處。',
    undo: '復原這次的全部搬移', undoing: '正在復原 {i}／{n}', undone: '已復原 {n} 個檔案。', restart: '整理另一批照片',
    privacy: '照片只在這台裝置上處理，不會上傳。', version: '版本 v{v}',
    knownTitle: '已記住的人物', knownEmpty: '還沒有記住任何人。', forget: '忘記', forgetAll: '全部忘記', close: '關閉',
    langBtn: 'EN', langAria: 'Switch to English', stepsAria: '步驟'
  },
  en: {
    appName: 'Photo Tidy', st1: 'Pick', st2: 'Scan', st3: 'Similar', st4: 'People', st5: 'Done',
    pickTitle: 'Choose the photos to tidy',
    pickLead: 'Photos are processed on this device and never uploaded. Before anything is moved, you see the list and confirm it.',
    pickDir: 'Choose a folder', pickFiles: 'Choose photos',
    noteDirOk: 'Choose a folder if you want files moved (on a phone, DCIM/Camera for example). Write access is requested only when you press a move button.',
    noteNoDir: 'This browser cannot open folders (true of every iPhone browser), so you can review the suggestions but files cannot be moved. Use the list to tidy up in the Photos app.',
    noteBlocked: 'This page is not allowed to open folders. Use "Choose photos" instead: you can review the suggestions, but files cannot be moved here.',
    optLegend: 'Scan options', optSub: 'Include subfolders', optFaces: 'Detect and group faces (downloads a 12 MB model the first time)',
    known: '{n} people remembered', manage: 'Manage',
    how1: 'Finds similar and duplicate photos and suggests the sharpest one to keep.',
    how2: 'Groups photos of the same face; you name each group once.',
    how3: 'After you confirm, photos move into folders named after each person. Next time the names fill in by themselves.',
    scanTitle: 'Scanning', collecting: 'Looking for photos… {n} found', loadingModel: 'Loading the face model…',
    scanning: 'Photo {i} of {n}', grouping: 'Comparing…', stop: 'Stop and show results so far',
    scanNone: 'No readable photos were found.', modelFail: 'The face model failed to load. Only similar photos were compared this time.',
    simTitle: 'Similar photos', simNone: 'No similar photos were found.', simSummary: '{g} groups of similar photos, {n} photos in all.',
    sens: 'Matching', strict: 'Strict', std: 'Normal', loose: 'Loose',
    grp: 'Group {i} · {n} photos', exact: 'Identical', keepAll: 'Keep all in this group', keepBadge: 'Keep', moveOut: 'Move out',
    more: 'Show {n} more groups', simAct: 'Move {n} ticked photos to "{f}"', simActNone: 'No photos ticked',
    next: 'Next', copyList: 'Copy the {n} file names', copied: 'Copied', copyManual: 'Select and copy:',
    unreadable: '{n} files could not be read (usually HEIC or damaged) and were skipped.',
    confirmSimTitle: 'Confirm the move',
    confirmSimBody: '{n} photos ({s}) will move to the "{f}" folder. Nothing is deleted; check that folder, then delete it yourself.',
    allDropWarn: 'Note: {n} groups keep no photo at all.',
    ok: 'Move them', cancel: 'Cancel', gotIt: 'OK',
    needPerm: 'Write access was not granted. No files were moved.', moving: 'Moving {i} of {n}',
    peopleTitle: 'People', peopleNone: 'No faces were found.',
    peopleOff: 'Faces were not scanned this time. Go back to step 1, tick "Detect and group faces" and scan again.',
    peopleSummary: '{f} faces found; {c} people appear in two or more photos.',
    faceSens: 'Grouping', multiRule: 'When a photo shows several named people',
    mGroup: 'Put it in the "Group photos" folder', mCopy: 'Put a copy in each person\'s folder', mLargest: 'Put it only in the folder of the largest face',
    nameLabel: 'Name', namePh: 'Type a name', inPhotos: 'In {n} photos', autoChip: 'Filled in from last time',
    check: 'Check these faces', hide: 'Hide', belongs: 'This person',
    showSingles: 'Show faces seen only once ({n})',
    pplAct: 'Move {n} photos by name', pplActNone: 'Name at least one group first', pplRemember: 'Remember names without moving',
    pplCopy: 'Copy the list by person',
    confirmPplTitle: 'Confirm the move into people folders',
    confirmPplBody: 'These folders will be created and photos moved into them. Unnamed faces are left alone.',
    planRow: '{f} ← {n} photos', planCopy: 'Plus {n} copies into other people\'s folders',
    remembered: '{n} people remembered. Their names fill in next time.',
    doneTitle: 'Done', doneNothing: 'No files were moved this time.',
    doneDel: 'Moved to "{f}": {n} photos', donePpl: 'Moved into people folders: {n} photos', doneCopies: 'Extra copies: {n}',
    doneErr: '{n} files could not be moved and stayed where they were.',
    undo: 'Undo every move from this session', undoing: 'Undoing {i} of {n}', undone: '{n} files put back.', restart: 'Tidy another batch',
    privacy: 'Photos are processed on this device only and never uploaded.', version: 'Version v{v}',
    knownTitle: 'Remembered people', knownEmpty: 'Nobody is remembered yet.', forget: 'Forget', forgetAll: 'Forget everyone', close: 'Close',
    langBtn: '中文', langAria: '切換成中文', stepsAria: 'Steps'
  }
};
const FOLDERS = { zh: { del: '_待刪除', people: '人物', group: '合照' }, en: { del: '_to_delete', people: 'People', group: 'Group photos' } };
const SKIP_ROOT = new Set(['_待刪除', '人物', '_to_delete', 'People']);
const SIM_T = { strict: [5, 7], std: [9, 11], loose: [13, 16] };     // [max hamming distance, max mean grey difference]
const FACE_T = { strict: 0.42, std: 0.5, loose: 0.56 };              // max descriptor distance

/* ---------- state ---------- */
const S = {
  lang: 'zh', step: 'pick', source: null, items: [], byId: new Map(), analyzed: false, cancel: false, faceReady: false,
  dirBlocked: false, groups: [], del: new Set(), shownGroups: 0, faces: [], clusters: [], showSingles: false,
  log: [], stats: { del: 0, ppl: 0, copies: 0, err: 0 }, known: [],
  set: { sim: 'std', face: 'std', multi: 'group', sub: true, faces: true }
};
const store = {
  get(k, d) { try { const v = localStorage.getItem('pt.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('pt.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
function t(key, vars) {
  let s = (I18N[S.lang] && I18N[S.lang][key]) || I18N.zh[key] || key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
const folders = () => FOLDERS[S.lang];
function fmtBytes(n) {
  if (n >= 1073741824) return (n / 1073741824).toFixed(2) + ' GB';
  if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
  return Math.max(1, Math.round(n / 1024)) + ' KB';
}

/* ---------- small storage on the device (IndexedDB) ---------- */
const DB = {
  db: null,
  async open() {
    if (this.db !== null) return this.db;
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('photo-tidy', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('cache'); r.result.createObjectStore('people'); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
      });
    } catch (e) { this.db = false; }
    return this.db;
  },
  async run(storeName, mode, fn) {
    const db = await this.open(); if (!db) return undefined;
    return new Promise(res => {
      try {
        const tx = db.transaction(storeName, mode); const req = fn(tx.objectStore(storeName));
        tx.oncomplete = () => res(req ? req.result : undefined); tx.onerror = tx.onabort = () => res(undefined);
      } catch (e) { res(undefined); }
    });
  },
  get(s, k) { return this.run(s, 'readonly', o => o.get(k)); },
  put(s, k, v) { return this.run(s, 'readwrite', o => o.put(v, k)); },
  del(s, k) { return this.run(s, 'readwrite', o => o.delete(k)); },
  clear(s) { return this.run(s, 'readwrite', o => o.clear()); },
  async all(s) { return (await this.run(s, 'readonly', o => o.getAll())) || []; }
};

/* ---------- dialogs ---------- */
function ask({ title, body, okText, cancelText }) {
  return new Promise(res => {
    const dlg = $('#dlg'), ok = $('#dlgOk'), no = $('#dlgCancel');
    $('#dlgTitle').textContent = title;
    $('#dlgBody').replaceChildren(...(Array.isArray(body) ? body : [typeof body === 'string' ? el('p', '', body) : body]));
    ok.textContent = okText || t('ok');
    no.hidden = cancelText === null; no.textContent = cancelText || t('cancel');
    const done = v => { ok.onclick = no.onclick = dlg.oncancel = null; dlg.close(); res(v); };
    ok.onclick = () => done(true); no.onclick = () => done(false);
    dlg.oncancel = e => { e.preventDefault(); done(false); };
    dlg.showModal();
  });
}
const tell = (title, body) => ask({ title, body, okText: t('gotIt'), cancelText: null });
const busy = {
  show(text) { $('#busyText').textContent = text; $('#busyBar').style.width = '0%'; const d = $('#busy'); d.oncancel = e => e.preventDefault(); if (!d.open) d.showModal(); },
  set(text, frac) { $('#busyText').textContent = text; $('#busyBar').style.width = Math.round(frac * 100) + '%'; },
  hide() { const d = $('#busy'); if (d.open) d.close(); }
};
let toastTimer = 0;
function toast(msg) { const x = $('#toast'); x.textContent = msg; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { x.hidden = true; }, 2400); }

/* ---------- reading images ---------- */
function isImageName(n) { return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(n); }
async function getFile(it) { return it.file || (it.file = await it.handle.getFile()); }
/* Width and height from the file header (JPEG, PNG), so large photos can be decoded small. */
async function readDims(file) {
  try {
    const buf = new DataView(await file.slice(0, 524288).arrayBuffer()); const n = buf.byteLength;
    if (n > 24 && buf.getUint32(0) === 0x89504e47) return { w: buf.getUint32(16), h: buf.getUint32(20) };
    if (n > 4 && buf.getUint16(0) === 0xffd8) {
      let p = 2;
      while (p + 9 < n) {
        if (buf.getUint8(p) !== 0xff) { p++; continue; }
        const m = buf.getUint8(p + 1);
        if (m === 0xff) { p++; continue; }
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: buf.getUint16(p + 7), h: buf.getUint16(p + 5) };
        if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { p += 2; continue; }
        p += 2 + buf.getUint16(p + 2);
      }
    }
  } catch (e) { /* fall through */ }
  return null;
}
async function decode(file, maxSide, dims) {
  const opt = { imageOrientation: 'from-image' };
  if (maxSide && dims && Math.max(dims.w, dims.h) > maxSide) {
    if (dims.w >= dims.h) opt.resizeWidth = maxSide; else opt.resizeHeight = maxSide;
    opt.resizeQuality = 'medium';
  }
  try { return await createImageBitmap(file, opt); } catch (e) { return await createImageBitmap(file); }
}
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const work = cv(8, 8), small = cv(8, 8), tA = cv(72, 64), tB = cv(64, 64), faceC = cv(96, 96), padC = cv(8, 8);
const ctxOf = c => c.getContext('2d', { willReadFrequently: true });

function fingerprint(it) {
  // sharpness: variance of the Laplacian on a small grey copy
  const sc = Math.min(1, 256 / Math.max(work.width, work.height));
  small.width = Math.max(8, Math.round(work.width * sc)); small.height = Math.max(8, Math.round(work.height * sc));
  const sx = ctxOf(small); sx.drawImage(work, 0, 0, small.width, small.height);
  const W = small.width, H = small.height, d = sx.getImageData(0, 0, W, H).data, g = new Float32Array(W * H);
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
  let sum = 0, sq = 0, n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - W] - g[i + W]; sum += l; sq += l * l; n++;
  }
  it.sharp = n ? sq / n - (sum / n) * (sum / n) : 0;
  // difference hash: 9x8 block means, each compared with its right-hand neighbour
  const ax = ctxOf(tA); ax.drawImage(small, 0, 0, 72, 64); const a = ax.getImageData(0, 0, 72, 64).data, m = new Float32Array(72);
  for (let by = 0; by < 8; by++) for (let bx = 0; bx < 9; bx++) {
    let s = 0; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const j = ((by * 8 + y) * 72 + bx * 8 + x) * 4; s += 0.299 * a[j] + 0.587 * a[j + 1] + 0.114 * a[j + 2]; }
    m[by * 9 + bx] = s / 64;
  }
  let hi = 0, lo = 0;
  for (let by = 0; by < 8; by++) for (let bx = 0; bx < 8; bx++) {
    const bit = m[by * 9 + bx] > m[by * 9 + bx + 1] ? 1 : 0, k = by * 8 + bx;
    if (k < 32) hi = (hi << 1 | bit) >>> 0; else lo = (lo << 1 | bit) >>> 0;
  }
  it.hi = hi; it.lo = lo;
  // 16x16 grey thumbnail, used to double-check a hash match
  const bx2 = ctxOf(tB); bx2.drawImage(small, 0, 0, 64, 64); const b = bx2.getImageData(0, 0, 64, 64).data, gr = new Uint8Array(256);
  for (let by = 0; by < 16; by++) for (let bx = 0; bx < 16; bx++) {
    let s = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const j = ((by * 4 + y) * 64 + bx * 4 + x) * 4; s += 0.299 * b[j] + 0.587 * b[j + 1] + 0.114 * b[j + 2]; }
    gr[by * 16 + bx] = Math.round(s / 16);
  }
  it.gray = gr;
}
async function findFaces() {
  const out = [], run = (src, conf) => faceapi.detectAllFaces(src, new faceapi.SsdMobilenetv1Options({ minConfidence: conf, maxResults: 40 })).withFaceLandmarks().withFaceDescriptors();
  let src = work, dets = await run(work, 0.15);
  // A face that fills the frame (a close selfie) scores low; a second look with a margin around the photo finds it.
  const minSide = Math.min(work.width, work.height), closeUp = dets.some(d => d.detection.score < 0.8 && Math.max(d.detection.box.width, d.detection.box.height) > 0.3 * minSide);
  dets = dets.filter(d => d.detection.score >= 0.5);
  if (closeUp) {
    const p = Math.round(Math.max(work.width, work.height) * 0.3); padC.width = work.width + 2 * p; padC.height = work.height + 2 * p;
    const px = padC.getContext('2d'); px.fillStyle = '#777'; px.fillRect(0, 0, padC.width, padC.height); px.drawImage(work, p, p);
    const again = await run(padC, 0.5); if (again.length >= dets.length) { dets = again; src = padC; }
  }
  const fx = faceC.getContext('2d');
  for (const d of dets) {
    const b = d.detection.box; if (Math.min(b.width, b.height) < 32) continue;   // too small to tell people apart
    const side = Math.max(b.width, b.height) * 1.45, cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    fx.fillStyle = '#777'; fx.fillRect(0, 0, 96, 96);
    fx.drawImage(src, cx - side / 2, cy - side / 2, side, side, 0, 0, 96, 96);
    out.push({ desc: new Float32Array(d.descriptor), thumb: faceC.toDataURL('image/jpeg', 0.82), area: (b.width * b.height) / (work.width * work.height), score: d.detection.score });
  }
  return out;
}
async function analyze(it, wantFaces) {
  let file;
  try { file = await getFile(it); } catch (e) { it.err = true; return; }
  it.size = file.size; it.mtime = file.lastModified;
  const key = it.path + '|' + file.size + '|' + file.lastModified;
  const c = await DB.get('cache', key);
  if (c && c.v === CACHE_V && (c.faces || !wantFaces)) {
    it.w = c.w; it.h = c.h; it.sharp = c.sharp; it.hi = c.hi; it.lo = c.lo; it.gray = c.gray; it.faces = wantFaces ? c.faces : null; return;
  }
  let bmp;
  try { const dims = await readDims(file); bmp = await decode(file, 1280, dims); it.w = dims ? dims.w : bmp.width; it.h = dims ? dims.h : bmp.height; }
  catch (e) { it.err = true; return; }
  const sc = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  work.width = Math.max(8, Math.round(bmp.width * sc)); work.height = Math.max(8, Math.round(bmp.height * sc));
  ctxOf(work).drawImage(bmp, 0, 0, work.width, work.height); if (bmp.close) bmp.close();
  fingerprint(it);
  it.faces = null;
  if (wantFaces) { try { it.faces = await findFaces(); } catch (e) { it.faces = []; } }
  DB.put('cache', key, { v: CACHE_V, w: it.w, h: it.h, sharp: it.sharp, hi: it.hi, lo: it.lo, gray: it.gray, faces: it.faces });
}

/* ---------- face model (loaded only when needed) ---------- */
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script')); document.head.appendChild(s); });
}
/* Weights come as models/<name>.bin; where a host will not serve .bin, the same bytes are read from <name>.b64.json (an array of base64 lines). */
async function loadNet(net, name) {
  const base = 'models/' + name, manifest = await (await fetch(base + '-weights_manifest.json')).json(), specs = manifest.flatMap(g => g.weights);
  const need = specs.reduce((n, w) => n + w.shape.reduce((a, b) => a * b, 1) * (w.quantization ? (w.quantization.dtype === 'uint16' ? 2 : 1) : 4), 0);
  let buf = null;
  try { const r = await fetch(base + '.bin'); if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength >= need) buf = b; } } catch (e) { buf = null; }
  if (!buf) {
    const lines = await (await fetch(base + '.b64.json')).json(), bytes = new Uint8Array(need); let o = 0;
    for (const line of lines) { const bin = atob(line); for (let i = 0; i < bin.length && o < need; i++) bytes[o++] = bin.charCodeAt(i); }
    if (o < need) throw new Error('weights'); buf = bytes.buffer;
  }
  await net.loadFromWeightMap(faceapi.tf.io.decodeWeights(buf, specs));
}
async function loadFaceApi() {
  if (S.faceReady) return true;
  try {
    if (!window.faceapi) await loadScript('vendor/face-api.js');
    const tf = faceapi.tf;
    let ok = false; try { ok = await tf.setBackend('webgl'); } catch (e) { ok = false; }
    if (!ok) await tf.setBackend('cpu');
    await tf.ready();
    await Promise.all([loadNet(faceapi.nets.ssdMobilenetv1, 'ssd_mobilenetv1_model'), loadNet(faceapi.nets.faceLandmark68Net, 'face_landmark_68_model'), loadNet(faceapi.nets.faceRecognitionNet, 'face_recognition_model')]);
    S.faceReady = true; return true;
  } catch (e) { console.warn('face model', e); return false; }
}

/* ---------- step 1 and 2: pick, then scan ---------- */
async function* walk(dir, path) {
  for await (const [name, h] of dir.entries()) {
    if (h.kind === 'file') { if (isImageName(name)) yield { name, handle: h, parent: dir, path: path + name }; }
    else if (S.set.sub && !name.startsWith('.') && !(path === '' && SKIP_ROOT.has(name))) yield* walk(h, path + name + '/');
  }
}
async function pickDir() {
  let root;
  try { root = await window.showDirectoryPicker({ mode: 'read' }); }
  catch (e) { if (e && e.name === 'AbortError') return; S.dirBlocked = true; renderPick(); return; }
  S.source = { type: 'dir', root }; startScan();
}
function pickFiles(list) {
  const files = [...list].filter(f => (f.type || '').startsWith('image/') || isImageName(f.name));
  if (!files.length) return;
  S.source = { type: 'files', files }; startScan();
}
function scanProgress(frac, line, file) {
  $('#scanBar').style.width = Math.round(frac * 100) + '%'; $('#scanBarBox').setAttribute('aria-valuenow', Math.round(frac * 100));
  $('#scanLine').textContent = line; $('#scanFile').textContent = file || '';
}
async function startScan() {
  resetRun(); S.cancel = false; go('scan'); scanProgress(0, t('collecting', { n: 0 }));
  const items = [];
  if (S.source.type === 'dir') {
    try { for await (const it of walk(S.source.root, '')) { items.push(it); if (items.length % 25 === 0) scanProgress(0, t('collecting', { n: items.length })); if (S.cancel) break; } }
    catch (e) { console.warn('walk', e); }
  } else {
    const seen = new Map();
    for (const f of S.source.files) { const k = seen.get(f.name) || 0; seen.set(f.name, k + 1); items.push({ name: f.name, file: f, path: k ? f.name + '#' + k : f.name }); }
  }
  items.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  items.forEach((it, i) => { it.id = i; S.byId.set(i, it); });
  S.items = items;
  if (!items.length) { go('pick'); await tell(t('scanTitle'), t('scanNone')); return; }
  let wantFaces = S.set.faces;
  if (wantFaces) { scanProgress(0, t('loadingModel')); wantFaces = await loadFaceApi(); if (!wantFaces) toast(t('modelFail')); }
  S.facesDone = wantFaces;
  for (let i = 0; i < items.length; i++) {
    if (S.cancel) { items.length = i; S.items = items; break; }
    scanProgress(i / items.length, t('scanning', { i: i + 1, n: items.length }), items[i].path);
    await analyze(items[i], wantFaces);
    if (i % 8 === 7) await new Promise(r => setTimeout(r));
  }
  scanProgress(1, t('grouping'));
  await buildGroups();
  S.faces = [];
  for (const it of S.items) if (it.faces) for (const f of it.faces) { S.faces.push({ fid: S.faces.length, itemId: it.id, desc: f.desc, thumb: f.thumb, area: f.area, off: false }); }
  await loadKnown(); buildClusters();
  S.analyzed = true;
  if (!S.items.some(it => !it.err)) { go('pick'); await tell(t('scanTitle'), t('scanNone')); return; }
  go('similar');
}
function resetRun() {
  S.items = []; S.byId = new Map(); S.groups = []; S.del = new Set(); S.faces = []; S.clusters = []; S.analyzed = false; S.showSingles = false;
  S.log = []; S.stats = { del: 0, ppl: 0, copies: 0, err: 0 }; S.shownGroups = 0;
}

/* ---------- similar photos ---------- */
function pop32(x) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
function better(a, b) {
  const pa = a.w * a.h, pb = b.w * b.h;
  if (pa > pb * 1.1) return true; if (pb > pa * 1.1) return false;
  if (Math.abs(a.sharp - b.sharp) > 0.1 * Math.max(a.sharp, b.sharp)) return a.sharp > b.sharp;
  if (a.size !== b.size) return a.size > b.size;
  return a.path < b.path;
}
async function buildGroups() {
  const [maxHam, maxGrey] = SIM_T[S.set.sim];
  const L = S.items.filter(it => !it.err && !it.gone && it.gray), n = L.length, par = new Int32Array(n).map((_, i) => i);
  const find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  for (let i = 0; i < n; i++) {
    const a = L[i];
    for (let j = i + 1; j < n; j++) {
      const b = L[j];
      if (pop32(a.hi ^ b.hi) + pop32(a.lo ^ b.lo) > maxHam) continue;
      let s = 0; const ga = a.gray, gb = b.gray; for (let k = 0; k < 256; k++) s += Math.abs(ga[k] - gb[k]);
      if (s / 256 <= maxGrey) { const ri = find(i), rj = find(j); if (ri !== rj) par[rj] = ri; }
    }
    if (i % 400 === 399) await new Promise(r => setTimeout(r));
  }
  const map = new Map();
  for (let i = 0; i < n; i++) { const r = find(i); if (!map.has(r)) map.set(r, []); map.get(r).push(L[i]); }
  S.groups = []; S.del = new Set();
  for (const arr of map.values()) {
    if (arr.length < 2) continue;
    arr.sort((a, b) => better(a, b) ? -1 : 1);
    const exact = arr.every(x => x.size === arr[0].size && x.hi === arr[0].hi && x.lo === arr[0].lo);
    S.groups.push({ ids: arr.map(x => x.id), keep: arr[0].id, exact });
    for (let k = 1; k < arr.length; k++) S.del.add(arr[k].id);
  }
  S.groups.sort((a, b) => b.ids.length - a.ids.length || a.ids[0] - b.ids[0]);
}

/* lazy thumbnails */
const thumbQ = []; let thumbBusy = 0;
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); thumbQ.push(e.target); pump(); } }, { rootMargin: '400px' }) : null;
function pump() { while (thumbBusy < 2 && thumbQ.length) { thumbBusy++; drawThumb(thumbQ.shift()).finally(() => { thumbBusy--; pump(); }); } }
async function drawThumb(c) {
  const it = S.byId.get(+c.dataset.id); if (!it) return;
  try {
    const f = await getFile(it), bmp = await decode(f, 360, it.w ? { w: it.w, h: it.h } : null), s = c.width, r = Math.max(s / bmp.width, s / bmp.height), w = bmp.width * r, h = bmp.height * r;
    c.getContext('2d').drawImage(bmp, (s - w) / 2, (s - h) / 2, w, h); if (bmp.close) bmp.close();
  } catch (e) { /* leave the grey placeholder */ }
}
function watchThumb(c) { if (io) io.observe(c); else { thumbQ.push(c); pump(); } }
let lbUrl = '';
async function openLightbox(id) {
  const it = S.byId.get(id); if (!it) return;
  try {
    const f = await getFile(it); if (lbUrl) URL.revokeObjectURL(lbUrl); lbUrl = URL.createObjectURL(f);
    $('#lbImg').src = lbUrl; $('#lbCap').textContent = it.path + (it.w ? ' · ' + it.w + '×' + it.h : '') + ' · ' + fmtBytes(it.size || f.size);
    $('#lightbox').hidden = false; $('#lbClose').focus();
  } catch (e) { /* file is gone */ }
}
function closeLightbox() { $('#lightbox').hidden = true; $('#lbImg').removeAttribute('src'); if (lbUrl) { URL.revokeObjectURL(lbUrl); lbUrl = ''; } }

function tileFor(it, g) {
  const drop = S.del.has(it.id), fig = el('figure', 'tile ' + (drop ? 'drop' : 'keep'));
  const b = el('button', 'thumb'); b.type = 'button'; b.setAttribute('aria-label', it.name);
  const c = cv(264, 264); c.dataset.id = it.id; b.append(c); b.onclick = () => openLightbox(it.id); watchThumb(c);
  const cap = el('figcaption');
  const lab = el('label', 'tog'), box = el('input'); box.type = 'checkbox'; box.id = 'del-' + it.id; box.checked = drop; lab.htmlFor = box.id;
  box.onchange = () => { if (box.checked) S.del.add(it.id); else S.del.delete(it.id); fig.className = 'tile ' + (box.checked ? 'drop' : 'keep'); renderSimBar(); };
  lab.append(box, el('span', '', t('moveOut')));
  cap.append(lab, el('div', 'meta', (it.w ? it.w + '×' + it.h + ' · ' : '') + fmtBytes(it.size || 0)), el('div', 'fname', it.name));
  fig.append(b, cap);
  if (g.keep === it.id) fig.append(el('span', 'badge', t('keepBadge')));
  return fig;
}
function groupCard(g, idx) {
  const art = el('article', 'grp'), head = el('header'), left = el('span', '', t('grp', { i: idx + 1, n: g.ids.length }));
  if (g.exact) { left.append(' '); left.append(el('span', 'chip', t('exact'))); }
  const keepAll = el('button', 'link', t('keepAll')); keepAll.type = 'button';
  keepAll.onclick = () => { g.ids.forEach(id => S.del.delete(id)); art.replaceWith(groupCard(g, idx)); renderSimBar(); };
  head.append(left, keepAll);
  const tiles = el('div', 'tiles'); g.ids.forEach(id => tiles.append(tileFor(S.byId.get(id), g)));
  art.append(head, tiles); return art;
}
function renderSimMore() {
  const list = $('#simList'), end = Math.min(S.groups.length, S.shownGroups + 15);
  for (let i = S.shownGroups; i < end; i++) list.append(groupCard(S.groups[i], i));
  S.shownGroups = end;
  const left = S.groups.length - end, more = $('#simMore'); more.hidden = left <= 0; more.textContent = t('more', { n: Math.min(15, left) });
}
function delStats() { let n = 0, bytes = 0; for (const id of S.del) { const it = S.byId.get(id); if (it && !it.gone) { n++; bytes += it.size || 0; } } return { n, bytes }; }
function renderSimBar() {
  const { n, bytes } = delStats(), act = $('#simAct'), dir = S.source && S.source.type === 'dir';
  act.disabled = n === 0;
  act.textContent = n === 0 ? t('simActNone') : dir ? t('simAct', { n, f: folders().del }) + ' · ' + fmtBytes(bytes) : t('copyList', { n });
}
function renderSimilar() {
  const total = S.groups.reduce((s, g) => s + g.ids.length, 0);
  $('#simSum').textContent = S.groups.length ? t('simSummary', { g: S.groups.length, n: total }) : t('simNone');
  const bad = S.items.filter(it => it.err).length, badEl = $('#simBad'); badEl.hidden = !bad; badEl.textContent = t('unreadable', { n: bad });
  $$('#simSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.set.sim)));
  $('#simList').replaceChildren(); S.shownGroups = 0; renderSimMore(); renderSimBar();
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch (e) { const ta = el('textarea'); ta.id = 'copyBox'; ta.readOnly = true; ta.value = text; await tell(t('copyManual'), ta); }
}
async function actSimilar() {
  const ids = [...S.del].filter(id => { const it = S.byId.get(id); return it && !it.gone; });
  if (!ids.length) return;
  if (S.source.type !== 'dir') { copyText(ids.map(id => S.byId.get(id).name).join('\n')); return; }
  const { n, bytes } = delStats(), body = [el('p', '', t('confirmSimBody', { n, s: fmtBytes(bytes), f: folders().del }))];
  const none = S.groups.filter(g => g.ids.every(id => S.del.has(id))).length;
  if (none) body.push(el('p', 'note', t('allDropWarn', { n: none })));
  if (!await ask({ title: t('confirmSimTitle'), body })) return;
  if (!await ensureWrite()) { await tell(t('confirmSimTitle'), t('needPerm')); return; }
  busy.show(t('moving', { i: 0, n }));
  let i = 0;
  for (const id of ids) {
    const it = S.byId.get(id); busy.set(t('moving', { i: ++i, n }), i / n);
    try { await moveItem(it, [folders().del]); it.gone = true; S.stats.del++; } catch (e) { console.warn('move', it.path, e); S.stats.err++; }
  }
  busy.hide();
  S.groups = S.groups.map(g => ({ ...g, ids: g.ids.filter(x => !S.byId.get(x).gone) })).filter(g => g.ids.length > 1);
  S.del = new Set();
  afterSimilar();
}
function afterSimilar() { go(S.facesDone ? 'people' : 'done'); }

/* ---------- moving files (File System Access) ---------- */
async function ensureWrite() {
  const root = S.source.root;
  try { if (await root.queryPermission({ mode: 'readwrite' }) === 'granted') return true; return await root.requestPermission({ mode: 'readwrite' }) === 'granted'; }
  catch (e) { return false; }
}
async function dirFor(parts) { let d = S.source.root; for (const p of parts) d = await d.getDirectoryHandle(p, { create: true }); return d; }
async function freeName(dir, name) {
  const dot = name.lastIndexOf('.'), base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
  for (let k = 1; k < 1000; k++) {
    const cand = k === 1 ? name : base + ' (' + k + ')' + ext;
    try { await dir.getFileHandle(cand); } catch (e) { if (e && e.name === 'NotFoundError') return cand; throw e; }
  }
  throw new Error('name');
}
async function copyInto(file, dir, name) {
  const nh = await dir.getFileHandle(name, { create: true }), w = await nh.createWritable();
  try { await w.write(file); await w.close(); } catch (e) { try { await w.abort(); } catch (e2) { /* ignore */ } try { await dir.removeEntry(name); } catch (e3) { /* ignore */ } throw e; }
  const check = await nh.getFile();
  if (check.size !== file.size) { try { await dir.removeEntry(name); } catch (e) { /* ignore */ } throw new Error('size'); }
  return nh;
}
/* Move one photo into a folder under the chosen root. The original is removed only after the copy is verified. */
async function moveItem(it, parts) {
  const dir = await dirFor(parts), name = await freeName(dir, it.name), from = { parent: it.parent, name: it.name, path: it.path };
  let moved = false;
  if (typeof it.handle.move === 'function') { try { await it.handle.move(dir, name); moved = true; } catch (e) { moved = false; } }
  if (!moved) {
    const file = await it.handle.getFile(), nh = await copyInto(file, dir, name);
    await it.parent.removeEntry(it.name); it.handle = nh;
  }
  it.parent = dir; it.name = name; it.path = parts.join('/') + '/' + name; it.file = null;
  S.log.push({ kind: 'move', it, from });
}
async function copyItem(it, parts) {
  const dir = await dirFor(parts), name = await freeName(dir, it.name), file = await it.handle.getFile();
  await copyInto(file, dir, name); S.log.push({ kind: 'copy', dir, name });
}
async function undoAll() {
  const n = S.log.length; if (!n) return;
  busy.show(t('undoing', { i: 0, n })); let ok = 0;
  for (let i = n - 1; i >= 0; i--) {
    const e = S.log[i]; busy.set(t('undoing', { i: n - i, n }), (n - i) / n);
    try {
      if (e.kind === 'copy') { await e.dir.removeEntry(e.name); }
      else {
        const it = e.it, name = await freeName(e.from.parent, e.from.name); let moved = false;
        if (typeof it.handle.move === 'function') { try { await it.handle.move(e.from.parent, name); moved = true; } catch (x) { moved = false; } }
        if (!moved) { const file = await it.handle.getFile(), nh = await copyInto(file, e.from.parent, name); await it.parent.removeEntry(it.name); it.handle = nh; }
        it.parent = e.from.parent; it.name = name; it.path = e.from.path; it.file = null; it.gone = false;
      }
      ok++;
    } catch (x) { console.warn('undo', x); }
  }
  S.log = []; S.stats = { del: 0, ppl: 0, copies: 0, err: 0 };
  await buildGroups(); buildClusters(); busy.hide();
  toast(t('undone', { n: ok })); renderDone();
}

/* ---------- people ---------- */
function dist(a, b) { let s = 0; for (let i = 0; i < 128; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); }
async function loadKnown() { S.known = (await DB.all('people')).filter(p => p && p.name && p.mean); renderKnownCount(); }
function buildClusters() {
  const T = FACE_T[S.set.face], prevName = new Map();
  for (const c of S.clusters) if (c.name.trim() && !c.auto) for (const fid of c.fids) prevName.set(fid, c.name.trim());
  const faces = S.faces.filter(f => !S.byId.get(f.itemId).gone).sort((a, b) => b.area - a.area);
  let cl = [];
  const add = (c, f) => { for (let i = 0; i < 128; i++) c.sum[i] += f.desc[i]; c.n++; for (let i = 0; i < 128; i++) c.mean[i] = c.sum[i] / c.n; c.fids.push(f.fid); };
  const fresh = () => ({ sum: new Float32Array(128), mean: new Float32Array(128), n: 0, fids: [] });
  const assign = f => { let best = null, bd = T; for (const c of cl) { const d = dist(c.mean, f.desc); if (d < bd) { bd = d; best = c; } } return best; };
  for (const f of faces) { let c = assign(f); if (!c) { c = fresh(); cl.push(c); } add(c, f); }
  for (let pass = 0; pass < 2; pass++) {                        // settle: put each face with its nearest centre
    const centres = cl.map(c => c.mean.slice()), next = centres.map(() => fresh()), extra = [];
    for (const f of faces) {
      let bi = -1, bd = T; for (let i = 0; i < centres.length; i++) { const d = dist(centres[i], f.desc); if (d < bd) { bd = d; bi = i; } }
      if (bi < 0) { const c = fresh(); add(c, f); extra.push(c); } else add(next[bi], f);
    }
    cl = next.filter(c => c.n).concat(extra);
  }
  for (let again = true; again;) {                              // join centres that ended up very close
    again = false;
    outer: for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) if (dist(cl[i].mean, cl[j].mean) < T * 0.8) {
      for (const fid of cl[j].fids) add(cl[i], S.faces[fid]); cl.splice(j, 1); again = true; break outer;
    }
  }
  S.clusters = cl.map((c, i) => {
    const votes = new Map(); for (const fid of c.fids) { const nm = prevName.get(fid); if (nm) votes.set(nm, (votes.get(nm) || 0) + 1); }
    let name = '', auto = false, top = 0; for (const [nm, v] of votes) if (v > top) { top = v; name = nm; }
    if (!name) { let bd = T; for (const p of S.known) { const d = dist(p.mean, c.mean); if (d < bd) { bd = d; name = p.name; auto = true; } } }
    return { cid: i, fids: c.fids, mean: c.mean, name, auto, open: false };
  });
  S.clusters.sort((a, b) => photosOf(b).size - photosOf(a).size);
}
function photosOf(c) { const s = new Set(); for (const fid of c.fids) { const f = S.faces[fid]; if (!f.off && !S.byId.get(f.itemId).gone) s.add(f.itemId); } return s; }
function cleanName(s) { return (s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/^[.\s]+/, '').replace(/[.\s]+$/, '').slice(0, 60); }
function clusterCard(c) {
  const art = el('article', 'cl'), n = photosOf(c).size;
  const row = el('div', 'cl-faces'); c.fids.slice(0, 5).forEach(fid => { const im = el('img'); im.src = S.faces[fid].thumb; im.alt = ''; im.loading = 'lazy'; row.append(im); });
  const nameBox = el('div', 'cl-name'), lab = el('label', '', t('nameLabel')), inp = el('input');
  inp.type = 'text'; inp.id = 'nm-' + c.cid; lab.htmlFor = inp.id; inp.placeholder = t('namePh'); inp.value = c.name; inp.autocomplete = 'off'; inp.setAttribute('enterkeyhint', 'done');
  const meta = el('div', 'cl-meta'); meta.append(el('span', '', t('inPhotos', { n })));
  const chip = el('span', 'chip auto', t('autoChip')); chip.hidden = !c.auto; meta.append(chip);
  inp.oninput = () => { c.name = inp.value; c.auto = false; chip.hidden = true; renderPplBar(); };
  nameBox.append(lab, inp);
  const tog = el('button', 'link', c.open ? t('hide') : t('check')); tog.type = 'button'; meta.append(tog);
  const all = el('div', 'fzs'); all.hidden = !c.open;
  const fill = () => {
    all.replaceChildren();
    for (const fid of c.fids) {
      const f = S.faces[fid], cell = el('div', 'fz' + (f.off ? ' off' : '')), b = el('button'); b.type = 'button'; b.setAttribute('aria-label', S.byId.get(f.itemId).name);
      const im = el('img'); im.src = f.thumb; im.alt = ''; b.append(im); b.onclick = () => openLightbox(f.itemId);
      const l = el('label'), ck = el('input'); ck.type = 'checkbox'; ck.id = 'fz-' + fid; ck.checked = !f.off; l.htmlFor = ck.id;
      ck.onchange = () => { f.off = !ck.checked; cell.className = 'fz' + (f.off ? ' off' : ''); meta.firstChild.textContent = t('inPhotos', { n: photosOf(c).size }); renderPplBar(); };
      l.append(ck, el('span', '', t('belongs'))); cell.append(b, l); all.append(cell);
    }
  };
  if (c.open) fill();
  tog.onclick = () => { c.open = !c.open; tog.textContent = c.open ? t('hide') : t('check'); all.hidden = !c.open; if (c.open) fill(); };
  art.append(row, nameBox, meta, all); return art;
}
/* What would move where, from the names typed so far. */
function peoplePlan() {
  const byItem = new Map();
  for (const c of S.clusters) {
    const name = cleanName(c.name); if (!name) continue;
    for (const fid of c.fids) { const f = S.faces[fid], it = S.byId.get(f.itemId); if (f.off || it.gone) continue; if (!byItem.has(it.id)) byItem.set(it.id, new Map()); const m = byItem.get(it.id); m.set(name, Math.max(m.get(name) || 0, f.area)); }
  }
  const moves = [], copies = [], perFolder = new Map(), P = folders().people, bump = k => perFolder.set(k, (perFolder.get(k) || 0) + 1);
  for (const [id, m] of byItem) {
    const names = [...m.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0]);
    if (names.length === 1 || S.set.multi === 'largest') { moves.push({ id, parts: [P, names[0]] }); bump(P + '/' + names[0]); }
    else if (S.set.multi === 'group') { moves.push({ id, parts: [P, folders().group] }); bump(P + '/' + folders().group); }
    else { moves.push({ id, parts: [P, names[0]] }); bump(P + '/' + names[0]); for (const nm of names.slice(1)) { copies.push({ id, parts: [P, nm] }); bump(P + '/' + nm); } }
  }
  return { moves, copies, perFolder, names: new Set(S.clusters.map(c => cleanName(c.name)).filter(Boolean)) };
}
function renderPplBar() {
  const plan = peoplePlan(), act = $('#pplAct'), dir = S.source && S.source.type === 'dir', n = plan.moves.length;
  act.disabled = n === 0; act.textContent = n === 0 ? t('pplActNone') : dir ? t('pplAct', { n }) : t('pplCopy');
  $('#pplRemember').disabled = plan.names.size === 0;
}
function renderPeople() {
  const list = $('#pplList'); list.replaceChildren();
  const has = S.facesDone && S.clusters.length > 0;
  $('#pplCtrl').hidden = !has; $('#pplAct').hidden = !has; $('#pplRemember').hidden = !has;
  if (!has) { $('#pplSum').textContent = S.facesDone ? t('peopleNone') : t('peopleOff'); $('#pplSingles').hidden = true; return; }
  const multi = S.clusters.filter(c => photosOf(c).size >= 2), single = S.clusters.filter(c => photosOf(c).size < 2 && photosOf(c).size > 0);
  $('#pplSum').textContent = t('peopleSummary', { f: S.faces.filter(f => !S.byId.get(f.itemId).gone).length, c: multi.length });
  $$('#faceSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.set.face)));
  $('#multiRule').value = S.set.multi;
  multi.forEach(c => list.append(clusterCard(c)));
  const named = single.filter(c => cleanName(c.name));
  (S.showSingles ? single : named).forEach(c => list.append(clusterCard(c)));
  const sb = $('#pplSingles'), rest = single.length - named.length; sb.hidden = S.showSingles || rest <= 0; sb.textContent = t('showSingles', { n: rest });
  renderPplBar();
}
async function rememberPeople(silent) {
  const by = new Map();
  for (const c of S.clusters) { const name = cleanName(c.name); if (!name) continue; const live = c.fids.filter(fid => !S.faces[fid].off); if (!live.length) continue; if (!by.has(name)) by.set(name, []); by.get(name).push(...live); }
  for (const [name, fids] of by) {
    const mean = new Float32Array(128); for (const fid of fids) for (let i = 0; i < 128; i++) mean[i] += S.faces[fid].desc[i] / fids.length;
    await DB.put('people', name, { name, mean, n: fids.length, thumb: S.faces[fids[0]].thumb, at: Date.now() });
  }
  await loadKnown(); if (!silent && by.size) toast(t('remembered', { n: by.size }));
  return by.size;
}
async function actPeople() {
  const plan = peoplePlan(); if (!plan.moves.length) return;
  if (S.source.type !== 'dir') {
    const lines = new Map(); for (const mv of plan.moves.concat(plan.copies)) { const k = mv.parts[1]; if (!lines.has(k)) lines.set(k, []); lines.get(k).push(S.byId.get(mv.id).name); }
    await rememberPeople(true); copyText([...lines].map(([k, v]) => k + '\n' + v.join('\n')).join('\n\n')); return;
  }
  const ul = el('ul'); for (const [f, n] of [...plan.perFolder].sort()) ul.append(el('li', '', t('planRow', { f, n })));
  const body = [el('p', '', t('confirmPplBody')), ul]; if (plan.copies.length) body.push(el('p', '', t('planCopy', { n: plan.copies.length })));
  if (!await ask({ title: t('confirmPplTitle'), body })) return;
  if (!await ensureWrite()) { await tell(t('confirmPplTitle'), t('needPerm')); return; }
  const total = plan.moves.length + plan.copies.length; let i = 0; busy.show(t('moving', { i: 0, n: total }));
  for (const cp of plan.copies) { busy.set(t('moving', { i: ++i, n: total }), i / total); try { await copyItem(S.byId.get(cp.id), cp.parts); S.stats.copies++; } catch (e) { console.warn('copy', e); S.stats.err++; } }
  for (const mv of plan.moves) { busy.set(t('moving', { i: ++i, n: total }), i / total); const it = S.byId.get(mv.id); try { await moveItem(it, mv.parts); it.gone = true; S.stats.ppl++; } catch (e) { console.warn('move', it.path, e); S.stats.err++; } }
  busy.hide(); await rememberPeople(true); go('done');
}

/* ---------- remembered people ---------- */
function renderKnownCount() { $('#knownCount').textContent = t('known', { n: S.known.length }); $('#knownBtn').hidden = S.known.length === 0; }
async function manageKnown() {
  const box = el('div');
  const draw = () => {
    box.replaceChildren();
    if (!S.known.length) { box.append(el('p', '', t('knownEmpty'))); return; }
    for (const p of S.known) { const r = el('div', 'krow'), b = el('button', 'link', t('forget')); b.type = 'button'; b.onclick = async () => { await DB.del('people', p.name); await loadKnown(); draw(); }; r.append(el('span', '', p.name), b); box.append(r); }
    const all = el('button', 'btn', t('forgetAll')); all.type = 'button'; all.style.marginTop = '10px'; all.onclick = async () => { await DB.clear('people'); await loadKnown(); draw(); }; box.append(all);
  };
  draw(); await ask({ title: t('knownTitle'), body: box, okText: t('close'), cancelText: null });
}

/* ---------- done ---------- */
function renderDone() {
  const ul = $('#doneList'); ul.replaceChildren(); const s = S.stats;
  if (!s.del && !s.ppl && !s.copies && !s.err) ul.append(el('li', '', t('doneNothing')));
  if (s.del) ul.append(el('li', '', t('doneDel', { f: folders().del, n: s.del })));
  if (s.ppl) ul.append(el('li', '', t('donePpl', { n: s.ppl })));
  if (s.copies) ul.append(el('li', '', t('doneCopies', { n: s.copies })));
  if (s.err) ul.append(el('li', '', t('doneErr', { n: s.err })));
  if (S.known.length) ul.append(el('li', '', t('known', { n: S.known.length })));
  $('#undoBtn').hidden = S.log.length === 0;
}

/* ---------- navigation, language ---------- */
const ORDER = ['pick', 'scan', 'similar', 'people', 'done'];
function go(step) {
  S.step = step;
  for (const s of ORDER) $('#s-' + s).hidden = s !== step;
  $$('.steps button').forEach(b => {
    const s = b.dataset.step, i = ORDER.indexOf(s), cur = ORDER.indexOf(step);
    b.classList.toggle('on', s === step); b.classList.toggle('past', i < cur);
    b.disabled = step === 'scan' ? true : s === 'scan' || (s !== 'pick' && !S.analyzed);
    if (s === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  render(); window.scrollTo(0, 0);
}
function renderPick() {
  const can = typeof window.showDirectoryPicker === 'function' && !S.dirBlocked;
  $('#pickDir').hidden = !can; $('#pickFiles').classList.toggle('primary', !can);
  $('#pickNote').textContent = S.dirBlocked ? t('noteBlocked') : can ? t('noteDirOk') : t('noteNoDir');
  $('#optSub').closest('label').hidden = !can;
  renderKnownCount();
}
function render() {
  if (S.step === 'pick') renderPick();
  else if (S.step === 'similar') renderSimilar();
  else if (S.step === 'people') renderPeople();
  else if (S.step === 'done') renderDone();
}
function applyLang() {
  document.documentElement.lang = S.lang === 'zh' ? 'zh-Hant' : 'en'; document.title = t('appName');
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $('#langBtn').textContent = t('langBtn'); $('#langBtn').setAttribute('aria-label', t('langAria'));
  $('.steps').setAttribute('aria-label', t('stepsAria')); $('#ver').textContent = t('version', { v: VERSION });
  render();
}
function saveSet() { store.set('set', S.set); store.set('lang', S.lang); }

/* ---------- start ---------- */
function start(saved) {
  const keep = saved && saved.set ? saved : null;
  Object.assign(S.set, store.get('set', {}), keep ? keep.set : {}); S.lang = (keep && keep.lang) || store.get('lang', 'zh');
  $('#optSub').checked = S.set.sub; $('#optFaces').checked = S.set.faces;
  $('#optSub').onchange = e => { S.set.sub = e.target.checked; saveSet(); };
  $('#optFaces').onchange = e => { S.set.faces = e.target.checked; saveSet(); };
  $('#langBtn').onclick = () => { S.lang = S.lang === 'zh' ? 'en' : 'zh'; saveSet(); applyLang(); };
  $('#pickDir').onclick = pickDir;
  $('#pickFiles').onclick = () => $('#fileInput').click();
  $('#fileInput').onchange = e => { const list = e.target.files; pickFiles(list); e.target.value = ''; };
  $('#stopBtn').onclick = () => { S.cancel = true; };
  $('#knownBtn').onclick = manageKnown;
  $$('.steps button').forEach(b => { b.onclick = () => { if (!b.disabled) go(b.dataset.step); }; });
  $$('#simSeg button').forEach(b => { b.onclick = async () => { S.set.sim = b.dataset.v; saveSet(); await buildGroups(); renderSimilar(); }; });
  $('#simMore').onclick = renderSimMore; $('#simAct').onclick = actSimilar; $('#simNext').onclick = afterSimilar;
  $$('#faceSeg button').forEach(b => { b.onclick = () => { S.set.face = b.dataset.v; saveSet(); buildClusters(); renderPeople(); }; });
  $('#multiRule').onchange = e => { S.set.multi = e.target.value; saveSet(); renderPplBar(); };
  $('#pplSingles').onclick = () => { S.showSingles = true; renderPeople(); };
  $('#pplAct').onclick = actPeople; $('#pplRemember').onclick = () => rememberPeople(false); $('#pplNext').onclick = () => go('done');
  $('#undoBtn').onclick = undoAll; $('#restartBtn').onclick = () => { resetRun(); S.source = null; go('pick'); };
  $('#lbClose').onclick = closeLightbox; $('#lightbox').onclick = e => { if (e.target.id === 'lightbox') closeLightbox(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#lightbox').hidden) closeLightbox(); });
  try { S.dirBlocked = window.top !== window; } catch (e) { S.dirBlocked = true; }   // a page shown inside another site cannot open folders
  applyLang(); go('pick'); loadKnown();
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ set: S.set, lang: S.lang }));
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => { /* offline use is optional */ });
}
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start); else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
