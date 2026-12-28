'use strict';
/* 主恢復相簿收納師 Lord's Recovery Album Keeper — everything runs on the device; nothing is uploaded. */
const VERSION = '3.5.0';
const CACHE_V = 2;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- words ---------- */
const I18N = {
  zh: {
    appName: '主恢復相簿收納師', st1: '選取', st2: '分析', st3: '相似', st4: '人物', st5: '完成',
    pickTitle: '把重要的照片，好好收進相簿',
    pickLead: '清掉重複的照片和影片，再依人物分好資料夾。先從一個資料夾開始。',
    pickDir: '選擇資料夾', pickFiles: '選擇檔案',
    noteDirOk: '選資料夾才能搬移檔案（例如手機的 DCIM／Camera）。只有在你按下搬移時，才會要求寫入權限。',
    noteNoDir: '這個瀏覽器不能開啟資料夾，所以這裏只提供建議。要直接搬移照片，請在 Android 手機或電腦上改用 Chrome 開啟。', noteIos: 'iPhone 和 iPad 的瀏覽器不能開啟資料夾，所以這裏只提供建議，請照清單到「照片」App 整理。', noteBrave: '你正在用 Brave，它預設關閉資料夾存取。改用 Chrome 開啟這一頁，就能直接搬移照片；留在 Brave 仍可以看建議。',
    coverAlt: '一本打開的相簿，照片用相角貼好', tr1: '未登入純本機處理', tr1b: '未登入時照片僅於裝置運算；登入後可同步紀錄與雲端預覽備份，隨時可於設定關閉', tr2: '你確認了才動手', tr2b: '搬移前先列出清單。重複的只移到待刪除資料夾，不直接刪除。', tr3: '搬錯了可以復原', tr3b: '離開這一頁之前，這次的搬移都能一鍵放回原處。', howTitle: '整理的順序', themeLabel: '外觀', thLight: '淺色', thDark: '深色', thAuto: '跟隨系統', themeAria: '切換深色或淺色',
    noteBlocked: '這個頁面不允許存取資料夾，請改用「選擇檔案」。這裏可以看建議，但不能搬移檔案。',
    optLegend: '分析選項', optSub: '包含子資料夾', optVideos: '影片也一起整理',
    optFaces: '辨識人臉並分群（第一次會下載約 12 MB 的模型）',
    known: '已記住 {n} 位人物', manage: '管理',
    how1: '找出相似或重複的照片和影片，建議留下最清楚的一個。',
    how2: '把同一張臉的照片和影片歸在一起，你替每一群輸入一次名字。',
    how3: '確認後搬進以名字命名的資料夾；下次同一個人會自動帶入名字。',
    scanTitle: '正在分析', collecting: '正在尋找… 已找到 {n} 個', loadingModel: '正在載入人臉模型…',
    scanning: '第 {i}／{n} 個', grouping: '正在比對…', stop: '停止，先看目前的結果',
    scanNone: '沒有找到可以讀取的照片或影片。', modelFail: '人臉模型載入失敗，這次只比對相似內容。',
    simTitle: '相似的照片和影片', simNone: '沒有找到相似的項目。', simSummary: '找到 {g} 組相似項目，共 {n} 個。',
    sens: '比對標準', strict: '嚴格', std: '標準', loose: '寬鬆',
    grp: '第 {i} 組 · {n} 個', exact: '完全相同', keepAll: '這組全部保留', keepBadge: '建議保留', moveOut: '移走',
    more: '再顯示 {n} 組', simAct: '把勾選的 {n} 個移到「{f}」', simActNone: '沒有勾選要移走的項目',
    next: '下一步', copyList: '複製要移走的檔名（{n}）', copied: '已複製', copyManual: '請長按選取後複製：',
    unreadable: '有 {n} 個檔案無法讀取（多半是 HEIC、瀏覽器不支援的影片格式或損毀），已略過。',
    confirmSimTitle: '確認搬移',
    confirmSimBody: '會把 {n} 個檔案（{s}）移到「{f}」資料夾。檔案不會被刪除；你檢查過後，再自己刪掉那個資料夾。',
    allDropWarn: '注意：有 {n} 組一個都沒有保留。',
    ok: '確定搬移', cancel: '取消', gotIt: '知道了',
    needPerm: '沒有取得寫入權限，沒有搬移任何檔案。', moving: '正在搬移 {i}／{n}',
    peopleTitle: '人物分類', peopleNone: '沒有找到人臉。',
    peopleOff: '這次沒有做人臉辨識。回到第一步勾選「辨識人臉並分群」，再分析一次。',
    peopleSummary: '找到 {f} 張臉，其中 {c} 位出現在兩個以上的項目。',
    faceSens: '分群標準', multiRule: '一個項目有好幾位已命名的人時',
    mGroup: '放進「合照」資料夾', mCopy: '每個人的資料夾各放一份', mLargest: '只放進臉最大的那個人的資料夾',
    nameLabel: '名字', namePh: '輸入名字', inPhotos: '出現在 {n} 個項目', autoChip: '依上次記住的名字帶入',
    check: '檢查這些臉', hide: '收起', belongs: '是這個人',
    showSingles: '顯示只出現一次的臉（{n}）',
    pplAct: '依名字搬移 {n} 個項目', pplActNone: '先替至少一群臉輸入名字', pplRemember: '只記住名字，不搬移',
    pplCopy: '複製分類清單',
    confirmPplTitle: '確認搬移到人物資料夾',
    confirmPplBody: '會建立下列資料夾並搬移照片和影片；沒有名字的臉不會動。',
    planRow: '{f} ← {n} 個', planCopy: '另外複製 {n} 份到其他人的資料夾',
    remembered: '已記住 {n} 位人物，下次會自動帶入名字。',
    doneTitle: '完成', doneNothing: '這次沒有搬移任何檔案。',
    doneDel: '移到「{f}」：{n} 個', donePpl: '搬進人物資料夾：{n} 個', doneCopies: '另外複製：{n} 份',
    doneErr: '{n} 個檔案搬移失敗，留在原處。',
    undo: '復原這次的全部搬移', undoing: '正在復原 {i}／{n}', undone: '已復原 {n} 個檔案。', restart: '整理另一批',
    privacy: '未登入時在本機處理；登入後可選擇同步雲端預覽或備份至 Google Drive。', version: '版本 v{v}',
    knownTitle: '已記住的人物', knownEmpty: '還沒有記住任何人。', forget: '忘記', forgetAll: '全部忘記', close: '關閉',
    video: '影片', lbVideo: '影片在此只顯示一個畫面',
    langBtn: 'EN', langAria: 'Switch to English', stepsAria: '步驟'
  },
  'zh-Hans': {
    appName: '主恢复相册收纳师', st1: '选取', st2: '分析', st3: '相似', st4: '人物', st5: '完成',
    pickTitle: '把重要的照片，好好收进相簿',
    pickLead: '清掉重复的照片和视频，再依人物分好文件夹。先从一个文件夹开始。',
    pickDir: '选择文件夹', pickFiles: '选择文件',
    noteDirOk: '选文件夹才能搬移文件（例如手机的 DCIM／Camera）。只有在你按下搬移时，才会要求写入权限。',
    noteNoDir: '这个浏览器不能开启文件夹，所以这里只提供建议。要直接搬移照片，请在 Android 手机或电脑上改用 Chrome 开启。', noteIos: 'iPhone 和 iPad 的浏览器不能开启文件夹，所以这里只提供建议，请照清单到「照片」App 整理。', noteBrave: '你正在用 Brave，它默认关闭文件夹存取。改用 Chrome 开启这一页，就能直接搬移照片；留在 Brave 仍可以看建议。',
    coverAlt: '一本打开的相簿，照片用相角贴好', tr1: '未登录纯本机处理', tr1b: '未登录时照片仅于设备运算；登录后可同步记录与云端预览备份，随时可于设置关闭', tr2: '你确认了才动手', tr2b: '搬移前先列出清单。重复的只移到待删除文件夹，不直接删除。', tr3: '搬错了可以复原', tr3b: '离开这一页之前，这次的搬移都能一键放回原处。', howTitle: '整理的顺序', themeLabel: '外观', thLight: '浅色', thDark: '深色', thAuto: '跟随系统', themeAria: '切换深色或浅色',
    noteBlocked: '这个页面不允许存取文件夹，请改用「选择文件」。这里可以看建议，但不能搬移文件。',
    optLegend: '分析选项', optSub: '包含子文件夹', optVideos: '视频也一起整理',
    optFaces: '辨识人脸并分群（第一次会下载约 12 MB 的模型）',
    known: '已记住 {n} 位人物', manage: '管理',
    how1: '找出相似或重复的照片和视频，建议留下最清楚的一个。',
    how2: '把同一张脸的照片和视频归在一起，你替每一群输入一次名字。',
    how3: '确认后搬进以名字命名的文件夹；下次同一个人会自动带入名字。',
    scanTitle: '正在分析', collecting: '正在寻找… 已找到 {n} 个', loadingModel: '正在加载人脸模型…',
    scanning: '第 {i}／{n} 个', grouping: '正在比对…', stop: '停止，先看目前的结果',
    scanNone: '没有找到可以读取的照片或视频。', modelFail: '人脸模型加载失败，这次只比对相似内容。',
    simTitle: '相似的照片和视频', simNone: '没有找到相似的项目。', simSummary: '找到 {g} 组相似项目，共 {n} 个。',
    sens: '比对标准', strict: '严格', std: '标准', loose: '宽松',
    grp: '第 {i} 组 · {n} 个', exact: '完全相同', keepAll: '这组全部保留', keepBadge: '建议保留', moveOut: '移走',
    more: '再显示 {n} 组', simAct: '把勾选的 {n} 个移到「{f}」', simActNone: '没有勾选要移走的项目',
    next: '下一步', copyList: '复制要移走的文件名（{n}）', copied: '已复制', copyManual: '请长按选取后复制：',
    unreadable: '有 {n} 个文件无法读取（多半是 HEIC、浏览器不支持的视频格式或损毁），已略过。',
    confirmSimTitle: '确认搬移',
    confirmSimBody: '会把 {n} 个文件（{s}）移到「{f}」文件夹。文件不会被删除；你检查过后，再自己删掉那个文件夹。',
    allDropWarn: '注意：有 {n} 组一个都没有保留。',
    ok: '确定搬移', cancel: '取消', gotIt: '知道了',
    needPerm: '没有取得写入权限，没有搬移任何文件。', moving: '正在搬移 {i}／{n}',
    peopleTitle: '人物分类', peopleNone: '没有找到人脸。',
    peopleOff: '这次没有做人脸辨识。回到第一步勾选「辨识人脸并分群」，再分析一次。',
    peopleSummary: '找到 {f} 张脸，其中 {c} 位出现在两个以上的项目。',
    faceSens: '分群标准', multiRule: '一个项目有好几位已命名的人时',
    mGroup: '放进「合照」文件夹', mCopy: '每个人的文件夹各放一份', mLargest: '只放进脸最大的那个人的文件夹',
    nameLabel: '名字', namePh: '输入名字', inPhotos: '出现在 {n} 个项目', autoChip: '依上次记住的名字带入',
    check: '检查这些脸', hide: '收起', belongs: '是这个人',
    showSingles: '显示只出现一次的脸（{n}）',
    pplAct: '依名字搬移 {n} 个项目', pplActNone: '先替至少一群脸输入名字', pplRemember: '只记住名字，不搬移',
    pplCopy: '复制分类清单',
    confirmPplTitle: '确认搬移到人物文件夹',
    confirmPplBody: '会建立下列文件夹并搬移照片和视频；没有名字的脸不会动。',
    planRow: '{f} ← {n} 个', planCopy: '另外复制 {n} 份到其他人的文件夹',
    remembered: '已记住 {n} 位人物，下次会自动带入名字。',
    doneTitle: '完成', doneNothing: '这次没有搬移任何文件。',
    doneDel: '移到「{f}」：{n} 个', donePpl: '搬进人物文件夹：{n} 个', doneCopies: '另外复制：{n} 份',
    doneErr: '{n} 个文件搬移失败，留在原处。',
    undo: '复原这次的全部搬移', undoing: '正在复原 {i}／{n}', undone: '已复原 {n} 个文件。', restart: '整理另一批',
    privacy: '未登录时在本机处理；登录后可选择同步云端预览或备份至 Google Drive。', version: '版本 v{v}',
    knownTitle: '已记住的人物', knownEmpty: '还没有记住任何人。', forget: '忘记', forgetAll: '全部忘记', close: '关闭',
    video: '视频', lbVideo: '视频在此只显示一个画面',
    langBtn: 'EN', langAria: 'Switch to English', stepsAria: '步骤'
  },
  en: {
    appName: "Lord's Recovery Album Keeper", st1: 'Pick', st2: 'Scan', st3: 'Similar', st4: 'People', st5: 'Done',
    pickTitle: 'Give your best photos a proper home',
    pickLead: 'Clear out duplicate photos and videos, then file the rest by person. Start with one folder.',
    pickDir: 'Choose a folder', pickFiles: 'Choose files',
    noteDirOk: 'Choose a folder if you want files moved (on a phone, DCIM/Camera for example). Write access is requested only when you press a move button.',
    noteNoDir: 'This browser cannot open folders, so you get suggestions only. To have photos moved for you, open this page in Chrome on Android or a computer.', noteIos: 'Browsers on iPhone and iPad cannot open folders, so you get suggestions only. Use the list to tidy up in the Photos app.', noteBrave: 'You are using Brave, which turns folder access off by default. Open this page in Chrome to have photos moved for you, or stay here for suggestions only.',
    coverAlt: 'An open photo album with pictures held by photo corners', tr1: 'Local processing when signed out', tr1b: 'Photos are processed on your device when signed out. When signed in, records and cloud previews can sync and can be disabled in settings.', tr2: 'Nothing moves until you confirm', tr2b: 'You see the list first. Duplicates go to a to-delete folder and are never erased.', tr3: 'Mistakes can be undone', tr3b: 'Until you leave this page, one tap puts everything back.', howTitle: 'How it goes', themeLabel: 'Appearance', thLight: 'Light', thDark: 'Dark', thAuto: 'System', themeAria: 'Switch between dark and light',
    noteBlocked: 'This page is not allowed to open folders. Use "Choose files" instead: you can review the suggestions, but files cannot be moved here.',
    optLegend: 'Scan options', optSub: 'Include subfolders', optVideos: 'Include videos',
    optFaces: 'Detect and group faces (downloads a 12 MB model the first time)',
    known: '{n} people remembered', manage: 'Manage',
    how1: 'Finds similar and duplicate photos and videos and suggests the clearest one to keep.',
    how2: 'Groups photos and videos of the same face; you name each group once.',
    how3: 'After you confirm, items move into folders named after each person. Next time the names fill in by themselves.',
    scanTitle: 'Scanning', collecting: 'Looking… {n} found', loadingModel: 'Loading the face model…',
    scanning: 'Item {i} of {n}', grouping: 'Comparing…', stop: 'Stop and show results so far',
    scanNone: 'No readable photos or videos were found.', modelFail: 'The face model failed to load. Only similar items were compared this time.',
    simTitle: 'Similar photos and videos', simNone: 'No similar items were found.', simSummary: '{g} groups of similar items, {n} in all.',
    sens: 'Matching', strict: 'Strict', std: 'Normal', loose: 'Loose',
    grp: 'Group {i} · {n} items', exact: 'Identical', keepAll: 'Keep all in this group', keepBadge: 'Keep', moveOut: 'Move out',
    more: 'Show {n} more groups', simAct: 'Move {n} ticked items to "{f}"', simActNone: 'Nothing ticked',
    next: 'Next', copyList: 'Copy the {n} file names', copied: 'Copied', copyManual: 'Select and copy:',
    unreadable: '{n} files could not be read (HEIC, a video format the browser cannot decode, or damaged) and were skipped.',
    confirmSimTitle: 'Confirm the move',
    confirmSimBody: '{n} files ({s}) will move to the "{f}" folder. Nothing is deleted; check that folder, then delete it yourself.',
    allDropWarn: 'Note: {n} groups keep nothing at all.',
    ok: 'Move them', cancel: 'Cancel', gotIt: 'OK',
    needPerm: 'Write access was not granted. No files were moved.', moving: 'Moving {i} of {n}',
    peopleTitle: 'People', peopleNone: 'No faces were found.',
    peopleOff: 'Faces were not scanned this time. Go back to step 1, tick "Detect and group faces" and scan again.',
    peopleSummary: '{f} faces found; {c} people appear in two or more items.',
    faceSens: 'Grouping', multiRule: 'When an item shows several named people',
    mGroup: 'Put it in the "Group photos" folder', mCopy: 'Put a copy in each person\'s folder', mLargest: 'Put it only in the folder of the largest face',
    nameLabel: 'Name', namePh: 'Type a name', inPhotos: 'In {n} items', autoChip: 'Filled in from last time',
    check: 'Check these faces', hide: 'Hide', belongs: 'This person',
    showSingles: 'Show faces seen only once ({n})',
    pplAct: 'Move {n} items by name', pplActNone: 'Name at least one group first', pplRemember: 'Remember names without moving',
    pplCopy: 'Copy the list by person',
    confirmPplTitle: 'Confirm the move into people folders',
    confirmPplBody: 'These folders will be created and items moved into them. Unnamed faces are left alone.',
    planRow: '{f} ← {n} items', planCopy: 'Plus {n} copies into other people\'s folders',
    remembered: '{n} people remembered. Their names fill in next time.',
    doneTitle: 'Done', doneNothing: 'No files were moved this time.',
    doneDel: 'Moved to "{f}": {n} items', donePpl: 'Moved into people folders: {n} items', doneCopies: 'Extra copies: {n}',
    doneErr: '{n} files could not be moved and stayed where they were.',
    undo: 'Undo every move from this session', undoing: 'Undoing {i} of {n}', undone: '{n} files put back.', restart: 'Tidy another batch',
    privacy: 'Signed-out processing is local. Signed-in users can enable cloud previews or back up to Google Drive.', version: 'Version v{v}',
    knownTitle: 'Remembered people', knownEmpty: 'Nobody is remembered yet.', forget: 'Forget', forgetAll: 'Forget everyone', close: 'Close',
    video: 'Video', lbVideo: 'shows one frame only here',
    langBtn: '中文', langAria: '切換成中文', stepsAria: 'Steps'
  }
};
Object.assign(I18N.zh,{viewPerson:'查看人物時間軸',copyPerson:'複製一份到資料夾（不破壞原時間軸）',copyCategory:'複製一份到資料夾',timeline:'時間軸',places:'地點與活動',categories:'智慧分類',cleanup:'相似與清理',imageSearch:'以圖搜相簿',history:'完成／紀錄',events:'活動',months:'月份',years:'年份',filters:'多條件篩選',yearMonth:'年份／月份',keyword:'檔名／路徑',clearFilters:'清除篩選',copyResults:'複製篩選結果到資料夾',collect:'加入收藏夾',archive:'按時間／活動歸檔資料夾',archiveEvent:'依活動：YYYY-MM-DD_活動名稱',archiveMonth:'依年月：YYYY-MM',all:'全部',unnamed:'未命名',itemCount:'{n} 張',matched:'符合 {n} 個項目',renameEvent:'重新命名活動',noGps:'依活動時段',noItems:'沒有項目',needFolder:'請先選取可寫入的資料夾',copiedCount:'已複製 {n} 個項目',archiveConfirm:'確定歸檔 {n} 個項目？',archivedCount:'已歸檔 {n} 個項目'});
Object.assign(I18N['zh-Hans'],{viewPerson:'查看人物时间轴',copyPerson:'复制一份到文件夹（不破坏原时间轴）',copyCategory:'复制一份到文件夹',timeline:'时间轴',places:'地点与活动',categories:'智能分类',cleanup:'相似与清理',imageSearch:'以图搜相簿',history:'完成／记录',events:'活动',months:'月份',years:'年份',filters:'多条件筛选',yearMonth:'年份／月份',keyword:'文件名／路径',clearFilters:'清除筛选',copyResults:'复制筛选结果到文件夹',collect:'加入收藏夹',archive:'按时间／活动归档文件夹',archiveEvent:'依活动：YYYY-MM-DD_活动名称',archiveMonth:'依年月：YYYY-MM',all:'全部',unnamed:'未命名',itemCount:'{n} 张',matched:'符合 {n} 个项目',renameEvent:'重命名活动',noGps:'依活动时段',noItems:'没有项目',needFolder:'请先选择可写入的文件夹',copiedCount:'已复制 {n} 个项目',archiveConfirm:'确定归档 {n} 个项目？',archivedCount:'已归档 {n} 个项目'});
Object.assign(I18N.en,{viewPerson:'View person timeline',copyPerson:'Copy to folder (keep original timeline)',copyCategory:'Copy to folder',timeline:'Timeline',places:'Places & Activities',categories:'Smart Categories',cleanup:'Similar & Cleanup',imageSearch:'Search by Image',history:'Done / History',events:'Events',months:'Months',years:'Years',filters:'Filters',yearMonth:'Year / Month',keyword:'Filename / path',clearFilters:'Clear filters',copyResults:'Copy filtered results to folder',collect:'Add to collection',archive:'Archive by time / event',archiveEvent:'By event: YYYY-MM-DD_name',archiveMonth:'By month: YYYY-MM',all:'All',unnamed:'Unnamed',itemCount:'{n} items',matched:'{n} matches',renameEvent:'Rename event',noGps:'By activity period',noItems:'No items',needFolder:'Choose a writable folder first',copiedCount:'Copied {n} items',archiveConfirm:'Archive {n} items?',archivedCount:'Archived {n} items'});
const FOLDERS = { 'zh-Hans': { del: '_待删除', people: '人物', group: '合照', month: '按年月', cat: '分类', fav: '收藏' }, zh: { del: '_待刪除', people: '人物', group: '合照', month: '依年月', cat: '分類', fav: '收藏' }, en: { del: '_to_delete', people: 'People', group: 'Group photos', month: 'By month', cat: 'Categories', fav: 'Collections' } };
const SKIP_ROOT = new Set(['_待刪除', '_待删除', '人物', '_to_delete', 'People']);
const SIM_T = { strict: [5, 7], std: [9, 11], loose: [13, 16] };     // [max hamming distance, max mean grey difference]
const FACE_T = { strict: 0.42, std: 0.5, loose: 0.56 };              // max descriptor distance


Object.assign(I18N.zh,{albumThemeLabel:'佈景主題',themeLinen:'典藏亞麻',themePolaroid:'暖陽拍立得牆',themeWalnut:'胡桃木藝廊',themeDarkroom:'暗房底片室',reselectProject:'重新選取',clearProject:'清空現有專案',restartProject:'重新開始',selectMode:'選取模式',deselectAll:'取消全選',batchFavorite:'加入收藏',batchDelete:'移至待刪除',selectPhoto:'選取',selectedPhoto:'已選取',selectedCount:'已選 {n} 張',projectCount:'{name} · {n}\u00a0張',deleteProjectPhotos:'將 {n} 張照片從目前專案移至待刪除。原始檔案不會被刪除或移動。',removedProjectPhotos:'已從專案移除 {n} 張；原始檔案保留。',resetProjectConfirm:'清空目前專案並停止分析？原始檔案不會變動。',projectFiles:'已選檔案'});
Object.assign(I18N['zh-Hans'],{albumThemeLabel:'布景主题',themeLinen:'典藏亚麻',themePolaroid:'暖阳拍立得墙',themeWalnut:'胡桃木艺廊',themeDarkroom:'暗房底片室',reselectProject:'重新选择',clearProject:'清空现有项目',restartProject:'重新开始',selectMode:'选择模式',deselectAll:'取消全选',batchFavorite:'加入收藏',batchDelete:'移至待删除',selectPhoto:'选择',selectedPhoto:'已选择',selectedCount:'已选 {n} 张',projectCount:'{name} · {n}\u00a0张',deleteProjectPhotos:'将 {n} 张照片从当前项目移至待删除。原始文件不会被删除或移动。',removedProjectPhotos:'已从项目移除 {n} 张；原始文件保留。',resetProjectConfirm:'清空当前项目并停止分析？原始文件不会改变。',projectFiles:'已选文件'});
Object.assign(I18N.en,{albumThemeLabel:'Album theme',themeLinen:'Archival Linen',themePolaroid:'Sunlit Polaroid Wall',themeWalnut:'Walnut Gallery',themeDarkroom:'Warm Darkroom',reselectProject:'Choose again',clearProject:'Clear project',restartProject:'Start over',selectMode:'Select mode',deselectAll:'Deselect all',batchFavorite:'Add to collection',batchDelete:'Move to trash',selectPhoto:'Select',selectedPhoto:'Selected',selectedCount:'{n} selected',projectCount:'{name} · {n}\u00a0photos',deleteProjectPhotos:'Remove {n} photos from this project and mark them pending deletion. Original files will not be deleted or moved.',removedProjectPhotos:'Removed {n} photos from the project; original files remain.',resetProjectConfirm:'Clear this project and stop analysis? Original files will not change.',projectFiles:'Selected files'});

/* v3.2.3: background scan bar, two-phase scan, batches and the finish reminder. */
Object.assign(I18N.zh,{bgScanBtn:'縮小到背景，先逛已掃好的照片',bgBarAria:'背景掃描進度',bgPhaseFast:'快速掃描中',bgPhaseFaces:'背景人臉辨識中',bgPhasePaused:'已暫停',bgExpand:'檢視進度',bgStop:'停止',bgNewItems:'有 {n} 張新分析完成 · 重新整理',bgFacesLine:'背景人臉辨識中：{i} / {n}',bgFacesModelFail:'人臉模型載入失敗，先略過人臉辨識；其他整理功能照常可用。',bgPeopleWaiting:'正在背景辨識人臉，人物會陸續出現在這裡。',bgResumeFaces:'繼續辨識人臉（還有 {n} 張）',nextBatchLead:'分批掃描',nextBatchBtn:'還有 {n} 張未掃描 · 繼續掃下一批（最多 {m} 張）',optBatchSize:'每次掃描張數',batchAll:'全部照片',batch200:'先掃前 200 張',batch500:'先掃前 500 張',batch1000:'先掃前 1000 張',optNotify:'完成時提醒（提示音與瀏覽器通知）',notifyFastTitle:'快速掃描完成',notifyFastBody:'已分析 {n} 張，可以開始整理了。',notifyFacesTitle:'人臉辨識完成',notifyFacesBody:'已為 {n} 張辨識人臉，人物分組已更新。'});
Object.assign(I18N['zh-Hans'],{bgScanBtn:'缩小到背景，先逛已扫好的照片',bgBarAria:'背景扫描进度',bgPhaseFast:'快速扫描中',bgPhaseFaces:'背景人脸识别中',bgPhasePaused:'已暂停',bgExpand:'查看进度',bgStop:'停止',bgNewItems:'有 {n} 张新分析完成 · 刷新',bgFacesLine:'背景人脸识别中：{i} / {n}',bgFacesModelFail:'人脸模型加载失败，先跳过人脸识别；其他整理功能照常可用。',bgPeopleWaiting:'正在背景识别人脸，人物会陆续出现在这里。',bgResumeFaces:'继续识别人脸（还有 {n} 张）',nextBatchLead:'分批扫描',nextBatchBtn:'还有 {n} 张未扫描 · 继续扫下一批（最多 {m} 张）',optBatchSize:'每次扫描张数',batchAll:'全部照片',batch200:'先扫前 200 张',batch500:'先扫前 500 张',batch1000:'先扫前 1000 张',optNotify:'完成时提醒（提示音与浏览器通知）',notifyFastTitle:'快速扫描完成',notifyFastBody:'已分析 {n} 张，可以开始整理了。',notifyFacesTitle:'人脸识别完成',notifyFacesBody:'已为 {n} 张识别人脸，人物分组已更新。'});
Object.assign(I18N.en,{bgScanBtn:'Shrink to background and browse what is ready',bgBarAria:'Background scan progress',bgPhaseFast:'Quick scan',bgPhaseFaces:'Finding faces',bgPhasePaused:'Paused',bgExpand:'View progress',bgStop:'Stop',bgNewItems:'{n} new items ready · Refresh',bgFacesLine:'Finding faces in the background: {i} / {n}',bgFacesModelFail:'The face model failed to load, so faces are skipped. Everything else still works.',bgPeopleWaiting:'Faces are being found in the background; people will appear here as they are ready.',bgResumeFaces:'Continue finding faces ({n} left)',nextBatchLead:'Batch scan',nextBatchBtn:'{n} not scanned yet · Scan next batch (up to {m})',optBatchSize:'Photos per scan',batchAll:'All photos',batch200:'First 200 photos',batch500:'First 500 photos',batch1000:'First 1000 photos',optNotify:'Let me know when done (chime and browser notification)',notifyFastTitle:'Quick scan finished',notifyFastBody:'{n} items analysed. You can start tidying now.',notifyFacesTitle:'Face finding finished',notifyFacesBody:'Faces checked in {n} items; people groups are updated.'});

