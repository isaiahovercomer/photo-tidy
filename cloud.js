'use strict';
/* History metadata and explicitly requested Drive backups. */
(() => {
  let user = null, config = {}, language = 'zh';
  const STR = {
    'zh-Hant': { proxy: '系統管理代理', revoke: '停權', restore: '復權', revokedTag: '已停權', revokeConfirm: '確定要停權「{name}」嗎？她將立即被登出且無法使用雲端功能。', restoreConfirm: '確定要復權「{name}」嗎？', actionFail: '操作失敗，請稍後再試',  close: '關閉', noRecords: '尚無紀錄', itemsN: '{n} 項', viewPaths: '查看路徑', restoreTo: '還原至此時間點之前', login: '登入', history: '整理紀錄', myHistory: '我的整理紀錄', driveBackup: '備份到我的 Google Drive', syncFail: '無法更新同步設定。', syncLabel: '雲端預覽同步', cloudPreview: '雲端預覽', logout: '登出', logoutFail: '登出失敗，請稍後再試。', loading: '載入中…', retention: '每人保留最近 50 次操作，最長 90 天', historySearch: '搜尋資料夾、操作或路徑', historyFail: '無法載入紀錄，請檢查網路後再試。', restoreConfirm: '將反向處理 {s} 次操作、{e} 筆搬移或複製。繼續？', folderMismatch: '選取的資料夾名稱與紀錄不符。', pickAgain: '無法開啟資料夾選擇視窗，請再按一次「還原」。', restored: '已還原 {r} 筆，略過 {s} 筆', recordFail: '；雲端紀錄儲存失敗', restoreFail: '無法取得資料夾寫入權限或完成還原', connecting: '連接中…', connectDrive: '連接 Google Drive', driveScope: '僅授權建立本工具專屬資料夾，無法讀取你 Drive 其他檔案', driveFail: '無法連接 Google Drive，請稍後再試。', pickFirst: '請先選擇資料夾並完成分析。', scopeAria: '備份範圍', scopeAll: '目前資料夾所有保留項目', scopeView: '目前檢視清單', scopeClassified: '已分類項目', cancelBackup: '取消備份', startBackup: '開始備份', emptyScope: '此範圍沒有可備份的項目。', uncategorized: '未分類', backupDone: '備份完成', backupCancelled: '已取消備份', backupFail: '備份失敗，請重新連接或再試一次', agree: '我已詳閱並同意以上 20 點使用條款與隱私權聲明', google: '使用 Google 帳號登入', line: '使用 LINE 帳號登入', linkGoogle: '綁定 Google', linkLine: '綁定 LINE', linkedBoth: 'Google + LINE 已綁定', linkOk: '帳號已綁定完成', consent: '同意並繼續', consentFail: '無法儲存同意紀錄，請稍後再試。', preview: '預覽', accounts: '帳號', rootDir: '根目錄', suggestions: '資料夾結構建議', truncated: '結果過多，僅顯示部分項目。', browseFail: '無法載入雲端預覽。', syncing: '雲端預覽備份同步中 {i}/{n}', syncFailN: '雲端預覽同步失敗 {n} 項', syncDone: '雲端預覽同步完成', adminHistory: '帳號與操作紀錄', adminBackup: '雲端備份瀏覽', times: '{n} 次', userHistoryFail: '無法載入使用者紀錄。', adminFail: '無法載入系統管理代理。', loginOk: '登入成功', loginFail: '登入失敗，請稍後再試。', termsTitle: '使用條款與隱私權聲明（v1.0）' },
    'zh-Hans': { proxy: '系统管理代理', revoke: '停权', restore: '复权', revokedTag: '已停权', revokeConfirm: '确定要停权“{name}”吗？她将立即被登出且无法使用云端功能。', restoreConfirm: '确定要复权“{name}”吗？', actionFail: '操作失败，请稍后再试',  close: '关闭', noRecords: '暂无记录', itemsN: '{n} 项', viewPaths: '查看路径', restoreTo: '还原至此时间点之前', login: '登录', history: '整理记录', myHistory: '我的整理记录', driveBackup: '备份到我的 Google Drive', syncFail: '无法更新同步设置。', syncLabel: '云端预览同步', cloudPreview: '云端预览', logout: '退出登录', logoutFail: '退出登录失败，请稍后再试。', loading: '载入中…', retention: '每人保留最近 50 次操作，最长 90 天', historySearch: '搜索文件夹、操作或路径', historyFail: '无法载入记录，请检查网络后再试。', restoreConfirm: '将反向处理 {s} 次操作、{e} 笔移动或复制。继续？', folderMismatch: '所选文件夹名称与记录不符。', pickAgain: '无法打开文件夹选择窗口，请再按一次「还原」。', restored: '已还原 {r} 笔，略过 {s} 笔', recordFail: '；云端记录保存失败', restoreFail: '无法取得文件夹写入权限或完成还原', connecting: '连接中…', connectDrive: '连接 Google Drive', driveScope: '仅授权创建本工具专属文件夹，无法读取你 Drive 中的其他文件', driveFail: '无法连接 Google Drive，请稍后再试。', pickFirst: '请先选择文件夹并完成分析。', scopeAria: '备份范围', scopeAll: '当前文件夹所有保留项目', scopeView: '当前视图列表', scopeClassified: '已分类项目', cancelBackup: '取消备份', startBackup: '开始备份', emptyScope: '此范围没有可备份的项目。', uncategorized: '未分类', backupDone: '备份完成', backupCancelled: '已取消备份', backupFail: '备份失败，请重新连接或再试一次', agree: '我已详阅并同意以上 20 点使用条款与隐私声明', google: '使用 Google 账号登录', line: '使用 LINE 账号登录', linkGoogle: '绑定 Google', linkLine: '绑定 LINE', linkedBoth: 'Google + LINE 已绑定', linkOk: '账号已绑定完成', consent: '同意并继续', consentFail: '无法保存同意记录，请稍后再试。', preview: '预览', accounts: '账号', rootDir: '根目录', suggestions: '文件夹结构建议', truncated: '结果过多，仅显示部分项目。', browseFail: '无法载入云端预览。', syncing: '云端预览备份同步中 {i}/{n}', syncFailN: '云端预览同步失败 {n} 项', syncDone: '云端预览同步完成', adminHistory: '账号与操作记录', adminBackup: '云端备份浏览', times: '{n} 次', userHistoryFail: '无法载入用户记录。', adminFail: '无法载入系统管理代理。', loginOk: '登录成功', loginFail: '登录失败，请稍后再试。', termsTitle: '使用条款与隐私声明（v1.0）' },
    en: { proxy: 'System Admin Proxy', revoke: 'Revoke', restore: 'Restore', revokedTag: 'Revoked', revokeConfirm: 'Revoke "{name}"? Access is cut off immediately.', restoreConfirm: 'Restore "{name}"?', actionFail: 'Action failed, please try again later',  close: 'Close', noRecords: 'No records yet', itemsN: '{n} items', viewPaths: 'Show paths', restoreTo: 'Restore to before this point', login: 'Sign in', history: 'History', myHistory: 'My history', driveBackup: 'Back up to my Google Drive', syncFail: 'Could not update the sync setting.', syncLabel: 'Sync cloud previews', cloudPreview: 'Cloud previews', logout: 'Sign out', logoutFail: 'Sign-out failed. Please try again later.', loading: 'Loading…', retention: 'The latest 50 operations per person are kept, for up to 90 days', historySearch: 'Search folders, actions or paths', historyFail: 'Could not load history. Check your connection and try again.', restoreConfirm: 'This reverses {s} operations ({e} moves or copies). Continue?', folderMismatch: 'The chosen folder name does not match the record.', pickAgain: 'The folder picker could not open. Press Restore again.', restored: 'Restored {r}, skipped {s}', recordFail: '; the cloud record could not be saved', restoreFail: 'Could not get write access to the folder or finish restoring', connecting: 'Connecting…', connectDrive: 'Connect Google Drive', driveScope: 'Access is limited to folders this tool creates; other files in your Drive cannot be read', driveFail: 'Could not connect to Google Drive. Please try again later.', pickFirst: 'Choose a folder and finish scanning first.', scopeAria: 'Backup scope', scopeAll: 'All kept items in this folder', scopeView: 'Items in the current view', scopeClassified: 'Categorized items', cancelBackup: 'Cancel backup', startBackup: 'Start backup', emptyScope: 'Nothing to back up in this scope.', uncategorized: 'Uncategorized', backupDone: 'Backup complete', backupCancelled: 'Backup cancelled', backupFail: 'Backup failed. Reconnect or try again', agree: 'I have read and agree to all 20 points of the Terms of Use and Privacy Statement', google: 'Sign in with Google', line: 'Log in with LINE', linkGoogle: 'Link Google', linkLine: 'Link LINE', linkedBoth: 'Google + LINE linked', linkOk: 'Account linked', consent: 'Agree and continue', consentFail: 'Could not save your consent. Please try again later.', preview: 'Preview', accounts: 'Accounts', rootDir: 'Root', suggestions: 'Folder structure suggestions', truncated: 'Too many results; showing some of them.', browseFail: 'Could not load cloud previews.', syncing: 'Syncing cloud previews {i}/{n}', syncFailN: 'Cloud preview sync failed for {n} items', syncDone: 'Cloud previews synced', adminHistory: 'Accounts and activity', adminBackup: 'Browse cloud backups', times: '{n} ops', userHistoryFail: "Could not load this user's history.", adminFail: 'Could not load System Admin Proxy.', loginOk: 'Signed in', loginFail: 'Sign-in failed. Please try again later.', termsTitle: 'Terms of Use and Privacy Statement (v1.0)' }
  };
  /* The Traditional Chinese terms live in index.html; these are the other two languages, point for point. */
  const TERMS = {
    'zh-Hans': ['服务性质与适用对象：本网站为相簿整理与检索辅助工具，仅供授权用户或内部成员个人与团队相簿管理之用。', '本机优先处理：未登录状态下，照片与视频的相似比对、人脸分群、智能分类、以图搜相簿与修图皆于你的设备浏览器本机运算，原文件不会离开设备。', '账号登录与基本资料：使用 Google 或 LINE 登录时，本系统仅取得并保存你的登录识别码、显示名称、头像网址及 Email（若有提供），用于识别身份与绑定整理记录。', '操作记录云端保存：登录后，你执行的文件移动、归类、还原等路径与时间点记录会同步保存于后端数据库（Cloudflare D1），以便跨次查询时间轴与回溯文件分布。', '记录保存上限与自动清理：系统默认为每位用户保留最近 50 次操作记录（或 90 天内），超出上限之旧记录将自动清理，请勿将本记录视为永久文件清册。', '云端预览备份同步：登录并启用同步时，系统会将整理后的图像预览副本保存于云端备份空间，供资料检索与回溯使用，用户可随时于设置中关闭。', '个人 Google Drive 备份：选择备份至 Google Drive 时，照片由你的设备直接上传至「你自己的 Google Drive」指定文件夹（最小权限 drive.file），本网站服务器不经手亦不留存原文件。', '系统管理与维护权限：系统管理代理得于维护系统运作与协助整理需要时，查看账号清单、操作记录与云端同步预览内容，未经授权不会对外公开或转售。', '人脸特征与基准照责任：人脸识别（InsightFace）与「记住的人物」特征向量仅存于你的设备本机（IndexedDB）；导入他人基准照或进行人脸分类时，用户应确保已取得当事人合理授权或属合法私人整理范围。', '非破坏性移动与 _待删除 文件夹：系统整理时仅将文件移至 _待删除、人物、分类等文件夹，不会自动永久删除你的原始文件；实际删除仍由用户自行确认执行。', '修图与 AI 处理保留原文件：使用构图拉正、调色、超分辨率、抠图或路人消除等功能时，均另存新文件而不覆盖原图；AI 判读与生成结果仅供参考，不保证百分之百准确。', '复原功能限制：时间轴还原依赖文件夹内文件尚未被外部程序改名、删除或移位；若文件已在系统外变动，部分项目可能无法自动复原。', '重要文件自行备份义务：执行大量文件移动前，建议先自行备份重要照片与视频；因设备断电、磁盘异常、浏览器权限中断或人为误删所致之文件遗失，本网站不负赔偿责任。', '合法内容与著作权声明：用户保证所整理与同步之图像均具合法使用权利，不得利用本服务存储、散布违法、侵权、侵害他人隐私或不当内容。', '禁止滥用与未授权访问：禁止对本服务进行恶意爬虫、逆向攻击、冒用他人账号或绕过权限管控；违反者系统管理代理得暂停或终止其账号使用权。', '本机存储与 Cookie 使用：本网站使用 Cookie 维持登录会话，并使用浏览器 localStorage 与 IndexedDB 存储设置、离线模型与分析缓存，用户可随时于界面一键清除。', '第三方登录与服务依赖：Google 登录、LINE 登录、Google Drive 与 Cloudflare 基础设施受各第三方服务条款与可用性限制，若第三方服务异常，本地离线整理功能仍可独立运作。', '资料查询与删除权利：用户可随时停止使用、退出登录，或向系统管理代理申请删除其后端账号记录与对应之云端预览备份；本机缓存则可于网站设置自行清除。', '服务变更与免责：本网站按「现况」提供，系统管理代理得视需要调整、暂停或更新功能与保存期限，并于重要变更时更新本声明版本。', '条款生效与准据法：勾选同意并登录即表示你已详阅并接受上述全部条款；本声明依中华民国（台湾）法律解释与适用，如有疑问请洽系统管理代理。'],
    en: ['Nature of the service and who may use it: this site is a helper for organizing and searching photo albums, intended only for authorized users or internal members managing personal and team albums.', 'Local-first processing: when you are signed out, similarity matching, face grouping, smart categories, image search and photo editing all run in your device\'s browser; original files never leave your device.', 'Sign-in and basic data: when you sign in with Google or LINE, we obtain and keep only your sign-in identifier, display name, avatar URL and email (if provided), to identify you and link your organizing history.', 'Activity records in the cloud: once signed in, the paths and times of the moves, categorizations and restores you perform are saved to the backend database (Cloudflare D1), so you can review your timeline and trace where files went.', 'Retention limit and automatic cleanup: by default the latest 50 operations per user (or those within 90 days) are kept; older records are removed automatically, so do not treat these records as a permanent file inventory.', 'Cloud preview backup sync: when you are signed in with sync turned on, preview copies of organized images are kept in cloud backup storage for searching and tracing; you can turn this off in settings at any time.', 'Personal Google Drive backup: when you back up to Google Drive, photos upload directly from your device to a folder in your own Google Drive (minimum drive.file permission); this site\'s servers neither handle nor keep the originals.', 'System administration and maintenance: the System Admin Proxy may, when needed to keep the system running or to help with organizing, view the account list, activity records and synced cloud previews; these are never disclosed or resold without authorization.', 'Face features and reference photos: face recognition (InsightFace) and the feature vectors of "remembered people" are stored only on your device (IndexedDB); when you import reference photos of others or classify faces, you must have the person\'s reasonable consent or stay within lawful private organizing.', 'Non-destructive moves and the to-delete folder: organizing only moves files into folders such as _to_delete, People and Categories; your original files are never permanently deleted automatically, and actual deletion is always confirmed and carried out by you.', 'Editing and AI keep the original: straightening, color adjustment, upscaling, cutouts and passer-by removal always save a new file and never overwrite the original; AI interpretations and outputs are for reference only and are not guaranteed to be accurate.', 'Limits of undo: restoring from the timeline relies on files in the folder not having been renamed, deleted or moved by other programs; if files changed outside the system, some items may not be restorable automatically.', 'Your duty to back up important files: before moving many files, back up important photos and videos yourself; this site is not liable for loss caused by power failure, disk faults, interrupted browser permissions or accidental deletion.', 'Lawful content and copyright: you warrant that you have the right to use the images you organize and sync, and you must not use this service to store or distribute unlawful, infringing, privacy-violating or inappropriate content.', 'No abuse or unauthorized access: malicious crawling, reverse-engineering attacks, impersonating other accounts or bypassing access controls are prohibited; the System Admin Proxy may suspend or terminate the accounts of violators.', 'Local storage and cookies: this site uses a cookie to keep you signed in, and browser localStorage and IndexedDB to store settings, offline models and analysis caches, which you can clear from the interface at any time.', 'Third-party sign-in and services: Google sign-in, LINE sign-in, Google Drive and Cloudflare infrastructure are subject to their own terms and availability; if they fail, local offline organizing still works on its own.', 'Access and deletion rights: you may stop using the service or sign out at any time, or ask the System Admin Proxy to delete your backend account records and related cloud preview backups; local caches can be cleared in the site settings yourself.', 'Changes and disclaimer: this site is provided "as is"; the System Admin Proxy may adjust, suspend or update features and retention periods as needed, and will update the version of this statement for significant changes.', 'Effect and governing law: ticking the box and signing in means you have read and accepted all of the terms above; this statement is governed by the laws of the Republic of China (Taiwan). For questions, contact the System Admin Proxy.']
  };
  const langKey = () => language === 'en' ? 'en' : language === 'zh-Hans' || language === 'zh-CN' ? 'zh-Hans' : 'zh-Hant';
  const tr = (key, vars) => { let s = STR[langKey()][key] || STR['zh-Hant'][key] || key; if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]); return s; };
  const proxyLabel = () => tr('proxy');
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
  const dialogs = [];
  function dialog(id, titleKey) {
    const d = node('dialog'); d.id = id; d.setAttribute('aria-labelledby', id + 'Title');
    const h = node('h3', tr(titleKey)); h.id = id + 'Title';
    const content = node('div'), closeBtn = button(tr('close'), () => d.close());
    content.className = 'dialog-content'; closeBtn.className += ' btn-util'; const footer = node('div'); footer.className = 'dialog-footer'; footer.append(closeBtn); d.append(h, content, footer);
    document.body.append(d); const entry = { d, content, h, titleKey, closeBtn }; dialogs.push(entry); return entry;
  }
  function relabelDialogs() { for (const x of dialogs) { x.h.textContent = x.titleKey === 'proxy' ? proxyLabel() : tr(x.titleKey); x.closeBtn.textContent = tr('close'); } }
  function listSessions(container, sessions, allSessions) {
    container.replaceChildren();
    if (!sessions.length) container.append(node('p', tr('noRecords')));
    for (const s of sessions) {
      const row = node('section'); row.className = 'cloud-session';
      const heading = node('p', new Date(s.createdAt).toLocaleString() + ' · ' + s.folderName + ' · ' + s.opType + ' · ' + tr('itemsN', { n: s.itemCount }) + ' · ' + s.totalBytes + ' bytes');
      const details = node('details'); details.append(node('summary', tr('viewPaths')));
      for (const e of s.entries || []) details.append(node('p', e.fromPath + ' → ' + e.toPath));
      row.append(heading, details); if (allSessions) row.append(button(tr('restoreTo'), () => restoreHistory(s, allSessions))); container.append(row);
    }
  }
  // 收藏夾 sits in the cloud-backup tray when signed in; the same element moves, so its click handler stays
  const collectionsBtn = document.getElementById('collectionsBtn');
  function renderAccount() {
    const bar = document.getElementById('cloudAccount'); bar.replaceChildren();
    if (collectionsBtn && bar.parentNode && !user) bar.parentNode.append(collectionsBtn);
    const done = document.getElementById('driveDone');
    window.AlbumHub?.setUser(user ? user.displayName : '');
    if (!user) { done.hidden = true; const login = button(tr('login'), () => showTerms('login')); login.className += ' btn-cloud btn-m'; login.dataset.action = 'login'; bar.append(login); return; }
    const personal = node('div'), backup = node('div'); personal.className = 'account-group'; backup.className = 'backup-group';
    if (user.avatarUrl) {
      try { const url = new URL(user.avatarUrl); if (url.protocol === 'https:') { const avatar = node('img'); avatar.src = url.href; avatar.alt = ''; avatar.width = 32; avatar.height = 32; avatar.referrerPolicy = 'no-referrer'; personal.append(avatar); } } catch (_) { /* Ignore invalid provider URL. */ }
    }
    const idWrap = node('span'); idWrap.className = 'account-id';
    while (personal.firstChild) idWrap.append(personal.firstChild);
    const name = node('span', user.displayName || ''); name.className = 'account-name'; idWrap.append(name);
    const actions = node('div'); actions.className = 'account-actions';
    const history = button(tr('history'), showHistory); history.className += ' btn-cloud btn-s'; actions.append(history);
    const providers = Array.isArray(user.providers) && user.providers.length ? user.providers : (user.provider ? [user.provider] : []);
    if (config.line && !providers.includes('line')) {
      const linkLine = button(tr('linkLine'), () => { location.href = '/api/auth/line/start?link=1'; });
      linkLine.className += ' btn-cloud btn-s btn-link-line'; linkLine.dataset.action = 'link-line';
      actions.append(linkLine);
    }
    if (config.google && !providers.includes('google')) {
      const linkGoogle = button(tr('linkGoogle'), () => { location.href = '/api/auth/google/start?link=1'; });
      linkGoogle.className += ' btn-cloud btn-s btn-link-google'; linkGoogle.dataset.action = 'link-google';
      actions.append(linkGoogle);
    }
    if (providers.includes('google') && providers.includes('line')) {
      const linkedBadge = node('span', tr('linkedBoth'));
      linkedBadge.className = 'provider-badge linked-both';
      actions.append(linkedBadge);
    }
    if (user.isOwner === true) { const proxy = button(proxyLabel(), showAdmin); proxy.className += ' btn-admin btn-s'; actions.append(proxy); }
    const logout = button(tr('logout'), async () => { try { await api('/api/auth/logout', { method: 'POST' }); user = null; renderAccount(); } catch (_) { alert(tr('logoutFail')); } }); logout.className += ' btn-danger btn-s btn-logout';
    personal.append(idWrap, actions, logout);
    const drive = button(tr('driveBackup'), showDrive); drive.className += ' btn-cloud btn-m btn-drive'; backup.append(drive);
    done.hidden = false; done.onclick = showDrive;
    const syncLabel=node('label'), sync=node('input'); syncLabel.className='sync-toggle'; sync.type='checkbox'; sync.setAttribute('role','switch'); sync.checked=user.r2SyncEnabled===true; sync.onchange=async()=>{sync.disabled=true;try{await postJson('/api/auth/preferences','PATCH',{r2SyncEnabled:sync.checked});user.r2SyncEnabled=sync.checked;}catch(_){sync.checked=!sync.checked;alert(tr('syncFail'));}finally{sync.disabled=false;}}; syncLabel.append(sync,document.createTextNode(tr('syncLabel')));
    const cloud = button(tr('cloudPreview'),showBackup); cloud.className += ' btn-cloud btn-m'; cloud.dataset.action = 'cloud-preview'; backup.append(cloud,syncLabel); if (collectionsBtn) backup.append(collectionsBtn);
    bar.append(personal,backup);
  }
  async function showHistory() {
    historyDlg.d.showModal(); historyDlg.content.replaceChildren(node('p', tr('loading')));
    try {
      const data = await api('/api/history');
      const note = node('p', tr('retention'));
      const search = node('input'); search.type = 'search'; search.placeholder = tr('historySearch'); search.setAttribute('aria-label', search.placeholder);
      const results = node('div');
      const update = () => { const q = search.value.trim().toLocaleLowerCase(); listSessions(results, (data.sessions || []).filter(s => [s.folderName, s.opType, ...(s.entries || []).flatMap(e => [e.fromPath, e.toPath])].some(v => String(v || '').toLocaleLowerCase().includes(q))), data.sessions || []); };
      search.oninput = update; historyDlg.content.replaceChildren(note, search, results); update();
    } catch (_) { historyDlg.content.replaceChildren(node('p', tr('historyFail'))); }
  }
  async function restoreHistory(selected, sessions) {
    const index = sessions.findIndex(s => s.id === selected.id);
    const chosen = sessions.slice(0, index + 1).filter(s => s.folderName === selected.folderName);
    const entries = chosen.flatMap(s => (s.entries || []).slice().reverse());
    // Look the folder up before confirm(): the dialog can use up the click that a folder picker needs.
    let root = null;
    try { root = await window.AlbumCloudContext.getRoot(); } catch (_) { root = null; }
    if (!confirm(tr('restoreConfirm', { s: chosen.length, e: entries.length }))) return;
    try {
      if (!root) {
        try { root = await window.showDirectoryPicker({ mode: 'readwrite' }); }
        catch (e) { if (e?.name === 'AbortError') return; if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') { window.AlbumCloudContext.toast(tr('pickAgain')); return; } throw e; }
      }
      if (root.name !== selected.folderName) { alert(tr('folderMismatch')); return; }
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
      window.AlbumCloudContext.toast(tr('restored', { r: restored.length, s: skipped }) + (recorded ? '' : tr('recordFail')));
    } catch (_) { window.AlbumCloudContext.toast(tr('restoreFail')); }
  }
  async function driveToken() {
    const response = await fetch('/api/drive/token', { credentials: 'same-origin' });
    if (response.status === 401) return null;
    if (!response.ok) throw new Error('token');
    return (await response.json()).accessToken;
  }
  async function showDrive() {
    driveDlg.d.showModal(); driveDlg.content.replaceChildren(node('p', tr('connecting')));
    let token;
    try {
      token = await driveToken();
      if (!token) {
        const a = node('a', tr('connectDrive')); a.href = '/api/auth/google/start?drive=1';
        driveDlg.content.replaceChildren(a, node('p', tr('driveScope'))); return;
      }
    } catch (_) { driveDlg.content.replaceChildren(node('p', tr('driveFail'))); return; }
    const root = await window.AlbumCloudContext.getRoot();
    if (!root) { driveDlg.content.replaceChildren(node('p', tr('pickFirst'))); return; }
    const select = node('select'); select.setAttribute('aria-label', tr('scopeAria'));
    for (const [value, key] of [['all','scopeAll'], ['view','scopeView'], ['classified','scopeClassified']]) { const option = node('option', tr(key)); option.value = value; select.append(option); }
    const date = new Date(), day = date.getFullYear() + '-' + String(date.getMonth()+1).padStart(2,'0') + '-' + String(date.getDate()).padStart(2,'0');
    const destination = node('p', 'Album Keeper Backup/' + day + '_' + root.name + '/<category>/');
    const progress = node('progress'); progress.max = 1; progress.value = 0; progress.setAttribute('aria-label', tr('driveBackup')); const status = node('p'); status.setAttribute('role', 'status'); let controller;
    const cancel = button(tr('cancelBackup'), () => controller?.abort()); cancel.disabled = true; driveDlg.d.onclose = () => controller?.abort();
    const start = button(tr('startBackup'), async () => {
      const items = window.AlbumCloudContext.getItems(select.value); if (!items.length) { status.textContent = tr('emptyScope'); return; }
      // photos restored from the cache have no file yet: link the folder again first
      if (window.AlbumCloudContext.ensureLive && !await window.AlbumCloudContext.ensureLive(items)) return;
      controller = new AbortController(); const signal = controller.signal; start.disabled = true; select.disabled = true; cancel.disabled = false;
      // An expired token gets one fresh token and one retry.
      const driveFetch = async (url, options = {}, retried = false) => {
        const res = await fetch(url, { ...options, headers: { ...(options.headers || {}), Authorization: 'Bearer ' + token }, signal });
        if (res.status === 401 && !retried) { const next = await driveToken(); if (next) { token = next; return driveFetch(url, options, true); } }
        return res;
      };
      const quoteQ = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
      const findFolder = async (name, parent) => {
        const q = 'name = ' + quoteQ(name) + " and mimeType = 'application/vnd.google-apps.folder' and trashed = false and " + quoteQ(parent || 'root') + ' in parents';
        const res = await driveFetch('https://www.googleapis.com/drive/v3/files?' + new URLSearchParams({ q, fields: 'files(id)', spaces: 'drive', pageSize: '1' }));
        if (!res.ok) throw new Error('folder query'); return (await res.json()).files?.[0]?.id || null;
      };
      const createFolder = async (name, parent) => { const res = await driveFetch('https://www.googleapis.com/drive/v3/files', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({name, mimeType:'application/vnd.google-apps.folder', ...(parent ? {parents:[parent]} : {})}) }); if (!res.ok) throw new Error('folder'); return (await res.json()).id; };
      const folder = async (name, parent) => await findFolder(name, parent) || await createFolder(name, parent);
      let completed = 0;
      try {
        const base = await folder('Album Keeper Backup'), dated = await folder(day + '_' + root.name, base), categories = new Map();
        for (const it of items) {
          const category = it.categories?.[0] || tr('uncategorized'); if (!categories.has(category)) categories.set(category, await folder(category, dated));
          status.textContent = it.name + ' · ' + completed + ' / ' + items.length;
          const file = it.handle ? await it.handle.getFile() : it.file;
          const init = await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', { method:'POST', headers: { 'Content-Type': 'application/json', 'X-Upload-Content-Type': file.type || 'application/octet-stream', 'X-Upload-Content-Length': String(file.size) }, body:JSON.stringify({name:it.name, parents:[categories.get(category)]}) });
          if (!init.ok) throw new Error('upload start'); const location = init.headers.get('Location');
          if (!location || new URL(location).protocol !== 'https:' || new URL(location).hostname !== 'www.googleapis.com') throw new Error('upload URL');
          const upload = await fetch(location, { method:'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body:file, signal }); if (!upload.ok) throw new Error('upload');
          completed++; progress.value = completed / items.length; status.textContent = it.name + ' · ' + completed + ' / ' + items.length;
        }
        status.textContent = tr('backupDone') + ' ' + completed + ' / ' + items.length;
      } catch (e) { status.textContent = (e.name === 'AbortError' ? tr('backupCancelled') : tr('backupFail')) + ' · ' + completed + ' / ' + items.length; }
      finally { start.disabled = false; select.disabled = false; cancel.disabled = true; controller = null; }
    });
    driveDlg.content.replaceChildren(select, destination, start, cancel, progress, status);
  }
  const terms = document.getElementById('termsDialog'), termsActions = document.getElementById('termsActions');
  const termsHeading = terms.querySelector('h3'), termsItems = [...terms.querySelectorAll('ol > li')], termsHant = termsItems.map(li => li.textContent);
  termsHeading.id = 'termsDialogTitle'; terms.setAttribute('aria-labelledby', termsHeading.id);
  function renderTermsText() {
    const list = TERMS[langKey()] || termsHant;
    termsHeading.textContent = tr('termsTitle');
    termsItems.forEach((li, i) => { li.textContent = list[i] || termsHant[i]; });
    terms.lang = langKey();
  }
  let termsMode = 'read';
  document.getElementById('termsClose').onclick = () => terms.close();
  document.getElementById('termsLink').onclick = () => showTerms('read');
  const postJson = (url, method, body) => api(url, {method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
  async function acceptTerms() { await postJson('/api/auth/consent','POST',{version:'v1.0'}); user.termsVersion='v1.0'; sessionStorage.removeItem('ak_pending_terms_version'); renderAccount(); }
  function showTerms(mode) {
    termsMode = mode; renderTermsText(); termsActions.replaceChildren();
    if (mode === 'login') {
      const label=node('label'), check=node('input'); check.type='checkbox'; check.id='termsAgree'; label.className='terms-agree'; label.append(check,document.createTextNode(tr('agree'))); termsActions.append(label);
      const oauth=node('div'); oauth.className='oauth-row';
      for (const provider of ['google','line']) {
        const b=node('button'); b.type='button'; b.className='oauth-btn oauth-'+provider;
        const icon=node('span'); icon.className='oauth-icon'; icon.setAttribute('aria-hidden','true');
        icon.append(provider==='google'?googleIcon():lineIcon());
        b.append(icon, node('span', tr(provider)));
        b.onclick=()=>{ sessionStorage.setItem('ak_pending_terms_version','v1.0'); location.href='/api/auth/'+provider+'/start'; };
        b.disabled=true; check.addEventListener('change',()=>{b.disabled=!check.checked || !config[provider];}); oauth.append(b);
      }
      termsActions.append(oauth);
    } else if (mode === 'consent') {
      const b=button(tr('consent'),async()=>{b.disabled=true;try{await acceptTerms();terms.close();}catch(_){alert(tr('consentFail'));}finally{b.disabled=false;}}); termsActions.append(b);
    }
    if (!terms.open) terms.showModal();
  }
  const backupDlg=dialog('backupDlg','cloudPreview'), previewDlg=dialog('backupPreviewDlg','preview');
  function preview(key, isAdmin) { const img=node('img'); img.style.maxWidth='100%'; img.src=(isAdmin?'/api/admin/r2-file?key=':'/api/backup/file?key=')+encodeURIComponent(key); img.alt=tr('cloudPreview'); previewDlg.content.replaceChildren(img); previewDlg.d.showModal(); }
  async function browseBackup(container, isAdmin, userId='', prefix='') {
    container.replaceChildren(node('p',tr('loading')));
    try {
      const query=new URLSearchParams(); if(userId)query.set('userId',userId); if(prefix)query.set('prefix',prefix);
      const data=await api((isAdmin?'/api/admin/r2-browse':'/api/backup/list')+'?'+query);
      container.replaceChildren();
      if(isAdmin && !userId) { for(const u of data.users || []) container.append(button((u.displayName || u.id)+' · '+tr('itemsN',{n:u.itemCount}),()=>browseBackup(container,true,u.id))); return; }
      const crumb=node('div'); if(isAdmin)crumb.append(button(tr('accounts'),()=>browseBackup(container,true))); crumb.append(button(tr('rootDir'),()=>browseBackup(container,isAdmin,userId,'')));
      let path=''; for(const part of prefix.split('/').filter(Boolean)){path+=part+'/'; const target=path; crumb.append(document.createTextNode(' / '),button(part,()=>browseBackup(container,isAdmin,userId,target)));} container.append(crumb);
      for(const folder of data.folders || []) { const name=typeof folder==='string'?folder:folder.name, target=typeof folder==='string'?prefix+folder+'/':folder.prefix; container.append(button(name+(typeof folder==='object'?' · '+tr('itemsN',{n:folder.count}):''),()=>browseBackup(container,isAdmin,userId,target))); }
      if(data.suggestions?.length) { const box=node('section'); box.append(node('h4',tr('suggestions'))); for(const suggestion of data.suggestions) box.append(node('p',typeof suggestion==='string'?suggestion:JSON.stringify(suggestion))); container.append(box); }
      const grid=node('div');grid.className='cloud-grid'; for(const item of data.items || []) {const b=button('',()=>preview(item.key,isAdmin));const img=node('img');img.loading='lazy';img.alt=item.name;img.src=(isAdmin?'/api/admin/r2-file?key=':'/api/backup/file?key=')+encodeURIComponent(item.key);b.append(img,node('span',item.name));grid.append(b);}container.append(grid); if(data.truncated)container.append(node('p',tr('truncated')));
    } catch (_) {container.replaceChildren(node('p',tr('browseFail')));}
  }
  function showBackup(){backupDlg.d.showModal();browseBackup(backupDlg.content,false);}
  /* A media element that never fires load/error (seen with some iOS videos) must not block the sync queue. */
  const loaded = (el, events, ms = 15000) => new Promise((resolve, reject) => { const timer = setTimeout(() => reject(new Error('timeout')), ms); el[events[0]] = () => { clearTimeout(timer); resolve(); }; el.onerror = () => { clearTimeout(timer); reject(new Error('load')); }; });
  async function createPreviewBackupBlob(file) {
    const url=URL.createObjectURL(file); let source;
    try {
      if(file.type.startsWith('video/')) { source=document.createElement('video'); source.preload='metadata';source.muted=true;source.playsInline=true; const ready=loaded(source,['onloadeddata']); source.src=url; await ready; }
      else {source=new Image(); const ready=loaded(source,['onload']); source.src=url; await ready;}
      const w=source.videoWidth || source.naturalWidth, h=source.videoHeight || source.naturalHeight; if(!w || !h)throw new Error('dimensions'); const scale=Math.min(1,Math.sqrt(5000000/(w*h))); const c=document.createElement('canvas');c.width=Math.max(1,Math.floor(w*scale));c.height=Math.max(1,Math.floor(h*scale));c.getContext('2d').drawImage(source,0,0,c.width,c.height);
      const encode=type=>new Promise(resolve=>c.toBlob(resolve,type,.86)); let blob=await encode('image/webp');if(!blob || blob.type!=='image/webp' || blob.size>5.5*1024*1024)blob=await encode('image/jpeg');if(!blob)throw new Error('encode');return blob;
    } finally {if(source?.tagName==='VIDEO'){source.removeAttribute('src');source.load();} URL.revokeObjectURL(url);}
  }
  let syncQueue=Promise.resolve();
  function syncMovedPreviews(folderName, movedEntries) {
    if(!user || user.termsVersion!=='v1.0' || user.r2SyncEnabled!==true || !movedEntries.length)return;
    const uid=user.id; syncQueue=syncQueue.then(async()=>{let errors=0,i=0;const status=document.getElementById('r2SyncStatus'); for(const entry of movedEntries) {if(!user || user.id!==uid || user.termsVersion!=='v1.0' || user.r2SyncEnabled!==true)break; status.textContent=tr('syncing',{i:++i,n:movedEntries.length}); try {const file=entry.item.file || await entry.item.handle.getFile();const blob=await createPreviewBackupBlob(file);const data=new FormData();data.append('file',blob,'preview.'+(blob.type==='image/webp'?'webp':'jpg'));data.append('folderName',folderName);data.append('targetPath',entry.targetPath);await api('/api/backup/thumb',{method:'POST',body:data});}catch(_){errors++;}} status.textContent=errors?tr('syncFailN',{n:errors}):tr('syncDone');}).catch(()=>{});
  }
  window.AlbumKeeperCloud={syncMovedPreviews};

  async function showAdmin() {
    admin.h.textContent=proxyLabel(); admin.d.showModal(); const tabs=node('div'), area=node('div'); tabs.className='admin-tabs'; tabs.setAttribute('role','tablist');
    const historyTab=button(tr('adminHistory'),()=>selectTab(historyTab,()=>loadAdminHistory(area))), backupTab=button(tr('adminBackup'),()=>selectTab(backupTab,()=>browseBackup(area,true)));
    for (const tab of [historyTab,backupTab]) { tab.className += ' btn-admin'; tab.setAttribute('role','tab'); }
    function selectTab(selected,load) { for (const tab of [historyTab,backupTab]) tab.setAttribute('aria-selected',String(tab===selected)); load(); }
    tabs.append(historyTab,backupTab); admin.content.replaceChildren(tabs,area); selectTab(historyTab,()=>loadAdminHistory(area));
  }
  async function loadAdminHistory(area) {
    area.replaceChildren(node('p', tr('loading')));
    try {
      const data = await api('/api/admin/users'); const list = node('div'), timeline = node('div'); list.className = 'admin-list';
      for (const u of data.users || []) {
        const card = button('', async () => { try { const h = await api('/api/admin/user-history?userId=' + encodeURIComponent(u.id)); listSessions(timeline, h.sessions || []); } catch (_) { timeline.replaceChildren(node('p', tr('userHistoryFail'))); } });
        card.className = 'admin-user-card'; const top = node('div'); top.className = 'admin-user-top';
        const providers = Array.isArray(u.providers) && u.providers.length ? u.providers : (u.provider ? [u.provider] : []);
        const providerText = providers.map(p => p === 'google' ? 'Google' : p === 'line' ? 'LINE' : String(p || '')).join(' + ');
        const provider = node('span', providerText); provider.className = 'provider-badge' + (providers.length === 1 && String(providers[0]).toLowerCase() === 'line' ? ' line' : '');
        const name = node('strong', u.display_name || ''); const count = node('span', tr('times', { n: u.op_count })); count.className = 'operation-count'; top.append(provider,name,count);
        const identifier = node('span', u.email || u.provider_user_id || ''); identifier.className = 'admin-user-id'; const date = node('span', new Date(u.last_active_at).toLocaleString()); date.className = 'admin-user-date'; card.append(top,identifier,date);
        const revoked = Number(u.is_revoked) === 1;
        if (revoked) { const tag = node('span', tr('revokedTag')); tag.className = 'provider-badge revoked-tag'; tag.style.background = '#fbe9e7'; tag.style.color = '#8a2d1f'; top.append(tag); }
        list.append(card);
        if (String(u.email || '').toLowerCase() !== 'isaiah.overcomer@gmail.com') {
          const act = button(tr(revoked ? 'restore' : 'revoke'), async () => {
            const label = u.display_name || u.email || u.id;
            if (!confirm(tr(revoked ? 'restoreConfirm' : 'revokeConfirm', { name: label }))) return;
            try { await api('/api/admin/users/' + (revoked ? 'restore' : 'revoke'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: u.id }) }); await loadAdminHistory(area); } catch (_) { alert(tr('actionFail')); }
          });
          act.className = 'admin-user-action'; list.append(act);
        }
      }
      area.replaceChildren(list, timeline);
    } catch (_) { area.replaceChildren(node('p', tr('adminFail'))); }
  }
  const driveDlg = dialog('driveDlg', 'driveBackup');
  const historyDlg = dialog('historyDlg', 'myHistory'), admin = dialog('adminDlg', 'proxy');
  async function init() {
    const params = new URLSearchParams(location.hash.slice(1));
    if (params.has('auth_ok') || params.has('link_ok') || params.has('auth_error')) { const message = params.has('link_ok') ? tr('linkOk') : (params.has('auth_ok') ? tr('loginOk') : tr('loginFail')); history.replaceState(history.state, '', location.pathname + location.search); const toast = document.getElementById('toast'); if (toast) { toast.textContent = message; toast.hidden = false; setTimeout(() => { toast.hidden = true; }, 3500); } }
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
  window.AlbumCloud = { recordSession, setLanguage(lang) { language = lang; relabelDialogs(); renderTermsText(); if (terms.open) showTerms(termsMode); renderAccount(); } };
  renderAccount(); init();
})();