/* v3.3.0: memories, slideshow, rapid culling, aesthetic Top Picks, local AI search and story videos. */
Object.assign(I18N.zh,{topPicks:'精選佳作',topPicksLead:'依清晰度、曝光、色彩、對比與構圖自動評分（0–100 分），全部在本機計算，不下載任何模型。',topPicksShow:'顯示前',topPicksEmpty:'還沒有可評分的照片，請先選取並分析照片。',rankN:'第 {n} 名',scoreN:'{n} 分',aesTitle:'美學綜合評分',aesSharp:'清晰度',aesExposure:'曝光與光線',aesColor:'色彩豐富度',aesContrast:'對比與層次',aesComposition:'構圖與主體',exifDate:'拍攝日期',exifRes:'解析度',exifSize:'檔案大小',exifCamera:'相機',exifLens:'鏡頭',memTitleDay:'那年今日',memSubDay:'{years} 年的今天，留下了 {n} 張回憶',memTitleMonth:'往年此月',memSubMonth:'往年 {m} 月的 {n} 張回憶（{years}）',memTitleHighlight:'精選回憶',memSubHighlight:'還沒有往年同一天的照片，先為你挑出 {n} 張最動人的瞬間',memPlay:'播放回憶幻燈片',memAria:'回憶照片',slideshow:'幻燈片',slideshowAria:'全螢幕幻燈片',playSlideshow:'播放幻燈片',ssPlay:'播放',ssPause:'暫停',ssPrev:'上一張',ssNext:'下一張',ssSpeed:'播放速度',ssMusic:'輕柔音樂',ssCounter:'{i} / {n}',ssHint:'空白鍵：播放／暫停・← →：切換・Esc：關閉・手機可左右滑動',cullMode:'極速挑片',cullProgress:'{i} / {n}',cullTrash:'← 移至待刪除',cullKeep:'→ 保留下一張',cullFav:'↑ 加入收藏',cullUndo:'復原上一步（Z / Undo）',cullDone:'完成挑片',cullHint:'左滑或 ← / X：待刪除・右滑或 → / 空白鍵：保留・上滑或 ↑ / F：收藏・Z：復原・Esc：關閉',cullEmpty:'這裏沒有可挑選的照片。',cullFinished:'全部挑完了！',cullSummary:'保留 {k} 張、收藏 {f} 張、待刪除 {d} 張',cullApplied:'已更新：收藏 {f} 張、待刪除 {d} 張；到「相似與清理」可一次搬進「{folder}」。',cullFavCollection:'精選收藏',cullStampTrash:'待刪除',cullStampKeep:'保留',cullStampFav:'收藏',cullNone:'沒有可挑選的照片，請先分析照片。',storyBtn:'一鍵生成故事短片',storyBtnShort:'生成故事短片',storyFallback:'我們的故事',svTitle:'故事短片工作室',svLocal:'全部在瀏覽器本機合成，照片與音樂都不會上傳。',svPhotos:'挑選照片（已依美學評分自動挑選，可勾選與調整順序）',svInclude:'放進短片',svUp:'上移',svDown:'下移',svTitleLabel:'片頭標題',svOutroLabel:'片尾字幕',svOutroDefault:'謝謝你，一起留下這段美好的回憶',svTransition:'轉場風格',svCrossfade:'柔焦淡入淡出 (Crossfade)',svPolaroid:'拍立得滑入 (Polaroid Slide)',svKenburns:'電影緩慢推鏡 (Ken Burns Zoom)',svMusic:'背景音樂',svGuitar:'暖陽木吉他感溫柔旋律',svPiano:'古典鋼琴慢板',svTravel:'輕快旅行節奏',svCustom:'自訂上傳音樂檔（MP3/WAV/M4A）',svNone:'無背景音樂',svPickAudio:'選擇音樂檔',svMute:'靜音',svAspect:'畫面比例',svWide:'16:9 橫式',svTall:'9:16 直式短影音 (Reels/Shorts)',svSquare:'1:1 方形',svSeconds:'每張秒數',svCount:'已選 {n} 張・約 {s} 秒',svPhotoCount:'{n} 張照片',svPreview:'預覽播放',svStop:'停止預覽',svExport:'匯出故事短片',svExporting:'正在匯出 {p}%',svLoading:'正在準備照片…',svDone:'已下載故事短片（{type}）',svNoPhotos:'請至少勾選一張照片。',svUnsupported:'這個瀏覽器不支援錄製影片，請改用最新版 Chrome、Edge、Firefox 或 Safari。',svAudioFail:'無法讀取這個音樂檔，已改為無背景音樂。',svFail:'匯出失敗：{e}',aiTitle:'本機 AI 語意與文字搜圖（選用）',aiPrivacy:'搜尋 100% 在你的瀏覽器本機進行，照片不會上傳。進階模型只會在你按下按鈕後才下載。',aiModeSemantic:'畫面語意搜圖（自然語言）',aiModeOcr:'圖內文字搜圖（OCR）',aiQueryPh:'例如：海邊 夕陽、人物 2025、夜景、高分、sunset beach',aiOcrPh:'輸入圖片裏的文字，例如：發票、收據、會議',aiSearch:'搜尋',aiChips:'試試看：',aiInstant:'立即可用（0 MB）：依場景、色彩、人物、地點、日期、EXIF 與畫質關鍵字搜尋。',aiClipBtn:'載入進階 CLIP 語意模型（約 {n} MB，僅在本機執行）',aiClipLoading:'正在下載 CLIP 模型 {p}%',aiClipIndexing:'正在建立語意索引 {i}／{n}',aiClipReady:'CLIP 語意模型已就緒，搜尋會一併參考畫面語意。',aiClipReindex:'更新 CLIP 語意索引',aiClipFail:'無法載入 CLIP 模型（可能離線或被網路政策封鎖），已改用本機關鍵字搜尋。',aiOcrBtn:'掃描圖片內文字（OCR）',aiOcrSize:'優先使用瀏覽器內建文字辨識；若不支援，會下載約 {n} MB 的 Tesseract.js 辨識程式與語言檔，結果只存在本機。',aiOcrRunning:'正在辨識文字 {i}／{n}',aiOcrDone:'已掃描 {n} 張，其中 {m} 張有文字（結果存在本機，下次不必重掃）',aiOcrFail:'無法載入 OCR 辨識程式（可能離線或被網路政策封鎖），請稍後再試。',aiOcrNone:'請先按「掃描圖片內文字（OCR）」。',aiResults:'找到 {n} 張',aiPartial:'部分符合',aiNoResults:'沒有符合的照片，換個關鍵字試試。',aiCancel:'停止'});
Object.assign(I18N['zh-Hans'],{topPicks:'精选佳作',topPicksLead:'按清晰度、曝光、色彩、对比与构图自动评分（0–100 分），全部在本机计算，不下载任何模型。',topPicksShow:'显示前',topPicksEmpty:'还没有可评分的照片，请先选择并分析照片。',rankN:'第 {n} 名',scoreN:'{n} 分',aesTitle:'美学综合评分',aesSharp:'清晰度',aesExposure:'曝光与光线',aesColor:'色彩丰富度',aesContrast:'对比与层次',aesComposition:'构图与主体',exifDate:'拍摄日期',exifRes:'分辨率',exifSize:'文件大小',exifCamera:'相机',exifLens:'镜头',memTitleDay:'那年今日',memSubDay:'{years} 年的今天，留下了 {n} 张回忆',memTitleMonth:'往年此月',memSubMonth:'往年 {m} 月的 {n} 张回忆（{years}）',memTitleHighlight:'精选回忆',memSubHighlight:'还没有往年同一天的照片，先为你挑出 {n} 张最动人的瞬间',memPlay:'播放回忆幻灯片',memAria:'回忆照片',slideshow:'幻灯片',slideshowAria:'全屏幻灯片',playSlideshow:'播放幻灯片',ssPlay:'播放',ssPause:'暂停',ssPrev:'上一张',ssNext:'下一张',ssSpeed:'播放速度',ssMusic:'轻柔音乐',ssCounter:'{i} / {n}',ssHint:'空格键：播放／暂停・← →：切换・Esc：关闭・手机可左右滑动',cullMode:'极速挑片',cullProgress:'{i} / {n}',cullTrash:'← 移至待删除',cullKeep:'→ 保留下一张',cullFav:'↑ 加入收藏',cullUndo:'复原上一步（Z / Undo）',cullDone:'完成挑片',cullHint:'左滑或 ← / X：待删除・右滑或 → / 空格键：保留・上滑或 ↑ / F：收藏・Z：复原・Esc：关闭',cullEmpty:'这里没有可挑选的照片。',cullFinished:'全部挑完了！',cullSummary:'保留 {k} 张、收藏 {f} 张、待删除 {d} 张',cullApplied:'已更新：收藏 {f} 张、待删除 {d} 张；到「相似与清理」可一次移到「{folder}」。',cullFavCollection:'精选收藏',cullStampTrash:'待删除',cullStampKeep:'保留',cullStampFav:'收藏',cullNone:'没有可挑选的照片，请先分析照片。',storyBtn:'一键生成故事短片',storyBtnShort:'生成故事短片',storyFallback:'我们的故事',svTitle:'故事短片工作室',svLocal:'全部在浏览器本机合成，照片与音乐都不会上传。',svPhotos:'挑选照片（已按美学评分自动挑选，可勾选与调整顺序）',svInclude:'放进短片',svUp:'上移',svDown:'下移',svTitleLabel:'片头标题',svOutroLabel:'片尾字幕',svOutroDefault:'谢谢你，一起留下这段美好的回忆',svTransition:'转场风格',svCrossfade:'柔焦淡入淡出 (Crossfade)',svPolaroid:'拍立得滑入 (Polaroid Slide)',svKenburns:'电影缓慢推镜 (Ken Burns Zoom)',svMusic:'背景音乐',svGuitar:'暖阳木吉他感温柔旋律',svPiano:'古典钢琴慢板',svTravel:'轻快旅行节奏',svCustom:'自定义上传音乐文件（MP3/WAV/M4A）',svNone:'无背景音乐',svPickAudio:'选择音乐文件',svMute:'静音',svAspect:'画面比例',svWide:'16:9 横式',svTall:'9:16 竖式短视频 (Reels/Shorts)',svSquare:'1:1 方形',svSeconds:'每张秒数',svCount:'已选 {n} 张・约 {s} 秒',svPhotoCount:'{n} 张照片',svPreview:'预览播放',svStop:'停止预览',svExport:'导出故事短片',svExporting:'正在导出 {p}%',svLoading:'正在准备照片…',svDone:'已下载故事短片（{type}）',svNoPhotos:'请至少勾选一张照片。',svUnsupported:'这个浏览器不支持录制视频，请改用最新版 Chrome、Edge、Firefox 或 Safari。',svAudioFail:'无法读取这个音乐文件，已改为无背景音乐。',svFail:'导出失败：{e}',aiTitle:'本机 AI 语义与文字搜图（可选）',aiPrivacy:'搜索 100% 在你的浏览器本机进行，照片不会上传。进阶模型只会在你按下按钮后才下载。',aiModeSemantic:'画面语义搜图（自然语言）',aiModeOcr:'图内文字搜图（OCR）',aiQueryPh:'例如：海边 夕阳、人物 2025、夜景、高分、sunset beach',aiOcrPh:'输入图片里的文字，例如：发票、收据、会议',aiSearch:'搜索',aiChips:'试试看：',aiInstant:'立即可用（0 MB）：按场景、色彩、人物、地点、日期、EXIF 与画质关键词搜索。',aiClipBtn:'加载进阶 CLIP 语义模型（约 {n} MB，仅在本机运行）',aiClipLoading:'正在下载 CLIP 模型 {p}%',aiClipIndexing:'正在建立语义索引 {i}／{n}',aiClipReady:'CLIP 语义模型已就绪，搜索会一并参考画面语义。',aiClipReindex:'更新 CLIP 语义索引',aiClipFail:'无法加载 CLIP 模型（可能离线或被网络策略阻止），已改用本机关键词搜索。',aiOcrBtn:'扫描图片内文字（OCR）',aiOcrSize:'优先使用浏览器内置文字识别；若不支持，会下载约 {n} MB 的 Tesseract.js 识别程序与语言文件，结果只存在本机。',aiOcrRunning:'正在识别文字 {i}／{n}',aiOcrDone:'已扫描 {n} 张，其中 {m} 张有文字（结果存在本机，下次不必重扫）',aiOcrFail:'无法加载 OCR 识别程序（可能离线或被网络策略阻止），请稍后再试。',aiOcrNone:'请先按「扫描图片内文字（OCR）」。',aiResults:'找到 {n} 张',aiPartial:'部分符合',aiNoResults:'没有符合的照片，换个关键词试试。',aiCancel:'停止'});
Object.assign(I18N.en,{topPicks:'Top Picks',topPicksLead:'Scored 0–100 on sharpness, exposure, colour, contrast and composition. Everything is worked out on this device; no model is downloaded.',topPicksShow:'Show top',topPicksEmpty:'There are no scored photos yet. Pick and scan some photos first.',rankN:'No. {n}',scoreN:'{n} pts',aesTitle:'Aesthetic score',aesSharp:'Sharpness',aesExposure:'Exposure & light',aesColor:'Colour vibrancy',aesContrast:'Contrast & depth',aesComposition:'Composition & subject',exifDate:'Taken',exifRes:'Resolution',exifSize:'File size',exifCamera:'Camera',exifLens:'Lens',memTitleDay:'On this day',memSubDay:'On this day in {years}: {n} memories',memTitleMonth:'This month in past years',memSubMonth:'{n} memories from month {m} in earlier years ({years})',memTitleHighlight:'Highlights',memSubHighlight:'No photos from this day in earlier years yet, so here are {n} of your loveliest moments',memPlay:'Play memories slideshow',memAria:'Memory photos',slideshow:'Slideshow',slideshowAria:'Fullscreen slideshow',playSlideshow:'Play slideshow',ssPlay:'Play',ssPause:'Pause',ssPrev:'Previous',ssNext:'Next',ssSpeed:'Speed',ssMusic:'Gentle music',ssCounter:'{i} / {n}',ssHint:'Space: play / pause · ← →: browse · Esc: close · swipe on phones',cullMode:'Rapid cull',cullProgress:'{i} / {n}',cullTrash:'← To delete',cullKeep:'→ Keep, next',cullFav:'↑ Favourite',cullUndo:'Undo last (Z / Undo)',cullDone:'Finish culling',cullHint:'Swipe left or ← / X: to delete · swipe right or → / Space: keep · swipe up or ↑ / F: favourite · Z: undo · Esc: close',cullEmpty:'There are no photos to cull here.',cullFinished:'All done!',cullSummary:'Kept {k}, favourited {f}, marked {d} to delete',cullApplied:'Updated: {f} favourites, {d} marked to delete. Move them into "{folder}" from Similar & Cleanup.',cullFavCollection:'Favourites',cullStampTrash:'Delete',cullStampKeep:'Keep',cullStampFav:'Favourite',cullNone:'There are no photos to cull. Scan some photos first.',storyBtn:'One-click story video',storyBtnShort:'Make story video',storyFallback:'Our story',svTitle:'Story Video Studio',svLocal:'Everything is put together in this browser; photos and music are never uploaded.',svPhotos:'Photos (picked by aesthetic score; tick and reorder as you like)',svInclude:'Include',svUp:'Move up',svDown:'Move down',svTitleLabel:'Opening title',svOutroLabel:'Closing caption',svOutroDefault:'Thank you for making these memories with us',svTransition:'Transition',svCrossfade:'Soft crossfade (Crossfade)',svPolaroid:'Instant-print slide (Polaroid Slide)',svKenburns:'Slow cinematic zoom (Ken Burns Zoom)',svMusic:'Music',svGuitar:'Warm sunny acoustic guitar',svPiano:'Classical piano adagio',svTravel:'Upbeat travel rhythm',svCustom:'Upload your own music (MP3/WAV/M4A)',svNone:'No music',svPickAudio:'Choose a music file',svMute:'Mute',svAspect:'Aspect ratio',svWide:'16:9 landscape',svTall:'9:16 vertical (Reels/Shorts)',svSquare:'1:1 square',svSeconds:'Seconds per photo',svCount:'{n} photos · about {s} s',svPhotoCount:'{n} photos',svPreview:'Preview',svStop:'Stop preview',svExport:'Export story video',svExporting:'Exporting {p}%',svLoading:'Preparing photos…',svDone:'Story video downloaded ({type})',svNoPhotos:'Tick at least one photo.',svUnsupported:'This browser cannot record video. Please use the latest Chrome, Edge, Firefox or Safari.',svAudioFail:'That music file could not be read, so the video will have no music.',svFail:'Export failed: {e}',aiTitle:'On-device AI search by meaning and text (optional)',aiPrivacy:'Search runs 100% in your browser; photos are never uploaded. The advanced models download only when you press their buttons.',aiModeSemantic:'Search by scene (natural language)',aiModeOcr:'Search text in images (OCR)',aiQueryPh:'e.g. sunset beach, portrait 2025, night, top rated, 海邊',aiOcrPh:'Type words that appear in the image, e.g. receipt, invoice, meeting',aiSearch:'Search',aiChips:'Try:',aiInstant:'Ready now (0 MB): searches scene, colour, people, place, date, EXIF and quality keywords.',aiClipBtn:'Load the advanced CLIP model (about {n} MB, runs on this device)',aiClipLoading:'Downloading the CLIP model {p}%',aiClipIndexing:'Building the meaning index {i} of {n}',aiClipReady:'The CLIP model is ready; searches now also use the meaning of each picture.',aiClipReindex:'Update the CLIP index',aiClipFail:'The CLIP model could not be loaded (offline or blocked by a network policy). Keyword search still works.',aiOcrBtn:'Scan text in images (OCR)',aiOcrSize:'Uses the browser\'s built-in text detection when available; otherwise about {n} MB of Tesseract.js and language data are downloaded. Results stay on this device.',aiOcrRunning:'Reading text {i} of {n}',aiOcrDone:'Scanned {n} images, {m} with text (saved on this device, so there is no need to scan again)',aiOcrFail:'The OCR engine could not be loaded (offline or blocked by a network policy). Please try again later.',aiOcrNone:'Press "Scan text in images (OCR)" first.',aiResults:'{n} found',aiPartial:'partial matches',aiNoResults:'No photos match. Try another word.',aiCancel:'Stop'});

/* v3.4.0: 聚會與時光 — church scenes, year-by-year comparison and then & now. */
Object.assign(I18N.zh,{churchSelectFirst:'請先勾選要移至待刪除的照片',churchNav:'聚會與時光',churchLead:'依主日、禱告、小排、特會、福音、受浸等 12 類主恢復聚會行動自動分類，並對照歷年同類聚會與滄海桑田的今昔變化；全部在本機計算。',churchTabScenes:'聚會行動分類',churchTabCompare:'歷年同類對照',churchTabThenNow:'滄海桑田・時光比對',churchAll:'全部聚會',churchSceneLabel:'聚會類別',churchLearned:'範例 {n}',churchSetExemplar:'設為場景範例',churchManage:'管理範例',churchStoryScene:'生成本類故事短片',churchSelectAll:'全選本類',churchEmpty:'這一類還沒有照片。可以藉著「設為場景範例」教它認得你們的聚會。',churchMore:'再顯示 {n} 張',churchHint:'先用拍攝的星期與時段、資料夾名稱和畫面自動分類；每類設 3～5 張範例，辨識會更準。',churchHintLearned:'已學會 {n} 張範例，相似的照片會優先歸到同一類。',churchGranLabel:'對照方式',churchGranYear:'依年份・歷年對照',churchGranMonth:'依月份・跨月對照',churchGranWeek:'依週次・每週對照',churchCompareLead:'把同一類聚會依年份、月份或週次並排，看看每一年的同一場聚會有甚麼不同。',churchCompareEmpty:'這一類還沒有帶日期的照片可以對照。',churchCompareStory:'生成歷年回顧短片',churchPeriodCount:'{n} 張',churchReviewTitle:'{scene}・{a} → {b} 歷年回顧',churchMinGap:'最少相隔',gap7:'≥ 7 天',gap30:'≥ 30 天',gap180:'跨年 ≥ 180 天',tnLead:'找出在同一地點、同一場景或同一批人，相隔一段時間再拍的照片，排成由舊到新的時光系列。',tnFound:'找到 {n} 組滄海桑田時光系列',tnEmpty:'還沒有找到相隔夠久、又在同地點、同場景或同一批人的照片。可以試著把最少相隔改短。',tnTitle:'滄海桑田・時光比對',tnSlider:'互動滑桿比對',tnStory:'生成滄海桑田短片',tnModeSlider:'互動滑桿對照',tnModeSide:'並排對照',tnBefore:'之前',tnAfter:'之後',tnRange:'今昔比對位置',tnPhotos:'{n} 張',reasonPlace:'同地點',reasonScene:'同場景',reasonPeople:'同批人物',tierExemplar:'範例自學',tierClip:'CLIP 語意',venueMatch:'場所：{v}',exTitle:'設為場景範例',exLead:'「{name}」屬於哪一類聚會？每類設 3～5 張範例，相似的照片會自動歸到同一類。',exVenue:'場所標記（選填）',exVenuePh:'例如：一會所、中部相調中心',exSave:'儲存範例',exSaved:'已存為「{scene}」範例，已重新分類',exManageTitle:'管理場景範例',exManageLead:'範例只存在這台裝置的瀏覽器裏，不會上傳。',exNone:'還沒有範例。在照片卡片或燈箱按「設為場景範例」即可加入。',exRemove:'移除',exClearAll:'清除全部範例',exClearConfirm:'確定要清除全部場景範例嗎？',exCount:'{n} 張範例',exCleared:'已清除全部場景範例',svThenNowWipe:'時光推拉比對',svNostalgicTitle:'滄海桑田・{a} → {b} 時光比對',svNostalgicPlain:'滄海桑田・時光比對'});
Object.assign(I18N['zh-Hans'],{churchSelectFirst:'请先勾选要移至待删除的照片',churchNav:'聚会与时光',churchLead:'按主日、祷告、小排、特会、福音、受浸等 12 类主恢复聚会行动自动分类，并对照历年同类聚会与沧海桑田的今昔变化；全部在本机计算。',churchTabScenes:'聚会行动分类',churchTabCompare:'历年同类对照',churchTabThenNow:'沧海桑田・时光比对',churchAll:'全部聚会',churchSceneLabel:'聚会类别',churchLearned:'范例 {n}',churchSetExemplar:'设为场景范例',churchManage:'管理范例',churchStoryScene:'生成本类故事短片',churchSelectAll:'全选本类',churchEmpty:'这一类还没有照片。可以通过「设为场景范例」教它认得你们的聚会。',churchMore:'再显示 {n} 张',churchHint:'先用拍摄的星期与时段、文件夹名称和画面自动分类；每类设 3～5 张范例，识别会更准。',churchHintLearned:'已学会 {n} 张范例，相似的照片会优先归到同一类。',churchGranLabel:'对照方式',churchGranYear:'按年份・历年对照',churchGranMonth:'按月份・跨月对照',churchGranWeek:'按周次・每周对照',churchCompareLead:'把同一类聚会按年份、月份或周次并排，看看每一年的同一场聚会有什么不同。',churchCompareEmpty:'这一类还没有带日期的照片可以对照。',churchCompareStory:'生成历年回顾短片',churchPeriodCount:'{n} 张',churchReviewTitle:'{scene}・{a} → {b} 历年回顾',churchMinGap:'最少相隔',gap7:'≥ 7 天',gap30:'≥ 30 天',gap180:'跨年 ≥ 180 天',tnLead:'找出在同一地点、同一场景或同一批人，相隔一段时间再拍的照片，排成由旧到新的时光系列。',tnFound:'找到 {n} 组沧海桑田时光系列',tnEmpty:'还没有找到相隔够久、又在同地点、同场景或同一批人的照片。可以试着把最少相隔改短。',tnTitle:'沧海桑田・时光比对',tnSlider:'互动滑杆比对',tnStory:'生成沧海桑田短片',tnModeSlider:'互动滑杆对照',tnModeSide:'并排对照',tnBefore:'之前',tnAfter:'之后',tnRange:'今昔比对位置',tnPhotos:'{n} 张',reasonPlace:'同地点',reasonScene:'同场景',reasonPeople:'同批人物',tierExemplar:'范例自学',tierClip:'CLIP 语义',venueMatch:'场所：{v}',exTitle:'设为场景范例',exLead:'「{name}」属于哪一类聚会？每类设 3～5 张范例，相似的照片会自动归到同一类。',exVenue:'场所标记（选填）',exVenuePh:'例如：一会所、中部相调中心',exSave:'保存范例',exSaved:'已存为「{scene}」范例，已重新分类',exManageTitle:'管理场景范例',exManageLead:'范例只存在这台设备的浏览器里，不会上传。',exNone:'还没有范例。在照片卡片或灯箱按「设为场景范例」即可加入。',exRemove:'移除',exClearAll:'清除全部范例',exClearConfirm:'确定要清除全部场景范例吗？',exCount:'{n} 张范例',exCleared:'已清除全部场景范例',svThenNowWipe:'时光推拉比对',svNostalgicTitle:'沧海桑田・{a} → {b} 时光比对',svNostalgicPlain:'沧海桑田・时光比对'});
Object.assign(I18N.en,{churchSelectFirst:'Tick the photos to move to trash first',churchNav:'Meetings & Time',churchLead:"Sorts photos into 12 kinds of church-life meetings in the Lord's recovery (Lord's Day, prayer, home groups, conferences, gospel, baptisms and more), compares the same meeting across the years and finds then-and-now pairs. Everything runs on this device.",churchTabScenes:'Meeting scenes',churchTabCompare:'Year-by-year',churchTabThenNow:'Then & Now',churchAll:'All meetings',churchSceneLabel:'Meeting type',churchLearned:'{n} examples',churchSetExemplar:'Set as scene example',churchManage:'Manage examples',churchStoryScene:'Story video of this scene',churchSelectAll:'Select this scene',churchEmpty:'No photos in this scene yet. Teach it your meetings with "Set as scene example".',churchMore:'Show {n} more',churchHint:'Sorted by weekday and hour, folder names and the picture itself. Add 3–5 examples per scene for sharper results.',churchHintLearned:'Learned from {n} examples; similar photos go to the same scene first.',churchGranLabel:'Compare by',churchGranYear:'By year',churchGranMonth:'By month',churchGranWeek:'By week',churchCompareLead:'Line up the same kind of meeting by year, month or week and see how it has changed.',churchCompareEmpty:'No dated photos in this scene to compare yet.',churchCompareStory:'Year-in-review video',churchPeriodCount:'{n} photos',churchReviewTitle:'{scene} · {a} → {b} in review',churchMinGap:'At least apart',gap7:'≥ 7 days',gap30:'≥ 30 days',gap180:'Across years ≥ 180 days',tnLead:'Finds photos of the same place, the same scene or the same people taken some time apart, and lines them up from oldest to newest.',tnFound:'{n} then-and-now series found',tnEmpty:'No photos of the same place, scene or people far enough apart yet. Try a shorter minimum gap.',tnTitle:'Then & Now',tnSlider:'Compare with slider',tnStory:'Then & Now video',tnModeSlider:'Slider',tnModeSide:'Side by side',tnBefore:'Before',tnAfter:'After',tnRange:'Then and now position',tnPhotos:'{n} photos',reasonPlace:'Same place',reasonScene:'Same scene',reasonPeople:'Same people',tierExemplar:'Learned',tierClip:'CLIP',venueMatch:'Venue: {v}',exTitle:'Set as scene example',exLead:'Which meeting is "{name}"? Add 3–5 examples per scene and similar photos follow automatically.',exVenue:'Venue label (optional)',exVenuePh:'e.g. Hall 1, Central Blending Center',exSave:'Save example',exSaved:'Saved as a "{scene}" example and re-sorted',exManageTitle:'Manage scene examples',exManageLead:'Examples are kept only in this browser on this device; nothing is uploaded.',exNone:'No examples yet. Use "Set as scene example" on a photo card or in the viewer.',exRemove:'Remove',exClearAll:'Clear all examples',exClearConfirm:'Clear every scene example?',exCount:'{n} examples',exCleared:'All scene examples cleared',svThenNowWipe:'Then & Now Wipe',svNostalgicTitle:'Then & Now · {a} → {b}',svNostalgicPlain:'Then & Now'});

/* ---------- state ---------- */
const S = {
  lang: 'zh', step: 'pick', source: null, items: [], selected: new Set(), pendingDelete: new Set(), selectMode: false, byId: new Map(), analyzed: false, cancel: false, faceReady: false,
  engine: null, manualOverrides: new Map(), dirBlocked: false, groups: [], del: new Set(), reviewedDel: new Set(), shownGroups: 0, faces: [], clusters: [], showSingles: false, scanning: false, picking: false,
  log: [], stats: { del: 0, ppl: 0, copies: 0, err: 0 }, known: [],
  set: { sim: 'std', face: 'std', multi: 'group', sub: true, vids: true, faces: true, batchSize: 0, notify: false },
  // large albums: the discovered files, how far the batches have got, the background bar and the face pass
  allFiles: [], batchOffset: 0, scanGen: 0, bg: AlbumScan.createScanState(), facePass: null, faceItems: new Set(),
};
const store = {
  get(k, d) { try { const v = localStorage.getItem('pt.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('pt.' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem('pt.' + k); } catch (e) { /* ignore */ } }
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
function fmtDur(s) { s = Math.round(s || 0); const m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); }

/* ---------- small storage on the device (IndexedDB) ---------- */
const DB = {
  db: null,
  async open() {
    if (this.db !== null) return this.db;
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('photo-tidy', 2);
        r.onupgradeneeded = () => { for (const name of ['cache', 'people', 'app_state']) if (!r.result.objectStoreNames.contains(name)) r.result.createObjectStore(name); };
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
  async all(s) { return (await this.run(s, 'readonly', o => o.getAll())) || []; },
  /* every key with its value, read in one transaction: [{ key, value }] */
  async allEntries(s) {
    const db = await this.open(); if (!db) return [];
    return new Promise(res => {
      try {
        const tx = db.transaction(s, 'readonly'), o = tx.objectStore(s), kr = o.getAllKeys(), vr = o.getAll();
        tx.oncomplete = () => { const keys = kr.result || [], vals = vr.result || []; res(keys.map((key, i) => ({ key, value: vals[i] }))); };
        tx.onerror = tx.onabort = () => res([]);
      } catch (e) { res([]); }
    });
  }
};


let wakeLock = null;
async function acquireWake() { try { if (navigator.wakeLock && !document.hidden) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* optional */ } }
async function releaseWake() { const lock = wakeLock; wakeLock = null; if (lock) try { await lock.release(); } catch (e) { /* already released */ } }
async function waitPaused(gen, pass) { while (S.paused && !S.cancel && (gen === undefined || gen === S.scanGen) && !(pass && pass.cancel)) await new Promise(r => setTimeout(r, 150)); }
/* Pixel statistics go to a small pool of workers; every task sends its own copy of the pixels, so tasks running
   side by side never share a buffer. If workers cannot start, the same numbers are worked out here. */
let workerPool;                       // undefined: not tried yet; null: unavailable
function getWorkerPool() {
  if (workerPool === undefined) {
    try { workerPool = typeof Worker === 'function' ? AlbumScan.createWorkerPool({ size: AlbumScan.poolSize(navigator.hardwareConcurrency), create: () => new Worker('worker.js') }) : null; }
    catch (e) { workerPool = null; }
    if (workerPool && !workerPool.size) workerPool = null;
  }
  return workerPool;
}
function closeWorkerPool() { if (workerPool) workerPool.terminate(); workerPool = undefined; }
async function fingerprintAsync(it, lane = MAIN_LANE) {
  fingerprint(it, lane);
  // read this task's pixels before the first await, so no other task can draw over them
  const pixels = ctxOf(lane.small).getImageData(0, 0, lane.small.width, lane.small.height), d = pixels.data;
  try {
    const pool = getWorkerPool(); if (!pool) throw new Error('unavailable');
    const copy = new Uint8ClampedArray(d);
    Object.assign(it, await pool.run({ type: 'analyze', width: pixels.width, height: pixels.height, pixels: copy }, [copy.buffer]));
  } catch (e) {
    if (workerPool && !workerPool.size) workerPool = null;
    let total = 0; const hist = Array(24).fill(0);
    for (let i = 0; i < d.length; i += 4) { total += .299*d[i] + .587*d[i+1] + .114*d[i+2]; for (let c = 0; c < 3; c++) hist[c*8+(d[i+c]>>5)]++; }
    it.luminance = total / (d.length / 4); it.histogram = hist.map(x => x / (d.length / 4));
  }
}
const dirApi = () => typeof window.showDirectoryPicker === 'function';
const canDir = () => dirApi() && !S.dirBlocked;
async function refreshHome() {
  const handle = await DB.get('app_state', 'lastDirHandle'), name = await DB.get('app_state', 'lastDirName');
  const saved = await DB.get('app_state', 'lastUndo');
  $('#undoBanner').hidden = !saved;
  if (saved) $('#undoBannerText').textContent = t('undoBanner', { f: saved.folderName, n: saved.log.length });
  const b = $('#lastDir'); b.hidden = !handle || !canDir(); b.textContent = t('lastDir', { f: name || '' });
  // Resuming only needs to read; write access is asked for when a move button is pressed.
  b.onclick = async () => {
    try {
      if (await handle.queryPermission({ mode: 'read' }) !== 'granted' && await handle.requestPermission({ mode: 'read' }) !== 'granted') { toast(t('needRead')); return; }
      S.source = { type: 'dir', root: handle }; startScan();
    } catch (e) { toast(t('lastDirFail')); }
  };
  const entries = await DB.allEntries('cache'); let bytes = 0; for (const entry of entries) { try { bytes += JSON.stringify(entry.value).length * 2; } catch (e) {} }
  $('#cacheInfo').textContent = t('cacheInfo', { n: entries.length, s: fmtBytes(bytes) });
  await renderResumeBanner(entries);
}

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
  set(text, frac) { $('#busyText').textContent = text; $('#busyBar').style.width = Math.round(frac * 100) + '%'; $('#busyBarBox').setAttribute('aria-valuenow', Math.round(frac * 100)); },
  hide() { const d = $('#busy'); if (d.open) d.close(); }
};
let toastTimer = 0;
function toast(msg) { const x = $('#toast'); x.textContent = msg; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { x.hidden = true; }, 2600); }

/* ---------- reading photos and videos ---------- */
const IMG_RE = /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i;
const VID_RE = /\.(mp4|m4v|mov|webm|ogv|ogg|3gp|3g2|mkv)$/i;
function isImageName(n) { return IMG_RE.test(n); }
function isVideoName(n) { return VID_RE.test(n); }
function isMediaName(n) { return IMG_RE.test(n) || (S.set.vids && VID_RE.test(n)); }
function kindOf(it, file) { return (isVideoName(it.name) || (file && (file.type || '').startsWith('video/'))) ? 'video' : 'photo'; }
/* Photos restored from the cache have no file until their folder is linked again. */
const hasLive = it => !!(it && (it.file || it.handle));
async function getFile(it) {
  if (it.file) return it.file;
  if (!it.handle) { const e = new Error('needs relink'); e.name = 'NeedRelinkError'; throw e; }
  return (it.file = await it.handle.getFile());
}
/* What to show for a photo without its file: the cached thumbnail, the poster, a face, or a warm placeholder card. */
const previewSrc = it => AlbumCacheResume.previewSrc(it);
/* Width and height from the file header (JPEG, PNG, HEIC/HEIF after rotation), so large photos can be decoded small. */
async function readDims(file) {
  if (AlbumHeicMeta.isHeifFile(file)) return AlbumHeicMeta.heifDims(file);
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
let heifModule;
async function decodeHeif(file) {
  if (!heifModule) heifModule = (async () => {
    if (!window.libheif) await loadScript('./vendor/libheif/libheif.js');
    return window.libheif({ locateFile: name => './vendor/libheif/' + name });
  })().catch(e => { heifModule = null; throw e; });
  const lib = await heifModule, decoder = new lib.HeifDecoder();
  const images = decoder.decode(new Uint8Array(await file.arrayBuffer()));
  const image = images.find(x => x.is_primary()) || images[0];
  if (!image) throw new Error('HEIF image missing');
  try {
    const canvas = cv(image.get_width(), image.get_height()), ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(canvas.width, canvas.height);
    if (!await new Promise(resolve => image.display(pixels, resolve))) throw new Error('HEIF decode failed');
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  } finally { images.forEach(x => x.free()); if (decoder.decoder) lib.heif_context_free(decoder.decoder); }
}
/* iPhone, iPad and Safari decode HEIC themselves; libheif is the fallback (and the only way elsewhere). */
const heifNative = AlbumHeicMeta.newNativeState(), tryNativeHeif = AlbumHeicMeta.likelyNativeHeif(navigator.userAgent, navigator.maxTouchPoints);
async function decode(file, maxSide, dims) {
  if (AlbumHeicMeta.isHeifFile(file)) return AlbumHeicMeta.decodeHeic({ file, maxSide, dims, tryNative: tryNativeHeif, state: heifNative, libheif: decodeHeif,
    native: f => createImageBitmap(f, { imageOrientation: 'from-image' }),
    resize: (src, w, h) => w ? createImageBitmap(src, { resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' }) : createImageBitmap(src) });
  const opt = { imageOrientation: 'from-image' };
  if (maxSide && dims && Math.max(dims.w, dims.h) > maxSide) {
    if (dims.w >= dims.h) opt.resizeWidth = maxSide; else opt.resizeHeight = maxSide;
    opt.resizeQuality = 'medium';
  }
  try { return await createImageBitmap(file, opt); } catch (e) { return await createImageBitmap(file); }
}
/* Grab a few frames from a video; throws if the browser cannot decode it (e.g. some HEVC .mov). */
async function videoFrames(file, fracs) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  const url = URL.createObjectURL(file); v.src = url;
  const once = (ev, ms) => new Promise((res, rej) => {
    const ok = () => { clean(); res(); }, bad = () => { clean(); rej(new Error(ev)); }, to = setTimeout(bad, ms);
    function clean() { clearTimeout(to); v.removeEventListener(ev, ok); v.removeEventListener('error', bad); }
    v.addEventListener(ev, ok, { once: true }); v.addEventListener('error', bad, { once: true });
  });
  try {
    await once('loadedmetadata', 15000);
    const W = v.videoWidth, H = v.videoHeight; let dur = v.duration;
    if (!W || !H) throw new Error('nodim');
    if (!isFinite(dur) || dur <= 0) dur = 0;
    const times = dur > 0 ? fracs.map(f => Math.min(dur * f, Math.max(0, dur - 0.05))) : fracs.map((_, i) => i * 0.4);
    const frames = [];
    for (const tt of times) {
      try { v.currentTime = tt; await once('seeked', 6000); } catch (e) { /* use the current frame */ }
      const c = cv(W, H); c.getContext('2d').drawImage(v, 0, 0, W, H); frames.push(c);
    }
    if (!frames.length) throw new Error('noframe');
    return { W, H, dur, frames };
  } finally { v.removeAttribute('src'); try { v.load(); } catch (e) { /* ignore */ } URL.revokeObjectURL(url); }
}
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const faceC = cv(96, 96), padC = cv(8, 8), posterC = cv(8, 8);
/* A lane is one set of working canvases. Each scan task draws only into its own lane, so tasks running at the
   same time never overwrite each other's pixels: lanes 1..n for the fast scan, FACE_LANE for the face pass. */
const newLane = () => ({ work: cv(8, 8), small: cv(8, 8), tA: cv(72, 64), tB: cv(64, 64) });
const MAIN_LANE = newLane(), FACE_LANE = newLane(), scanLanes = [];
const scanLane = n => scanLanes[n] || (scanLanes[n] = newLane());
const ctxOf = c => c.getContext('2d', { willReadFrequently: true });
function intoWork(source, w, h, lane = MAIN_LANE) {
  const work = lane.work, sc = Math.min(1, 1024 / Math.max(w, h));
  work.width = Math.max(8, Math.round(w * sc)); work.height = Math.max(8, Math.round(h * sc));
  ctxOf(work).drawImage(source, 0, 0, work.width, work.height);
}
function posterFrom(source, w, h) {
  const sc = Math.min(1, 360 / Math.max(w, h));
  posterC.width = Math.max(8, Math.round(w * sc)); posterC.height = Math.max(8, Math.round(h * sc));
  posterC.getContext('2d').drawImage(source, 0, 0, posterC.width, posterC.height);
  return posterC.toDataURL('image/jpeg', 0.72);
}
/* A tiny JPEG (long side 160 px, a few KB) kept in the cache, so a reloaded album shows pictures without its files. */
const cacheThumbC = cv(8, 8);
function makeCacheThumb(canvas) {
  try {
    const sc = Math.min(1, 160 / Math.max(canvas.width, canvas.height));
    cacheThumbC.width = Math.max(8, Math.round(canvas.width * sc)); cacheThumbC.height = Math.max(8, Math.round(canvas.height * sc));
    cacheThumbC.getContext('2d').drawImage(canvas, 0, 0, cacheThumbC.width, cacheThumbC.height);
    return cacheThumbC.toDataURL('image/jpeg', 0.62);
  } catch (e) { return null; }
}

function showScan(lane = MAIN_LANE) {   // the photo being looked at, on the scanning screen
  if (S.step !== 'scan') return;
  const work = lane.work, c = $('#scanCv'), s = c.width, r = Math.max(s / work.width, s / work.height), w = work.width * r, h = work.height * r;
  c.getContext('2d').drawImage(work, (s - w) / 2, (s - h) / 2, w, h);
}
function fingerprint(it, lane = MAIN_LANE) {
  const { work, small, tA, tB } = lane;
  showScan(lane);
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
async function findFaces(lane = MAIN_LANE) {
  const work = lane.work;
  if (S.engine === 'insightface') return AlbumInsightFace.detect(work);
  const out = [], run = (src, conf) => faceapi.detectAllFaces(src, new faceapi.SsdMobilenetv1Options({ minConfidence: conf, maxResults: 40 })).withFaceLandmarks().withFaceDescriptors();
  let src = work, dets = await run(work, 0.15);
  // A face that fills the frame (a close selfie) scores low; a second look with a margin around the image finds it.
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
function dedupeFaces(list) {                 // one video shows the same person in many frames: keep one per person
  const kept = [];
  for (const f of list.sort((a, b) => b.area - a.area)) { if (kept.some(k => dist(k.desc, f.desc) < (S.engine === 'insightface' ? 0.5 : 0.4))) continue; kept.push(f); }   // cosine distance (InsightFace) vs. euclidean distance (face-api)
  return kept;
}
/* Cache records are keyed by face engine, because face descriptors from different engines cannot be compared. */
const cacheKeyFor = (it, engine) => (engine === 'insightface' ? 'face_v2_if_' : 'face_v2_fa_') + it.kind + '|' + it.path + '|' + it.size + '|' + it.mtime;
const engineDim = () => S.engine === 'insightface' ? 512 : 128;
/* Cached faces count only when they came from the engine that is loaded now. */
const usableFaces = c => S.set.faces && S.faceReady && c && c.engine === S.engine && Array.isArray(c.faces) ? c.faces : null;
function fastFields(it, prev) { return { v: CACHE_V, engine: S.engine, dim: engineDim(), w: it.w, h: it.h, sharp: it.sharp, luminance: it.luminance, histogram: it.histogram, hi: it.hi, lo: it.lo, gray: it.gray, dur: it.dur, poster: it.poster,
  name: it.name, path: it.path, size: it.size, mtime: it.mtime, kind: it.kind, dateTime: it.dateTime, exif: it.exif, thumb: it.cachedThumb || (prev && prev.thumb) || it.poster || null }; }
/* Phase 1 (wantFaces false): date, place, size, sharpness, colour and hashes. Faces come later in the background. */
async function analyze(it, wantFaces, lane = MAIN_LANE) {
  let file;
  try { file = await getFile(it); } catch (e) { it.err = true; return; }
  it.size = file.size; it.mtime = file.lastModified; it.kind = kindOf(it, file);
  it.exif = AlbumHeicMeta.hasExifFile(file) ? await readExif(file) : {};
  it.dateTime = it.exif.dateTime || file.lastModified;
  const key = it.cacheKey = cacheKeyFor(it, S.engine);
  const c = await DB.get('cache', key), current = c && c.v === CACHE_V ? c : null;
  if (current && (current.faces || !wantFaces)) {
    it.w = c.w; it.h = c.h; it.sharp = c.sharp; it.hi = c.hi; it.lo = c.lo; it.gray = c.gray; it.dur = c.dur; it.poster = c.poster;
    it.luminance = c.luminance; it.histogram = c.histogram; it.categories = c.categories; it.sceneVec = c.sceneVec; it.faces = usableFaces(c); it.cachedThumb = c.thumb || null;
    // records from v3.4.0 have no name, date or thumbnail yet, and HEIC records before v3.4.3 have no EXIF or true size:
    // add the cheap fields now (faces and everything else stay as they are) so a later resume has them
    const dims = AlbumHeicMeta.isHeifFile(file) && it.kind === 'photo' ? await readDims(file) : null; if (dims) { it.w = dims.w; it.h = dims.h; }
    if (!c.name || !c.path || c.dateTime !== it.dateTime || JSON.stringify(c.exif || {}) !== JSON.stringify(it.exif) || c.w !== it.w || c.h !== it.h)
      DB.put('cache', key, { ...c, name: it.name, path: it.path, size: it.size, mtime: it.mtime, kind: it.kind, dateTime: it.dateTime, exif: it.exif, w: it.w, h: it.h });
    return;
  }
  if (it.kind === 'video') {
    let info;
    try { info = await videoFrames(file, wantFaces ? [0.1, 0.35, 0.6, 0.85] : [0.5]); } catch (e) { it.err = true; return; }
    const { W, H, dur, frames } = info, mid = frames[Math.floor(frames.length / 2)] || frames[0];
    it.w = W; it.h = H; it.dur = dur;
    intoWork(mid, W, H, lane); await fingerprintAsync(it, lane); it.poster = posterFrom(mid, W, H); it.cachedThumb = makeCacheThumb(lane.work);
    it.faces = null;
    if (wantFaces) {
      const got = [];
      for (const fr of frames) { intoWork(fr, W, H, lane); try { for (const f of await findFaces(lane)) got.push(f); } catch (e) { /* skip frame */ } }
      it.faces = dedupeFaces(got);
    }
  } else {
    let bmp;
    try { const dims = await readDims(file); bmp = await decode(file, 1280, dims); it.w = dims ? dims.w : bmp.width; it.h = dims ? dims.h : bmp.height; }
    catch (e) { it.err = true; return; }
    intoWork(bmp, bmp.width, bmp.height, lane); if (bmp.close) bmp.close();
    await fingerprintAsync(it, lane); it.dur = 0; it.poster = null; it.faces = null; it.cachedThumb = makeCacheThumb(lane.work);
    if (wantFaces) { try { it.faces = await findFaces(lane); } catch (e) { it.faces = []; } }
  }
  // keep faces already in the cache: a fast pass must never throw away earlier face work
  const kept = it.faces == null && current && current.faces ? current : null;
  if (it.faces == null && kept) it.faces = usableFaces(kept);
  DB.put('cache', key, { ...(c || {}), ...fastFields(it, c), engine: kept ? kept.engine : S.engine, dim: kept ? kept.dim : engineDim(), faces: it.faces != null ? it.faces : kept ? kept.faces : null });
}
/* Phase 2: faces for one item already analysed by Phase 1, saved straight into the cache. */
async function analyzeFaces(it) {
  const key = cacheKeyFor(it, S.engine), c = await DB.get('cache', key), current = c && c.v === CACHE_V ? c : null;
  if (current && current.engine === S.engine && Array.isArray(current.faces)) { it.faces = current.faces; return; }
  if (!hasLive(it)) return;
  const file = await getFile(it);
  if (it.kind === 'video') {
    const { W, H, frames } = await videoFrames(file, [0.1, 0.35, 0.6, 0.85]), got = [];
    for (const fr of frames) { intoWork(fr, W, H, FACE_LANE); try { for (const f of await findFaces(FACE_LANE)) got.push(f); } catch (e) { /* skip frame */ } }
    it.faces = dedupeFaces(got);
  } else {
    const bmp = await decode(file, 1280, await readDims(file));
    intoWork(bmp, bmp.width, bmp.height, FACE_LANE); if (bmp.close) bmp.close();
    try { it.faces = await findFaces(FACE_LANE); } catch (e) { it.faces = []; }
    if (!it.cachedThumb && !(current && current.thumb)) it.cachedThumb = makeCacheThumb(FACE_LANE.work);
  }
  if (current && !current.thumb) current.thumb = it.cachedThumb || it.poster || null;   // keep (or add) the small cache thumbnail
  await DB.put('cache', key, { ...fastFields(it), ...(current || {}), v: CACHE_V, engine: S.engine, dim: engineDim(), faces: it.faces });
}

/* Read EXIF from a bounded JPEG header or the HEIC/HEIF Exif item; malformed metadata is ignored. */
const readExif = file => AlbumHeicMeta.readExif(file);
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
  try { await AlbumInsightFace.init(); S.engine = 'insightface'; S.faceReady = true; return true; } catch (e) { console.warn('InsightFace unavailable; falling back', e); }
  try {
    if (!window.faceapi) await loadScript('vendor/face-api.js');
    const tf = faceapi.tf;
    let ok = false; try { ok = await tf.setBackend('webgl'); } catch (e) { ok = false; }
    if (!ok) await tf.setBackend('cpu');
    await tf.ready();
    await Promise.all([loadNet(faceapi.nets.ssdMobilenetv1, 'ssd_mobilenetv1_model'), loadNet(faceapi.nets.faceLandmark68Net, 'face_landmark_68_model'), loadNet(faceapi.nets.faceRecognitionNet, 'face_recognition_model')]);
    S.engine = 'face-api'; S.faceReady = true; return true;
  } catch (e) { console.warn('face model', e); return false; }
}

/* ---------- step 1 and 2: pick, then scan ---------- */
async function* walk(dir, path) {
  for await (const [name, h] of dir.entries()) {
    if (h.kind === 'file') { if (isMediaName(name)) yield { name, handle: h, parent: dir, path: path + name }; }
    else if (S.set.sub && !name.startsWith('.') && !(path === '' && SKIP_ROOT.has(name))) yield* walk(h, path + name + '/');
  }
}
async function pickDir() {
  if (S.picking) return;                 // a second click while the picker is open would throw NotAllowedError
  S.picking = true; let root;
  try { root = await window.showDirectoryPicker({ mode: 'read' }); }
  catch (e) {
    const name = e && e.name;
    if (name === 'AbortError') return;
    let framed = false; try { framed = window.top !== window; } catch (err) { framed = true; }
    if (name === 'SecurityError' && framed) { S.dirBlocked = true; renderPick(); return; }
    toast(t(name === 'NotAllowedError' ? 'pickNotAllowed' : 'pickFailed')); return;
  } finally { S.picking = false; }
  S.source = { type: 'dir', root };
  try { await DB.put('app_state', 'lastDirHandle', root); await DB.put('app_state', 'lastDirName', root.name); } catch (e) { console.warn('remember folder', e); }
  startScan();
}
function pickFiles(list) {
  const files = [...list].filter(f => { const ty = f.type || ''; return ty.startsWith('image/') || isImageName(f.name) || (S.set.vids && (ty.startsWith('video/') || isVideoName(f.name))); });
  if (!files.length) return;
  S.source = { type: 'files', files }; startScan();
}
function scanProgress(frac, line, file) {
  $('#scanBar').style.width = Math.round(frac * 100) + '%'; $('#scanBarBox').setAttribute('aria-valuenow', Math.round(frac * 100));
  $('#scanLine').textContent = line; $('#scanFile').textContent = file || ''; updateProjectControls();
}
function setPaused(on) {
  S.paused = on;
  for (const b of [$('#pauseBtn'), $('#bgPauseBtn')]) { b.textContent = t(on ? 'resume' : 'pause'); b.setAttribute('aria-pressed', String(on)); }
  renderBgBar();
}
function togglePause() { const on = !S.paused; if (on) { S.pausedAt = Date.now(); saveSessionSnapshot(); } else S.pauseTime += Date.now() - (S.pausedAt || Date.now()); setPaused(on); }
/* Stop button: in Phase 1 keep what is scanned so far (the rest waits as a next batch); in Phase 2 stop the face pass. */
function stopActive() { if (S.scanning) S.cancel = true; else if (S.facePass) S.facePass.cancel = true; if (S.paused) togglePause(); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const liveGen = gen => gen === S.scanGen;
/* Cancel both phases and wait until neither touches the project any more. */
async function stopBackground() {
  S.cancel = true; S.paused = false; if (S.facePass) S.facePass.cancel = true;
  while (S.scanning || S.facePass) await sleep(50);
  S.cancel = false; setPaused(false);
}
async function startScan() {
  if (S.scanning || S.starting) return;
  S.starting = true;
  try { if (S.facePass) { S.scanGen++; await stopBackground(); } } finally { S.starting = false; }
  if (S.scanning) return;
  S.scanning = true; const gen = ++S.scanGen;
  resetRun(); S.cancel = false; setPaused(false); S.bg = { ...AlbumScan.createScanState(), phase: 'fast', found: 0 }; S.scanStarted = Date.now(); S.pauseTime = 0; S.etaAt = 0; $('#scanEta').textContent = '';
  acquireWake(); primeChime(); go('scan'); scanProgress(0, t('collecting', { n: 0 }));
  try {
    const items = [];
    if (S.source.type === 'dir') {
      try { for await (const it of walk(S.source.root, '')) { await waitPaused(); it.pathKind = 'dir'; items.push(it); if (items.length % 25 === 0) { S.bg.found = items.length; scanProgress(0, t('collecting', { n: items.length })); renderBgBar(); } if (S.cancel || !liveGen(gen)) break; } }
      catch (e) { console.warn('walk', e); }
    } else {
      const seen = new Map();
      for (const f of S.source.files) { const k = seen.get(f.name) || 0; seen.set(f.name, k + 1); items.push({ name: f.name, file: f, path: f.webkitRelativePath || (k ? f.name + '#' + k : f.name), pathKind: f.webkitRelativePath ? 'relative' : k ? 'synthetic' : 'name' }); }
    }
    if (!liveGen(gen)) return;
    if (S.cancel) { go('pick'); toast(t('scanStopped')); return; }
    items.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    items.forEach((it, i) => { it.id = i; });
    S.allFiles = items; S.batchOffset = 0;
    if (!items.length) { go('pick'); await tell(t('scanTitle'), t('scanNone')); return; }
    await scanBatch(gen);
  } catch (e) {
    console.warn('scan', e); if (liveGen(gen)) toast(t('scanError'));
  } finally {
    S.scanning = false;
    if (liveGen(gen)) { S.cancel = false; if (S.bg.phase === 'fast') { S.bg.phase = null; stopBgTimer(); } if (!S.facePass) { setPaused(false); releaseWake(); } if (S.step === 'scan' && !S.facePass) go(S.analyzed ? 'timeline' : 'pick'); renderBgBar(); }
  }
}
/* "Scan the next batch": add the next slice of the discovered files to the open project. */
async function scanNextBatch() {
  if (S.scanning || S.starting || S.batchOffset >= S.allFiles.length) return;
  S.starting = true;
  try { if (S.facePass) await stopBackground(); } finally { S.starting = false; }
  if (S.scanning) return;
  S.scanning = true; const gen = S.scanGen;
  S.cancel = false; setPaused(false); S.bg = { ...AlbumScan.createScanState(), minimized: S.step !== 'scan' && S.step !== 'pick' };
  acquireWake(); primeChime(); if (!S.bg.minimized) go('scan'); renderNextBatch();
  try { await scanBatch(gen); }
  catch (e) { console.warn('scan batch', e); if (liveGen(gen)) toast(t('scanError')); }
  finally {
    S.scanning = false;
    if (liveGen(gen)) { S.cancel = false; if (S.bg.phase === 'fast') { S.bg.phase = null; stopBgTimer(); } if (!S.facePass) { setPaused(false); releaseWake(); } if (S.step === 'scan' && !S.facePass) go('timeline'); renderBgBar(); }
  }
}
/* Phase 1 over the next slice, then groups, places, timeline and similar right away; faces follow in Phase 2. */
async function scanBatch(gen) {
  const range = AlbumScan.batchRange(S.allFiles.length, S.batchOffset, S.set.batchSize), batch = S.allFiles.slice(range.start, range.end);
  const bg = S.bg; Object.assign(bg, { phase: 'fast', done: 0, total: batch.length, started: Date.now(), fresh: 0, lastRefresh: Date.now() }); S.pauseTime = 0;
  const videoLock = AlbumScan.createMutex(), isVideo = it => isVideoName(it.name) || (it.file && (it.file.type || '').startsWith('video/'));
  bgProgress(); startBgTimer();
  const done = new Set();
  await AlbumScan.runBounded(batch.length, AlbumScan.poolSize(navigator.hardwareConcurrency), async (i, n) => {
    await waitPaused(gen); if (S.cancel || !liveGen(gen)) return;
    const it = batch[i], lane = scanLane(n); done.add(i);
    try { await (isVideo(it) ? videoLock.run(() => analyze(it, false, lane)) : analyze(it, false, lane)); } catch (e) { console.warn('analyze', e); it.err = true; }
    if (!liveGen(gen)) return;
    S.items.push(it); S.byId.set(it.id, it); bg.done++; bg.fresh++; bg.file = it.path;
    if (bg.done % 50 === 0) saveSessionSnapshot();
    bgProgress(); if (bg.done % 8 === 0) await sleep(0);
  }, { shouldStop: () => S.cancel || !liveGen(gen) });
  if (!liveGen(gen)) return;
  // whatever a stop left unscanned moves to the front of what is left, ready for the next batch
  const left = batch.filter((_, i) => !done.has(i));
  if (left.length) S.allFiles.splice(range.start, batch.length, ...batch.filter((_, i) => done.has(i)), ...left);
  S.batchOffset = range.start + done.size;
  const stopped = S.cancel;
  S.items.sort((a, b) => a.id - b.id);
  saveSessionSnapshot();
  if (S.step === 'scan') scanProgress(1, t('grouping'));
  await buildGroups(); if (!liveGen(gen)) return;
  syncFaces(); await loadKnown(); if (!liveGen(gen)) return;
  buildClusters();
  S.facesDone = !!S.set.faces;
  bg.phase = null; bg.fresh = 0; stopBgTimer();
  S.analyzed = S.items.some(it => !it.err);
  if (!S.analyzed) {
    if (stopped && !S.items.length) { S.allFiles = []; S.batchOffset = 0; go('pick'); toast(t('scanStopped')); return; }
    go('pick'); await tell(t('scanTitle'), t('scanNone')); return;
  }
  if (S.step === 'scan') go('timeline'); else refreshViews(true);
  if (!stopped) notifyDone('fast', bg.done);
  if (!stopped && S.set.faces) startFacePass();
  renderNextBatch();
}
/* Phase 2: one item at a time so memory and GPU stay steady; the People view updates as faces arrive. */
async function startFacePass() {
  if (S.facePass || !S.set.faces) return;
  const gen = S.scanGen, pass = S.facePass = { gen, cancel: false }, bg = S.bg;
  Object.assign(bg, { phase: 'faces', done: 0, total: 0, started: Date.now(), fresh: 0, file: '' }); S.pauseTime = 0;
  acquireWake(); bgProgress(); startBgTimer();
  let finished = false;
  try {
    if (!S.faceReady) {
      // the model can take a while to download; a stop or reset must not wait for it
      let loaded = false; const load = loadFaceApi().finally(() => { loaded = true; });
      const ok = await Promise.race([load, (async () => { while (!loaded && !pass.cancel && liveGen(gen)) await sleep(100); return false; })()]);
      if (!liveGen(gen) || pass.cancel) return;
      if (!ok) { S.facesDone = false; toast(t('bgFacesModelFail')); return; }
    }
    S.facesDone = true;
    const todo = S.items.filter(it => it.faces == null && !it.err && !it.gone);   // analyzeFaces skips photos restored from the cache without a file
    bg.total = todo.length; bg.started = Date.now(); bgProgress();
    for (let i = 0; i < todo.length; i++) {
      await waitPaused(gen, pass); if (pass.cancel || !liveGen(gen)) break;
      const it = todo[i]; bg.file = it.path;
      try { await analyzeFaces(it); } catch (e) { console.warn('faces', e); it.faces = []; }
      if (!liveGen(gen)) return;
      bg.done++; bg.fresh++; bgProgress();
      if (bg.done % 12 === 0) reclusterPeople();
      if (i % 4 === 3) await sleep(0);
    }
    if (!liveGen(gen)) return;
    reclusterPeople(true); finished = !pass.cancel;
  } catch (e) { console.warn('face pass', e); }
  finally {
    if (S.facePass === pass) S.facePass = null;
    if (liveGen(gen)) {
      bg.phase = null; bg.fresh = 0; stopBgTimer(); if (!S.scanning) { setPaused(false); releaseWake(); }
      if (S.step === 'scan' && !S.scanning) go(S.clusters.length ? 'people' : 'timeline'); else refreshViews(true);
      if (finished) notifyDone('faces', bg.done);
      renderNextBatch();
    }
  }
}
/* Faces join S.faces in arrival order, so face ids (and the names typed for them) stay put between re-clusters. */
function syncFaces() {
  let added = 0;
  for (const it of S.items) {
    if (!it.faces || S.faceItems.has(it.id)) continue;
    S.faceItems.add(it.id);
    for (const f of it.faces) { S.faces.push({ fid: S.faces.length, itemId: it.id, desc: f.desc, thumb: f.thumb, area: f.area, off: false }); added++; }
  }
  return added;
}
function reclusterPeople(force) {
  if (!syncFaces() && !force) return;
  buildClusters(); renderKnownCount();
  if (S.step === 'people' && viewIsCalm()) { renderPeople(); S.bg.fresh = 0; S.bg.lastRefresh = Date.now(); }
  renderBgBar();
}
function resetRun() {
  S.manualOverrides.clear(); S.selected.clear(); S.pendingDelete.clear(); S.selectMode = false; S.items = []; S.byId = new Map(); S.groups = []; S.del = new Set(); S.reviewedDel = new Set(); S.faces = []; S.faceItems = new Set(); S.clusters = []; S.analyzed = false; S.showSingles = false;
  S.log = []; S.stats = { del: 0, ppl: 0, copies: 0, err: 0 }; S.shownGroups = 0; S.allFiles = []; S.batchOffset = 0;
}

/* ---------- background scan bar, refresh and finish reminder ---------- */
const bgActive = () => !!(S.bg && S.bg.phase);
/* Nothing open on top of the view and nobody typing: safe to redraw it. */
function viewIsCalm() {
  const a = document.activeElement, tag = a && a.tagName;
  return $('#lightbox').hidden && !$$('dialog').some(d => d.open) && !(a && a.closest && a.closest('main') && (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA'));
}
/* Redraw the open view with what is analysed so far, keeping the scroll position and any open lightbox. */
async function refreshViews(force) {
  const bg = S.bg; if (bg) { bg.fresh = 0; bg.lastRefresh = Date.now(); }
  if (S.step === 'scan' || S.step === 'pick') { renderBgBar(); return; }
  if (force || S.step === 'similar' || S.step === 'organize') await buildGroups();
  if (syncFaces() || force) buildClusters();
  const y = window.scrollY; render(); if (y) window.scrollTo(0, y);
  renderBgBar();
}
function maybeAutoRefresh() {
  const bg = S.bg; if (!bgActive() || S.step === 'scan' || S.step === 'pick') return;
  const due = AlbumScan.shouldAutoRefresh({ fresh: bg.fresh, sinceMs: Date.now() - bg.lastRefresh, lightboxOpen: !$('#lightbox').hidden, modalOpen: $$('dialog').some(d => d.open), typing: !viewIsCalm(), scrolled: window.scrollY > 240 });
  if (due) refreshViews(false);
}
let bgTimer = 0;
function startBgTimer() { stopBgTimer(); bgTimer = setInterval(maybeAutoRefresh, AlbumScan.REFRESH_EVERY_MS); }
function stopBgTimer() { clearInterval(bgTimer); bgTimer = 0; }
/* One place updates both the scanning screen and the background bar. */
function bgProgress() {
  const bg = S.bg; if (!bg) return;
  const frac = bg.total ? bg.done / bg.total : 0;
  if (S.step === 'scan') {
    const line = bg.phase === 'faces' ? (bg.total ? t('bgFacesLine', { i: Math.min(bg.done + 1, bg.total), n: bg.total }) : t('loadingModel')) : t('scanning', { i: Math.min(bg.done + 1, bg.total), n: bg.total });
    scanProgress(frac, line, bg.file || '');
    if (bg.done && Date.now() - S.etaAt > 2000) { S.etaAt = Date.now(); $('#scanEta').textContent = etaText(); }
  }
  renderBgBar();
  if (bg.fresh >= AlbumScan.REFRESH_EVERY_ITEMS) maybeAutoRefresh();
}
function etaText() {
  const bg = S.bg, sec = AlbumScan.etaSeconds(Date.now() - bg.started - (S.pauseTime || 0), bg.done, bg.total);
  return bg.done && sec ? t('eta', { m: Math.floor(sec / 60), s: sec % 60 }) : '';
}
function renderBgBar() {
  const bar = $('#bgScanBar'); if (!bar) return;
  const bg = S.bg, show = bgActive() && S.step !== 'scan';
  bar.hidden = !show; if (!show) return;
  const pct = bg.total ? Math.round(bg.done / bg.total * 100) : 0;
  $('#bgScanPhase').textContent = t(AlbumScan.phaseKey(bg.phase, S.paused));
  $('#bgScanPhase').dataset.phase = S.paused ? 'paused' : bg.phase;
  $('#bgScanFill').style.width = pct + '%'; $('#bgScanTrack').setAttribute('aria-valuenow', String(pct));
  $('#bgScanCount').textContent = !bg.total ? t(bg.phase === 'faces' ? 'loadingModel' : 'collecting', { n: bg.found || 0 }) : bg.done + ' / ' + bg.total;
  $('#bgScanEta').textContent = S.paused ? '' : etaText();
  const pill = $('#bgScanRefreshBtn'); pill.hidden = !(bg.fresh > 0); if (bg.fresh > 0) pill.textContent = t('bgNewItems', { n: bg.fresh });
}
function minimizeScan() {
  const bg = S.bg; if (!bgActive() && !S.scanning) return;
  bg.minimized = true;
  // open the album with everything analysed so far; the scan keeps going underneath
  S.analyzed = true;
  syncFaces(); buildClusters();
  bg.fresh = 0; bg.lastRefresh = Date.now();
  go('timeline'); renderBgBar();
}
function expandScan() { if (!bgActive() && !S.scanning) return; S.bg.minimized = false; go('scan'); bgProgress(); }
/* Show "N photos still unscanned" on the album views once a batch is done. */
function renderNextBatch() {
  const box = $('#nextBatchBanner'); if (!box) return;
  const remaining = Math.max(0, (S.allFiles || []).length - (S.batchOffset || 0));
  const albumView = S.analyzed && S.step !== 'pick' && S.step !== 'scan';
  const missingFaces = S.set.faces && !S.facePass && !S.scanning && S.facesDone !== false ? S.items.filter(it => it.faces == null && !it.err && !it.gone && hasLive(it)).length : 0;
  box.hidden = !(albumView && !S.scanning && (remaining > 0 || missingFaces > 0));
  if (box.hidden) return;
  const next = $('#scanNextBatchBtn'); next.hidden = !remaining;
  next.textContent = t('nextBatchBtn', { n: remaining, m: AlbumScan.nextBatchCount(remaining, S.set.batchSize) });
  const faces = $('#resumeFacesBtn'); faces.hidden = !missingFaces;
  faces.textContent = t('bgResumeFaces', { n: missingFaces });
}
let chimeCtx = null;
/* Create the audio context during a click so the chime may play later. */
function primeChime() {
  if (!S.set.notify) return;
  try { const AC = window.AudioContext || window.webkitAudioContext; if (AC && !chimeCtx) chimeCtx = new AC(); if (chimeCtx && chimeCtx.state === 'suspended') chimeCtx.resume().catch(() => {}); } catch (e) { chimeCtx = null; }
}
/* A soft two-note chime made on the spot: no audio file to fetch. */
function playChime() {
  try {
    primeChime(); const ac = chimeCtx; if (!ac) return;
    const now = ac.currentTime + 0.02;
    for (const [freq, at] of [[659.25, 0], [880, 0.2]]) {
      const osc = ac.createOscillator(), gain = ac.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + at);
      gain.gain.setValueAtTime(0.0001, now + at); gain.gain.exponentialRampToValueAtTime(0.16, now + at + 0.04); gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 1.1);
      osc.connect(gain); gain.connect(ac.destination); osc.start(now + at); osc.stop(now + at + 1.15);
    }
  } catch (e) { /* sound is optional */ }
}
function notifyDone(kind, n) {
  if (!S.set.notify) return;
  playChime();
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !document.hidden) return;
    const title = t(kind === 'faces' ? 'notifyFacesTitle' : 'notifyFastTitle'), body = t(kind === 'faces' ? 'notifyFacesBody' : 'notifyFastBody', { n });
    try { new Notification(title, { body, icon: 'icons/icon-192.png', tag: 'album-keeper-scan' }); }
    catch (e) { navigator.serviceWorker?.getRegistration?.().then(r => r && r.showNotification(title, { body, icon: 'icons/icon-192.png', tag: 'album-keeper-scan' })).catch(() => {}); }
  } catch (e) { /* notifications are optional */ }
}

/* ---------- similar photos and videos ---------- */
function pop32(x) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
function better(a, b) {
  if (a.kind === 'video' && b.kind === 'video' && Math.abs((a.dur || 0) - (b.dur || 0)) > 0.5) return (a.dur || 0) > (b.dur || 0);
  const pa = a.w * a.h, pb = b.w * b.h;
  if (pa > pb * 1.1) return true; if (pb > pa * 1.1) return false;
  if (Math.abs(a.sharp - b.sharp) > 0.1 * Math.max(a.sharp, b.sharp)) return a.sharp > b.sharp;
  if (a.size !== b.size) return a.size > b.size;
  return a.path < b.path;
}
/* Group shots: a clearly larger original (e.g. vs. a LINE-compressed copy) wins first; similar sizes are ranked by faces. */
function groupShotOrder(a, b) {
  const pa = (a.w || 0) * (a.h || 0), pb = (b.w || 0) * (b.h || 0);
  if (pa > pb * 1.3 || pb > pa * 1.3) return pb - pa;
  return (b.faceQuality?.totalScore || 0) - (a.faceQuality?.totalScore || 0) || (better(a, b) ? -1 : 1);
}
async function buildGroups() {
  const [maxHam, maxGrey] = SIM_T[S.set.sim];
  const L = S.items.filter(it => !it.err && !it.gone && it.gray), n = L.length, par = new Int32Array(n).map((_, i) => i);
  const find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  for (let i = 0; i < n; i++) {
    const a = L[i];
    for (let j = i + 1; j < n; j++) {
      const b = L[j];
      if (a.kind !== b.kind) continue;
      if (pop32(a.hi ^ b.hi) + pop32(a.lo ^ b.lo) > maxHam) continue;
      if (a.kind === 'video') { const da = a.dur || 0, db = b.dur || 0; if (Math.abs(da - db) > Math.max(1, 0.1 * Math.max(da, db))) continue; }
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
    const hasFaces = arr.some(x => x.faces?.length);
    if (hasFaces) { for (const it of arr) it.faceQuality = AlbumInsightFace.scorePhotoFaces(it.faces || [], it.faces?.[0]?.sourceWidth || it.w, it.faces?.[0]?.sourceHeight || it.h); arr.sort(groupShotOrder); }
    const exact = arr.every(x => x.size === arr[0].size && x.hi === arr[0].hi && x.lo === arr[0].lo);
    S.groups.push({ ids: arr.map(x => x.id), keep: arr[0].id, exact, hasFaces });
    for (let k = 1; k < arr.length; k++) S.del.add(arr[k].id);
  }
  for (const [id, selected] of S.manualOverrides) { if (S.groups.some(g => g.ids.includes(id))) { if (selected) S.del.add(id); else S.del.delete(id); } }
  S.groups.sort((a, b) => b.ids.length - a.ids.length || a.ids[0] - b.ids[0]);
}

/* lazy thumbnails */
const thumbQ = []; let thumbBusy = 0;
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); thumbQ.push(e.target); pump(); } }, { rootMargin: '400px' }) : null;
function pump() { while (thumbBusy < 2 && thumbQ.length) { thumbBusy++; drawThumb(thumbQ.shift()).finally(() => { thumbBusy--; pump(); }); } }
function loadImg(src) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; }); }
async function drawThumb(c) {
  const it = S.byId.get(+c.dataset.id); if (!it) return;
  try {
    let src, sw, sh;
    if (!hasLive(it)) { src = await loadImg(previewSrc(it)); sw = src.width; sh = src.height; }
    else if (it.kind === 'video') { if (!it.poster) return; src = await loadImg(it.poster); sw = src.width; sh = src.height; }
    else { src = await decode(await getFile(it), 360, it.w ? { w: it.w, h: it.h } : null); sw = src.width; sh = src.height; }
    const s = c.width, r = Math.max(s / sw, s / sh), w = sw * r, h = sh * r;
    c.getContext('2d').drawImage(src, (s - w) / 2, (s - h) / 2, w, h); if (src.close) src.close();
  } catch (e) { /* leave the grey placeholder */ }
}
function watchThumb(c) { if (io) io.observe(c); else { thumbQ.push(c); pump(); } }
let lbUrls = [], lbIds = [], lbIndex = 0, lbCompare = false, lbGeneration = 0, lbHistory = false, lbReturnFocus = null;
function releaseLightboxMedia() {
  $('#lbVideo').pause(); $('#lbVideo').removeAttribute('src'); $('#lbVideo').load();
  $('#lbImg').removeAttribute('src'); $('#lbCompare').removeAttribute('src');
  lbUrls.forEach(url => URL.revokeObjectURL(url)); lbUrls = [];
}
async function lightboxUrl(it) {
  if (!hasLive(it)) return previewSrc(it);   // a data: URL; releasing it is harmless
  const file = await getFile(it);
  if (AlbumHeicMeta.isHeifFile(file)) {
    if (heifNative.native) return URL.createObjectURL(file);   // this browser has already shown a HEIC correctly
    const canvas = await decodeHeif(file);
    return URL.createObjectURL(await new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('image blob')), 'image/png')));
  }
  return URL.createObjectURL(file);
}
async function showLightbox() {
  const generation = ++lbGeneration, it = S.byId.get(lbIds[lbIndex]); if (!it) return;
  $('#lbSelect').textContent = t(S.selected.has(it.id) ? 'selectedPhoto' : 'selectPhoto'); $('#lbSelect').setAttribute('aria-pressed', String(S.selected.has(it.id)));
  releaseLightboxMedia();
  try {
    const url = await lightboxUrl(it);
    if (generation !== lbGeneration) { URL.revokeObjectURL(url); return; }
    lbUrls.push(url);
    const video = it.kind === 'video' && hasLive(it); $('#lbImg').hidden = video; $('#lbVideo').hidden = !video;
    (video ? $('#lbVideo') : $('#lbImg')).src = url;
    $('#lbCompare').hidden = true; $('#lbMedia').classList.remove('compare');
    const group = S.groups.find(g => g.ids.includes(it.id)), recommended = group && S.byId.get(group.keep);
    if (lbCompare && recommended && recommended.id !== it.id && recommended.kind !== 'video') {
      const compareUrl = await lightboxUrl(recommended);
      if (generation !== lbGeneration) { URL.revokeObjectURL(compareUrl); return; }
      lbUrls.push(compareUrl); $('#lbCompare').src = compareUrl; $('#lbCompare').hidden = false; $('#lbMedia').classList.add('compare');
    }
    $('#lbCompareBtn').setAttribute('aria-pressed', String(lbCompare));
    $('#lbCap').textContent = it.path + (it.w ? ' · ' + it.w + '×' + it.h : '') + (it.dur ? ' · ' + fmtDur(it.dur) : '') + ' · ' + fmtBytes(it.size || 0);
    renderLightboxScore(it);
  } catch (e) { console.warn('lightbox', e); }
}
async function openLightbox(id, contextIds) {
  const it = S.byId.get(id); if (!it) return;
  const group = S.groups.find(g => g.ids.includes(id));
  lbIds = contextIds || (group ? group.ids.slice() : [id]); lbIndex = lbIds.indexOf(id); lbCompare = false;
  if ($('#lightbox').hidden) { lbReturnFocus = document.activeElement; history.pushState({ akLightbox: true }, ''); lbHistory = true; }
  $('#lightbox').hidden = false; $('#lbClose').focus(); await showLightbox();
}
function closeLightbox(fromHistory = false) {
  if ($('#lightbox').hidden) return;
  ++lbGeneration; $('#lightbox').hidden = true; releaseLightboxMedia();
  if (!fromHistory && lbHistory && history.state && history.state.akLightbox) { lbHistory = false; history.back(); } else lbHistory = false;
  const back = lbReturnFocus; lbReturnFocus = null; if (back && back.isConnected && typeof back.focus === 'function') back.focus();
}
function lightboxStep(delta) { if (!lbIds.length) return; lbIndex = (lbIndex + delta + lbIds.length) % lbIds.length; showLightbox(); }

/* insightface.js reports its tags in Traditional Chinese. */
function faceTag(tag) {
  let m;
  if ((m = /^(\d+)張臉(・全睜眼)?$/.exec(tag))) return t('faceCount', { n: m[1] }) + (m[2] ? (S.lang === 'en' ? ', ' : '・') + t('allOpen') : '');
  if ((m = /^(\d+)人疑似閉眼$/.exec(tag))) return t('closedN', { n: m[1] });
  return tag === '側臉／歪頭' ? t('tilted') : tag === '略偏糊' ? t('blurry') : tag;
}
function tileFor(it, g) {
  const drop = S.del.has(it.id), fig = el('figure', 'tile ' + (drop ? 'drop' : 'keep'));
  const b = el('button', 'thumb'); b.type = 'button'; b.setAttribute('aria-label', it.name);
  const c = cv(264, 264); c.dataset.id = it.id; b.append(c); b.onclick = () => openLightbox(it.id); watchThumb(c);
  if (it.kind === 'video') b.append(el('span', 'play', '▶'));
  const mount = el('div', 'mount'); for (const k of ['c1', 'c2', 'c3', 'c4']) mount.append(el('i', k)); mount.append(b);
  const cap = el('figcaption');
  const lab = el('label', 'tog'), box = el('input'); box.type = 'checkbox'; box.id = 'del-' + it.id; box.checked = drop; lab.htmlFor = box.id;
  box.onchange = () => { S.manualOverrides.set(it.id, box.checked); S.reviewedDel.add(it.id); if (box.checked) S.del.add(it.id); else S.del.delete(it.id); fig.className = 'tile ' + (box.checked ? 'drop' : 'keep'); renderSimBar(); };
  lab.append(box, el('span', '', t('moveOut')));
  const meta = (it.w ? it.w + '×' + it.h + ' · ' : '') + fmtBytes(it.size || 0) + (it.kind === 'video' ? ' · ' + fmtDur(it.dur) : '');
  const search = el('button', 'link', t('searchThis')); search.type = 'button'; search.onclick = async () => { if (!await requireLive([it])) return; go('search'); await setQuery(await getFile(it)); };
  const collect = el('button', 'link', t('collect')); collect.type = 'button'; collect.onclick = () => addCollection([it]);
  cap.append(lab, search, collect, el('div', 'meta', meta), el('div', 'fname', it.path));
  fig.append(mount, cap);
  if (g.ids.reduce((a, id) => (S.byId.get(id).dateTime || Infinity) < (S.byId.get(a).dateTime || Infinity) ? id : a, g.ids[0]) === it.id) cap.append(el('div', 'chip', t('earliest')));
  if (it.faceQuality?.tags.length) cap.append(el('div','chip',it.faceQuality.tags.map(faceTag).join(' · ')));
  if (g.keep === it.id) fig.append(el('span', 'badge', g.hasFaces ? t('bestFaces') : t('keepBadge')));
  return fig;
}
function groupCard(g, idx) {
  const art = el('article', 'grp'), head = el('header'), left = el('span', '', t('grp', { i: idx + 1, n: g.ids.length }));
  if (g.exact) { left.append(' '); left.append(el('span', 'chip', t('exact'))); }
  const keepAll = el('button', 'link', t('keepAll')); keepAll.type = 'button';
  keepAll.onclick = () => { g.ids.forEach(id => { S.del.delete(id); S.manualOverrides.set(id, false); S.reviewedDel.add(id); }); art.replaceWith(groupCard(g, idx)); renderSimBar(); };
  head.append(left, keepAll);
  const tiles = el('div', 'tiles'); g.ids.forEach(id => tiles.append(tileFor(S.byId.get(id), g)));
  art.append(head, tiles); return art;
}
function renderSimMore() {
  const query = $('#simSearch').value.trim().toLocaleLowerCase();
  const groups = S.groups.filter(g => !query || g.ids.some(id => (S.byId.get(id)?.path || '').toLocaleLowerCase().includes(query)));
  const list = $('#simList'), end = Math.min(groups.length, S.shownGroups + 15);
  // Groups actually shown to the person count as reviewed; only those can go into an iOS delete list.
  for (let i = S.shownGroups; i < end; i++) { list.append(groupCard(groups[i], S.groups.indexOf(groups[i]))); groups[i].ids.forEach(id => S.reviewedDel.add(id)); }
  S.shownGroups = end;
  const left = groups.length - end, more = $('#simMore'); more.hidden = left <= 0; more.textContent = t('more', { n: Math.min(15, left) });
}
function delStats() { let n = 0, bytes = 0; for (const id of S.del) { const it = S.byId.get(id); if (it && !it.gone) { n++; bytes += it.size || 0; } } return { n, bytes }; }
function renderSimBar() {
  $('#resetSuggestions').textContent = t('resetSuggestions', { n: S.manualOverrides.size });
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
  if (!await requireLive(ids.map(id => S.byId.get(id)))) return;
  if (S.source?.type !== 'dir') {
    const grouped = new Map();
    for (const id of ids) { const it = S.byId.get(id), date = new Date(it.dateTime || it.mtime || 0), key = $('#copyGrouping').value === 'path' ? (it.path.includes('/') ? it.path.slice(0, it.path.lastIndexOf('/')) : t('rootFolder')) : (!(it.dateTime || it.mtime) || Number.isNaN(date.getTime()) ? t('unknownDate') : date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0')); if (!grouped.has(key)) grouped.set(key, []); grouped.get(key).push(it.name); }
    copyText([...grouped].sort((a, b) => a[0].localeCompare(b[0])).map(([key, names]) => key + '\n' + names.join('\n')).join('\n\n')); return;
  }
  const { n, bytes } = delStats(), body = [el('p', '', t('confirmSimBody', { n, s: fmtBytes(bytes), f: folders().del }))];
  const none = S.groups.filter(g => g.ids.every(id => S.del.has(id))).length;
  if (none) body.push(el('p', 'note', t('allDropWarn', { n: none })));
  if (!await ask({ title: t('confirmSimTitle'), body })) return;
  if (!await ensureWrite()) { await tell(t('confirmSimTitle'), t('needPerm')); return; }
  const cloudStart = S.log.length;
  busy.show(t('moving', { i: 0, n }));
  let i = 0;
  for (const id of ids) {
    const it = S.byId.get(id); busy.set(t('moving', { i: ++i, n }), i / n);
    try { await moveItem(it, [folders().del]); S.stats.del++; } catch (e) { console.warn('move', it.path, e); S.stats.err++; }
  }
  busy.hide(); await finishBatch(cloudStart, 'dedup');
  S.groups = S.groups.map(g => ({ ...g, ids: g.ids.filter(x => !S.byId.get(x).gone) })).filter(g => g.ids.length > 1);
  S.del = new Set();
  afterSimilar();
}
function afterSimilar() { go(S.facesDone ? 'people' : 'done'); }

/* Only metadata from completed operations is sent to the signed-in account. */
function recordCloudOperation(start, opType) {
  const moved = S.log.slice(start).filter(e => e.action === 'move' && e.it).map(e => ({item:e.it, targetPath:e.toPath}));
  if (S.source?.root && moved.length) window.AlbumKeeperCloud?.syncMovedPreviews(S.source.root.name, moved);
  const entries = S.log.slice(start).map(({ fromPath, toPath, action, size }) => ({ fromPath, toPath, action, size }));
  if (entries.length && S.source && S.source.root) void window.AlbumCloud?.recordSession({ folderName: S.source.root.name, opType, summary: {}, entries });
}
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
function destinationParts(parts, it) { const f = folders(); return $('#preservePaths').checked && [f.del, f.people, f.cat, f.fav].includes(parts[0]) ? parts.concat(it.path.split('/').slice(0, -1)) : parts; }
/* Move one item into a folder under the chosen root. The original is removed only after the copy is verified. */
async function moveItem(it, parts) {
  parts = destinationParts(parts, it).map(part => AlbumTimeline.sanitizeFolderSegment(part));
  const dir = await dirFor(parts), name = await freeName(dir, it.name), from = { parent: it.parent, name: it.name, path: it.path };
  let moved = false;
  if (typeof it.handle.move === 'function') { try { await it.handle.move(dir, name); moved = true; } catch (e) { moved = false; } }
  if (!moved) {
    const file = await it.handle.getFile(), nh = await copyInto(file, dir, name);
    await it.parent.removeEntry(it.name); it.handle = nh;
  }
  it.parent = dir; it.file = null;
  // Only the delete folder takes an item out of the album; any other move just changes its path.
  AlbumTimeline.applyMoveResult(it, parts, name, folders().del);
  S.log.push({ kind: 'move', it, from, fromPath: from.path, toPath: it.path, action: 'move', size: it.size || 0 });
  await persistUndo();
}
async function copyItem(it, parts) {
  parts = destinationParts(parts, it).map(part => AlbumTimeline.sanitizeFolderSegment(part));
  const dir = await dirFor(parts), name = await freeName(dir, it.name), file = await it.handle.getFile();
  await copyInto(file, dir, name); S.log.push({ kind: 'copy', dir, name, fromPath: it.path, toPath: parts.join('/') + '/' + name, action: 'copy', size: file.size });
  await persistUndo();
}
/* The undo log is rewritten at most every 25 moves or 2 s during a batch, and always once at the end (finishBatch). */
let undoPending = 0, undoWrittenAt = 0;
async function persistUndo(force = false) {
  if (!S.source || S.source.type !== 'dir' || !S.log.length) return;
  if (!force && ++undoPending < 25 && Date.now() - undoWrittenAt < 2000) return;
  undoPending = 0; undoWrittenAt = Date.now();
  await DB.put('app_state', 'undoDirHandle', S.source.root);
  await DB.put('app_state', 'lastUndo', { folderName: S.source.root.name, timestamp: Date.now(), opType: 'organize', log: S.log.map(({ fromPath, toPath, action, size }) => ({ fromPath, toPath, action, size })) });
}
/* Keep collection paths in step with moved files. */
async function syncCollectionPaths(entries) {
  const moved = entries.filter(e => e.action === 'move' && e.fromPath !== e.toPath); if (!moved.length) return;
  const collections = await DB.get('app_state', 'collections') || [];
  if (AlbumTimeline.remapCollectionPaths(collections, moved)) { await DB.put('app_state', 'collections', collections); extra.collections = collections; }
}
async function finishBatch(start, opType) {
  try { await persistUndo(true); await syncCollectionPaths(S.log.slice(start)); } catch (e) { console.warn('finish batch', e); }
  recordCloudOperation(start, opType);
}
async function undoSaved() {
  const saved = await DB.get('app_state', 'lastUndo'), root = await DB.get('app_state', 'undoDirHandle') || await DB.get('app_state', 'lastDirHandle');
  if (!saved || !root) { toast(t('noLastFolder')); return; }
  try {
    if (await root.queryPermission({ mode: 'readwrite' }) !== 'granted' && await root.requestPermission({ mode: 'readwrite' }) !== 'granted') { toast(t('needPerm')); return; }
    const getDir = async (parts, create) => { let d = root; for (const p of parts) d = await d.getDirectoryHandle(p, { create }); return d; };
    const sameRoot = !!(S.source && S.source.type === 'dir' && (S.source.root === root || (S.source.root.isSameEntry && await S.source.root.isSameEntry(root))));
    const remaining = saved.log.slice(), restored = []; let count = 0;
    for (let i = remaining.length - 1; i >= 0; i--) {
      const entry = remaining[i];
      try {
        const to = entry.toPath.split('/'), toName = to.pop(), toDir = await getDir(to, false), handle = await toDir.getFileHandle(toName);
        const file = await handle.getFile();
        if (file.size !== entry.size) throw new Error('file size changed');
        if (entry.action === 'copy') await toDir.removeEntry(toName);
        else {
          const from = entry.fromPath.split('/'), name = from.pop(), fromDir = await getDir(from, true);
          try { await fromDir.getFileHandle(name); throw new Error('original path occupied'); } catch (e) { if (e.name !== 'NotFoundError') throw e; }
          await copyInto(file, fromDir, name);
          await toDir.removeEntry(toName);
        }
        const current = sameRoot && S.items.find(item => item.path === entry.toPath);
        if (current && entry.action === 'move') {
          const from = entry.fromPath.split('/'), name = from.pop(), parent = await getDir(from, false);
          current.parent = parent; current.name = name; current.path = entry.fromPath; current.handle = await parent.getFileHandle(name); current.file = null; current.gone = false;
        }
        if (entry.action === 'move') { const collections = await DB.get('app_state', 'collections') || []; for (const c of collections) c.paths = c.paths.map(p => p === entry.toPath ? entry.fromPath : p); await DB.put('app_state', 'collections', collections); }
        remaining.splice(i, 1); count++; restored.push({ fromPath: entry.toPath, toPath: entry.fromPath, action: entry.action === 'copy' ? 'remove-copy' : 'move', size: entry.size });
        if (remaining.length) await DB.put('app_state', 'lastUndo', { ...saved, log: remaining });
        else await DB.del('app_state', 'lastUndo');
      } catch (e) { console.warn('undo saved', entry.toPath, e); }
    }
    if (restored.length) void window.AlbumCloud?.recordSession({ folderName: saved.folderName, opType: 'restore', summary: {}, entries: restored });
    if (sameRoot) S.log = S.log.filter(e => remaining.some(r => r.toPath === e.toPath && r.action === e.action));
    toast(t('undone', { n: count }) + (remaining.length ? t('notRestored', { n: remaining.length }) : ''));
    await refreshHome();
  } catch (e) { console.warn(e); toast(t('undoFail')); }
}
async function undoAll() {
  await undoSaved();
  const remaining = await DB.get('app_state', 'lastUndo');
  if (!remaining) { S.log = []; S.stats = { del: 0, ppl: 0, copies: 0, err: 0 }; }
  await buildGroups(); buildClusters(); renderDone();
}

function monthOf(it) { const ts = it.dateTime || it.mtime; if (!ts) return AlbumTimeline.undatedLabel(S.lang); const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
function qualityFlags(it) { return { blur: it.sharp < 80, dark: it.luminance < 45, screenshot: /screenshot|screen_shot|截圖|螢幕擷取/i.test(it.path) }; }
function renderOrganize() {
  const tab = S.orgTab || 'date', filter = S.orgFilter || 'all', list = $('#orgList'); list.replaceChildren();
  $('#qualityFilters').hidden = tab !== 'quality';
  $$('#orgTabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.org === tab)));
  $$('#qualityFilters button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
  let items = S.items.filter(it => !it.err && !it.gone);
  if (tab === 'quality') items = items.filter(it => { const f = qualityFlags(it); return it.kind === 'photo' && (filter === 'all' ? Object.values(f).some(Boolean) : f[filter]); });
  if (tab === 'videos') items = items.filter(it => it.kind === 'video').sort((a, b) => b.size - a.size);
  if (tab === 'date') items.sort((a, b) => monthOf(a).localeCompare(monthOf(b)));
  let last = '';
  for (const it of items) {
    const group = tab === 'date' ? monthOf(it) : ''; if (group && group !== last) { list.append(el('h3', '', group)); last = group; }
    const row = el('div', 'krow'), checkbox = el('input'), button = el('button', 'thumb'), canvas = cv(96, 96);
    checkbox.type = 'checkbox'; checkbox.className = 'orgCheck'; checkbox.value = it.id; canvas.dataset.id = it.id; button.type = 'button'; button.append(canvas); watchThumb(canvas);
    button.onclick = () => { lbIds = items.map(x => x.id); openLightbox(it.id, lbIds); };
    const flags = qualityFlags(it), details = tab === 'quality' ? Object.entries(flags).filter(([, v]) => v).map(([k]) => t({ blur: 'qBlur', dark: 'qDark', screenshot: 'qShot' }[k])).join(' / ') : fmtBytes(it.size) + (it.dur ? ' · ' + fmtDur(it.dur) : '');
    row.append(checkbox, button, el('span', '', it.path + ' · ' + details)); list.append(row);
  }
  if (!items.length) list.append(el('p', '', t('noMatch')));
}
async function moveOrganization() {
  const items = $$('.orgCheck:checked').map(c => S.byId.get(+c.value)), tab = S.orgTab || 'date'; if (!items.length) return;
  if (!await requireLive(items)) return;
  if (S.source?.type !== 'dir') { copyText(items.map(it => it.path).join('\n')); return; }
  const target = tab === 'date' ? folders().month : folders().del;
  if (!await ask({ title: t('confirmSimTitle'), body: t('moveConfirm', { n: items.length, f: target }) })) return;
  if (!await ensureWrite()) { toast(t('needPerm')); return; }
  const cloudStart = S.log.length;
  busy.show(t('moving', { i: 0, n: items.length })); let i = 0;
  for (const it of items) { busy.set(t('moving', { i: ++i, n: items.length }), i / items.length); try { await moveItem(it, tab === 'date' ? [folders().month, monthOf(it)] : [folders().del]); if (tab !== 'date') S.stats.del++; } catch (e) { console.warn('move', e); S.stats.err++; } }
  busy.hide(); await finishBatch(cloudStart, 'exif'); await buildGroups(); renderOrganize();
}

/* ---------- people ---------- */
function dist(a, b) { if (!a || !b || a.length !== b.length) return Infinity; if (a.length === 512) return 1 - AlbumInsightFace.cosineSimilarity(a, b); let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); }
async function loadKnown() { S.known = (await DB.all('people')).filter(p => p && p.name && p.mean); renderKnownCount(); }
function buildClusters() {
  const T = S.engine === 'insightface' ? 1 - ({ strict: 0.52, std: 0.42, loose: 0.34 })[S.set.face] : FACE_T[S.set.face], dim = S.engine === 'insightface' ? 512 : 128, prevName = new Map();
  for (const c of S.clusters) if (c.name.trim() && !c.auto) for (const fid of c.fids) prevName.set(fid, c.name.trim());
  const faces = S.faces.filter(f => !S.byId.get(f.itemId).gone).sort((a, b) => b.area - a.area);
  let cl = [];
  const add = (c, f) => { for (let i = 0; i < dim; i++) c.sum[i] += f.desc[i]; c.n++; for (let i = 0; i < dim; i++) c.mean[i] = c.sum[i] / c.n; c.fids.push(f.fid); };
  const fresh = () => ({ sum: new Float32Array(dim), mean: new Float32Array(dim), n: 0, fids: [] });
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
    if (!name) { let bd = T; for (const p of S.known) { if (p.engine !== S.engine || p.dim !== dim) continue; const d = dist(p.mean, c.mean); if (d < bd) { bd = d; name = p.name; auto = true; } } }
    return { cid: i, fids: c.fids, mean: c.mean, name, auto, open: false };
  });
  S.clusters.sort((a, b) => photosOf(b).size - photosOf(a).size);
}
function photosOf(c) { const s = new Set(); for (const fid of c.fids) { const f = S.faces[fid]; if (!f.off && !S.byId.get(f.itemId).gone) s.add(f.itemId); } return s; }
function cleanName(s) { return (s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/^[.\s]+/, '').replace(/[.\s]+$/, '').slice(0, 60); }
function recenterCluster(c) {
  const faces = c.fids.map(id => S.faces[id]); if (!faces.length) return;
  c.mean = new Float32Array(faces[0].desc.length);
  for (const face of faces) for (let i = 0; i < c.mean.length; i++) c.mean[i] += face.desc[i] / faces.length;
}
async function chooseCluster(source) {
  const others = S.clusters.filter(c => c !== source && c.fids.length);
  if (!others.length) { toast(t('noOtherPeople')); return null; }
  const select = el('select'); for (const c of others) { const option = el('option', '', (c.name || t('personN', { n: c.cid + 1 })) + ' (' + photosOf(c).size + ')'); option.value = c.cid; select.append(option); }
  return await ask({ title: t('chooseTarget'), body: select }) ? others.find(c => String(c.cid) === select.value) : null;
}
function transferFaces(source, target, ids) {
  source.fids = source.fids.filter(id => !ids.includes(id)); target.fids.push(...ids);
  recenterCluster(source); recenterCluster(target);
  if (!source.fids.length) S.clusters = S.clusters.filter(c => c !== source);
  S.showSingles = true; renderPeople();
}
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
  const merge = el('button', 'link', t('mergePeople')); merge.type = 'button';
  merge.onclick = async () => { const target = await chooseCluster(c); if (!target) return; if (!cleanName(target.name) && cleanName(c.name)) { target.name = c.name; target.auto = c.auto; } transferFaces(c, target, c.fids.slice()); }; meta.append(merge);
  const collectCluster = el('button', 'link', t('collect')); collectCluster.type = 'button'; collectCluster.onclick = () => addCollection([...photosOf(c)].map(id => S.byId.get(id))); meta.append(collectCluster);
  const virtual = el('button','btn',t('viewPerson')), copyPerson=el('button','btn primary',t('copyPerson')); virtual.type=copyPerson.type='button';
  const album=el('div'); album.hidden=true;
  virtual.onclick=()=>{album.hidden=!album.hidden;if(!album.hidden){const items=[...photosOf(c)].map(id=>S.byId.get(id)).sort((a,b)=>AlbumTimeline.getPhotoTimestamp(b)-AlbumTimeline.getPhotoTimestamp(a));album.replaceChildren(timelineGrid(items));}};
  copyPerson.onclick=()=>copyTimelineItems([...photosOf(c)].map(id=>S.byId.get(id)),[folders().people,cleanName(c.name)||t('unnamed')]); meta.append(virtual,copyPerson);
  const all = el('div', 'fzs'); all.hidden = !c.open;
  const fill = () => {
    all.replaceChildren();
    for (const fid of c.fids) {
      const f = S.faces[fid], cell = el('div', 'fz' + (f.off ? ' off' : '')), b = el('button'); b.type = 'button'; b.setAttribute('aria-label', S.byId.get(f.itemId).name);
      const im = el('img'); im.src = f.thumb; im.alt = ''; b.append(im); b.onclick = () => openLightbox(f.itemId, [...photosOf(c)]);
      const l = el('label'), ck = el('input'); ck.type = 'checkbox'; ck.id = 'fz-' + fid; ck.checked = !f.off; l.htmlFor = ck.id;
      ck.onchange = () => { f.off = !ck.checked; cell.className = 'fz' + (f.off ? ' off' : ''); meta.firstChild.textContent = t('inPhotos', { n: photosOf(c).size }); renderPplBar(); };
      l.append(ck, el('span', '', t('belongs')));
      const split = el('button', 'link', t('split')), move = el('button', 'link', t('moveTo')); split.type = move.type = 'button';
      split.onclick = () => { if (c.fids.length < 2) return; const target = { cid: Math.max(-1, ...S.clusters.map(x => x.cid)) + 1, fids: [], mean: null, name: '', auto: false, open: true }; S.clusters.push(target); transferFaces(c, target, [fid]); };
      move.onclick = async () => { const target = await chooseCluster(c); if (target) transferFaces(c, target, [fid]); };
      const search = el('button', 'link', t('searchFace')); search.type = 'button'; search.onclick = async () => { if (!await requireLive([S.byId.get(f.itemId)])) return; go('search'); await setQuery(await getFile(S.byId.get(f.itemId))); const i = extra.query?.faces.findIndex(x => AlbumLensoSearch.cosine(x.desc, f.desc) > .7); if (i >= 0) { extra.query.faceIndex = i; renderQueryFaces(); renderSearch(); } };
      const collect = el('button', 'link', t('collect')); collect.type = 'button'; collect.onclick = () => addCollection([S.byId.get(f.itemId)]);
      cell.append(b, l, split, move, search, collect); all.append(cell);
    }
  };
  if (c.open) fill();
  tog.onclick = () => { c.open = !c.open; tog.textContent = c.open ? t('hide') : t('check'); all.hidden = !c.open; if (c.open) fill(); };
  art.append(row, nameBox, meta, album, all); return art;
}
/* Items already moved into a people folder stay in the album but are not planned again. */
function filedUnder(it, top, moved) { return it.path.split('/')[0] === top && moved.has(it); }
/* What would move where, from the names typed so far. */
function peoplePlan() {
  const byItem = new Map(), moved = new Set(S.log.map(e => e.it).filter(Boolean));
  for (const c of S.clusters) {
    const name = cleanName(c.name); if (!name) continue;
    for (const fid of c.fids) { const f = S.faces[fid], it = S.byId.get(f.itemId); if (f.off || it.gone || filedUnder(it, folders().people, moved)) continue; if (!byItem.has(it.id)) byItem.set(it.id, new Map()); const m = byItem.get(it.id); m.set(name, Math.max(m.get(name) || 0, f.area)); }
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
  if (!has) { $('#pplSum').textContent = S.facePass ? t('bgPeopleWaiting') : S.facesDone ? t('peopleNone') : t('peopleOff'); $('#pplSingles').hidden = true; return; }
  const query = $('#pplSearch').value.trim().toLocaleLowerCase();
  const matches = c => !query || c.name.toLocaleLowerCase().includes(query) || c.fids.some(fid => (S.byId.get(S.faces[fid].itemId)?.path || '').toLocaleLowerCase().includes(query));
  const multi = S.clusters.filter(c => matches(c) && photosOf(c).size >= 2), single = S.clusters.filter(c => matches(c) && photosOf(c).size < 2 && photosOf(c).size > 0);
  $('#pplSum').textContent = t('peopleSummary', { f: S.faces.filter(f => !S.byId.get(f.itemId).gone).length, c: multi.length }) + ' · ' + (S.engine === 'insightface' ? 'InsightFace' : 'face-api.js');
  $$('#faceSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === S.set.face)));
  $('#multiRule').value = S.set.multi;
  multi.forEach(c => list.append(clusterCard(c)));
  const named = single.filter(c => cleanName(c.name));
  (S.showSingles || query ? single : named).forEach(c => list.append(clusterCard(c)));
  const sb = $('#pplSingles'), rest = single.length - named.length; sb.hidden = S.showSingles || rest <= 0; sb.textContent = t('showSingles', { n: rest });
  renderPplBar();
}
async function rememberPeople(silent) {
  const by = new Map();
  for (const c of S.clusters) { const name = cleanName(c.name); if (!name) continue; const live = c.fids.filter(fid => !S.faces[fid].off); if (!live.length) continue; if (!by.has(name)) by.set(name, []); by.get(name).push(...live); }
  for (const [name, fids] of by) {
    const dim = S.engine === 'insightface' ? 512 : 128; const mean = new Float32Array(dim); for (const fid of fids) for (let i = 0; i < dim; i++) mean[i] += S.faces[fid].desc[i] / fids.length;
    await DB.put('people', name, { name, mean, engine: S.engine, dim, n: fids.length, thumb: S.faces[fids[0]].thumb, at: Date.now() });
  }
  await loadKnown(); if (!silent && by.size) toast(t('remembered', { n: by.size }));
  return by.size;
}
async function actPeople() {
  const plan = peoplePlan(); if (!plan.moves.length) return;
  if (!await requireLive(plan.moves.concat(plan.copies).map(mv => S.byId.get(mv.id)))) return;
  if (S.source?.type !== 'dir') {
    const lines = new Map(); for (const mv of plan.moves.concat(plan.copies)) { const k = mv.parts[1]; if (!lines.has(k)) lines.set(k, []); lines.get(k).push(S.byId.get(mv.id).name); }
    await rememberPeople(true); copyText([...lines].map(([k, v]) => k + '\n' + v.join('\n')).join('\n\n')); return;
  }
  const ul = el('ul'); for (const [f, n] of [...plan.perFolder].sort()) ul.append(el('li', '', t('planRow', { f, n })));
  const body = [el('p', '', t('confirmPplBody')), ul]; if (plan.copies.length) body.push(el('p', '', t('planCopy', { n: plan.copies.length })));
  if (!await ask({ title: t('confirmPplTitle'), body })) return;
  if (!await ensureWrite()) { await tell(t('confirmPplTitle'), t('needPerm')); return; }
  const cloudStart = S.log.length;
  const total = plan.moves.length + plan.copies.length; let i = 0; busy.show(t('moving', { i: 0, n: total }));
  for (const cp of plan.copies) { busy.set(t('moving', { i: ++i, n: total }), i / total); try { await copyItem(S.byId.get(cp.id), cp.parts); S.stats.copies++; } catch (e) { console.warn('copy', e); S.stats.err++; } }
  for (const mv of plan.moves) { busy.set(t('moving', { i: ++i, n: total }), i / total); const it = S.byId.get(mv.id); try { await moveItem(it, mv.parts); S.stats.ppl++; } catch (e) { console.warn('move', it.path, e); S.stats.err++; } }
  busy.hide(); await finishBatch(cloudStart, 'faces'); await rememberPeople(true); go('done');
}

/* ---------- remembered people ---------- */
function renderKnownCount() { $('#knownCount').textContent = t('known', { n: S.known.length }); $('#knownBtn').hidden = false; }
async function importReference(name, files, progress) {
  name = cleanName(name); if (!name) throw new Error(t('needPersonName'));
  const faces = [];
  let index = 0;
  for (const file of files.slice(0, 5)) {
    progress.textContent = t('analyzingRef', { name, i: ++index, n: Math.min(files.length, 5) });
    let image;
    try { image = await decode(file, 1280, await readDims(file)); const found = await AlbumInsightFace.detect(image); if (found.length) faces.push(found.sort((a, b) => b.area - a.area)[0]); }
    catch (e) { console.warn('reference photo', e); }
    finally { if (image?.close) image.close(); }
  }
  if (!faces.length) throw new Error(t('noClearFace', { name }));
  const mean = new Float32Array(512); for (const face of faces) for (let i = 0; i < mean.length; i++) mean[i] += face.desc[i];
  const norm = Math.hypot(...mean); if (!norm) throw new Error(t('noVector'));
  for (let i = 0; i < mean.length; i++) mean[i] /= norm;
  await DB.put('people', name, { name, mean, engine: 'insightface', dim: 512, n: faces.length, thumb: faces[0].thumb, at: Date.now() });
}
async function manageKnown() {
  const box = el('div'), imports = el('div'), heading = el('h3', '', t('importRef')), name = el('input'), single = el('input'), folder = el('input'), status = el('p');
  name.placeholder = t('personName'); name.setAttribute('aria-label', t('personName')); single.setAttribute('aria-label', t('importOne')); folder.setAttribute('aria-label', t('importBatch')); single.type = folder.type = 'file'; single.accept = folder.accept = 'image/*'; folder.multiple = true; folder.setAttribute('webkitdirectory', '');
  const one = el('button', 'btn', t('importOne')), batch = el('button', 'btn', t('importBatch')); one.type = batch.type = 'button';
  const run = async groups => { one.disabled = batch.disabled = true; try { let count = 0; for (const [person, files] of groups) { try { await importReference(person, files, status); count++; } catch (e) { status.textContent = e.message; await new Promise(resolve => setTimeout(resolve, 500)); } } await loadKnown(); draw(); status.textContent = t('importedN', { n: count }); } finally { one.disabled = batch.disabled = false; } };
  one.onclick = () => { if (!single.files.length || !cleanName(name.value)) { status.textContent = t('pickPhotoName'); return; } run([[name.value, [...single.files]]]); };
  batch.onclick = async () => {
    const groups = new Map();
    try {
      if (window.showDirectoryPicker) {
        const root = await window.showDirectoryPicker({ mode: 'read' });
        for await (const [person, dir] of root.entries()) if (dir.kind === 'directory') {
          const files = []; for await (const [, handle] of dir.entries()) if (handle.kind === 'file') { const file = await handle.getFile(); if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|hei[cf])$/i.test(file.name)) files.push(file); if (files.length === 5) break; }
          if (files.length) groups.set(person, files);
        }
      } else for (const file of folder.files) { const parts = file.webkitRelativePath.split('/'); if (parts.length < 3) continue; const person = parts[1]; if (!groups.has(person)) groups.set(person, []); groups.get(person).push(file); }
      if (!groups.size) { status.textContent = t('pickPeopleFolder'); return; } await run(groups);
    } catch (e) { if (e.name !== 'AbortError') status.textContent = t('readFolderFail'); }
  };
  folder.hidden = !!window.showDirectoryPicker;
  imports.append(heading, name, single, one, folder, batch, status);
  const list = el('div'); box.append(imports, list);
  const draw = () => {
    list.replaceChildren();
    if (!S.known.length) { list.append(el('p', '', t('knownEmpty'))); return; }
    for (const p of S.known) {
      const r = el('div', 'krow'), b = el('button', 'link', t('forget')), input = el('input'), save = el('button', 'link', t('save'));
      if (p.thumb) { const img = el('img'); img.src = p.thumb; img.alt = ''; img.width = img.height = 96; r.append(img); }
      input.value = p.name; input.setAttribute('aria-label', t('personName'));
      b.type = save.type = 'button'; b.onclick = async () => { await DB.del('people', p.name); await loadKnown(); draw(); };
      save.onclick = async () => { const name = cleanName(input.value); if (!name || (name !== p.name && S.known.some(x => x.name === name))) { toast(t('nameTaken')); return; } if (name !== p.name) { await DB.put('people', name, { ...p, name }); await DB.del('people', p.name); } await loadKnown(); draw(); };
      r.append(input, save, b); list.append(r);
    }
    const all = el('button', 'btn', t('forgetAll')); all.type = 'button'; all.style.marginTop = '10px'; all.onclick = async () => { await DB.clear('people'); await loadKnown(); draw(); }; list.append(all);
  };
  draw(); await ask({ title: t('knownTitle'), body: box, okText: t('close'), cancelText: null });
}

async function exportReport(format) {
  const saved = await DB.get('app_state', 'lastUndo');
  const entries = S.log.length ? S.log : (saved ? saved.log : []);
  const quote = value => { let text = String(value == null ? '' : value); if (/^[\s]*[=+@-]/.test(text)) text = "'" + text; return '"' + text.replace(/"/g, '""') + '"'; };
  const colon = S.lang === 'en' ? ': ' : '：', md = (key, value) => '- ' + t(key) + colon + value + '\n';
  const contents = format === 'csv' ? '\ufeff' + [t('csvHead').split('|'), ...entries.map(e => [e.fromPath, e.toPath, e.action, e.size])].map(row => row.map(quote).join(',')).join('\r\n') : '# ' + t('mdTitle') + '\n\n' + md('mdFolder', S.source?.root?.name || saved?.folderName || '') + md('mdMoved', entries.filter(e => e.action === 'move').length) + md('mdCopied', entries.filter(e => e.action === 'copy').length) + md('mdFailed', S.stats.err) + md('mdSize', fmtBytes(entries.reduce((n, e) => n + (e.size || 0), 0)));
  const url = URL.createObjectURL(new Blob([contents], { type: format === 'csv' ? 'text/csv;charset=utf-8' : 'text/markdown;charset=utf-8' }));
  const link = el('a'); link.href = url; link.download = 'photo-tidy.' + (format === 'csv' ? 'csv' : 'md'); link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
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

/* Local categories, reverse search and collections. */
const extra = { category: null, running: false, query: null, searchTab: 'people', collections: [] };
const selectedIn = selector => [...new Set($$(selector + ' .selection-wrap').map(x => +x.dataset.photoId))].filter(id => S.selected.has(id)).map(id => S.byId.get(id)).filter(Boolean);
const catLabel = key => AlbumSmartCategories.label(key, S.lang);
function mediaTile(it, contextIds) {
  const fig = el('figure', 'tile'), open = el('button', 'thumb'), canvas = cv(264, 264), label = el('span');
  open.type = 'button'; open.setAttribute('aria-label', it.name); open.append(canvas);
  canvas.dataset.id = it.id; watchThumb(canvas); open.onclick = () => openLightbox(it.id, contextIds || [it.id]);
  label.textContent = it.name; fig.append(open, label, el('div', 'fname', it.path));
  return fig;
}
async function classifyMissing(force = false) {
  if (extra.running) return; extra.running = true;
  const list = S.items.filter(it => !it.err && !it.gone && (hasLive(it) || it.poster) && (force || !Array.isArray(it.categories)));
  $('#categoryProgress').max = Math.max(1, list.length); $('#categoryProgress').value = 0;
  let errors = 0;
  for (const [i, it] of list.entries()) {
    try {
      let image;
      if (it.kind === 'video') { if (!it.poster) continue; image = await loadImg(it.poster); }
      else if (!hasLive(it)) continue;   // restored from the cache: classify once the folder is linked again
      else { const file = await getFile(it); image = await decode(file, 1280, await readDims(file)); }
      const result = await AlbumSmartCategories.classify(image, it); if (image.close) image.close();
      Object.assign(it, result); const cached = await DB.get('cache', it.cacheKey) || {}; await DB.put('cache', it.cacheKey, { ...cached, categories: it.categories, sceneVec: it.sceneVec });
    } catch (e) { errors++; console.warn('category', e); }
    $('#categoryProgress').value = i + 1; $('#categoryStatus').textContent = t('classifying', { i: i + 1, n: list.length });
  }
  $('#categoryStatus').textContent = errors ? t('classifiedErr', { n: errors }) : t('classified'); extra.running = false; renderCategories(); if (S.step === 'search') renderSearch();
}
function renderCategories() {
  const grid = $('#categoryGrid'); grid.replaceChildren(); const groups = new Map();
  for (const it of S.items.filter(x => !x.gone)) for (const key of it.categories || []) { if (!groups.has(key)) groups.set(key, []); groups.get(key).push(it); }
  for (const key of AlbumSmartCategories.keys) { const items = groups.get(key) || [];
    const card = el('button', 'cat-card'), canvas = cv(264,264); card.type = 'button'; if (items.length) { canvas.dataset.id = items[0].id; watchThumb(canvas); }
    card.append(canvas, el('span', '', catLabel(key)), el('span', '', t('itemsN', { n: items.length }))); card.onclick = () => { extra.category = key; renderCategoryItems(); }; grid.append(card);
  }
  const select = $('#searchCategory'), value = select.value; select.replaceChildren(new Option(t('all'), ''));
  for (const key of groups.keys()) select.append(new Option(catLabel(key), key)); select.value = value;
  renderCategoryItems();
}
function renderCategoryItems() {
  const root = $('#categoryItems'); root.replaceChildren(); if (!extra.category) return;
  const items = S.items.filter(it => !it.gone && (it.categories || []).includes(extra.category)).sort((a,b)=>AlbumTimeline.getPhotoTimestamp(b)-AlbumTimeline.getPhotoTimestamp(a));
  const label = catLabel(extra.category), parts = [folders().cat, cleanName(label)], ids = items.map(it => it.id);
  root.append(el('h3', '', label));
  const controls = el('div', 'new-controls'), copy = el('button','btn primary',t('copyCategory')), all = el('button','btn',t('selectAll')), collect = el('button','btn',t('collect')), move = el('button','btn',t('moveInto', { f: parts.join('/') })), tiles = el('div','tiles');
  for (const b of [copy,all,collect,move]) b.type = 'button'; copy.onclick = () => copyTimelineItems(selectedIn('#categoryItems').length ? selectedIn('#categoryItems') : items, parts); all.onclick = () => { items.forEach(it => S.selected.add(it.id)); syncSelection(); };
  collect.onclick = () => addCollection(selectedIn('#categoryItems')); move.onclick = () => batchMove(selectedIn('#categoryItems'), parts);
  items.forEach(it => tiles.append(mediaTile(it, ids))); controls.append(copy,all,collect,move); root.append(controls,tiles);
}
async function batchMove(items, parts) {
  items = items.filter(it => !it.gone); if (!items.length) { toast(t('selectFirst')); return; }
  if (!await requireLive(items)) return;
  if (S.source?.type !== 'dir') { toast(t('needFolder')); return; }
  if (!await ask({ title: t('confirmSimTitle'), body: t('moveConfirm', { n: items.length, f: parts.join('/') }) })) return;
  if (!await ensureWrite()) { toast(t('needPerm')); return; }
  const cloudStart = S.log.length;
  let failed = 0; busy.show(t('moving', { i: 0, n: items.length }));
  for (const [i,it] of items.entries()) { busy.set(t('moving', { i: i + 1, n: items.length }), (i+1)/items.length); try { await moveItem(it, parts); } catch(e) { failed++; console.warn('move',e); } }
  busy.hide(); await finishBatch(cloudStart, 'manual'); toast(failed ? t('moveDoneFail', { n: failed }) : t('moveDone')); render();
}
async function saveCollections() { await DB.put('app_state','collections',extra.collections); }
async function addCollection(items) {
  if (!items.length) { toast(t('selectFirst')); return; } extra.collections = await DB.get('app_state','collections') || [];
  if (!extra.collections.length) { toast(t('needCollection')); $('#collectionsDlg').showModal(); renderCollections(); return; }
  const select = el('select'); extra.collections.forEach((c,i) => select.append(new Option(c.name, String(i))));
  select.setAttribute('aria-label', t('collections'));
  if (!await ask({title:t('collect'),body:select})) return;
  const c = extra.collections[+select.value]; c.paths = [...new Set(c.paths.concat(items.map(it => it.path)))]; await saveCollections(); toast(t('added'));
}
function renderCollections() {
  const root = $('#collectionsList'); root.replaceChildren();
  for (const c of extra.collections) {
    const row = el('div','grp'), title = el('h4','',c.name + '（' + c.paths.length + '）'), actions = el('div','new-controls'); row.append(title,actions);
    const button = (name, fn) => { const b = el('button','btn',name); b.type='button'; b.onclick=fn; actions.append(b); };
    button(t('view'),() => { let list = row.querySelector('.collection-items'); if (list) { list.remove(); return; } list=el('div','collection-items'); c.paths.forEach(p => list.append(el('p','',p))); row.append(list); });
    button(t('rename'),async () => { const input=el('input'); input.value=c.name; input.setAttribute('aria-label', t('collectionName')); if (await ask({title:t('rename'),body:input})) { const name=cleanName(input.value); if (!name || extra.collections.some(x=>x!==c && x.name===name)) { toast(t('nameTaken')); return; } c.name=name; await saveCollections(); renderCollections(); } });
    button(t('del'),async () => { if (await ask({title:t('deleteCollection'),body:t('deleteCollectionBody',{f:c.name}),okText:t('del')})) { extra.collections=extra.collections.filter(x=>x!==c); await saveCollections(); renderCollections(); } });
    button(t('exportCsvShort'),() => { const quote=v => { let s=String(v); if (/^[\s]*[=+@-]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; }; const url=URL.createObjectURL(new Blob(['\ufeff'+[t('csvPath'),...c.paths].map(quote).join('\r\n')],{type:'text/csv;charset=utf-8'})); const a=el('a'); a.href=url; a.download=cleanName(c.name)+'.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); });
    const favItems=()=>S.items.filter(it=>!it.gone&&!it.err&&c.paths.includes(it.path));
    button(t('playSlideshow'),()=>{const items=favItems();$('#collectionsDlg').close();openSlides(items,c.name);});
    button(t('storyBtnShort'),()=>{const items=favItems();$('#collectionsDlg').close();openStory(items,c.name,null);});
    button(t('moveIntoCollection'),async () => { const items=S.items.filter(it=>!it.gone && c.paths.includes(it.path)); $('#collectionsDlg').close(); await batchMove(items,[folders().fav,cleanName(c.name)]); }); root.append(row);
  }
}
async function setQuery(file, faceIndex = 0) {
  if (!file || !file.type.startsWith('image/')) { toast(t('pickImage')); return; }
  $('#searchStatus').textContent=t('queryAnalyzing');
  try {
    const image=await decode(file,1280,await readDims(file)), q={ file, faces:[], faceIndex, exif:AlbumHeicMeta.hasExifFile(file)?await readExif(file):{} };
    intoWork(image,image.width,image.height); await fingerprintAsync(q);
    try { q.faces=await AlbumInsightFace.detect(image); } catch(e) { console.warn('query faces',e); }
    try { Object.assign(q,await AlbumSmartCategories.classify(image,q)); } catch(e) { console.warn('query category',e); }
    if (image.close) image.close(); extra.query=q;
    if (extra.previewUrl) URL.revokeObjectURL(extra.previewUrl); extra.previewUrl=URL.createObjectURL(file); $('#queryPreview').src=extra.previewUrl; $('#queryPreview').hidden=false;
    renderQueryFaces(); renderSearch();
  } catch(e) { console.warn('query',e); $('#searchStatus').textContent=t('queryFail'); }
}
function renderQueryFaces() {
  const q=extra.query, root=$('#queryFaces'); root.replaceChildren(); if (!q) return;
  q.faces.forEach((face,i) => { const b=el('button'), img=el('img'); b.type='button'; b.setAttribute('aria-label',t('chooseFace',{n:i+1})); b.setAttribute('aria-pressed',String(i===q.faceIndex)); img.src=face.thumb; img.alt=''; b.append(img); b.onclick=()=>{q.faceIndex=i;renderQueryFaces();renderSearch();}; root.append(b); });
  const f=q.faces[q.faceIndex]; $('#queryHint').textContent=!f || f.score<.65 || f.size<48 ? t('faceHint') : '';
}
function renderSearch() {
  const q=extra.query, root=$('#searchResults'); root.replaceChildren(); $$('#searchTabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.search===extra.searchTab)));
  $('#thresholdValue').textContent=t('similarityPct',{n:Math.round(+$('#searchThreshold').value*100)}); if (!q) { $('#searchStatus').textContent=t('pickQuery'); return; }
  const from=$('#searchFrom').value, to=$('#searchTo').value, category=$('#searchCategory').value, keyword=$('#searchKeyword').value.toLocaleLowerCase(), min=+$('#searchSize').value*1048576, tab=extra.searchTab;
  let results=[];
  for (const it of S.items) {
    if (it.gone || it.err || it.size<min || (category && !(it.categories||[]).includes(category)) || !it.name.toLocaleLowerCase().includes(keyword)) continue;
    const date=new Date(it.dateTime || it.mtime || 0), ds=Number.isNaN(+date)?'':date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0'); if ((from && ds<from)||(to && ds>to)) continue;
    let score=-1, distance;
    if (tab==='people') { const face=q.faces[q.faceIndex]; if (face) score=Math.max(-1,...(it.faces||[]).map(f=>AlbumLensoSearch.cosine(face.desc,f.desc))); if (score<+$('#searchThreshold').value) continue; }
    else if (tab==='duplicates') { if (q.hi==null || it.hi==null) continue; score=1-AlbumLensoSearch.hamming(q.hi,q.lo,it.hi,it.lo)/64; if (score<.8) continue; }
    else if (tab==='similar') { score=AlbumLensoSearch.cosine(q.sceneVec,it.sceneVec); if (score<0) continue; }
    else { if (!q.exif?.gps || !it.exif?.gps) continue; distance=AlbumLensoSearch.distance(q.exif.gps,it.exif.gps); if (!Number.isFinite(distance) || distance>+$('#searchRadius').value) continue; score=-distance; }
    results.push({it,score,distance});
  }
  const sort=$('#searchSort').value; results.sort((a,b)=>sort==='new'?(b.it.dateTime||0)-(a.it.dateTime||0):sort==='old'?(a.it.dateTime||0)-(b.it.dateTime||0):sort==='size'?b.it.size-a.it.size:b.score-a.score);
  const largest=results.reduce((a,x)=>!a || x.it.w*x.it.h>a.it.w*a.it.h?x:a,null), earliest=results.reduce((a,x)=>!a || (x.it.dateTime||Infinity)<(a.it.dateTime||Infinity)?x:a,null);
  const resultIds=results.map(r=>r.it.id);
  for (const result of results) { const tile=mediaTile(result.it,resultIds); tile.append(el('div','chip',tab==='places'?(result.distance/1000).toFixed(2)+' km':t('similarityPct',{n:Math.round(result.score*100)}))); if (tab==='duplicates' && result===largest) tile.append(el('div','chip',t('largestCandidate'))); if (tab==='duplicates' && result===earliest) tile.append(el('div','chip',t('earliest'))); root.append(tile); }
  $('#searchStatus').textContent=t('resultsN',{n:results.length});
}
function initExtras() {
  $('#categoryRun').onclick=()=>classifyMissing(true); $('#collectionsBtn').onclick=async()=>{extra.collections=await DB.get('app_state','collections')||[];renderCollections();$('#collectionsDlg').showModal();};
  $('#collectionClose').onclick=()=>$('#collectionsDlg').close(); $('#collectionCreate').onclick=async()=>{const input=$('#collectionName'),name=cleanName(input.value);if(!name||extra.collections.some(c=>c.name===name)){toast(t('nameTaken'));return;}extra.collections.push({name,paths:[]});input.value='';await saveCollections();renderCollections();};
  $('#queryFile').onchange=e=>setQuery(e.target.files[0]); const drop=$('#queryDrop'); drop.ondragover=e=>e.preventDefault(); drop.ondrop=e=>{e.preventDefault();setQuery(e.dataTransfer.files[0]);}; document.addEventListener('paste',e=>{if(S.step!=='search')return;const file=[...e.clipboardData.items].find(x=>x.type.startsWith('image/'))?.getAsFile();if(file){e.preventDefault();setQuery(file);}});
  $$('#searchTabs button').forEach(b=>b.onclick=()=>{extra.searchTab=b.dataset.search;renderSearch();}); for(const id of ['searchThreshold','searchRadius','searchFrom','searchTo','searchSize','searchCategory','searchKeyword','searchSort']) $('#'+id).oninput=renderSearch;
  $('#searchAll').onclick=()=>{$$('#searchResults .selection-wrap').forEach(w=>S.selected.add(+w.dataset.photoId));syncSelection();}; $('#searchCollect').onclick=()=>addCollection(selectedIn('#searchResults')); $('#searchMove').onclick=async()=>{const input=el('input');input.placeholder=t('personName');input.setAttribute('aria-label',t('personName'));if(await ask({title:t('assignPerson'),body:input})){const name=cleanName(input.value);if(name)await batchMove(selectedIn('#searchResults'),[folders().people,name]);}};
}

/* ---------- navigation, language ---------- */
/* Timeline and offline places. */
const timelineState = { zoom: 'event', names: {}, matched: [] };
const timelineLive = () => S.items.filter(it => !it.err && !it.gone);
const liveEvents = items => AlbumTimeline.buildTimelineEvents(items, { lang:S.lang, customEventNames:timelineState.names });
function timelineContext(items) {
  const options = { lang:S.lang, customEventNames:timelineState.names };
  return { events:liveEvents(items), locations:AlbumTimeline.buildLocationClusters(items,options), people:S.clusters.map(c=>({id:String(c.cid),name:c.name,items:[...photosOf(c)].map(id=>S.byId.get(id)).filter(Boolean)})) };
}
function timelineGrid(items) {
  const grid=el('div','tiles'), ids=items.map(it=>it.id);
  for(const it of items){const tile=el('button','cat-card');tile.type='button';const canvas=cv(264,264);canvas.dataset.id=it.id;watchThumb(canvas);tile.append(canvas,el('span','',it.name));tile.onclick=()=>openLightbox(it.id,ids);grid.append(tile);}return grid;
}
function optionsFor(selector, entries) { const node=$(selector), value=node.value; node.replaceChildren(new Option(t('all'),''));for(const [key,label] of entries)node.append(new Option(label,key));node.value=value; }
function timelineDateLabel(timestamp) {
  if (!timestamp) return AlbumTimeline.undatedLabel(S.lang);
  const date = new Date(timestamp), pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function renderTimeline() {
  const items=timelineLive(),ctx=timelineContext(items);
  const periodOptions={lang:S.lang};
  optionsFor('#timelineDate',[...AlbumTimeline.buildTimelineYears(items,periodOptions).map(x=>[x.key,x.label]),...AlbumTimeline.buildTimelineMonths(items,periodOptions).filter(x=>x.key!==AlbumTimeline.UNDATED).map(x=>[x.key,x.label])]);
  optionsFor('#timelinePlace',[...ctx.events.map(x=>[x.id,x.title]),...ctx.locations.clusters.map(x=>[x.id,x.label])]);
  optionsFor('#timelinePerson',ctx.people.map(p=>[p.id,p.name||t('unnamed')+' '+p.id]));
  optionsFor('#timelineCategory',AlbumSmartCategories.keys.map(key=>[key,catLabel(key)]));
  const filters={yearMonth:$('#timelineDate').value,eventOrPlaceId:$('#timelinePlace').value,personId:$('#timelinePerson').value,categoryId:$('#timelineCategory').value,query:$('#timelineQuery').value};
  const matched=timelineState.matched=AlbumTimeline.filterTimelineItems(items,filters,ctx);$('#timelineCount').textContent=t('matched',{n:matched.length});
  $$('#timelineZoom button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.zoom===timelineState.zoom)));
  renderMemories();
  const root=$('#timelineList');root.replaceChildren();const set=new Set(matched);
  const groups=timelineState.zoom==='event'?ctx.events.map(e=>({...e,items:e.items.filter(it=>set.has(it))})).filter(e=>e.items.length):timelineState.zoom==='month'?AlbumTimeline.buildTimelineMonths(matched,periodOptions):AlbumTimeline.buildTimelineYears(matched,periodOptions);
  for(const group of groups){const section=el('section','timeline-group'),header=el('div','timeline-head'),title=el('h3','',group.title||group.label);header.append(title,el('span','chip',t('itemCount',{n:group.items.length}))); if (group.dateStart != null) {const start=timelineDateLabel(group.dateStart),end=timelineDateLabel(group.dateEnd);header.append(el('span','',start===end?start:start+' – '+end));}
    header.append(groupButtons(group.items,group.title||group.label,group.dateStart));
    if(timelineState.zoom==='event'){const edit=el('button','btn-sm','✎');edit.type='button';edit.setAttribute('aria-label',t('renameEvent'));edit.onclick=async()=>{const input=el('input');input.value=group.title;if(await ask({title:t('renameEvent'),body:input})){timelineState.names[group.id]=input.value.trim();await DB.put('app_state','timelineEventNames',timelineState.names);renderTimeline();}};header.append(edit);}
    section.append(header);if(timelineState.zoom==='year'){const b=el('button','btn',t('months'));b.type='button';b.onclick=()=>{$('#timelineDate').value=group.key;timelineState.zoom='month';renderTimeline();};section.append(b);}section.append(timelineGrid(group.items));root.append(section);}
}
function renderPlaces(){const root=$('#placesList');root.replaceChildren();const data=AlbumTimeline.buildLocationClusters(timelineLive(),{lang:S.lang,customEventNames:timelineState.names});for(const group of [...data.clusters,...data.noGpsEvents]){const details=el('details','timeline-group'),summary=el('summary','',`${group.label||group.title} · ${group.dateRangeLabel||''} · ${group.count}`);const cover=cv(160,160);cover.dataset.id=group.coverItem.id;watchThumb(cover);summary.prepend(cover);details.append(summary,timelineGrid(group.items));const wrap=el('div','place-group');wrap.append(details,groupButtons(group.items,group.label||group.title,group.dateStart));root.append(wrap);}if(data.noGpsEvents.length){const h=el('h3','',t('noGps'));const first=root.children[data.clusters.length];root.insertBefore(h,first||null);}}
async function copyTimelineItems(items,parts){if(!items.length){toast(t('noItems'));return;}if(!await requireLive(items))return;if(S.source?.type!=='dir'){toast(t('needFolder'));return;}if(!await ensureWrite()){toast(t('needPerm'));return;}let failed=0;for(const it of items){try{await copyItem(it,parts.map(x=>AlbumTimeline.sanitizeFolderSegment(x)));}catch(e){failed++;console.warn('copy',e);}}await persistUndo(true);toast(t('copiedCount',{n:items.length-failed}));}
/* Archive plans use the events of every live item, so a filtered subset keeps the same event ids and custom names. */
async function archiveTimeline(){const items=timelineState.matched,plan=AlbumTimeline.buildArchivePlan(items,$('#archiveMode').value,timelineState.names,{events:liveEvents(timelineLive()),lang:S.lang});if(!plan.length){toast(t('noItems'));return;}if(!await requireLive(items))return;if(S.source?.type!=='dir'){toast(t('needFolder'));return;}if(!await ask({title:t('archive'),body:t('archiveConfirm',{n:plan.length})}))return;if(!await ensureWrite()){toast(t('needPerm'));return;}const start=S.log.length;let failed=0;busy.show(t('moving',{i:0,n:plan.length}));for(const [i,row] of plan.entries()){busy.set(t('moving',{i:i+1,n:plan.length}),(i+1)/plan.length);try{await moveItem(row.item,[row.targetFolder]);}catch(e){failed++;console.warn('archive',e);}}busy.hide();await finishBatch(start,'exif');toast(t('archivedCount',{n:plan.length-failed}));renderTimeline();}
function initTimeline(){DB.get('app_state','timelineEventNames').then(names=>{timelineState.names=names||{};if(S.step==='timeline')renderTimeline();});$$('#timelineZoom button').forEach(b=>b.onclick=()=>{timelineState.zoom=b.dataset.zoom;renderTimeline();});for(const id of ['timelineDate','timelinePlace','timelinePerson','timelineCategory'])$('#'+id).oninput=renderTimeline;let typing=0;$('#timelineQuery').oninput=()=>{clearTimeout(typing);typing=setTimeout(renderTimeline,250);};$('#timelineClear').onclick=()=>{for(const id of ['timelineDate','timelinePlace','timelinePerson','timelineCategory','timelineQuery'])$('#'+id).value='';renderTimeline();};$('#timelineCopy').onclick=async()=>{const input=el('input');if(await ask({title:t('copyResults'),body:input}))await copyTimelineItems(timelineState.matched,[input.value]);};$('#timelineCollect').onclick=()=>addCollection(timelineState.matched);$('#archiveRun').onclick=archiveTimeline;$('#timelineCleanup').onclick=()=>go('similar');}

/* 手機平台專屬說明及匯出。 */
Object.assign(I18N.zh,{iosIntro:'iPhone／iPad 小幫手：整理後可匯出《捷徑》整理檔或分類 ZIP，交給 iOS 原生《捷徑》與《檔案》App 歸類與刪除。',iosPlan:'匯出 iOS《捷徑》整理檔',iosZip:'下載已分類資料夾 ZIP',iosTutorial:'iOS《捷徑》設定教學',iosCopy:'一鍵複製範例動作說明',iosStepDelete:'刪除：在捷徑用「取得檔案」選擇 album-keeper-ios-plan.json →「取得字典值」鍵 deleteList →「重複每一項」→ 取得 name 與 dateIso → 用「尋找照片」依檔名及拍攝日期比對 →「加入變數」；迴圈後「刪除照片」。iOS 會要求一次系統確認，照片移至「最近刪除」。',iosStepAlbums:'相簿：取得字典值 albums → 重複每一項 → 取得 albumName 和 files → 尋找照片 →「儲存至相簿」。相簿不存在時建立相簿。',iosStepFiles:'檔案 App：點選下載的 AlbumKeeper_分類相簿.zip 解壓分類資料夾；也可用捷徑「移動檔案」依 folderMoves 的 fromPath 與 toPath 搬移。',androidTitle:'Android 直接整理手機資料夾教學',androidFolder:'Chrome 直接讀寫：若系統擋住 DCIM 根目錄，請選 DCIM/Camera、Pictures 或自建子資料夾，授權後即可直接搬移。',androidChrome:'若使用 Brave、LINE 或其他內建瀏覽器，請點右上角選單 → 在 Chrome 中開啟，以使用直接搬移。',androidScript:'大量整理：下載腳本放在照片資料夾根目錄執行。',scanFirst:'請先掃描照片或影片。',zipProgress:'打包中 {i}／{n}',zipLarge:'檔案超過 1.5 GB，打包可能使用大量記憶體。',exportFailed:'匯出失敗：{error}'});
Object.assign(I18N['zh-Hans'],{iosIntro:'iPhone／iPad 小帮手：整理后可导出《快捷指令》整理文件或分类 ZIP，交给 iOS 原生《快捷指令》与《文件》App 归类与删除。',iosPlan:'导出 iOS《快捷指令》整理文件',iosZip:'下载已分类文件夹 ZIP',iosTutorial:'iOS《快捷指令》设置教程',iosCopy:'一键复制示例操作说明',iosStepDelete:'删除：在快捷指令中「获取文件」选择 album-keeper-ios-plan.json →「获取字典值」键 deleteList →「重复每一项」→ 获取 name 与 dateIso →「查找照片」按文件名和拍摄日期匹配 →「添加到变量」；循环后「删除照片」。iOS 会要求一次系统确认，照片移至「最近删除」。',iosStepAlbums:'相簿：获取字典值 albums → 重复每一项 → 获取 albumName 和 files → 查找照片 →「存储到相簿」。相簿不存在时创建相簿。',iosStepFiles:'文件 App：点击下载的 AlbumKeeper_分类相簿.zip 解压分类文件夹；也可用快捷指令「移动文件」依 folderMoves 的 fromPath 和 toPath 移动。',androidTitle:'Android 直接整理手机文件夹教程',androidFolder:'Chrome 直接读写：若系统阻止 DCIM 根目录，请选择 DCIM/Camera、Pictures 或自建子文件夹，授权后即可直接移动。',androidChrome:'若使用 Brave、LINE 或其他内置浏览器，请点击右上角菜单 → 在 Chrome 中打开，以使用直接移动。',androidScript:'大量整理：下载脚本放在照片文件夹根目录执行。',scanFirst:'请先扫描照片或视频。',zipProgress:'打包中 {i}／{n}',zipLarge:'文件超过 1.5 GB，打包可能使用大量内存。',exportFailed:'导出失败：{error}'});
Object.assign(I18N.en,{iosIntro:'iPhone / iPad helper: export a Shortcuts plan or categorized ZIP, then use the iOS Shortcuts and Files apps to organize or delete.',iosPlan:'Export iOS Shortcuts plan',iosZip:'Download categorized folders ZIP',iosTutorial:'iOS Shortcuts setup guide',iosCopy:'Copy example actions',iosStepDelete:'Delete: use Get File to select album-keeper-ios-plan.json → Get Dictionary Value for deleteList → Repeat with Each → get name and dateIso → Find Photos matching filename and date taken → Add to Variable. After the loop, Delete Photos asks for one system confirmation and moves photos to Recently Deleted.',iosStepAlbums:'Albums: get dictionary value albums → repeat each → get albumName and files → Find Photos → Save to Photo Album. Create the album if it does not exist.',iosStepFiles:'Files app: tap the downloaded AlbumKeeper_分類相簿.zip to extract the categorized folders. Alternatively use Move File in Shortcuts with folderMoves fromPath and toPath.',androidTitle:'Organize Android folders directly',androidFolder:'Direct access in Chrome: if the system blocks the DCIM root, select DCIM/Camera, Pictures, or a folder you created to grant access and move files.',androidChrome:'In Brave, LINE or another in-app browser, use the top-right menu → Open in Chrome to enable direct moves.',androidScript:'For bulk organization, download a script and run it from the photo folder root.',scanFirst:'Scan photos or videos first.',zipProgress:'Packing {i} / {n}',zipLarge:'Files exceed 1.5 GB; packing may use substantial memory.',exportFailed:'Export failed: {error}'});
/* v3.2.2: every remaining screen string, in all three languages. */
Object.assign(I18N.zh,{noteInsecure:'請用 https 或 localhost 開啟才能直接開啟資料夾，或改用「選擇檔案」。',pickNotAllowed:'瀏覽器沒有開啟資料夾選擇視窗，請再按一次「選擇資料夾」。',pickFailed:'無法開啟資料夾，請改用「選擇檔案」。',undoBanner:'上次整理（{f}）有 {n} 筆可復原紀錄',undoLast:'復原上次搬移',dismiss:'忽略',lastDir:'繼續整理上次的資料夾（{f}）',lastDirFail:'無法開啟上次的資料夾',needRead:'沒有取得讀取權限，無法繼續整理上次的資料夾。',cacheInfo:'分析快取：{n} 筆，約 {s}',clearCache:'清除分析快取',cacheCleared:'已清除分析快取',collections:'收藏夾',exportCsv:'匯出原路徑 → 新路徑對照表（CSV）',exportMd:'匯出整理統計報告（Markdown）',pause:'暫停',resume:'繼續',scanProgress:'分析進度',eta:'預估剩餘約 {m} 分 {s} 秒',scanStopped:'已停止，尚未分析任何項目。',scanError:'分析中斷，請再試一次。',scoreGroups:'合照人臉評分',scoring:'正在分析合照人臉',faceModelFail:'無法載入人臉辨識模型',simSearchLabel:'搜尋檔名或子資料夾',preservePaths:'保留原子資料夾結構',copyGrouping:'複製清單分組',groupByMonth:'依年月',groupByPath:'依原子資料夾',otherTools:'其他整理工具',resetSuggestions:'重設為建議勾選（{n}）',searchThis:'以此圖搜尋',earliest:'最早原檔',bestFaces:'推薦保留（最佳人臉）',rootFolder:'根目錄',unknownDate:'未知日期',notRestored:'；{n} 筆未復原',noLastFolder:'找不到上次的資料夾',undoFail:'無法復原上次搬移',orgTitle:'整理工具',orgDate:'依年月整理',orgQuality:'模糊／過暗／截圖',orgVideos:'大影片排行',qBlur:'模糊',qDark:'過暗',qShot:'截圖',orgMove:'搬移勾選項目',noMatch:'沒有符合的項目。',moveConfirm:'將 {n} 個項目搬進「{f}」？',pplSearchLabel:'搜尋人物、檔名或子資料夾',noOtherPeople:'沒有其他人物可選',personN:'人物 {n}',chooseTarget:'選擇目標人物',mergePeople:'合併人物',split:'拆出',moveTo:'移至',searchFace:'搜這張臉',needPersonName:'請輸入人物名稱',analyzingRef:'正在分析 {name}（{i}／{n}）',noClearFace:'{name}：找不到清晰的人臉',noVector:'無法建立人物向量',importRef:'匯入基準照',personName:'人物名稱',importOne:'單張匯入',importBatch:'資料夾批次匯入（人名／照片）',importedN:'已匯入 {n} 位人物',pickPhotoName:'請選擇照片並輸入人物名稱',pickPeopleFolder:'請選擇包含人物子資料夾的資料夾',readFolderFail:'無法讀取資料夾',save:'儲存',nameTaken:'名稱空白或已存在',csvHead:'原路徑|新路徑|動作|大小',mdTitle:'主恢復相簿收納師・整理統計報告',mdFolder:'資料夾',mdMoved:'搬移',mdCopied:'複製',mdFailed:'失敗',mdSize:'總大小',classifying:'分類中 {i} / {n}',classifiedErr:'分類完成，{n} 個項目無法分析',classified:'分類完成',itemsN:'{n} 個項目',selectAll:'全選',moveInto:'搬進 {f}',selectFirst:'請先選取項目',moveDoneFail:'搬移完成，失敗 {n} 項',moveDone:'搬移完成，可復原',needCollection:'請先建立收藏夾',added:'已加入收藏夾',view:'查看',rename:'重新命名',del:'刪除',deleteCollection:'刪除收藏夾',deleteCollectionBody:'確定刪除「{f}」？照片不會刪除。',exportCsvShort:'匯出 CSV',csvPath:'路徑',moveIntoCollection:'搬進收藏夾',collectionsTitle:'主題收藏夾',collectionName:'收藏夾名稱',create:'建立',pickImage:'請選擇圖片',queryAnalyzing:'正在分析查詢圖片…',queryFail:'無法讀取查詢圖片',chooseFace:'選擇人臉 {n}',faceHint:'臉部較小或偏模糊，建議換一張正面清晰照',similarityPct:'{n}% 相似度',pickQuery:'請選擇查詢圖片',largestCandidate:'最高解析度原檔候選',resultsN:'{n} 個結果',assignPerson:'指定人物',queryPick:'選擇或拖放查詢圖片',queryPaste:'也可貼上圖片（Ctrl+V）',queryAlt:'查詢圖片',queryLocal:'查詢圖僅留在瀏覽器記憶體，絕不上傳',sDup:'重複／壓縮版',sSimilar:'相似場景',sPlaces:'同地點',similarity:'相似度',distance:'距離',dateFrom:'日期從',dateTo:'日期至',minSize:'最小大小 MB',fileName:'檔名',sort:'排序',sortScore:'最相似',sortNew:'最新',sortOld:'最舊',sortSize:'檔案最大',searchMove:'指定／搬進人物',categoryRun:'開始智慧分類',categoryProgress:'智慧分類進度',driveBackup:'備份到我的 Google Drive',termsLink:'使用條款與隱私權聲明',lbAria:'照片檢視',lbPrev:'上一張',lbNext:'下一張',lbStudio:'AI 修圖／一鍵優化',lbCompare:'並排比較',pickPhoto:'請選擇照片',needFolderAuth:'請先授權資料夾',studioFail:'無法開啟修圖：{e}',iosDelConfirm:'整理檔會列出 {n} 個你在「相似與清理」看過或勾選的待刪除項目；執行捷徑後它們會移到「最近刪除」。要繼續匯出嗎？',iosDelNone:'你還沒有在「相似與清理」確認任何待刪除項目，這份整理檔不會刪除照片。要繼續匯出嗎？',zipTooLarge:'共 {n} 個檔案（{s}），超過單次打包上限（{maxN} 個或 {max}）。請先篩選或分批整理後再匯出。',zipName:'AlbumKeeper_分類相簿.zip',faceCount:'{n}張臉',allOpen:'全睜眼',closedN:'{n}人疑似閉眼',tilted:'側臉／歪頭',blurry:'略偏糊'});
Object.assign(I18N['zh-Hans'],{noteInsecure:'请用 https 或 localhost 打开才能直接打开文件夹，或改用「选择文件」。',pickNotAllowed:'浏览器没有打开文件夹选择窗口，请再按一次「选择文件夹」。',pickFailed:'无法打开文件夹，请改用「选择文件」。',undoBanner:'上次整理（{f}）有 {n} 笔可复原记录',undoLast:'复原上次移动',dismiss:'忽略',lastDir:'继续整理上次的文件夹（{f}）',lastDirFail:'无法打开上次的文件夹',needRead:'没有取得读取权限，无法继续整理上次的文件夹。',cacheInfo:'分析缓存：{n} 条，约 {s}',clearCache:'清除分析缓存',cacheCleared:'已清除分析缓存',collections:'收藏夹',exportCsv:'导出原路径 → 新路径对照表（CSV）',exportMd:'导出整理统计报告（Markdown）',pause:'暂停',resume:'继续',scanProgress:'分析进度',eta:'预计剩余约 {m} 分 {s} 秒',scanStopped:'已停止，尚未分析任何项目。',scanError:'分析中断，请再试一次。',scoreGroups:'合照人脸评分',scoring:'正在分析合照人脸',faceModelFail:'无法加载人脸识别模型',simSearchLabel:'搜索文件名或子文件夹',preservePaths:'保留原子文件夹结构',copyGrouping:'复制清单分组',groupByMonth:'按年月',groupByPath:'按原子文件夹',otherTools:'其他整理工具',resetSuggestions:'重置为建议勾选（{n}）',searchThis:'以此图搜索',earliest:'最早原文件',bestFaces:'推荐保留（最佳人脸）',rootFolder:'根目录',unknownDate:'未知日期',notRestored:'；{n} 笔未复原',noLastFolder:'找不到上次的文件夹',undoFail:'无法复原上次移动',orgTitle:'整理工具',orgDate:'按年月整理',orgQuality:'模糊／过暗／截图',orgVideos:'大视频排行',qBlur:'模糊',qDark:'过暗',qShot:'截图',orgMove:'移动勾选项目',noMatch:'没有符合的项目。',moveConfirm:'将 {n} 个项目移到「{f}」？',pplSearchLabel:'搜索人物、文件名或子文件夹',noOtherPeople:'没有其他人物可选',personN:'人物 {n}',chooseTarget:'选择目标人物',mergePeople:'合并人物',split:'拆出',moveTo:'移至',searchFace:'搜这张脸',needPersonName:'请输入人物名称',analyzingRef:'正在分析 {name}（{i}／{n}）',noClearFace:'{name}：找不到清晰的人脸',noVector:'无法建立人物向量',importRef:'导入基准照',personName:'人物名称',importOne:'单张导入',importBatch:'文件夹批量导入（人名／照片）',importedN:'已导入 {n} 位人物',pickPhotoName:'请选择照片并输入人物名称',pickPeopleFolder:'请选择包含人物子文件夹的文件夹',readFolderFail:'无法读取文件夹',save:'保存',nameTaken:'名称为空或已存在',csvHead:'原路径|新路径|操作|大小',mdTitle:'主恢复相册收纳师・整理统计报告',mdFolder:'文件夹',mdMoved:'移动',mdCopied:'复制',mdFailed:'失败',mdSize:'总大小',classifying:'分类中 {i} / {n}',classifiedErr:'分类完成，{n} 个项目无法分析',classified:'分类完成',itemsN:'{n} 个项目',selectAll:'全选',moveInto:'移到 {f}',selectFirst:'请先选择项目',moveDoneFail:'移动完成，失败 {n} 项',moveDone:'移动完成，可复原',needCollection:'请先创建收藏夹',added:'已加入收藏夹',view:'查看',rename:'重命名',del:'删除',deleteCollection:'删除收藏夹',deleteCollectionBody:'确定删除「{f}」？照片不会删除。',exportCsvShort:'导出 CSV',csvPath:'路径',moveIntoCollection:'移到收藏夹',collectionsTitle:'主题收藏夹',collectionName:'收藏夹名称',create:'创建',pickImage:'请选择图片',queryAnalyzing:'正在分析查询图片…',queryFail:'无法读取查询图片',chooseFace:'选择人脸 {n}',faceHint:'脸部较小或偏模糊，建议换一张正面清晰照',similarityPct:'{n}% 相似度',pickQuery:'请选择查询图片',largestCandidate:'最高分辨率原文件候选',resultsN:'{n} 个结果',assignPerson:'指定人物',queryPick:'选择或拖放查询图片',queryPaste:'也可粘贴图片（Ctrl+V）',queryAlt:'查询图片',queryLocal:'查询图仅留在浏览器内存，绝不上传',sDup:'重复／压缩版',sSimilar:'相似场景',sPlaces:'同地点',similarity:'相似度',distance:'距离',dateFrom:'日期从',dateTo:'日期至',minSize:'最小大小 MB',fileName:'文件名',sort:'排序',sortScore:'最相似',sortNew:'最新',sortOld:'最旧',sortSize:'文件最大',searchMove:'指定／移到人物',categoryRun:'开始智能分类',categoryProgress:'智能分类进度',driveBackup:'备份到我的 Google Drive',termsLink:'使用条款与隐私声明',lbAria:'照片查看',lbPrev:'上一张',lbNext:'下一张',lbStudio:'AI 修图／一键优化',lbCompare:'并排比较',pickPhoto:'请选择照片',needFolderAuth:'请先授权文件夹',studioFail:'无法打开修图：{e}',iosDelConfirm:'整理文件会列出 {n} 个你在「相似与清理」看过或勾选的待删除项目；运行快捷指令后它们会移到「最近删除」。要继续导出吗？',iosDelNone:'你还没有在「相似与清理」确认任何待删除项目，这份整理文件不会删除照片。要继续导出吗？',zipTooLarge:'共 {n} 个文件（{s}），超过单次打包上限（{maxN} 个或 {max}）。请先筛选或分批整理后再导出。',zipName:'AlbumKeeper_分类相簿.zip',faceCount:'{n}张脸',allOpen:'全睁眼',closedN:'{n}人疑似闭眼',tilted:'侧脸／歪头',blurry:'略偏糊'});
Object.assign(I18N.zh,{androidUpdate:'這個 Chrome 版本還不能開啟資料夾，請更新 Chrome；在那之前可用「選擇檔案」看建議，再用下方腳本搬移。'});
Object.assign(I18N['zh-Hans'],{androidUpdate:'这个 Chrome 版本还不能打开文件夹，请更新 Chrome；在那之前可用「选择文件」看建议，再用下方脚本移动。'});
Object.assign(I18N.en,{androidUpdate:'This version of Chrome cannot open folders yet. Update Chrome; until then use "Choose files" for suggestions and the script below to move files.',noteInsecure:'Open this page over https or localhost to open folders directly, or use "Choose files" instead.',pickNotAllowed:'The browser did not open the folder picker. Press "Choose a folder" again.',pickFailed:'The folder could not be opened. Use "Choose files" instead.',undoBanner:'Last session ({f}) has {n} moves that can be undone',undoLast:'Undo last moves',dismiss:'Dismiss',lastDir:'Continue with the last folder ({f})',lastDirFail:'The last folder could not be opened',needRead:'Read access was not granted, so the last folder cannot be opened.',cacheInfo:'Analysis cache: {n} entries, about {s}',clearCache:'Clear analysis cache',cacheCleared:'Analysis cache cleared',collections:'Collections',exportCsv:'Export old → new path table (CSV)',exportMd:'Export summary report (Markdown)',pause:'Pause',resume:'Resume',scanProgress:'Scan progress',eta:'About {m} min {s} s left',scanStopped:'Stopped before any item was scanned.',scanError:'Scanning stopped. Please try again.',scoreGroups:'Score faces in group photos',scoring:'Scoring faces in group photos',faceModelFail:'The face model could not be loaded',simSearchLabel:'Search file names or subfolders',preservePaths:'Keep the original subfolder structure',copyGrouping:'Group the copied list',groupByMonth:'By month',groupByPath:'By original subfolder',otherTools:'More tools',resetSuggestions:'Reset to suggestions ({n})',searchThis:'Search with this',earliest:'Earliest original',bestFaces:'Keep (best faces)',rootFolder:'Root folder',unknownDate:'Unknown date',notRestored:'; {n} not restored',noLastFolder:'The last folder could not be found',undoFail:'The last moves could not be undone',orgTitle:'Tidy-up tools',orgDate:'By month',orgQuality:'Blurry / dark / screenshots',orgVideos:'Largest videos',qBlur:'Blurry',qDark:'Too dark',qShot:'Screenshot',orgMove:'Move ticked items',noMatch:'Nothing matches.',moveConfirm:'Move {n} items into "{f}"?',pplSearchLabel:'Search people, file names or subfolders',noOtherPeople:'There is no other person to choose',personN:'Person {n}',chooseTarget:'Choose the target person',mergePeople:'Merge person',split:'Split off',moveTo:'Move to',searchFace:'Search this face',needPersonName:'Enter a name',analyzingRef:'Analyzing {name} ({i} of {n})',noClearFace:'{name}: no clear face found',noVector:'Could not build the face profile',importRef:'Import reference photos',personName:'Name',importOne:'Import one photo',importBatch:'Import a folder (name / photos)',importedN:'Imported {n} people',pickPhotoName:'Choose a photo and enter a name',pickPeopleFolder:'Choose a folder that has one subfolder per person',readFolderFail:'The folder could not be read',save:'Save',nameTaken:'The name is empty or already used',csvHead:'Old path|New path|Action|Size',mdTitle:"Lord's Recovery Album Keeper · Summary report",mdFolder:'Folder',mdMoved:'Moved',mdCopied:'Copied',mdFailed:'Failed',mdSize:'Total size',classifying:'Categorizing {i} / {n}',classifiedErr:'Categorizing done; {n} items could not be analyzed',classified:'Categorizing done',itemsN:'{n} items',selectAll:'Select all',moveInto:'Move into {f}',selectFirst:'Select some items first',moveDoneFail:'Moved; {n} failed',moveDone:'Moved. You can undo this.',needCollection:'Create a collection first',added:'Added to the collection',view:'View',rename:'Rename',del:'Delete',deleteCollection:'Delete collection',deleteCollectionBody:'Delete "{f}"? The photos are not deleted.',exportCsvShort:'Export CSV',csvPath:'Path',moveIntoCollection:'Move into collection folder',collectionsTitle:'Collections',collectionName:'Collection name',create:'Create',pickImage:'Choose an image',queryAnalyzing:'Analyzing the query image…',queryFail:'The query image could not be read',chooseFace:'Choose face {n}',faceHint:'The face is small or blurry; try a clear, front-facing photo',similarityPct:'{n}% similar',pickQuery:'Choose a query image',largestCandidate:'Highest-resolution original candidate',resultsN:'{n} results',assignPerson:'Assign to person',queryPick:'Choose or drop a query image',queryPaste:'You can also paste an image (Ctrl+V)',queryAlt:'Query image',queryLocal:'The query image stays in browser memory and is never uploaded',sDup:'Duplicates / compressed',sSimilar:'Similar scenes',sPlaces:'Same place',similarity:'Similarity',distance:'Distance',dateFrom:'From',dateTo:'To',minSize:'Min size (MB)',fileName:'File name',sort:'Sort',sortScore:'Most similar',sortNew:'Newest',sortOld:'Oldest',sortSize:'Largest file',searchMove:'Assign / move to person',categoryRun:'Start smart categories',categoryProgress:'Smart category progress',driveBackup:'Back up to my Google Drive',termsLink:'Terms of Use and Privacy',lbAria:'Photo viewer',lbPrev:'Previous',lbNext:'Next',lbStudio:'AI edit / auto-enhance',lbCompare:'Side by side',pickPhoto:'Choose a photo',needFolderAuth:'Grant folder access first',studioFail:'Could not open the studio: {e}',iosDelConfirm:'The plan lists {n} items you reviewed or ticked in Similar & Cleanup for deletion; running the shortcut moves them to Recently Deleted. Export now?',iosDelNone:'You have not confirmed any deletions in Similar & Cleanup, so this plan deletes nothing. Export anyway?',zipTooLarge:'{n} files ({s}) exceed what one ZIP can hold ({maxN} files or {max}). Filter or split the batch, then export again.',zipName:'AlbumKeeper_albums.zip',faceCount:'{n} faces',allOpen:'eyes open',closedN:'{n} may have eyes closed',tilted:'turned / tilted face',blurry:'slightly blurry'});
for (const [lang, text] of [['zh', '有 {n} 個檔案無法讀取（多半是瀏覽器不支援的影片格式、損毀或過大的檔案），已略過。'], ['zh-Hans', '有 {n} 个文件无法读取（多半是浏览器不支持的视频格式、损坏或过大的文件），已略过。'], ['en', '{n} files could not be read (usually a video format the browser cannot decode, a damaged file, or one that is too large) and were skipped.']]) I18N[lang].unreadable = text;
I18N.en.iosStepFiles = I18N.en.iosStepFiles.replace('AlbumKeeper_分類相簿.zip', 'AlbumKeeper_albums.zip');
const platform = AlbumPlatformGuides.detectPlatform(navigator.userAgent,navigator.maxTouchPoints);
if (navigator.brave) platform.isChrome = false;
function saveGuideFile(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
/* iOS deletes for real (Recently Deleted), so only items the person saw or ticked in Similar & Cleanup are listed. */
const confirmedDeleteIds = () => new Set([...S.del].filter(id => S.reviewedDel.has(id)));
function guidePlan(items, exclude){return AlbumTimeline.buildArchivePlan(items.filter(it=>!exclude.has(it.id)),$('#archiveMode').value,timelineState.names,{events:liveEvents(items),lang:S.lang});}
function guideData(){const items=timelineLive(),ctx=timelineContext(items),del=confirmedDeleteIds(),categories=[];for(const key of AlbumSmartCategories.keys){const list=items.filter(it=>(it.categories||[]).includes(key));if(list.length)categories.push({id:key,label:catLabel(key),items:list});}return {items,deleteIds:S.del,reviewedIds:S.reviewedDel,events:ctx.events,people:ctx.people.filter(p=>p.name?.trim()),categories,archivePlan:guidePlan(items,del)};}
function iosPlan(data){return AlbumPlatformGuides.buildIosPlanJson(data,{lang:S.lang,delFolder:folders().del});}
function guideMoves(){const items=timelineLive(),src=it=>AlbumPlatformGuides.scriptSourcePath(it),name=it=>AlbumTimeline.sanitizeFolderSegment(it.name,'file');return [...guidePlan(items,S.del).map(p=>({fromPath:src(p.item),toPath:p.targetFolder+'/'+p.targetName})),...items.filter(it=>S.del.has(it.id)).map(it=>({fromPath:src(it),toPath:folders().del+'/'+name(it)}))].filter(m=>m.fromPath&&m.fromPath!==m.toPath);}
function exportIosPlan(){if(!S.items.length){toast(t('scanFirst'));return;}const data=guideData(),plan=iosPlan(data),n=plan.deleteList.length;if(!confirm(t(n?'iosDelConfirm':'iosDelNone',{n})))return;saveGuideFile('album-keeper-ios-plan.json',JSON.stringify(plan,null,2),'application/json');}
const ZIP_MAX_BYTES=2*1024**3, ZIP_MAX_FILES=5000;
/* Each file is read once for its CRC, then referenced (not copied) by the Blob, so memory stays near one file. */
async function exportIosZip(button,status){
  if(!S.items.length){toast(t('scanFirst'));return;}
  const data=guideData(),plan=iosPlan(data),total=data.items.reduce((n,it)=>n+(it.size||0),0);
  if(total>ZIP_MAX_BYTES||data.items.length>ZIP_MAX_FILES){const msg=t('zipTooLarge',{n:data.items.length,s:fmtBytes(total),max:fmtBytes(ZIP_MAX_BYTES),maxN:ZIP_MAX_FILES});status.textContent=msg;toast(msg);return;}
  if(!await requireLive(data.items))return;
  button.disabled=true;
  try{const entries=[];for(let i=0;i<data.items.length;i++){const file=await getFile(data.items[i]),crc=AlbumPlatformGuides.crc32(new Uint8Array(await file.arrayBuffer()));entries.push({path:plan.folderMoves[i].toPath,blob:file,size:file.size,crc});status.textContent=t('zipProgress',{i:i+1,n:data.items.length});await new Promise(resolve=>setTimeout(resolve,0));}
    saveGuideFile(t('zipName'),new Blob(AlbumPlatformGuides.buildZip(entries,null,{asParts:true}),{type:'application/zip'}),'application/zip');status.textContent='';}
  catch(e){status.textContent=t('exportFailed',{error:e.message});}
  finally{button.disabled=false;}
}
function guideButton(key,fn){const b=el('button','btn',t(key));b.type='button';b.onclick=fn;return b;}
function renderPlatformGuides(){
 $('#iosGuide').hidden=!platform.isIOS||store.get('iosGuideDismissed',false);
 $$('.ios-tools').forEach(root=>{root.hidden=!platform.isIOS;root.replaceChildren();if(!platform.isIOS)return;const status=el('p');status.setAttribute('role','status');const zip=guideButton('iosZip',()=>exportIosZip(zip,status));root.append(guideButton('iosPlan',exportIosPlan),zip,guideButton('iosTutorial',()=>$('#iosDialog').showModal()),status);});
 // Android gets the shell script only; a PowerShell script is of no use on a phone.
 $$('.android-guide').forEach(root=>{root.hidden=!platform.isAndroid;root.replaceChildren();if(!platform.isAndroid)return;const direct=platform.supportsDirPicker&&!S.dirBlocked,d=el('details'),summary=el('summary','',t('androidTitle')),folder=el('p','',t('androidFolder')),chrome=el('p',!platform.isChrome||!direct?'highlight':'',platform.isChrome&&!direct?t(S.dirBlocked?'noteBlocked':!window.isSecureContext?'noteInsecure':'androidUpdate'):t('androidChrome')),script=el('p','',t('androidScript'));d.append(summary,folder,chrome,script);const b=el('button','btn','apply_moves.sh');b.type='button';b.onclick=()=>{if(!S.items.length){toast(t('scanFirst'));return;}try{saveGuideFile('apply_moves.sh',AlbumPlatformGuides.buildMoveShellScript(guideMoves()),'text/plain;charset=utf-8');}catch(e){toast(t('exportFailed',{error:e.message}));}};d.append(b);root.append(d);});
}

const ORDER = ['pick', 'scan', 'timeline', 'picks', 'places', 'church', 'people', 'categories', 'similar', 'organize', 'search', 'done'];   // same order as the nav
function updateStepsFade() { const n = $('.steps'); n.classList.toggle('more-right', n.scrollWidth - n.clientWidth - n.scrollLeft > 4); }
function go(step) {
  S.step = step;
  for (const s of ORDER) $('#s-' + s).hidden = s !== step;
  const teb = $('#topExportBar'); if (teb) teb.hidden = (!S.items.length && !S.log.length);
  const navStep = step === 'organize' ? 'similar' : step, cur = ORDER.indexOf(navStep);   // tidy-up tools live under Similar & Cleanup
  $$('.steps button').forEach(b => {
    const s = b.dataset.step, i = ORDER.indexOf(s);
    b.classList.toggle('on', s === navStep); b.classList.toggle('past', i < cur);
    b.disabled = step === 'scan' ? true : s === 'scan' || (s !== 'pick' && !S.analyzed);
    if (s === navStep) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const on = $('.steps button.on'); if (on && on.scrollIntoView) on.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  updateStepsFade();
  render(); window.scrollTo(0, 0);
}
function renderPick() {
  const can = canDir();
  const lay = pickLayout(), pf = $('#pickFiles');
  $('#pickDir').hidden = lay.pickDirHidden; $('#pickPhotosOnly').hidden = lay.photoOnlyHidden; $('#iosSpeedTip').hidden = lay.tipHidden;
  pf.classList.toggle('primary', lay.pickFilesPrimary); pf.classList.toggle('btn-l', lay.pickFilesPrimary); pf.classList.toggle('btn-m', !lay.pickFilesPrimary); pf.dataset.i18n = lay.pickFilesKey; pf.textContent = t(lay.pickFilesKey); renderHub();
  // iOS first (no browser there can open folders), then plain http, then Brave.
  const key = S.dirBlocked ? 'noteBlocked' : dirApi() ? 'noteDirOk' : platform.isIOS ? 'noteIos' : !window.isSecureContext ? 'noteInsecure' : navigator.brave ? 'noteBrave' : 'noteNoDir';
  $('#pickNote').textContent = t(key);
  $('#pickNote').classList.toggle('info', can);
  $('#optSub').closest('label').hidden = !can;
  if (!can) $('#lastDir').hidden = true;
  if (S.items.length || S.scanning) $('#resumeCacheBanner').hidden = true;
  renderKnownCount();
}
function render() {
  if (S.step === 'pick') renderPick();
  else if (S.step === 'timeline') renderTimeline();
  else if (S.step === 'picks') renderTopPicks();
  else if (S.step === 'places') renderPlaces();
  else if (S.step === 'church') renderChurch();
  else if (S.step === 'similar') renderSimilar();
  else if (S.step === 'people') renderPeople();
  else if (S.step === 'categories') { renderCategories(); if (S.items.some(it => !it.err && !it.gone && !Array.isArray(it.categories))) classifyMissing(); }
  else if (S.step === 'search') { renderCategories(); renderSearch(); if (S.items.some(it => !it.err && !it.gone && !Array.isArray(it.categories))) classifyMissing(); }
  else if (S.step === 'organize') renderOrganize();
  else if (S.step === 'done') renderDone();
  updateProjectControls(); decoratePhotoCards();
}
function applyLang() {
  document.documentElement.lang = S.lang === 'zh' ? 'zh-Hant' : S.lang; document.title = t('appName');
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $$('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
  $$('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
  $$('[data-i18n-alt]').forEach(e => { e.alt = t(e.dataset.i18nAlt); });
  $$('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
  applyAlbumTheme(false);
  setPaused(!!S.paused);
  $$('#langSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === S.lang))); window.AlbumCloud?.setLanguage(S.lang); $('#themeBtn').setAttribute('aria-label', t('themeAria'));
  $('.steps').setAttribute('aria-label', t('stepsAria')); $('#ver').textContent = t('version', { v: VERSION });
  renderHub(); renderPlatformGuides(); render(); refreshHome(); if (aiPanel) aiPanel.refresh();
}
const darkMq = window.matchMedia('(prefers-color-scheme:dark)');
function applyTheme() {
  const m = store.get('theme', 'light'), dark = m === 'dark' || (m === 'auto' && darkMq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name=theme-color]').content = themeColor(document.documentElement.dataset.albumTheme, dark);
  $$('#themeSeg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === m)));
}
function setTheme(m) { store.set('theme', m); applyTheme(); }
function saveSet() { store.set('set', S.set); }
/* The language is remembered only after the person picks one; before that it follows the system's preferred language.
   Older versions saved 'lang' with every setting change, so only a non-default value there counts as a choice. */
function savedLang() { const v = store.get('uiLang', null); if (v) return v; const old = store.get('lang', null); return old === 'zh-Hans' || old === 'en' ? old : null; }
function setLang(lang) { S.lang = lang; store.set('uiLang', lang); applyLang(); }

window.AlbumCloudContext = { ensureLive: items => requireLive(items), getRoot: async () => S.source?.root || await DB.get('app_state', 'lastDirHandle'), getItems: scope => { let items = S.items.filter(it => !it.err && !it.gone); if (scope === 'classified') items = items.filter(it => it.categories?.length); if (scope === 'view') { const panel = document.querySelector('#s-' + S.step); const ids = new Set([...panel.querySelectorAll('canvas[data-id]')].map(c => +c.dataset.id)); items = items.filter(it => ids.has(it.id)); } return items; }, toast };


/* v3.5.0: Soft UI is the default album theme. The pre-paint script in index.html moves every browser to Soft UI once
   (marker ak_theme_migrated_v350); after that, the theme the person picks here is saved and kept. */
const ALBUM_THEMES = ['softui','linen','polaroid','walnut','darkroom'];
const DEFAULT_ALBUM_THEME = 'softui';
function savedAlbumTheme() { try { const v=localStorage.getItem('ak_album_theme'); return ALBUM_THEMES.includes(v) ? v : null; } catch(e) { return null; } }
function albumTheme() { return savedAlbumTheme() || DEFAULT_ALBUM_THEME; }
let currentAlbumTheme = albumTheme();
const themeNameKeys = {softui:'themeSoftui',linen:'themeLinen',polaroid:'themePolaroid',walnut:'themeWalnut',darkroom:'themeDarkroom'};
const THEME_COLORS = {softui:['#EAE8E2','#161A23'],linen:['#FAF6F0','#171411'],polaroid:['#fdf8f1','#1c1612'],walnut:['#EFE9DF','#171411'],darkroom:['#151210','#151210']};
function themeColor(album, dark) { const c=THEME_COLORS[album]||THEME_COLORS[DEFAULT_ALBUM_THEME]; return c[dark?1:0]; }
function applyAlbumTheme(changed) {
  const v=currentAlbumTheme, prev=document.documentElement.dataset.albumTheme;
  document.documentElement.dataset.albumTheme=v; $('#themePickerBtn').dataset.theme=v; $('#themePickerCurrent').textContent=t(themeNameKeys[v]);
  $$('[data-theme-option]').forEach(card=>card.setAttribute('aria-checked',String(card.dataset.themeOption===v)));
  if(changed){
    try{localStorage.setItem('ak_album_theme',v);}catch(e){}
    // darkroom is a dark room; Soft UI is sculpted for both light and dark, so it keeps the current mode
    if(v==='darkroom') setTheme('dark'); else if(v!=='softui'||prev==='darkroom') setTheme('light'); else applyTheme();
  }
}
Object.assign(I18N.zh,{themeSoftui:'柔和立體 Soft UI',themeSoftuiCaption:'暖灰微立體・按下有觸感的柔光按鍵',exportMdShort:'匯出 Markdown',exportGroup:'匯出整理結果',batchSelectZone:'選取照片',batchActionZone:'照片動作',themePickerTitle:'選擇佈景主題',themeLinenCaption:'溫潤象牙相紙・雙線相框',themePolaroidCaption:'暖陽手作拍立得牆・赤陶暖調',themeWalnutCaption:'美術館展牆・俐落直角與古銅金線',themeDarkroomCaption:'暖炭色暗房・底片格與琥珀安全燈',themeActive:'使用中'});
Object.assign(I18N['zh-Hans'],{themeSoftui:'柔和立体 Soft UI',themeSoftuiCaption:'暖灰微立体・按下有触感的柔光按键',exportMdShort:'导出 Markdown',exportGroup:'导出整理结果',batchSelectZone:'选择照片',batchActionZone:'照片操作',themePickerTitle:'选择布景主题',themeLinenCaption:'温润象牙相纸・双线相框',themePolaroidCaption:'暖阳手作拍立得墙・赤陶暖调',themeWalnutCaption:'美术馆展墙・利落直角与古铜金线',themeDarkroomCaption:'暖炭色暗房・底片格与琥珀安全灯',themeActive:'使用中'});
Object.assign(I18N.en,{themeSoftui:'Soft UI Sculpted',themeSoftuiCaption:'Warm grey relief and tactile, pressable keys',exportMdShort:'Export Markdown',exportGroup:'Export results',batchSelectZone:'Select photos',batchActionZone:'Photo actions',themePickerTitle:'Choose an album theme',themeLinenCaption:'Ivory paper and double-rule mats',themePolaroidCaption:'Sunlit hand-made print wall and terracotta',themeWalnutCaption:'Gallery wall and burnished gold lines',themeDarkroomCaption:'Warm charcoal, film frames and amber light',themeActive:'Active'});
Object.assign(I18N.zh,{hubGreet:'今天要整理哪一本相簿呢？',hubGreetUser:'{name}，今天要整理哪一本相簿呢？',wallAlt:'掛在繩子上的四張拍立得：全家福、孩子們的笑、步道風景和爺爺奶奶',wall1:'2026·秋 台中相調',wall2:'孩子們的笑',wall3:'大坑步道',wall4:'爺爺奶奶',step1T:'選照片',step1D:'挑一個資料夾，或直接選幾張照片。',step2T:'自動去重、分人物',step2D:'找出重複和模糊的照片，並依人物分組。',step3T:'安心歸檔',step3D:'看過清單再確認，搬錯了也能一鍵復原。',stepsCardAria:'三個步驟',quickBarAria:'快速操作',quickCloud:'雲端預覽',quickFav:'收藏夾',quickCloudLogin:'登入後即可使用雲端預覽'});
Object.assign(I18N['zh-Hans'],{hubGreet:'今天要整理哪一本相簿呢？',hubGreetUser:'{name}，今天要整理哪一本相簿呢？',wallAlt:'挂在绳子上的四张拍立得：全家福、孩子们的笑、步道风景和爷爷奶奶',wall1:'2026·秋 台中相调',wall2:'孩子们的笑',wall3:'大坑步道',wall4:'爷爷奶奶',step1T:'选照片',step1D:'挑一个文件夹，或直接选几张照片。',step2T:'自动去重、分人物',step2D:'找出重复和模糊的照片，并按人物分组。',step3T:'安心归档',step3D:'看过清单再确认，搬错了也能一键复原。',stepsCardAria:'三个步骤',quickBarAria:'快捷操作',quickCloud:'云端预览',quickFav:'收藏夹',quickCloudLogin:'登录后即可使用云端预览'});
Object.assign(I18N.en,{hubGreet:'Which album shall we tidy today?',hubGreetUser:'Hi {name}, which album shall we tidy today?',wallAlt:'Four instant prints hanging on strings: a family portrait, laughing kids, a hiking trail and the grandparents',wall1:'Autumn 2026 · Taichung',wall2:'Kids laughing',wall3:'Dakeng Trail',wall4:'Grandpa & Grandma',step1T:'Pick photos',step1D:'Choose a folder, or just a few photos.',step2T:'Find duplicates, group people',step2D:'Spots duplicate and blurry shots and groups photos by person.',step3T:'File with confidence',step3D:'Review the list before anything moves, and undo in one tap.',stepsCardAria:'Three steps',quickBarAria:'Quick actions',quickCloud:'Cloud preview',quickFav:'Collections',quickCloudLogin:'Sign in to use cloud preview'});
Object.assign(I18N.zh,{pickPhotosOnly:'只選照片（較快，不含影片）',pickFilesWithVideo:'選擇照片與影片',quickPickPhotos:'只選照片',iosSpeedTip:'iPhone 加速小提示：點開照片圖庫後，按左下角「選項」→ 格式改選「目前格式」可省去系統轉檔；建議每次先選 50～100 張，分析後會自動存在本機快取。'});
Object.assign(I18N['zh-Hans'],{pickPhotosOnly:'只选照片（较快，不含视频）',pickFilesWithVideo:'选择照片与视频',quickPickPhotos:'只选照片',iosSpeedTip:'iPhone 加速小提示：打开照片图库后，点左下角「选项」→ 格式改选「当前」可省去系统转码；建议每次先选 50～100 张，分析后会自动保存在本机缓存。'});
Object.assign(I18N.en,{pickPhotosOnly:'Photos only (faster, no videos)',pickFilesWithVideo:'Choose photos & videos',quickPickPhotos:'Photos only',iosSpeedTip:'iPhone speed tip: in the photo picker, tap "Options" (bottom-left) → choose "Current" format to skip transcoding; select 50–100 photos per batch and your progress is cached locally.'});
let hubUserName = '';
window.AlbumHub = { setUser(name) { hubUserName = String(name || ''); renderHub(); } };
/* Family Hub greeting and the mobile quick bar label: text only, never markup */
function renderHub() {
  const g = $('#hubGreeting'); if (g) g.textContent = hubUserName ? t('hubGreetUser', { name: hubUserName }) : t('hubGreet');
  const q = $('#qbPickLabel'); if (q) q.textContent = t(pickLayout().quickKey);
}
/* v3.4.3: on iPhone and iPad a photos-only picker comes first; the system sheet opens faster without videos. */
const pickLayout = () => AlbumPlatformGuides.pickerLayout({ isIOS: platform.isIOS, canDir: canDir() });
function quickAction(kind) {
  if (kind === 'pick') {
    if (S.step !== 'pick') { go('pick'); return; }
    $('#' + pickLayout().quickTarget).click();
  } else if (kind === 'cloud') {
    const b = $('#cloudAccount [data-action="cloud-preview"]') || $('#cloudAccount [data-action="login"]');
    if (!b) return;
    if (b.dataset.action === 'login') toast(t('quickCloudLogin'));
    b.click();
  } else if (kind === 'fav') $('#collectionsBtn').click();
}
const batchViews = new Set(['timeline','picks','places','church','people','categories','similar','search','scan']);
let selectionAnchor = null;
function visiblePhotoIds() {
  const panel=$('#s-'+S.step); if(!panel) return [];
  return [...new Set([...panel.querySelectorAll('.selection-wrap')].filter(node=>node.getClientRects().length).map(node=>+node.dataset.photoId))].filter(id=>{const it=S.byId.get(id);return it&&!it.gone;});
}
function updateProjectControls(){
  $('#projectBar').hidden=!(S.items.length||S.scanning); $('#batchBar').hidden=!(S.items.length&&batchViews.has(S.step));
  const name=S.source?.root?.name || S.source?.name || S.source?.files?.[0]?.webkitRelativePath?.split('/')[0] || t('projectFiles');
  $('#projectName').textContent=t('projectCount',{name,n:S.items.filter(it=>!it.gone&&!it.err).length});
  $('#batchCount').textContent=t('selectedCount',{n:S.selected.size});
  $('#batchDeleteBtn').disabled=$('#batchFavBtn').disabled=$('#batchDeselectBtn').disabled=!S.selected.size;
  $('#batchBar').classList.toggle('has-selection',S.selected.size>0);
  $('#batchSelectModeBtn').setAttribute('aria-pressed',String(S.selectMode));
  renderBgBar(); renderNextBatch(); updateRelinkButton();
}
function syncSelection(){
  document.querySelectorAll('.selection-wrap').forEach(w=>{const selected=S.selected.has(+w.dataset.photoId);w.classList.toggle('is-selected',selected);const c=w.querySelector('.selection-check input');if(c)c.checked=selected;}); updateProjectControls();
}
function toggleSelection(id, range){
  const ids=visiblePhotoIds(); if(range&&selectionAnchor!==null&&ids.includes(selectionAnchor)&&ids.includes(id)){const a=ids.indexOf(selectionAnchor),b=ids.indexOf(id);ids.slice(Math.min(a,b),Math.max(a,b)+1).forEach(x=>S.selected.add(x));}else if(S.selected.has(id))S.selected.delete(id);else S.selected.add(id); selectionAnchor=id;syncSelection();
}
function decoratePhotoCards(){
  const panel=$('#s-'+S.step); if(!panel||!batchViews.has(S.step))return;
  panel.querySelectorAll('canvas[data-id]').forEach(canvas=>{
    if(canvas.closest('#categoryGrid, summary'))return;
    let card=canvas.closest('.tile, .cat-card');if(!card||card.closest('.selection-wrap'))return;
    const id=+canvas.dataset.id;if(!S.byId.has(id))return;
    const wrap=el('div','selection-wrap');wrap.dataset.photoId=id;card.before(wrap);wrap.append(card);
    const label=el('label','selection-check'),check=el('input');check.type='checkbox';check.setAttribute('aria-label',t('selectPhoto')+' '+S.byId.get(id).name);check.checked=S.selected.has(id);
    check.addEventListener('click',e=>{e.stopPropagation();toggleSelection(id,e.shiftKey);});label.append(check);wrap.append(label);
    card.addEventListener('click',e=>{if(S.selectMode && (e.target===canvas || e.target.closest('.thumb, .cat-card'))){e.preventDefault();e.stopImmediatePropagation();toggleSelection(id,e.shiftKey);}},true);
  }); syncSelection();
}
async function deleteProjectItems(ids){
  const items=ids.map(id=>S.byId.get(id)).filter(it=>it&&!it.gone); if(!items.length)return false;
  if(!await ask({title:t('batchDelete'),body:t('deleteProjectPhotos',{n:items.length}),okText:t('batchDelete')}))return false;
  for(const it of items){Reflect.set(it,'gone',true);S.pendingDelete.add(it.id);S.selected.delete(it.id);S.del.delete(it.id);}
  S.groups=S.groups.map(g=>({...g,ids:g.ids.filter(id=>!S.byId.get(id)?.gone)})).filter(g=>g.ids.length>1);
  render();toast(t('removedProjectPhotos',{n:items.length}));return true;
}
async function resetProject(){
  if((S.items.length||S.scanning||S.facePass)&&!await ask({title:t('clearProject'),body:t('resetProjectConfirm'),okText:t('clearProject')}))return false;
  // a new generation makes every unfinished scan task drop its result; then wait for both phases to wind down
  S.scanGen++; await stopBackground(); stopBgTimer(); closeWorkerPool(); S.bg=AlbumScan.createScanState();
  if(!$('#lightbox').hidden)closeLightbox();else releaseLightboxMedia();
  for(const id of ['slideshowDlg','cullDlg','storyVideoDlg','thenNowDlg','churchExemplarDlg','churchManageDlg'])if($('#'+id).open)$('#'+id).close();
  curationState.picks=[];curationState.memories=null;
  resetRun(); S.source=null; S.dir=null; S.folderName=''; S.known=[]; S.people=[]; S.dups=[]; S.moved=[]; S.facesDone=false; extra.category=null;extra.query=null;timelineState.matched=[]; selectionAnchor=null;
  for(const id of ['timelineDate','timelinePlace','timelinePerson','timelineCategory','timelineQuery','searchKeyword','searchFrom','searchTo'])$('#'+id).value='';
  scanProgress(0,'','');$('#scanEta').textContent='';go('pick');renderBgBar();renderNextBatch();updateRelinkButton();refreshHome();return true;
}
function initProjectControls(){
  $('#batchSelectModeBtn').onclick=()=>{S.selectMode=!S.selectMode;updateProjectControls();};
  $('#batchSelectAllBtn').onclick=()=>{visiblePhotoIds().forEach(id=>S.selected.add(id));syncSelection();};
  $('#batchDeselectBtn').onclick=()=>{S.selected.clear();syncSelection();};
  $('#batchDeleteBtn').onclick=()=>deleteProjectItems([...S.selected]);
  $('#batchFavBtn').onclick=()=>addCollection([...S.selected].map(id=>S.byId.get(id)).filter(it=>it&&!it.gone));
  $('#lbSelect').onclick=()=>{const id=lbIds[lbIndex];toggleSelection(id,false);$('#lbSelect').textContent=t(S.selected.has(id)?'selectedPhoto':'selectPhoto');$('#lbSelect').setAttribute('aria-pressed',String(S.selected.has(id)));};
  $('#lbDelete').onclick=async()=>{const id=lbIds[lbIndex];if(await deleteProjectItems([id])){lbIds=lbIds.filter(x=>x!==id);if(!lbIds.length)closeLightbox();else{lbIndex%=lbIds.length;showLightbox();}}};
  $('#clearProjectBtn').onclick=resetProject;$('#restartProjectBtn').onclick=resetProject;
  $('#reselectBtn').onclick=async()=>{if(await resetProject()){if(canDir())pickDir();else $('#'+pickLayout().reselectInput).click();}};
  const observer=new MutationObserver(()=>{if(batchViews.has(S.step))decoratePhotoCards();});observer.observe(document.querySelector('main'),{childList:true,subtree:true});
}

/* ---------- v3.3.0: curation, memories, rapid culling, story videos and on-device AI search ---------- */
const aesScore = AlbumCuration.createScorer();
const curationState = { picksLimit: 24, picks: [], memories: null };
let aiPanel = null;
const livePhotos = items => (items || []).filter(it => it && !it.err && !it.gone && (it.kind !== 'video' || it.poster));
const itemKey = it => it.path + '|' + it.size + '|' + it.mtime;
/* A displayable URL for one item: the poster for a video, otherwise an object URL of the file (HEIC is converted). */
async function imageUrlFor(it) { return !hasLive(it) ? previewSrc(it) : it.kind === 'video' ? it.poster || previewSrc(it) : lightboxUrl(it); }
function releaseImageUrl(url) { if (url && url.startsWith('blob:')) URL.revokeObjectURL(url); }
/* A decoded copy, at most `side` pixels on the long edge, for canvas work (story video, OCR). */
async function imageFor(it, side = 1600) {
  if (!hasLive(it)) return loadImg(previewSrc(it));
  if (it.kind === 'video') return loadImg(it.poster || previewSrc(it));
  const file = await getFile(it); return decode(file, side, await readDims(file));
}
function curationCtx() { return { t, getItem: id => S.byId.get(id), loadUrl: imageUrlFor, releaseUrl: releaseImageUrl, scoreOf: aesScore, dateLabel: timelineDateLabel }; }
function openSlides(items, title, startIndex = 0) {
  const list = livePhotos(items); if (!list.length) { toast(t('noItems')); return; }
  AlbumCuration.openSlideshow($('#slideshowDlg'), { ...curationCtx(), ids: list.map(it => it.id), title, startIndex, interval: 5000 });
}
/* What "Rapid cull" works on: the ticked photos, otherwise everything the open view is about. */
function cullScope() {
  const picked = livePhotos([...S.selected].map(id => S.byId.get(id)));
  if (picked.length) return picked;
  if (S.step === 'timeline') return livePhotos(timelineState.matched.length ? timelineState.matched : timelineLive());
  if (S.step === 'similar') return livePhotos([...new Set(S.groups.flatMap(g => g.ids))].map(id => S.byId.get(id)));
  if (S.step === 'picks') return livePhotos(curationState.picks.map(r => r.item));
  const visible = livePhotos(visiblePhotoIds().map(id => S.byId.get(id)));
  return visible.length ? visible : livePhotos(timelineLive());
}
function openCull(items) {
  const list = livePhotos(items || cullScope()); if (!list.length) { toast(t('cullNone')); return; }
  AlbumCuration.openCulling($('#cullDlg'), { ...curationCtx(), ids: list.map(it => it.id), onFinish: applyCull });
}
/* Culling decisions join the existing flows: "to delete" ticks the item for the delete folder in Similar & Cleanup
   (nothing moves yet), "favourite" adds it to a collection, "keep" clears an earlier delete tick. */
async function applyCull(summary) {
  if (!summary.reviewed) return;
  for (const id of summary.trash) { S.del.add(id); S.reviewedDel.add(id); S.manualOverrides.set(id, true); }
  for (const id of [...summary.keep, ...summary.fav]) if (S.del.has(id)) { S.del.delete(id); S.reviewedDel.add(id); S.manualOverrides.set(id, false); }
  if (summary.fav.length) {
    extra.collections = await DB.get('app_state', 'collections') || [];
    const name = t('cullFavCollection'); let c = extra.collections.find(x => x.name === name);
    if (!c) { c = { name, paths: [] }; extra.collections.push(c); }
    c.paths = [...new Set(c.paths.concat(summary.fav.map(id => S.byId.get(id)).filter(Boolean).map(it => it.path)))];
    await saveCollections();
  }
  toast(t('cullApplied', { f: summary.fav.length, d: summary.trash.length, folder: folders().del }));
  render();
}
function openStory(items, title, dateStart, opts = {}) {
  const list = livePhotos(items); if (!list.length) { toast(t('noItems')); return; }
  if ($('#thenNowDlg').open) $('#thenNowDlg').close();
  AlbumStoryVideo.openStoryVideoDialog($('#storyVideoDlg'), { t, items: list, title, dateStart, nostalgicCompare: !!opts.nostalgicCompare, scoreOf: aesScore, fallbackTitle: t('storyFallback'), loadImage: it => imageFor(it, 1600), drawThumb: (canvas, it) => { canvas.dataset.id = it.id; watchThumb(canvas); }, toast });
}
function groupButtons(items, title, dateStart) {
  const box = el('span', 'group-actions'), slides = el('button', 'btn-sm btn-warm', t('slideshow')), story = el('button', 'btn-sm btn-story', t('storyBtn'));
  slides.type = story.type = 'button'; slides.setAttribute('aria-label', t('playSlideshow') + ' · ' + title); story.setAttribute('aria-label', t('storyBtn') + ' · ' + title);
  slides.onclick = () => openSlides(items, title); story.onclick = () => openStory(items, title, dateStart);
  box.append(slides, story); return box;
}
/* "On this day" strip at the top of the timeline: always shown once photos are loaded. */
function renderMemories() {
  const card = $('#memoriesCard'), items = timelineLive(); card.replaceChildren();
  const mem = curationState.memories = AlbumCuration.selectMemories(items, { now: Date.now(), limit: 10, scoreOf: aesScore });
  card.hidden = !mem.items.length; if (!mem.items.length) return;
  const years = mem.years.slice(0, 3).join('、'), n = mem.items.length;
  const titleKey = mem.mode === 'onThisDay' ? 'memTitleDay' : mem.mode === 'sameMonth' ? 'memTitleMonth' : 'memTitleHighlight';
  const sub = mem.mode === 'onThisDay' ? t('memSubDay', { years, n: mem.total }) : mem.mode === 'sameMonth' ? t('memSubMonth', { m: mem.month, n: mem.total, years }) : t('memSubHighlight', { n });
  const head = el('div', 'memories-head'), text = el('div'), play = el('button', 'btn primary', t('memPlay'));
  play.type = 'button'; play.id = 'memoriesPlay'; play.onclick = () => openSlides(mem.items, t(titleKey));
  text.append(el('h3', '', t(titleKey)), el('p', '', sub)); head.append(text, play);
  const strip = el('div', 'memory-strip'), ids = mem.items.map(it => it.id); strip.setAttribute('role', 'list'); strip.setAttribute('aria-label', t('memAria'));
  mem.items.forEach((it, i) => {
    const fig = el('figure', 'memory-pol'), open = el('button', 'memory-open'), canvas = cv(200, 200), ts = AlbumTimeline.getPhotoTimestamp(it);
    fig.setAttribute('role', 'listitem'); fig.style.setProperty('--tilt', ((i % 3) - 1) * 2.2 + 'deg');
    open.type = 'button'; open.setAttribute('aria-label', it.name); canvas.dataset.id = it.id; watchThumb(canvas); open.append(canvas); open.onclick = () => openLightbox(it.id, ids);
    fig.append(open, el('figcaption', '', ts ? timelineDateLabel(ts) : it.name)); strip.append(fig);
  });
  card.append(head, strip);
}
/* Top Picks: the highest aesthetic scores with their breakdown and EXIF summary. */
function renderTopPicks() {
  const root = $('#topPicksList'); root.replaceChildren();
  const rows = curationState.picks = AlbumCuration.rankTopPicks(timelineLive(), { limit: curationState.picksLimit, scoreOf: aesScore });
  $('#topPicksLimit').value = String(curationState.picksLimit);
  $('#topPicksEmpty').hidden = !!rows.length; for (const id of ['picksSlideshow', 'picksCull', 'picksStory']) $('#' + id).disabled = !rows.length;
  const ids = rows.map(r => r.item.id);
  for (const r of rows) {
    const it = r.item, fig = el('figure', 'tile pick-card'), open = el('button', 'thumb'), canvas = cv(264, 264), mount = el('div', 'mount');
    open.type = 'button'; open.setAttribute('aria-label', it.name); canvas.dataset.id = it.id; watchThumb(canvas); open.append(canvas); open.onclick = () => openLightbox(it.id, ids);
    if (it.kind === 'video') open.append(el('span', 'play', '▶'));
    for (const k of ['c1', 'c2', 'c3', 'c4']) mount.append(el('i', k)); mount.append(open);
    const cap = el('figcaption'), rank = el('span', 'pick-rank' + (r.rank <= 3 ? ' top3' : ''), t('rankN', { n: r.rank }));
    cap.append(AlbumCuration.buildScoreBreakdown(r.score, t, { compact: true }), AlbumCuration.buildExifSummary(it, t, { fmtBytes, dateLabel: timelineDateLabel }), el('div', 'fname', it.path));
    fig.append(mount, rank, cap); root.append(fig);
  }
}
function renderLightboxScore(it) {
  const box = $('#lbScore'); if (!box) return; box.replaceChildren();
  if (!it) return; box.append(AlbumCuration.buildScoreBreakdown(aesScore(it), t, { compact: true }), AlbumCuration.buildExifSummary(it, t, { fmtBytes, dateLabel: timelineDateLabel }));
}
function aiSearchContext(items) {
  const ctx = timelineContext(items), map = groups => { const m = new Map(); for (const g of groups) for (const it of g.items || []) if (!m.has(it)) m.set(it, g); return m; };
  const ev = map(ctx.events), pl = map(ctx.locations.clusters), people = new Map();
  for (const p of ctx.people) for (const it of p.items) { if (!people.has(it)) people.set(it, []); if (p.name) people.get(it).push(p.name); }
  return { eventOf: it => ev.get(it)?.title || '', placeOf: it => pl.get(it)?.label || ev.get(it)?.placeLabel || '', peopleOf: it => people.get(it) || [], categoryLabels: it => (it.categories || []).map(catLabel) };
}
function initCuration() {
  // the AI panel only builds its DOM here; models download only when their buttons are pressed
  aiPanel = AlbumLocalAI.mountPanel($('#aiSearchPanel'), { t, lang: () => S.lang, getItems: () => S.items, keyOf: itemKey, scoreOf: aesScore, searchContext: aiSearchContext, renderTile: (it, ids) => mediaTile(it, ids), imageUrl: async it => { const im = await imageFor(it, 384); const c = cv(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); im.close?.(); return c.toDataURL('image/jpeg', .85); }, releaseUrl: () => {}, imageFor: it => imageFor(it, 1600), toast });
  $('#cullModeBtn').onclick = () => openCull();
  $('#batchStoryBtn').onclick = () => { const picked = livePhotos([...S.selected].map(id => S.byId.get(id))), items = picked.length ? picked : cullScope(); openStory(items, '', null); };
  $('#timelineSlideshow').onclick = () => openSlides(timelineState.matched.length ? timelineState.matched : timelineLive(), t('timeline'));
  $('#timelinePicks').onclick = () => go('picks');
  $('#topPicksLimit').onchange = e => { curationState.picksLimit = +e.target.value || 24; renderTopPicks(); };
  $('#picksSlideshow').onclick = () => openSlides(curationState.picks.map(r => r.item), t('topPicks'));
  $('#picksCull').onclick = () => openCull(curationState.picks.map(r => r.item));
  $('#picksStory').onclick = () => openStory(curationState.picks.map(r => r.item), t('topPicks'), null);
}

/* ---------- v3.4.0: 聚會與時光 — church scenes, year-by-year comparison and 滄海桑田 then & now ---------- */
const churchState = { exemplars: [], loaded: false, panel: null, clipProtos: null, clipProtoState: 'idle' };
function clipEngine() { const e = aiPanel && aiPanel.engine; return e && e.state && e.state.clip === 'ready' ? e : null; }
/* CLIP is only used when the person already turned it on in the AI search panel; prototypes are built from text once. */
function churchClip() {
  const e = clipEngine(); if (!e) return null;
  if (!churchState.clipProtos && churchState.clipProtoState === 'idle') {
    churchState.clipProtoState = 'building';
    AlbumChurchScenes.buildClipPrototypes(text => e.embedText(text)).then(p => { churchState.clipProtos = p; churchState.clipProtoState = p ? 'ready' : 'idle'; if (p && S.step === 'church') renderChurch(); }).catch(() => { churchState.clipProtoState = 'idle'; });
  }
  return { clipOf: it => e.clipVec.get(itemKey(it)) || null, clipPrototypes: churchState.clipProtos };
}
function churchPeopleIndex() {
  const m = new Map();
  for (const c of S.clusters || []) { let ids; try { ids = photosOf(c); } catch (e) { continue; } for (const id of ids) { if (!m.has(id)) m.set(id, []); m.get(id).push('p' + c.cid); } }
  return m;
}
function churchClassifyOptions() { const c = churchClip(); return { exemplars: churchState.exemplars, keyOf: itemKey, clipOf: c ? c.clipOf : null, clipPrototypes: c ? c.clipPrototypes : null }; }
async function reloadExemplars() { churchState.exemplars = await AlbumChurchScenes.loadExemplars(); churchState.loaded = true; return churchState.exemplars; }
function churchThumb(it, size) { const c = cv(size, size); c.dataset.id = it.id; watchThumb(c); return c; }
function openChurchExemplar(it) {
  if (!it) return;
  const L = S.lang, r = AlbumChurchScenes.classifyChurchScene(it, churchClassifyOptions());
  AlbumChurchScenes.openExemplarPicker($('#churchExemplarDlg'), { t, lang: () => L, item: it, suggested: r.sceneId, onSave: async ({ sceneId, venueLabel }) => {
    const c = churchClip(), ex = AlbumChurchScenes.createExemplar(it, sceneId, { venueLabel, keyOf: itemKey, clipVec: c ? c.clipOf(it) : null });
    await AlbumChurchScenes.saveExemplar(ex); await reloadExemplars();
    if (churchState.panel) churchState.panel.invalidate();
    toast(t('exSaved', { scene: AlbumChurchScenes.sceneLabel(sceneId, S.lang) })); if (S.step === 'church') renderChurch();
  } });
}
function openChurchManager() {
  AlbumChurchScenes.openExemplarManager($('#churchManageDlg'), { t, lang: () => S.lang, exemplars: churchState.exemplars, reload: async () => { const l = await reloadExemplars(); if (S.step === 'church') renderChurch(); return l; },
    onRemove: id => AlbumChurchScenes.removeExemplar(id), onClear: async () => { await AlbumChurchScenes.clearExemplars(); toast(t('exCleared')); },
    confirm: msg => { $('#churchManageDlg').close(); return ask({ title: t('exClearAll'), body: msg, okText: t('exClearAll') }).then(ok => { if (!$('#churchManageDlg').open) $('#churchManageDlg').showModal(); return ok; }); } });
}
function openThenNow(series) {
  AlbumChurchScenes.openThenNowDialog($('#thenNowDlg'), { t, lang: () => S.lang, series, loadUrl: imageUrlFor, releaseUrl: releaseImageUrl, openStory: items => openStory(items, '', null, { nostalgicCompare: true }) });
}
function renderChurch() {
  const root = $('#churchPanel'); if (!root) return;
  if (!churchState.loaded) { churchState.loaded = true; reloadExemplars().then(() => { if (S.step === 'church') renderChurch(); }); }
  if (!churchState.panel || !root.firstChild) {
    let people = null, peopleAt = -1;
    churchState.panel = AlbumChurchScenes.mountChurchPanel(root, {
      t, lang: () => S.lang, getItems: () => livePhotos(timelineLive()), classifyOptions: churchClassifyOptions, getExemplars: () => churchState.exemplars,
      thumb: churchThumb, openLightbox: (id, ids) => openLightbox(id, ids), openStory: (items, title, o) => openStory(items, title, null, o || {}),
      selectItems: ids => { ids.forEach(id => S.selected.add(id)); if (!S.selectMode) S.selectMode = true; syncSelection(); },
      deleteSelected: ids => { const picked = ids.filter(id => S.selected.has(id)); if (!picked.length) { toast(t('churchSelectFirst')); return; } deleteProjectItems(picked); },
      openExemplarPicker: openChurchExemplar, openManager: openChurchManager, openThenNow,
      peopleOf: it => { if (peopleAt !== S.faces.length) { people = churchPeopleIndex(); peopleAt = S.faces.length; } return people.get(it.id) || []; },
      clipOf: it => { const c = churchClip(); return c ? c.clipOf(it) : null; }
    });
  }
  churchState.panel.render();
}
function initChurch() {
  $('#lbExemplar').onclick = () => openChurchExemplar(S.byId.get(lbIds[lbIndex]));
}

/* ---------- v3.4.1: instant album resume from the cache, and linking the original files again ---------- */
Object.assign(I18N.zh,{resumeProjectName:'本機快取相簿',resumeCacheTitle:'上次已分析 {n} 張照片（保留於本機快取）',resumeCacheBtn:'直接載入繼續整理（免重讀）',resumeCacheHint:'瀏覽時間軸、聚會與時光、精選佳作、極速挑片、收藏與標記刪除都可立即離線進行；僅在搬移原檔或高清匯出時才需重新授權資料夾。',resumeLoading:'正在從本機快取載入相簿…',resumeNone:'快取裡沒有可載入的照片，請重新選取資料夾。',resumeDone:'已從快取載入 {n} 張照片，可以直接繼續整理',resumeFail:'無法從快取載入，請重新選取資料夾。',relinkFolderBtn:'重新連結原資料夾',relinkHint:'{n} 張照片目前只有快取縮圖；搬移原檔或高清匯出前，請重新連結原資料夾。',relinkDone:'已重新連結 {n} 張原檔',relinkNone:'沒有找到相符的原檔，請選取當初分析的那個資料夾。',relinkReading:'正在比對原檔…已讀取 {n} 個',relinkTitle:'需要原始檔案',relinkBody:'這個動作需要讀取原始檔案，但有 {n} 張照片是從快取載入的。請重新連結資料夾／檔案，已勾選、標記刪除、收藏與場景設定都會保留。',relinkAction:'重新連結資料夾／檔案'});
Object.assign(I18N['zh-Hans'],{resumeProjectName:'本机缓存相册',resumeCacheTitle:'上次已分析 {n} 张照片（保留于本机缓存）',resumeCacheBtn:'直接加载继续整理（免重读）',resumeCacheHint:'浏览时间轴、聚会与时光、精选佳作、极速挑片、收藏与标记删除都可立即离线进行；仅在搬移原文件或高清导出时才需重新授权文件夹。',resumeLoading:'正在从本机缓存加载相册…',resumeNone:'缓存里没有可加载的照片，请重新选择文件夹。',resumeDone:'已从缓存加载 {n} 张照片，可以直接继续整理',resumeFail:'无法从缓存加载，请重新选择文件夹。',relinkFolderBtn:'重新连接原文件夹',relinkHint:'{n} 张照片目前只有缓存缩略图；搬移原文件或高清导出前，请重新连接原文件夹。',relinkDone:'已重新连接 {n} 张原文件',relinkNone:'没有找到相符的原文件，请选择当初分析的那个文件夹。',relinkReading:'正在比对原文件…已读取 {n} 个',relinkTitle:'需要原始文件',relinkBody:'这个动作需要读取原始文件，但有 {n} 张照片是从缓存加载的。请重新连接文件夹／文件，已勾选、标记删除、收藏与场景设置都会保留。',relinkAction:'重新连接文件夹／文件'});
Object.assign(I18N.en,{resumeProjectName:'Album from this device\'s cache',resumeCacheTitle:'{n} photos analysed last time (kept in this device\'s cache)',resumeCacheBtn:'Load and keep organising (no re-reading)',resumeCacheHint:'Timeline, Meetings & Time, Top Picks, Rapid cull, favourites and delete marks all work right away, offline. Only moving originals or full-size export asks for the folder again.',resumeLoading:'Loading the album from this device\'s cache…',resumeNone:'There is nothing in the cache to load. Please choose the folder again.',resumeDone:'Loaded {n} photos from the cache. Carry on organising.',resumeFail:'Could not load from the cache. Please choose the folder again.',relinkFolderBtn:'Relink original folder',relinkHint:'{n} photos only have cached thumbnails; relink the original folder before moving originals or exporting full size.',relinkDone:'Relinked {n} original files',relinkNone:'No matching originals found. Please pick the folder you analysed.',relinkReading:'Matching originals… {n} read',relinkTitle:'Original files needed',relinkBody:'This needs the original files, but {n} photos were loaded from the cache. Relink the folder or files; ticks, delete marks, favourites and scene edits all stay.',relinkAction:'Relink folder / files'});
const resumeState = { busy: false };
const sourceLabel = () => S.source?.root?.name || S.source?.name || S.source?.files?.[0]?.webkitRelativePath?.split('/')[0] || '';
/* Remember which cached files make up the open album, so a reload or an app update can bring it straight back. */
function saveSessionSnapshot(label) {
  if (!S.items.length) return;
  const snap = { savedAt: Date.now(), label: label || sourceLabel(), totalCount: S.items.length, cacheKeys: S.items.map(it => it.cacheKey).filter(Boolean) };
  if (!snap.cacheKeys.length) return;
  DB.put('app_state', 'lastSession', snap);
}
async function renderResumeBanner(entries) {
  const box = $('#resumeCacheBanner'); if (!box) return;
  const n = S.items.length || S.scanning ? 0 : AlbumCacheResume.countRestorable(entries || []);
  box.hidden = !n; if (!n) return;
  $('#resumeCacheTitle').textContent = t('resumeCacheTitle', { n });
  $('#resumeCacheBtn').textContent = t('resumeCacheBtn'); $('#resumeCacheHint').textContent = t('resumeCacheHint');
}
/* Rebuild the album from IndexedDB alone (also records written by v3.4.0), then run the same steps a finished scan runs. */
async function restoreFromCache() {
  if (resumeState.busy || S.scanning || S.starting) return;
  resumeState.busy = true; const btn = $('#resumeCacheBtn'); btn.disabled = true;
  busy.show(t('resumeLoading'));
  try {
    const [entries, lastSession] = await Promise.all([DB.allEntries('cache'), DB.get('app_state', 'lastSession')]);
    const engine = S.engine || null, out = AlbumCacheResume.buildRestoredItems(entries, { lastSession, engine });
    if (!out.items.length) { busy.hide(); toast(t('resumeNone')); return; }
    S.scanGen++; await stopBackground();
    resetRun();
    if (!S.engine && out.engine) S.engine = out.engine;   // cached faces are compared the way their engine needs
    S.source = { type: 'cache', name: (lastSession && lastSession.label) || await DB.get('app_state', 'lastDirName') || t('resumeProjectName') };
    S.items = out.items; for (const it of S.items) S.byId.set(it.id, it);
    S.allFiles = S.items.slice(); S.batchOffset = S.items.length;
    busy.set(t('grouping'), 0.5);
    await buildGroups(); syncFaces(); await loadKnown(); buildClusters();
    S.facesDone = S.items.some(it => Array.isArray(it.faces));
    curationState.picks = []; curationState.memories = null;
    S.analyzed = S.items.some(it => !it.err);
    busy.hide();
    go('timeline'); updateRelinkButton();
    toast(t('resumeDone', { n: S.items.length }));
  } catch (e) { console.warn('resume', e); busy.hide(); toast(t('resumeFail')); }
  finally { resumeState.busy = false; btn.disabled = false; }
}
function updateRelinkButton() {
  const b = $('#relinkFolderBtn'); if (!b) return;
  const n = S.items.filter(it => !it.gone && AlbumCacheResume.needsRelink(it)).length;
  b.hidden = !n; if (n) { b.textContent = t('relinkFolderBtn'); b.title = t('relinkHint', { n }); }
}
/* Attach freshly picked files to the restored photos; selections, delete marks, favourites and scene edits stay. */
async function relinkLiveFiles(newItems) {
  const res = AlbumCacheResume.matchLive(S.items, newItems);
  if (res.renamed.length) {
    const collections = await DB.get('app_state', 'collections') || [];
    if (AlbumTimeline.remapCollectionPaths(collections, res.renamed)) { await DB.put('app_state', 'collections', collections); extra.collections = collections; }
  }
  updateRelinkButton();
  toast(res.linked ? t('relinkDone', { n: res.linked }) : t('relinkNone'));
  if (res.linked) { saveSessionSnapshot(); if (S.step !== 'pick' && S.step !== 'scan') refreshViews(false); }
  return res;
}
/* Ask for the folder (or, without folder access, the files) and link what matches. */
async function relinkPick() {
  let incoming = [];
  if (canDir()) {
    let root;
    try { root = await window.showDirectoryPicker({ mode: 'read' }); }
    catch (e) { if (e && e.name !== 'AbortError') toast(t('pickFailed')); return null; }
    busy.show(t('relinkReading', { n: 0 }));
    try {
      for await (const it of walk(root, '')) {
        try { const f = await it.handle.getFile(); incoming.push({ ...it, file: f, size: f.size, mtime: f.lastModified, pathKind: 'dir' }); } catch (e) { /* unreadable: skip */ }
        if (incoming.length % 50 === 0) busy.set(t('relinkReading', { n: incoming.length }), 0);
      }
    } finally { busy.hide(); }
    S.source = { type: 'dir', root };
    try { await DB.put('app_state', 'lastDirHandle', root); await DB.put('app_state', 'lastDirName', root.name); } catch (e) { /* optional */ }
  } else {
    const input = $('#relinkFileInput'); input.value = '';
    const files = await new Promise(res => { input.onchange = () => res([...input.files]); input.oncancel = () => res([]); input.click(); });
    if (!files.length) return null;
    const seen = new Map();
    incoming = files.map(f => { const k = seen.get(f.name) || 0; seen.set(f.name, k + 1); return { name: f.name, file: f, path: f.webkitRelativePath || (k ? f.name + '#' + k : f.name), size: f.size, mtime: f.lastModified, pathKind: f.webkitRelativePath ? 'relative' : 'name' }; });
    if (S.source?.type !== 'dir') S.source = { type: 'files', files, name: sourceLabel() };
  }
  return relinkLiveFiles(incoming);
}
/* Moving originals, full-size editing and uploads need the real files: offer to link the folder again first. */
async function requireLive(items) {
  const missing = (items || []).filter(it => it && AlbumCacheResume.needsRelink(it));
  if (!missing.length) return true;
  if (!await ask({ title: t('relinkTitle'), body: t('relinkBody', { n: missing.length }), okText: t('relinkAction') })) return false;
  await relinkPick();
  return !(items || []).some(it => it && AlbumCacheResume.needsRelink(it));
}
function initResume() {
  $('#resumeCacheBtn').onclick = restoreFromCache;
  $('#relinkFolderBtn').onclick = () => relinkPick();
  addEventListener('pagehide', () => saveSessionSnapshot());
}

/* ---------- start ---------- */
function start(saved) {
  const keep = saved && saved.set ? saved : null;
  Object.assign(S.set, store.get('set', {}), keep ? keep.set : {}); S.lang = (keep && keep.lang) || AlbumPlatformGuides.resolveUiLang(savedLang(), navigator.languages, navigator.language);
  initExtras(); initTimeline(); initCuration(); initChurch(); initResume();
  $('#iosDismiss').onclick = () => { store.set('iosGuideDismissed', true); renderPlatformGuides(); };
  $('#iosClose').onclick = () => $('#iosDialog').close();
  $('#iosCopy').onclick = async () => { try { await navigator.clipboard.writeText([t('iosStepDelete'),t('iosStepAlbums'),t('iosStepFiles')].join('\n\n')); toast(t('copied')); } catch(e) { toast(t('copyManual')); } };
  $('#scoreGroups').onclick = async () => {
    const button=$('#scoreGroups'); button.disabled=true; busy.show(t('scoring'));
    try { await AlbumInsightFace.init(); const list=[...new Set(S.groups.flatMap(g=>g.ids))].map(id=>S.byId.get(id)).filter(it=>it.kind !== 'video'); for (let i=0;i<list.length;i++) { const it=list[i]; busy.set(t('scoring')+' '+(i+1)+'/'+list.length,(i+1)/list.length); try { const image=await decode(await getFile(it),1280,await readDims(await getFile(it))); try {it.faces=await AlbumInsightFace.detect(image);} finally {image.close?.();} } catch(e) { console.warn('face scoring',e); } } await buildGroups(); renderSimilar(); } catch(e) { toast(t('faceModelFail')); } finally { busy.hide(); button.disabled=false; }
  };
  $('#lbStudio').onclick = async () => {
    const it=S.byId.get(lbIds[lbIndex]); if(!it || it.kind==='video') {toast(t('pickPhoto'));return;} if(!await requireLive([it]))return;
    try {const file=await getFile(it), image=await decode(file,0,await readDims(file)); const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').drawImage(image,0,0);image.close?.();
      window.AlbumKeeperStudio.openStudioModal({sourceCanvas:canvas,fileName:it.name,lang:S.lang,faces:(it.faces || []).filter(f=>f.box).map(f=>({box:{x:f.box[0]/(f.sourceWidth || canvas.width),y:f.box[1]/(f.sourceHeight || canvas.height),width:(f.box[2]-f.box[0])/(f.sourceWidth || canvas.width),height:(f.box[3]-f.box[1])/(f.sourceHeight || canvas.height)}})),onSaveToFolder:async(blob,name)=>{ const root=S.source?.root;if(!root || !await ensureWrite())throw new Error(t('needFolderAuth')); const dot=name.lastIndexOf('.'),base=dot>0?name.slice(0,dot):name,ext=dot>0?name.slice(dot):'';let candidate=name;for(let i=2;;i++){try{await root.getFileHandle(candidate);}catch(e){if(e.name==='NotFoundError')break;throw e;}candidate=base+'_'+i+ext;} await copyInto(blob,root,candidate); }});
    } catch(e) {toast(t('studioFail',{e:e.message}));}
  };
  $('#optSub').checked = S.set.sub; $('#optVideos').checked = S.set.vids; $('#optFaces').checked = S.set.faces;
  $('#optSub').onchange = e => { S.set.sub = e.target.checked; saveSet(); };
  $('#optVideos').onchange = e => { S.set.vids = e.target.checked; saveSet(); };
  $('#optFaces').onchange = e => { S.set.faces = e.target.checked; saveSet(); };
  S.set.batchSize = AlbumScan.normalizeBatchSize(S.set.batchSize); S.set.notify = !!S.set.notify;
  $('#optBatchSize').value = String(S.set.batchSize); $('#optNotify').checked = S.set.notify;
  $('#optBatchSize').onchange = e => { S.set.batchSize = AlbumScan.normalizeBatchSize(e.target.value); saveSet(); renderNextBatch(); };
  $('#optNotify').onchange = e => {
    S.set.notify = e.target.checked; saveSet(); primeChime();
    if (S.set.notify && typeof Notification !== 'undefined' && Notification.permission === 'default') { try { Notification.requestPermission().catch(() => {}); } catch (err) { /* older browsers take a callback; skip */ } }
  };
  $$('#langSeg button').forEach(b => { b.onclick = () => setLang(b.dataset.lang); });
  applyAlbumTheme(false);
  const themeDlg=$('#themePickerDlg');
  $('#themePickerBtn').onclick=()=>themeDlg.showModal();
  $('#themePickerClose').onclick=()=>themeDlg.close();
  themeDlg.addEventListener('click',e=>{ if(e.target===themeDlg){const r=themeDlg.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) themeDlg.close();} });
  $$('[data-theme-option]').forEach(card=>{card.onclick=()=>{currentAlbumTheme=card.dataset.themeOption;applyAlbumTheme(true);};});
  initProjectControls();
  $$('#mobileQuickBar [data-quick]').forEach(b => { b.onclick = () => quickAction(b.dataset.quick); });
  $('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  $$('#themeSeg button').forEach(b => { b.onclick = () => setTheme(b.dataset.v); });
  darkMq.addEventListener('change', applyTheme); applyTheme();
  $('#pickDir').onclick = pickDir;
  $('#pickFiles').onclick = () => $('#fileInput').click();
  $('#fileInput').onchange = e => { const list = e.target.files; pickFiles(list); e.target.value = ''; };
  $('#pickPhotosOnly').onclick = () => $('#photoOnlyInput').click();   // synchronous, so the tap still counts as a user action
  $('#photoOnlyInput').onchange = e => { const list = e.target.files; pickFiles(list); e.target.value = ''; };
  $('#stopBtn').onclick = stopActive; $('#bgStopBtn').onclick = stopActive;
  $('#pauseBtn').onclick = togglePause; $('#bgPauseBtn').onclick = togglePause;
  $('#bgScanBtn').onclick = minimizeScan; $('#bgExpandBtn').onclick = expandScan;
  $('#bgScanRefreshBtn').onclick = () => refreshViews(true);
  $('#scanNextBatchBtn').onclick = scanNextBatch; $('#resumeFacesBtn').onclick = () => { S.cancel = false; startFacePass(); renderNextBatch(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseWake(); else if (S.step === 'scan' || S.scanning || S.facePass) acquireWake(); });
  window.addEventListener('beforeunload', e => { if (S.step === 'scan' || S.scanning || S.facePass || S.log.length) { e.preventDefault(); e.returnValue = ''; } });
  $('#knownBtn').onclick = manageKnown; $('#clearCache').onclick = async () => { await DB.clear('cache'); await DB.del('app_state', 'lastSession'); await refreshHome(); toast(t('cacheCleared')); };
  const teb = $('#topExportBar'); if (teb) teb.hidden = (!S.items.length && !S.log.length);
  $$('.steps button').forEach(b => { b.onclick = () => { if (!b.disabled) go(b.dataset.step); }; });
  $$('#simSeg button').forEach(b => { b.onclick = async () => { S.set.sim = b.dataset.v; saveSet(); await buildGroups(); renderSimilar(); }; });
  $('#resetSuggestions').onclick = async () => { S.manualOverrides.clear(); await buildGroups(); renderSimilar(); };
  $('#simSearch').oninput = renderSimilar; $('#pplSearch').oninput = renderPeople;
  $('#openOrganize').onclick = () => go('organize');
  $$('#orgTabs button').forEach(b => b.onclick = () => { S.orgTab = b.dataset.org; renderOrganize(); });
  $$('#qualityFilters button').forEach(b => b.onclick = () => { S.orgFilter = b.dataset.filter; renderOrganize(); });
  $('#orgMove').onclick = moveOrganization;
  $('#simCollect').onclick = () => addCollection([...S.del].map(id => S.byId.get(id)).filter(Boolean));
  $('#simMore').onclick = renderSimMore; $('#simAct').onclick = actSimilar; $('#simNext').onclick = afterSimilar;
  $$('#faceSeg button').forEach(b => { b.onclick = () => { S.set.face = b.dataset.v; saveSet(); buildClusters(); renderPeople(); }; });
  $('#multiRule').onchange = e => { S.set.multi = e.target.value; saveSet(); renderPplBar(); };
  $('#pplSingles').onclick = () => { S.showSingles = true; renderPeople(); };
  $('#pplAct').onclick = actPeople; $('#pplRemember').onclick = () => rememberPeople(false); $('#pplNext').onclick = () => go('done');
  $$('.exportCsv').forEach(b => b.onclick = () => exportReport('csv')); $$('.exportMd').forEach(b => b.onclick = () => exportReport('md'));
  $('#undoLast').onclick = undoSaved; $('#dismissUndo').onclick = async () => { await DB.del('app_state', 'lastUndo'); await refreshHome(); };
  $('#undoBtn').onclick = undoAll; $('#restartBtn').onclick = () => resetProject();
  $('#lbClose').onclick = () => closeLightbox();   // not closeLightbox directly: the click event would arrive as fromHistory $('#lightbox').onclick = e => { if (e.target.id === 'lightbox') closeLightbox(); };
  $('#lbPrev').onclick = () => lightboxStep(-1); $('#lbNext').onclick = () => lightboxStep(1);
  $('#lbCompareBtn').onclick = () => { lbCompare = !lbCompare; showLightbox(); };
  window.addEventListener('popstate', () => { if (!$('#lightbox').hidden) closeLightbox(true); });
  let touchX = 0; $('#lightbox').addEventListener('touchstart', e => { touchX = e.changedTouches[0].clientX; }, { passive: true });
  $('#lightbox').addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 60) lightboxStep(dx < 0 ? 1 : -1); }, { passive: true });
  document.addEventListener('keydown', e => {
    const lb = $('#lightbox'); if (lb.hidden) return;
    if ($$('dialog').some(d => d.open)) return;                       // the studio or a confirm dialog is on top
    const tag = e.target?.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
    if (e.key === 'Escape') closeLightbox(); else if (e.key === 'ArrowLeft') lightboxStep(-1); else if (e.key === 'ArrowRight') lightboxStep(1);
    else if (e.key === 'Tab') {                                       // keep focus inside the viewer
      const f = [...lb.querySelectorAll('button, video[controls]')].filter(x => !x.hidden && !x.disabled && x.getClientRects().length);
      if (!f.length) return; const first = f[0], last = f[f.length - 1];
      if (!lb.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $('.steps').addEventListener('scroll', updateStepsFade, { passive: true }); window.addEventListener('resize', updateStepsFade);
  try { S.dirBlocked = window.top !== window; } catch (e) { S.dirBlocked = true; }   // a page shown inside another site cannot open folders
  applyLang(); go('pick'); loadKnown(); navigator.storage?.persist?.().catch(() => {}); refreshHome();
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ set: S.set, lang: S.lang }));
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => { /* offline use is optional */ });
}
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start); else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
