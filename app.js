
// =========================================================================
// ICE YACHT · M/Y DAYS (ICE68) KALİTE KONTROL SUITE — APP CONTROLLER
// =========================================================================
// İSTEĞE BAĞLI: Google Apps Script Web App URL'nizi buraya yapıştırıp GitHub'a
// yüklerseniz tersanedeki herkes URL yazmadan sadece Ortak Tersane Kodu ile girer!
const DEFAULT_API_URL = (typeof window !== 'undefined' && window.DEFAULT_API_URL) ? String(window.DEFAULT_API_URL).trim() : '';

const CHECKLIST_ITEMS = [
  { no: 1,  short: 'Konstrüksiyon', tr: 'Çelik/Alüminyum Konstrüksiyon işleri eksiksiz olarak tamamlandı mı?', en: 'Have steel/aluminum structural works been fully completed?', full: 'Çelik/Alüminyum Konstrüksiyon işleri eksiksiz olarak tamamlandı mı? / Have steel/aluminum structural works been fully completed?', defStatus: 'ok' },
  { no: 2,  short: 'Klas',          tr: 'Klas kontrolleri tamamlandı mı?', en: 'Have class inspections been successfully completed?', full: 'Klas kontrolleri tamamlandı mı? / Have class inspections been successfully completed?', defStatus: 'ok' },
  { no: 3,  short: 'Remarklar',     tr: 'Remarklar (Kalite kontrol, müşteri, klas, bayrak) ile ilgili düzeltmeler yapılıp kapatıldı mı?', en: 'Have all remarks (QC, Owner, Class, Flag) been addressed and closed?', full: 'Remarklar (Kalite kontrol, müşteri, klas,bayrak) ile ilgili düzeltmeler yapılıp kapatıldı mı? (Şayet mevcutsa) / Have all remarks (Quality Control internal, Owner, Class, Flag) been addressed and closed?', defStatus: 'ok', isAutoMeta: true },
  { no: 4,  short: 'İzolasyon',     tr: 'İzolasyon işleri tamamlandı mı?', en: 'Has the insulation work been fully completed?', full: 'İzolasyon işleri tamamlandı mı? / Has the insulation work been fully completed?', defStatus: 'ok' },
  { no: 5,  short: 'Teçhiz',        tr: 'Teçhiz donatım işleri tamamlandı mı?', en: 'Have the outfitting and installation works been completed?', full: 'Teçhiz donatım işleri tamamlandı mı? / Have the outfitting and installation works been completed?', defStatus: 'ok' },
  { no: 6,  short: 'Boru Donatım',  tr: 'Boru donatım işleri tamamlandı mı?', en: 'Have piping installation works been fully completed?', full: 'Boru donatım işleri tamamlandı mı? / Have piping installation works been fully completed?', defStatus: 'ok' },
  { no: 7,  short: 'Basınç Testi',  tr: 'Boru basınç testleri tamamlandı mı?', en: 'Have the pipe pressure tests been successfully conducted?', full: 'Boru basınç testleri tamamlandı mı? / Have the pipe pressure tests been successfully conducted?', defStatus: 'ok' },
  { no: 8,  short: 'Boru Etiket',   tr: 'Boru etiketlemesi yapıldı mı?', en: 'Have all pipes been properly labeled?', full: 'Boru etiketlemesi yapıldı mı? / Have all pipes been properly labeled?', defStatus: 'ok' },
  { no: 9,  short: 'Boya',          tr: 'Boya işleri tamamlandı mı?', en: 'Have all painting works been finalized?', full: 'Boya işleri tamamlandı mı? / Have all painting works been finalized?', defStatus: 'ok' },
  { no: 10, short: 'Mobilya/Karkas',tr: 'Mobilya alt yapı işleri tamamlandı mı?', en: 'Has the furniture infrastructure been properly completed?', full: 'Mobilya alt yapı işleri tamamlandı mı? / Has the furniture infrastructure been properly completed?', defStatus: 'ok' },
  { no: 11, short: 'Elektrik',      tr: 'Elektrik donatım işleri tamamlandı mı?', en: 'Have the electrical outfitting works been successfully completed?', full: 'Elektrik donatım işleri tamamlandı mı? / Have the electrical outfitting works been successfully completed?', defStatus: 'ok' },
  { no: 12, short: 'Geçiş/Rox',     tr: 'Perde, güverte geçiş zıvanaları dolduruldu mu?', en: 'Have the bulkhead and deck penetrations been properly sealed?', full: 'Perde, güverte geçiş zıvanaları dolduruldu mu? / Have the bulkhead and deck penetrations been properly sealed?', defStatus: 'ok' },
  { no: 13, short: 'Havalandırma',  tr: 'Havalandırma sistemi işleri tamamlandı mı?', en: 'Has the ventilation system installation been completed?', full: 'Havalandırma sistemi işleri tamamlandı mı? / Has the ventilation system installation been completed?', defStatus: 'ok' },
  { no: 14, short: 'Temizlik',      tr: 'Temizlik, düzen, koruma işlerinde uygunsuzluk var mı?', en: 'Are there any non-conformities regarding cleanliness, or protection measures?', full: 'Temizlik, düzen, koruma işlerinde uygunsuzluk var mı? / Are there any non-conformities regarding cleanliness, or protection measures?', defStatus: 'ok' },
  { no: 15, short: 'Ulaşım Kapağı', tr: 'Ulaşım kapak yerleri doğru mu?', en: 'Are the access hatch locations correctly positioned?', full: 'Ulaşım kapak yerleri doğru mu? / Are the access hatch locations correctly positioned?', defStatus: 'na' },
  { no: 16, short: 'Fotoğraf',      tr: 'Kapanış öncesi fotoğraf çekildi mi?', en: 'Has a photographic record been taken prior to closure?', full: 'Kapanış öncesi fotoğraf çekildi mi? / Has a photographic record been taken prior to closure?', defStatus: 'ok', isAutoMeta: true },
];

const QUICK_CHIPS = [
  { label: 'Boya tamiri',            text: 'Boya tamiri yapılmalıdır.' },
  { label: 'İzolasyon tamirleri',    text: 'İzolasyon tamirleri yapılmalıdır.' },
  { label: 'Eksik izolasyonlar',     text: 'Eksik izolasyonlar tamamlanmalıdır.' },
  { label: 'Boş zıvana dolgu',       text: 'Boş zıvana uygun malzeme (Roxtec, No-firno) ile doldurulmalıdır.' },
  { label: 'Plastik kaplı kroşe',    text: 'Metal kroşeler plastik kaplı kroşeler ile değiştirilmelidir.' },
  { label: 'Klips/kroşe düzeni',     text: 'Kablo klips kroşe düzenlemeleri tamamlanmalıdır.' },
  { label: 'Boru testleri',          text: 'Boru testleri yapılmalıdır.' },
  { label: 'Boru izolasyonu',        text: 'Boru izolasyonu tamamlanmalıdır.' },
  { label: 'Boru etiketleme',        text: 'Boru etiketlemesi yapılmalıdır.' },
  { label: 'Karkas eksikleri',       text: 'Karkas eksikleri tamamlanmalıdır.' },
  { label: 'Kapama öncesi temizlik', text: 'Kapama öncesi temizlik yapılmalıdır.' },
  { label: 'Boru/Rox körleme',       text: 'Boru - rox körlenecek ise körlenip boyası yapılmalıdır.' },
  { label: 'Kablo-metal teması',     text: 'Kabloların metal yüzeylere teması kesilmelidir.' },
  { label: 'Boru support',           text: 'Boru support eksiklikleri giderilmelidir.' },
];

// =========================================================================
// 1. TURKISH SMART QC RULE ENGINE
// =========================================================================
function normTR(str) {
  return (str || '')
    .replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i')
    .replace(/Ş/g, 's').replace(/Ğ/g, 'g').replace(/Ü/g, 'u').replace(/Ö/g, 'o').replace(/Ç/g, 'c')
    .toLowerCase().replace(/\u0307/g, '')
    .replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');
}

const ITEM_KEYWORDS = {
  1:  ['konstruksiyon', 'celik is', 'aluminyum konstruksiyon', 'derin eleman', 'kaynak catlak', 'sac deform', 'stiffener', 'posta', 'taslama'],
  2:  ['klas', 'class', 'abs', 'surveyor', 'sorveyor', 'bayrak', 'flag'],
  4:  ['izolasyon', 'izole', 'tasyunu', 'tas yunu', 'camyunu', 'floating floor', 'yanmazlik', 'a-60', 'a60', 'armaflex', 'terleme'],
  5:  ['techiz', 'klozet', 'foundation', 'ekipman montaj', 'pompa montaj', 'platform', 'merdiven', 'tutamak'],
  6:  ['support', 'kelepce', 'stauff', 'tij', 'vibrasyon', 'civata', 'rakor', 'flans', 'dirsek', ' vana', 'vanasi', 'vanalar', 'pasivasyon', 'kaynak izi', 'rim boru', 'drain', 'ucu acik boru', 'final baglanti', 'boru montaj', 'keten'],
  7:  ['boru test', 'basinc test', 'testleri yapil', 'test edilme', 'testi yapilma', 'hidrostatik', 'sizdirmazlik test', 'test kaydi', 'testi eksik'],
  8:  ['etiket', 'label', 'yon oku', 'gecici bant', 'mavi bantla isaret', 'kalem yazi', 'barkod', 'owner hot', 'lowerdeck'],
  9:  ['boya', 'pas', 'korozyon', 'paslan', 'astar', 'boyasiz', 'yanik', 'dokul', 'rotus', 'rutus', 'akinti'],
  10: ['mobilya', 'karkas', 'kontra', 'contra', 'b-15', 'b15', 'panel montaj', 'pillar'],
  11: ['elektrik', 'kablo', 'krose', 'klips', 'tava', 'konduvit', 'klemens', 'buat', 'junction', 'pano', 'siren', 'alarm', 'rulo', 'sarkan', 'ucu kesik', 'yedek kablo', 'elektrik band'],
  12: ['zivana', 'rox', 'roks', 'roxtec', 'no-firno', 'nofirno', 'gecis', 'korlen', 'korleme', 'doldurul', 'manson', 'penetration', 'sizdirmazlik halkasi', 'macun'],
  13: ['havalandirma', 'hvac', 'spiro', 'kanal', 'reduksiyon', 'supply', 'exhaust', 'damper', 'menfez', 'fan'],
  14: ['temiz', 'kir', 'toz', 'bant', 'folyo', 'naylon', 'strec', 'karton', 'ambalaj', 'atik', 'bez', 'koruma', 'kesilmemis', 'duzen', 'leke'],
  15: ['ulasim kapag', 'access hatch', 'menhol', 'servis kapag', 'kapak yeri'],
};

const SUB_RULES = {
  1:  [{ keys: ['kaynak', 'taslama'], txt: 'Çelik/alüminyum konstrüksiyon kaynak ve taşlama eksiklikleri giderilmelidir.' }],
  2:  [{ keys: ['klas', 'abs', 'surveyor', 'bayrak'], txt: 'Klas/bayrak kontrollerine ait açık hususlar kapama öncesi kapatılmalıdır.' }],
  4:  [
    { keys: ['boru izolasyon'], txt: 'Eksik boru izolasyonları tamamlanmalıdır.' },
    { keys: ['eksik izolasyon', 'duvar ici', 'alabanda', 'perde'], txt: 'Perde, alabanda ve mahal genelindeki eksik izolasyonlar tamamlanmalıdır.' },
    { keys: ['izolasyon tamir', 'deforme', 'hasar', 'onarim'], txt: 'Deforme olmuş ve hasarlı izolasyon bölgelerinin tamirleri yapılmalıdır.' },
  ],
  5:  [{ keys: ['klozet', 'foundation', 'techiz', 'montaj'], txt: 'Eksik teçhiz donatım ve ekipman montaj/foundation işleri tamamlanmalıdır.' }],
  6:  [
    { keys: ['support'], txt: 'Boru support eksiklikleri ve uygun olmayan bağlantılar giderilmelidir.' },
    { keys: ['kelepce', 'stauff'], txt: 'Eksik boru/stauff kelepçeleri ve cıvataları tamamlanmalıdır.' },
    { keys: ['tij', 'vibrasyon'], txt: 'Aşırı uzun askı tijleri kısaltılarak vibrasyon önlenmelidir.' },
    { keys: ['pasli civata', 'civata'], txt: 'Paslı cıvata ve bağlantı elemanları yenileri ile değiştirilmelidir.' },
  ],
  7:  [{ keys: ['boru test', 'basinc test', 'testleri', 'testi', 'hidrostatik'], txt: 'Kapama öncesi tüm boru hatlarının basınç testleri tamamlanıp kayıt altına alınmalıdır.' }],
  8:  [{ keys: ['etiket', 'mavi bant', 'kalem', 'barkod'], txt: 'Tüm boru hatlarının kalıcı etiketlemesi tamamlanmalı, deforme etiketler yenilenmelidir.' }],
  9:  [
    { keys: ['korlenip boya', 'korlenecek'], txt: 'Körlenen boru ve rox geçişlerinin boya tamirleri tamamlanmalıdır.' },
    { keys: ['pas', 'korozyon', 'paslan', 'boya', 'boyasiz', 'yanik', 'dokul'], txt: 'Paslı yüzeyler temizlenerek eksik, yanık ve dökülmüş boya tamirleri kapama öncesi tamamlanmalıdır.' },
  ],
  10: [{ keys: ['karkas', 'b-15', 'b15', 'panel', 'pillar'], txt: 'Eksik karkas ve mobilya altyapı/panel imalatları kapama öncesi tamamlanmalıdır.' }],
  11: [
    { keys: ['plastik kapli'], txt: 'Metal kroşeler plastik kaplı kroşeler ile değiştirilmelidir.' },
    { keys: ['krose', 'klips'], txt: 'Kablo klips ve kroşe düzenlemeleri eksiksiz tamamlanmalıdır.' },
    { keys: ['metal yuzey', 'temas', 'surtunme'], txt: 'Kabloların metal yüzeylere ve keskin kenarlara teması kesilmelidir.' },
    { keys: ['rulo', 'sark', 'bosta', 'konduvit', 'sabitlen'], txt: 'Boştaki/rulo halindeki kablolar ve kondüvitler sabitlenmelidir.' },
  ],
  12: [
    { keys: ['roxtec', 'no-firno', 'nofirno', 'doldurul', 'zivana', 'manson', 'macun'], txt: 'Boş ve doldurulmamış perde/güverte geçiş zıvanaları uygun malzeme (Roxtec, No-firno) ile doldurulmalıdır.' },
    { keys: ['korlen', 'bos rox', 'bos gecis'], txt: 'Kullanılmayacak boru ve rox geçişleri uygun şekilde körlenip boyası yapılmalıdır.' },
  ],
  13: [{ keys: ['etiket', 'kanal', 'spiro', 'reduksiyon'], txt: 'Havalandırma kanalları montaj, redüksiyon ve etiketleme eksiklikleri tamamlanmalıdır.' }],
  14: [{ keys: ['temiz', 'kir', 'toz', 'leke', 'bant', 'folyo', 'naylon', 'strec', 'karton', 'ambalaj', 'bez', 'atik'], txt: 'Kapama öncesi mahal genelindeki bant/atıklar temizlenerek detaylı final temizliği yapılmalıdır.' }],
  15: [{ keys: ['kapak', 'hatch', 'menhol'], txt: 'Ulaşım/servis kapak yerleri kontrol edilip düzeltilmelidir.' }],
};

function detectCategories(commentText) {
  const n = normTR(commentText);
  if (!n.trim()) return [];
  const hits = new Set();
  const clauses = n.split(/[.!?\n;]+/).map(s => s.trim()).filter(Boolean);
  for (const cl of clauses) {
    const padded = ' ' + cl;
    for (const [k, kws] of Object.entries(ITEM_KEYWORDS)) {
      if (kws.some(kw => padded.includes(kw))) hits.add(parseInt(k, 10));
    }
    if (cl.includes('duzenleme') && !['temiz', 'kir', 'toz', 'bant', 'folyo', 'naylon', 'strec', 'karton', 'ambalaj', 'atik', 'bez', 'leke'].some(w => cl.includes(w))) {
      hits.delete(14);
    }
  }
  return Array.from(hits).sort((a, b) => a - b);
}

function itemNoToDept(no) {
  if (no === 4) return 'İzolasyon';
  if (no === 6 || no === 7 || no === 8) return 'Boru';
  if (no === 9) return 'Boya';
  if (no === 10) return 'Interior';
  if (no === 11) return 'Elektrik';
  if (no === 13) return 'HVAC';
  return 'Üretim';
}

// =========================================================================
// 2. INDEXEDDB PERSISTENT STORAGE (FORMS + OFFLINE FILES + LOCAL REMARKS)
// =========================================================================
const DB_NAME = 'IceYachtQCSuite_v4';
const DB_VER = 1;
let db = null;

function openDB() {
  return new Promise(resolve => {
    if (!window.indexedDB) return resolve(null);
    try {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = ev => {
        const d = ev.target.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv', { keyPath: 'k' });
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('fileCache')) d.createObjectStore('fileCache', { keyPath: 'id' });
      };
      req.onsuccess = ev => {
        db = ev.target.result;
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        resolve(db);
      };
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

function dbPut(store, val) {
  if (!db) return Promise.resolve(false);
  return new Promise(resolve => {
    try {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(val);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) { resolve(false); }
  });
}

function dbGet(store, key) {
  if (!db) return Promise.resolve(null);
  return new Promise(resolve => {
    try {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

function dbGetAll(store) {
  if (!db) return Promise.resolve([]);
  return new Promise(resolve => {
    try {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    } catch (e) { resolve([]); }
  });
}

function dbDelete(store, key) {
  if (!db) return Promise.resolve(false);
  return new Promise(resolve => {
    try {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) { resolve(false); }
  });
}

function dbClear(store) {
  if (!db) return Promise.resolve(false);
  return new Promise(resolve => {
    try {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (e) { resolve(false); }
  });
}

// =========================================================================
// 3. GLOBAL APPLICATION STATE
// =========================================================================
let session = {
  apiUrl: '',
  pin: '',
  role: 'viewer', // 'viewer' | 'admin'
};

let serverData = {
  remarks: [],
  publishedForms: [],
  driveForms: { kapatma: [], boru: [], kk: [] },
  drawingsRoot: { rootId: '', folderId: '', folderName: 'Onaylı Çizimler', breadcrumbs: [{id:'', name:'Onaylı Çizimler'}], folders: [], files: [] },
  weeklyPlanFiles: [],
  weeklySurveyFiles: [],
  closureFiles: [],
};

let forms = {
  kap: {
    photos: [],
    checklist: CHECKLIST_ITEMS.map(it => ({ no: it.no, status: it.defStatus, comment: '', manual: false })),
    notes: '',
    notesManual: false,
  },
  boru: {
    photos: [],
  },
  kk: {
    items: [], // { id, remarkNo, departman, aciklama, blob, origBlob, thumbUrl, width, height, annotations }
  },
};

let activePage = 'forms';
let activeFormSub = 'archive';
let activeQcSub = 'qc-remarks';
let activeClassSub = 'plan';
let dwgExplorer = {
  current: { rootId: '', folderId: '', folderName: 'Onaylı Çizimler', breadcrumbs: [{ id: '', name: 'Onaylı Çizimler' }], folders: [], files: [] },
  cache: {}, // folderId -> browse result
  searchMode: false,
  searchQuery: '',
  searchResults: { folders: [], files: [] },
};
let activeExcelWorkbook = null;
let activeExcelSheetIdx = 0;
let activeExcelFileMeta = null;
let viewerFileBlob = null;
let viewerFileName = '';
let cachedFileIds = new Set();

// =========================================================================
// 4. API CLIENT (GOOGLE APPS SCRIPT)
// =========================================================================
const READ_ACTIONS = new Set(['auth', 'ping', 'getDashboard', 'browseDrawings', 'searchDrawings', 'getFileBase64']);

function normalizeApiUrl(rawUrl) {
  let u = String(rawUrl || '').trim();
  if (!u) return '';
  if (u.endsWith('/dev')) {
    throw new Error('Test URL (/dev) girdiniz! Apps Script "Dağıt -> Web uygulaması" ekranındaki "/exec" ile biten URL\'yi girin.');
  }
  if (!u.startsWith('https://script.google.com/macros/s/')) {
    throw new Error('Geçersiz Apps Script adresi. "https://script.google.com/macros/s/.../exec" şeklinde olmalıdır.');
  }
  return u;
}

async function apiCall(action, payload = {}) {
  if (!session.apiUrl) {
    throw new Error('Sunucu bağlantı adresi (config.js) yapılandırılmamış.');
  }
  const cleanUrl = normalizeApiUrl(session.apiUrl);
  let resp;
  if (READ_ACTIONS.has(action)) {
    const qs = new URLSearchParams();
    qs.set('action', action);
    qs.set('pin', session.pin || '');
    for (const [k, v] of Object.entries(payload || {})) {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    }
    qs.set('_t', String(Date.now()));
    resp = await fetch(cleanUrl + '?' + qs.toString(), {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
    });
  } else {
    const body = Object.assign({}, payload, { action, pin: session.pin });
    resp = await fetch(cleanUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
    });
  }
  const text = await resp.text();
  let json;
  try { json = JSON.parse(text); } catch (e) {
    if (text.includes('accounts.google.com') || text.includes('ServiceLogin') || text.includes('Sign in')) {
      throw new Error('Apps Script erişimi kapalı! "Dağıt -> Dağıtımları yönet -> Kalem -> Erişebilecek kişiler: Herkes (Anyone)" yapıp Yeni Sürüm dağıtın.');
    }
    throw new Error('Sunucu geçerli JSON döndürmedi (HTML yanıt geldi). Apps Script dağıtımını "Herkes (Anyone)" olarak kontrol edin.');
  }
  if (!json.ok) {
    if (json.authError) {
      openRoleSwitch();
    }
    throw new Error(json.error || 'Sunucu hatası');
  }
  return json;
}

// =========================================================================
// 5. AUTH & ROLE-BASED ACCESS CONTROL
// =========================================================================
function applyRoleUI() {
  const isAdmin = session.role === 'admin';
  document.body.classList.toggle('role-admin', isAdmin);
  document.body.classList.toggle('role-viewer', !isAdmin);

  const badge = document.getElementById('roleBadge');
  badge.textContent = isAdmin ? 'YÖNETİCİ' : 'İZLEYİCİ (SALT OKUNUR)';
  badge.className = 'role-badge ' + (isAdmin ? 'admin' : 'viewer');

  document.getElementById('setRoleDisplay').value = isAdmin ? 'Yönetici (Tam Yetki · Form Yazma / Yayınlama / Remark Kapatma)' : 'İzleyici (Salt Okunur · Görüntüleme & İndirme)';
  document.getElementById('setConnDisplay').value = session.apiUrl ? 'Google Drive & Sheets Bağlı' : 'Bağlantı Yapılandırılmamış';
  document.getElementById('setApiUrl').value = session.apiUrl || DEFAULT_API_URL || '';

  if (!isAdmin && activeFormSub !== 'archive') {
    switchFormSub('archive');
  }
  if (!isAdmin && activePage === 'settings') {
    switchPage('forms');
  }
}

async function handleLogin() {
  const url = (DEFAULT_API_URL || session.apiUrl || '').trim();
  const pin = document.getElementById('loginPin').value.trim();
  const errEl = document.getElementById('loginErr');
  errEl.classList.remove('show');

  if (!url) {
    errEl.textContent = 'Sunucu bağlantı adresi (config.js) yapılandırılmamış. Yönetici ile iletişime geçin.';
    errEl.classList.add('show');
    return;
  }
  if (!pin) {
    errEl.textContent = 'Lütfen giriş kodunuzu yazın.';
    errEl.classList.add('show');
    return;
  }

  setBusy(true, 'Yetki doğrulanıyor...');
  try {
    session.apiUrl = url;
    session.pin = pin;
    const res = await apiCall('auth');
    session.role = res.role;
    localStorage.setItem('ice68_session', JSON.stringify(session));
    document.getElementById('loginGate').classList.add('hidden');
    applyRoleUI();
    await syncDashboard(false);
    showToast(session.role === 'admin' ? 'Yönetici olarak giriş yapıldı.' : 'Tersane İzleyici modunda giriş yapıldı.');
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.add('show');
  } finally {
    setBusy(false);
  }
}

function openRoleSwitch() {
  document.getElementById('loginPin').value = '';
  document.getElementById('loginErr').classList.remove('show');
  document.getElementById('loginGate').classList.remove('hidden');
  setTimeout(() => document.getElementById('loginPin')?.focus(), 60);
}

async function saveSettingsUrl() {
  const newUrl = document.getElementById('setApiUrl').value.trim();
  if (!newUrl) return showToast('Geçerli bir URL girin.');
  session.apiUrl = newUrl;
  localStorage.setItem('ice68_session', JSON.stringify(session));
  if (!session.pin) {
    openRoleSwitch();
  } else {
    await syncDashboard(true);
  }
}

async function syncDashboard(showMsg = false) {
  if (!session.apiUrl) {
    renderAllViews();
    return;
  }
  setBusy(true, 'Drive & Remark verileri güncelleniyor...');
  try {
    const res = await apiCall('getDashboard');
    serverData = {
      remarks: res.remarks || [],
      publishedForms: res.publishedForms || [],
      driveForms: res.driveForms || { kapatma: [], boru: [], kk: [] },
      drawingsRoot: res.drawingsRoot || (res.drawings ? {
        rootId: '', folderId: '', folderName: 'Onaylı Çizimler (Eski Script v4.0)',
        breadcrumbs: [{ id: '', name: 'Onaylı Çizimler' }],
        folders: (res.drawings.disciplines || []).map(d => ({ id: '', name: d + ' (Apps Script v5.9 gerekli)' })),
        files: res.drawings.files || [],
      } : { rootId: '', folderId: '', folderName: 'Onaylı Çizimler', breadcrumbs: [{id:'',name:'Onaylı Çizimler'}], folders: [], files: [] }),
      weeklyPlanFiles: res.weeklyPlanFiles || [],
      weeklySurveyFiles: res.weeklySurveyFiles || [],
      closureFiles: res.closureFiles || [],
    };
    if (serverData.drawingsRoot) {
      dwgExplorer.cache = {};
      if (serverData.drawingsRoot.folderId) dwgExplorer.cache[serverData.drawingsRoot.folderId] = serverData.drawingsRoot;
      if (!dwgExplorer.current.folderId || dwgExplorer.current.folderId === serverData.drawingsRoot.folderId) {
        dwgExplorer.current = serverData.drawingsRoot;
      }
    }
    await dbPut('kv', { k: 'cachedDashboard', data: serverData, ts: Date.now() });
    renderAllViews();
    setSaveBadge('ok', '● Senkron ' + nowHHMM());
    if (!res.drawingsRoot) {
      showToast('⚠ Sunucu eski sürümde! Apps Script\'i v5.9 ile "Yeni sürüm" olarak dağıtın.');
    } else if (showMsg) {
      const fCnt = (res.drawingsRoot.folders || []).length;
      const flCnt = (res.drawingsRoot.files || []).length;
      showToast(`Drive senkronize edildi (${fCnt} klasör, ${flCnt} dosya).`);
    }
  } catch (err) {
    showToast('Bağlantı hatası (önbellek gösteriliyor): ' + err.message);
  } finally {
    setBusy(false);
  }
}

// =========================================================================
// 6. NAVIGATION, PWA INSTALL & BACK GUARD
// =========================================================================
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById('installPwaBtn')?.classList.add('show');
});

async function triggerPwaInstall() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const res = await deferredInstallPrompt.userChoice;
  if (res && res.outcome === 'accepted') {
    document.getElementById('installPwaBtn')?.classList.remove('show');
    showToast('Uygulama ana ekranınıza kuruluyor!');
  }
  deferredInstallPrompt = null;
}

function switchPage(page) {
  if (page === 'settings' && session.role !== 'admin') {
    return;
  }
  activePage = page;
  document.querySelectorAll('.page-view').forEach(p => p.classList.toggle('active', p.id === 'page-' + page));
  document.querySelectorAll('.nav-tab, .dock-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function switchFormSub(sub) {
  if (session.role !== 'admin' && sub !== 'archive') {
    showToast('Yazma yetkisi yalnızca Yönetici hesabına aittir.');
    return;
  }
  activeFormSub = sub;
  document.querySelectorAll('.subtab[data-sub]').forEach(b => b.classList.toggle('active', b.dataset.sub === sub));
  document.querySelectorAll('#page-forms .subview').forEach(v => v.classList.toggle('active', v.id === 'sub-' + sub));
}

function switchQcSub(qsub) {
  activeQcSub = qsub;
  document.querySelectorAll('.subtab[data-qsub]').forEach(b => b.classList.toggle('active', b.dataset.qsub === qsub));
  document.querySelectorAll('#page-remarks .subview').forEach(v => v.classList.toggle('active', v.id === 'qsub-' + qsub));
  closeExcelViewer();
}

function switchClassSub(csub) {
  activeClassSub = csub === 'survey' ? 'survey' : 'plan';
  document.querySelectorAll('.subtab[data-csub]').forEach(b => b.classList.toggle('active', b.dataset.csub === activeClassSub));
  const titles = {
    plan: '📘 Haftalık Klas Plan Onay (Finding Report) Dosyaları',
    survey: '⚓ Haftalık Saha Survey Remark (ABS Site Inspection) Dosyaları',
  };
  document.getElementById('classSectionTitle').textContent = titles[activeClassSub];
  closeExcelViewer();
  renderClassFiles();
}

let _lastBack = 0;
function setupGuards() {
  try { history.replaceState({ r: 1 }, ''); history.pushState({ g: 1 }, ''); } catch (e) {}
  window.addEventListener('popstate', () => {
    if (annotState.open) { closeAnnotator(); try { history.pushState({ g: 1 }, ''); } catch (e) {} return; }
    if (document.getElementById('detailModal').classList.contains('open')) { closeDetailModal(); try { history.pushState({ g: 1 }, ''); } catch (e) {} return; }
    if (document.getElementById('viewerModal').classList.contains('open')) { closeViewer(); try { history.pushState({ g: 1 }, ''); } catch (e) {} return; }
    const now = Date.now();
    if (now - _lastBack < 2200) { saveFormsDraftNow(); return; }
    _lastBack = now;
    saveFormsDraftNow();
    try { history.pushState({ g: 1 }, ''); } catch (e) {}
    showToast('Çıkmak için tekrar geri yapın (taslak kaydedildi)');
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveFormsDraftNow(); });
  window.addEventListener('pagehide', () => saveFormsDraftNow());
}

// =========================================================================
// 7. COMMON UTILITIES & LOW-RAM PHOTO COMPRESSION
// =========================================================================
function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function fmtDateTR(iso) {
  if (!iso) return '';
  const p = String(iso).split('-');
  return p.length === 3 ? `${p[2]}.${p[1]}.${p[0]}` : iso;
}
function nowHHMM() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
function fmtSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._tT);
  window._tT = setTimeout(() => el.classList.remove('show'), 2900);
}
function setBusy(on, text = 'İşleniyor...') {
  document.getElementById('busyText').textContent = text;
  document.getElementById('busyOverlay').classList.toggle('show', on);
}
function setSaveBadge(mode, text) {
  const el = document.getElementById('saveBadge');
  if (!el) return;
  el.className = 'save-badge ' + (mode || '');
  el.textContent = text;
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1800);
}
function downloadBothFiles(xlsxBytes, xlsxName, pdfBytes, pdfName) {
  downloadBlob(new Blob([xlsxBytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), xlsxName);
  setTimeout(() => {
    downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), pdfName);
  }, 550);
}
function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
function canvasToBlob(canvas, q = 0.80) {
  return new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error('Blob hatası')), 'image/jpeg', q));
}
async function compressImageFile(file, maxDim = 1200) {
  const url = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  try {
    const img = await loadImage(url);
    let w = img.naturalWidth, h = img.naturalHeight;
    if (w > maxDim || h > maxDim) {
      const sc = Math.min(maxDim / w, maxDim / h);
      w = Math.round(w * sc); h = Math.round(h * sc);
    }
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await canvasToBlob(canvas, 0.80);
    return { blob, width: w, height: h };
  } finally {
    URL.revokeObjectURL(url);
    canvas.width = 0; canvas.height = 0;
  }
}
function openFormCamera(which) {
  saveFormsDraftNow();
  if (which === 'kap') document.getElementById('kapCamInput').click();
  else if (which === 'boru') document.getElementById('boruCamInput').click();
  else if (which === 'kk') document.getElementById('kkCamInput').click();
}

// =========================================================================
// 8. LOCAL AUTO-SAVE FOR FORMS (KAPATMA + BORU + KK)
// =========================================================================
let _draftTimer = null;
function saveFormsDraft() {
  clearTimeout(_draftTimer);
  _draftTimer = setTimeout(saveFormsDraftNow, 250);
}

async function saveFormsDraftNow() {
  if (!db) return;
  setSaveBadge('saving', '⟳ Kaydediliyor...');
  await dbPut('kv', {
    k: 'formsDraft',
    kapMeta: {
      project: document.getElementById('kapProject').value,
      area: document.getElementById('kapArea').value,
      date: document.getElementById('kapDate').value,
      reportNo: document.getElementById('kapReportNo').value,
    },
    kapChecklist: forms.kap.checklist,
    kapNotes: forms.kap.notes,
    kapNotesManual: forms.kap.notesManual,
    kapPhotoIds: forms.kap.photos.map(p => p.id),
    boruMeta: {
      project: document.getElementById('boruProject').value,
      reportNo: document.getElementById('boruReportNo').value,
      date: document.getElementById('boruDate').value,
      deck: document.getElementById('boruDeck').value,
      location: document.getElementById('boruLocation').value,
      subject: document.getElementById('boruSubject').value,
      workP: document.getElementById('boruWorkP').value,
      testP: document.getElementById('boruTestP').value,
      medium: document.getElementById('boruMedium').value,
      result: document.getElementById('boruResult').value,
      notes: document.getElementById('boruNotes').value,
      docs: document.getElementById('boruDocs').value,
    },
    boruPhotoIds: forms.boru.photos.map(p => p.id),
    kkMeta: {
      project: document.getElementById('kkProject').value,
      reportNo: document.getElementById('kkReportNo').value,
      date: document.getElementById('kkDate').value,
      location: document.getElementById('kkLocation').value,
      subject: document.getElementById('kkSubject').value,
      preparer: document.getElementById('kkPreparer').value,
      generalNote: document.getElementById('kkGeneralNote').value,
    },
    kkItemIds: forms.kk.items.map(it => it.id),
  });
  setSaveBadge('ok', '● Kaydedildi ' + nowHHMM());
}

async function savePhotoRec(rec) {
  if (!db || !rec) return;
  await dbPut('photos', {
    id: rec.id,
    owner: rec.owner,
    name: rec.name || '',
    width: rec.width || 0,
    height: rec.height || 0,
    comment: rec.comment || '',
    cats: rec.cats || [],
    catsManual: !!rec.catsManual,
    annotations: rec.annotations || [],
    remarkNo: rec.remarkNo || '',
    departman: rec.departman || 'Üretim',
    aciklama: rec.aciklama || '',
    blob: rec.blob || null,
    origBlob: rec.origBlob || null,
  });
}

async function restoreLocalDrafts() {
  const saved = await dbGet('kv', 'formsDraft');
  const cachedDash = await dbGet('kv', 'cachedDashboard');
  if (cachedDash && cachedDash.data) {
    serverData = cachedDash.data;
    if (serverData.drawingsRoot) {
      dwgExplorer.current = serverData.drawingsRoot;
      if (serverData.drawingsRoot.folderId) dwgExplorer.cache[serverData.drawingsRoot.folderId] = serverData.drawingsRoot;
    }
  }

  const cachedFiles = await dbGetAll('fileCache');
  cachedFileIds = new Set(cachedFiles.map(x => x.id));

  if (!saved) {
    regenKapNotes(true);
    return;
  }
  const allP = await dbGetAll('photos');
  const pMap = new Map(allP.map(x => [x.id, x]));
  const hydrate = (id) => {
    const r = pMap.get(id);
    if (!r) return null;
    return Object.assign({}, r, { thumbUrl: r.blob ? URL.createObjectURL(r.blob) : '' });
  };

  if (saved.kapMeta) {
    document.getElementById('kapProject').value = saved.kapMeta.project || 'M/Y DAYS';
    document.getElementById('kapArea').value = saved.kapMeta.area || '';
    document.getElementById('kapDate').value = saved.kapMeta.date || todayIso();
    document.getElementById('kapReportNo').value = saved.kapMeta.reportNo || '';
  }
  if (Array.isArray(saved.kapChecklist) && saved.kapChecklist.length === 16) forms.kap.checklist = saved.kapChecklist;
  forms.kap.notes = saved.kapNotes || '';
  forms.kap.notesManual = !!saved.kapNotesManual;
  document.getElementById('kapGeneralNotes').value = forms.kap.notes;
  forms.kap.photos = (saved.kapPhotoIds || []).map(hydrate).filter(Boolean);

  if (saved.boruMeta) {
    const b = saved.boruMeta;
    document.getElementById('boruProject').value = b.project || 'M/Y DAYS';
    document.getElementById('boruReportNo').value = b.reportNo || '';
    document.getElementById('boruDate').value = b.date || todayIso();
    document.getElementById('boruDeck').value = b.deck || 'Lower Deck';
    document.getElementById('boruLocation').value = b.location || '';
    document.getElementById('boruSubject').value = b.subject || '';
    document.getElementById('boruWorkP').value = b.workP || '';
    document.getElementById('boruTestP').value = b.testP || '';
    document.getElementById('boruMedium').value = b.medium || '';
    document.getElementById('boruResult').value = b.result || 'Uygun (Kaçak Yok)';
    document.getElementById('boruNotes').value = b.notes || '';
    document.getElementById('boruDocs').value = b.docs || '';
  }
  forms.boru.photos = (saved.boruPhotoIds || []).map(hydrate).filter(Boolean);

  if (saved.kkMeta) {
    const k = saved.kkMeta;
    document.getElementById('kkProject').value = k.project || 'M/Y DAYS';
    document.getElementById('kkReportNo').value = k.reportNo || '';
    document.getElementById('kkDate').value = k.date || todayIso();
    document.getElementById('kkLocation').value = k.location || '';
    document.getElementById('kkSubject').value = k.subject || '';
    document.getElementById('kkPreparer').value = k.preparer || 'Muhammet Furkan Lafcı';
    document.getElementById('kkGeneralNote').value = k.generalNote || '';
  }
  forms.kk.items = (saved.kkItemIds || []).map(hydrate).filter(Boolean);
}

// =========================================================================
// 9. KAPATMA FORMU MODULE
// =========================================================================
async function handleKapPhotos(fileList) {
  const files = Array.from(fileList).filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name));
  if (!files.length) return;
  files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  setBusy(true, `${files.length} fotoğraf kaydediliyor...`);
  try {
    for (let i = 0; i < files.length; i++) {
      const res = await compressImageFile(files[i], 1200);
      const obj = {
        id: 'kap_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        owner: 'kap', name: files[i].name || `Foto_${forms.kap.photos.length + 1}.jpg`,
        blob: res.blob, origBlob: null, thumbUrl: URL.createObjectURL(res.blob),
        width: res.width, height: res.height, comment: '', cats: [], catsManual: false, annotations: [],
      };
      forms.kap.photos.push(obj);
      await savePhotoRec(obj);
    }
    await saveFormsDraftNow();
    renderKapPhotos();
    if (document.getElementById('kapAutoSync').checked) autoFillKapatma(false);
    showToast(`${files.length} fotoğraf eklendi.`);
  } finally {
    setBusy(false);
    document.getElementById('kapPhotoInput').value = '';
    document.getElementById('kapCamInput').value = '';
  }
}

function renderKapPhotos() {
  const el = document.getElementById('kapPhotoList');
  const taggable = CHECKLIST_ITEMS.filter(x => !x.isAutoMeta);
  el.innerHTML = forms.kap.photos.map((p, idx) => {
    const cSum = p.cats.length ? p.cats.map(no => `${no}·${CHECKLIST_ITEMS.find(x => x.no === no).short}`).join(', ') : 'Eşleşmedi';
    return `
    <div class="photo-card">
      <div class="photo-preview-wrap" onclick="openAnnotator('kap', ${idx})">
        <img src="${p.thumbUrl}" loading="lazy">
        <span class="photo-index-badge">FOTO #${idx + 1}</span>
        ${(p.annotations || []).length ? `<span class="photo-annot-badge">✎ ${p.annotations.length}</span>` : ''}
        <button type="button" class="photo-edit-fab" onclick="event.stopPropagation(); openAnnotator('kap', ${idx})">✏️ İşaretle</button>
        <div class="photo-red-overlay" id="kap_ov_${p.id}">${esc(p.comment)}</div>
      </div>
      <div class="photo-editor">
        <div class="photo-editor-top">
          <span class="photo-fname">${esc(p.name)}</span>
          <div class="photo-tools">
            <button type="button" class="btn btn-warn btn-sm" onclick="openAnnotator('kap', ${idx})">✏️ İşaretle</button>
            <button type="button" class="btn btn-icon btn-sm" onclick="moveKapPhoto(${idx},-1)" ${idx===0?'disabled':''}>↑</button>
            <button type="button" class="btn btn-icon btn-sm" onclick="moveKapPhoto(${idx},1)" ${idx===forms.kap.photos.length-1?'disabled':''}>↓</button>
            <button type="button" class="btn btn-icon btn-sm btn-danger" onclick="removeKapPhoto(${idx})">✕</button>
          </div>
        </div>
        <textarea id="kap_ta_${p.id}" placeholder="Bulgu notu yazın veya aşağıdan seçin..." oninput="onKapComment(${idx}, this.value)">${esc(p.comment)}</textarea>
        <div class="chips-title">Sık Kullanılan Bulgular</div>
        <div class="quick-chips">
          ${QUICK_CHIPS.map((q, qi) => `<button type="button" class="qchip" onclick="appendKapChip(${idx}, ${qi})">+ ${q.label}</button>`).join('')}
        </div>
        <details class="cat-details">
          <summary><span>İlgili Maddeler</span><span class="cat-summary-tags" id="kap_cs_${p.id}">${esc(cSum)}</span></summary>
          <div class="cat-bar" id="kap_cb_${p.id}">
            ${taggable.map(it => `<button type="button" class="cat-pill ${p.cats.includes(it.no)?'active':''}" data-no="${it.no}" onclick="toggleKapCat(${idx},${it.no})">${it.no}·${it.short}</button>`).join('')}
          </div>
        </details>
      </div>
    </div>`;
  }).join('');
}

function onKapComment(idx, val) {
  const p = forms.kap.photos[idx];
  p.comment = val;
  const ov = document.getElementById('kap_ov_' + p.id);
  if (ov) ov.textContent = val;
  if (!p.catsManual) {
    p.cats = detectCategories(val);
    updateKapCatUI(idx);
  }
  savePhotoRec(p);
  if (document.getElementById('kapAutoSync').checked) {
    clearTimeout(window._kapSyncT);
    window._kapSyncT = setTimeout(() => autoFillKapatma(false), 180);
  }
}

function appendKapChip(idx, qi) {
  const txt = QUICK_CHIPS[qi].text;
  const p = forms.kap.photos[idx];
  const cur = p.comment.trim();
  if (cur.includes(txt)) return showToast('Bu bulgu zaten ekli.');
  const next = cur ? (cur.endsWith('.') ? cur + ' ' + txt : cur + '. ' + txt) : txt;
  p.comment = next;
  const ta = document.getElementById('kap_ta_' + p.id);
  if (ta) ta.value = next;
  onKapComment(idx, next);
}

function toggleKapCat(idx, no) {
  const p = forms.kap.photos[idx];
  p.catsManual = true;
  const pos = p.cats.indexOf(no);
  if (pos >= 0) p.cats.splice(pos, 1); else p.cats.push(no);
  p.cats.sort((a, b) => a - b);
  updateKapCatUI(idx);
  savePhotoRec(p);
  if (document.getElementById('kapAutoSync').checked) autoFillKapatma(false);
}

function updateKapCatUI(idx) {
  const p = forms.kap.photos[idx];
  const cb = document.getElementById('kap_cb_' + p.id);
  const cs = document.getElementById('kap_cs_' + p.id);
  if (cb) cb.querySelectorAll('.cat-pill').forEach(b => b.classList.toggle('active', p.cats.includes(parseInt(b.dataset.no, 10))));
  if (cs) cs.textContent = p.cats.length ? p.cats.map(no => `${no}·${CHECKLIST_ITEMS.find(x => x.no === no).short}`).join(', ') : 'Eşleşmedi';
}

function moveKapPhoto(idx, dir) {
  const t = idx + dir;
  if (t < 0 || t >= forms.kap.photos.length) return;
  [forms.kap.photos[idx], forms.kap.photos[t]] = [forms.kap.photos[t], forms.kap.photos[idx]];
  saveFormsDraft();
  renderKapPhotos();
}

async function removeKapPhoto(idx) {
  const rm = forms.kap.photos.splice(idx, 1)[0];
  if (rm) { if (rm.thumbUrl) URL.revokeObjectURL(rm.thumbUrl); await dbDelete('photos', rm.id); }
  saveFormsDraft();
  renderKapPhotos();
  if (document.getElementById('kapAutoSync').checked) autoFillKapatma(false);
}

async function clearKapPhotos() {
  if (!forms.kap.photos.length || !confirm('Kapatma formundaki tüm fotoğraflar silinsin mi?')) return;
  for (const p of forms.kap.photos) { if (p.thumbUrl) URL.revokeObjectURL(p.thumbUrl); await dbDelete('photos', p.id); }
  forms.kap.photos = [];
  saveFormsDraft();
  renderKapPhotos();
  if (document.getElementById('kapAutoSync').checked) autoFillKapatma(false);
}

function synthKapItem(no, list) {
  const rules = SUB_RULES[no] || [];
  const normAll = normTR(list.join(' '));
  const out = [];
  for (const r of rules) if (r.keys.some(k => normAll.includes(k))) out.push(r.txt);
  const allKeys = rules.flatMap(r => r.keys);
  for (const raw of list) {
    if (!allKeys.some(k => normTR(raw).includes(k)) && !out.includes(raw.trim())) out.push(raw.trim());
  }
  return out.length ? out.join(' ') : [...new Set(list)].join(' ');
}

function autoFillKapatma(force) {
  const dateTR = fmtDateTR(document.getElementById('kapDate').value);
  const byItem = {};
  for (let i = 1; i <= 16; i++) byItem[i] = [];
  for (const p of forms.kap.photos) {
    if (!p.catsManual) p.cats = detectCategories(p.comment);
    if (!p.comment.trim()) continue;
    for (const c of p.cats) if (byItem[c]) byItem[c].push(p.comment.trim());
  }
  for (const row of forms.kap.checklist) {
    if (row.no === 3 || row.no === 16) continue;
    if (row.manual && !force) continue;
    if (force) row.manual = false;
    if (byItem[row.no].length) {
      row.status = 'nc';
      row.comment = synthKapItem(row.no, byItem[row.no]);
    } else {
      row.status = CHECKLIST_ITEMS.find(x => x.no === row.no).defStatus;
      row.comment = '';
    }
  }
  const hasOpen = forms.kap.checklist.some(r => r.no !== 3 && r.no !== 16 && r.status === 'nc');
  const i3 = forms.kap.checklist.find(r => r.no === 3);
  if (!i3.manual || force) {
    if (force) i3.manual = false;
    i3.status = hasOpen ? 'nc' : 'ok';
    i3.comment = hasOpen ? 'Güncel kontrollerde tespit edilen kalite kontrol remarkları mevcuttur. Tüm açık remarklar kapama öncesi giderilmelidir.' : '';
  }
  const i16 = forms.kap.checklist.find(r => r.no === 16);
  if (!i16.manual || force) {
    if (force) i16.manual = false;
    i16.status = (forms.kap.photos.length === 0 || hasOpen) ? 'nc' : 'ok';
    i16.comment = forms.kap.photos.length === 0 ? 'Kapama öncesi fotoğraflama henüz yapılmamıştır.' :
      (hasOpen ? `${dateTR ? dateTR + ' tarihinde ' : ''}güncel fotoğraflar çekilmiş olup eksikler giderildikten sonra kapanış fotoğraflaması tekrar yapılacaktır.` :
                 `${dateTR ? dateTR + ' tarihinde ' : ''}kapanış öncesi final fotoğraflaması tamamlanmıştır.`);
  }
  if (force) forms.kap.notesManual = false;
  if (!forms.kap.notesManual) regenKapNotes(true);
  renderKapChecklist();
  saveFormsDraft();
  if (force) showToast('16 madde ve genel not güncellendi.');
}

function regenKapNotes(silent = false) {
  forms.kap.notesManual = false;
  const dateTR = fmtDateTR(document.getElementById('kapDate').value);
  const area = document.getElementById('kapArea').value.trim();
  const nc = forms.kap.checklist.filter(r => r.no !== 3 && r.no !== 16 && r.status === 'nc');
  const pfx = dateTR ? `${dateTR} tarihinde gerçekleştirilen ` : 'Yapılan ';
  const ar = area ? `${area} bölgesinde ` : '';
  forms.kap.notes = nc.length === 0
    ? `NOTLAR/NOTES: ${pfx}kalite kontrol incelemeleri sonucunda ${ar}herhangi bir uygunsuzluk tespit edilmemiş olup bölge kapamaya uygundur.`
    : `NOTLAR/NOTES: ${pfx}kalite kontrol incelemeleri sonucunda, ${ar}kapama öncesinde tamamlanması gereken uygunsuzluklar tespit edilmiştir. ${nc.map(r => r.comment.trim()).filter(Boolean).join(' ')} Tüm eksiklikler giderildikten sonra final kontrolü ve fotoğraflama tekrarlanacaktır.`;
  document.getElementById('kapGeneralNotes').value = forms.kap.notes;
  saveFormsDraft();
  if (!silent) showToast('Genel not yenilendi.');
}

function onKapNotesInput() { forms.kap.notes = document.getElementById('kapGeneralNotes').value; forms.kap.notesManual = true; saveFormsDraft(); }
function onKapMetaChange() { if (!forms.kap.notesManual) regenKapNotes(true); saveFormsDraft(); }

function setKapStatus(no, status) {
  const row = forms.kap.checklist.find(r => r.no === no);
  row.status = status; row.manual = true;
  if (!forms.kap.notesManual) regenKapNotes(true);
  renderKapChecklist(); saveFormsDraft();
}
function onKapRowCmt(no, val) {
  const row = forms.kap.checklist.find(r => r.no === no);
  row.comment = val; row.manual = true;
  if (!forms.kap.notesManual) regenKapNotes(true);
  saveFormsDraft();
}
function clearKapChecklist() {
  for (const r of forms.kap.checklist) { r.status = CHECKLIST_ITEMS.find(x => x.no === r.no).defStatus; r.comment = ''; r.manual = false; }
  regenKapNotes(true); renderKapChecklist(); saveFormsDraft();
}

function renderKapChecklist() {
  document.getElementById('kapChecklistBody').innerHTML = forms.kap.checklist.map(row => {
    const m = CHECKLIST_ITEMS.find(x => x.no === row.no);
    return `<tr class="${row.status==='nc'?'row-nc':(row.status==='ok'?'row-ok':'')}">
      <td class="item-no">${row.no}</td>
      <td class="item-text"><div class="item-tr">${esc(m.tr)}</div><div class="item-en">${esc(m.en)}</div></td>
      <td class="chk-cell"><button type="button" class="status-btn ${row.status==='ok'?'checked-ok':''}" onclick="setKapStatus(${row.no},'ok')">✓<span class="status-btn-label">Uygun</span></button></td>
      <td class="chk-cell"><button type="button" class="status-btn ${row.status==='nc'?'checked-nc':''}" onclick="setKapStatus(${row.no},'nc')">✕<span class="status-btn-label">Uygun Değil</span></button></td>
      <td class="chk-cell"><button type="button" class="status-btn ${row.status==='na'?'checked-na':''}" onclick="setKapStatus(${row.no},'na')">—<span class="status-btn-label">Kapsam Dışı</span></button></td>
      <td class="comment-cell"><textarea placeholder="Açıklama..." oninput="onKapRowCmt(${row.no},this.value)">${esc(row.comment)}</textarea></td>
    </tr>`;
  }).join('');
}

async function resetKapatma() {
  if (!confirm('Kapatma formu tamamen sıfırlansın mı?')) return;
  for (const p of forms.kap.photos) { if (p.thumbUrl) URL.revokeObjectURL(p.thumbUrl); await dbDelete('photos', p.id); }
  forms.kap.photos = [];
  document.getElementById('kapArea').value = '';
  document.getElementById('kapReportNo').value = '';
  clearKapChecklist();
  renderKapPhotos();
}

function getKapMeta() {
  return {
    project: document.getElementById('kapProject').value.trim() || 'M/Y DAYS',
    area: document.getElementById('kapArea').value.trim(),
    dateTR: fmtDateTR(document.getElementById('kapDate').value),
    reportNo: document.getElementById('kapReportNo').value.trim(),
  };
}

async function exportKapatmaOnly() {
  setBusy(true, 'Kapatma Excel raporu hazırlanıyor...');
  try {
    const meta = getKapMeta();
    const bytes = await XlsxEngine.buildKapatmaXlsx({ meta, checklistItems: CHECKLIST_ITEMS, checklistState: forms.kap.checklist, notes: forms.kap.notes, photos: forms.kap.photos });
    const fname = `${(meta.area || 'Kapatma_Formu').replace(/[\\/:*?"<>|]/g, '').trim()}_${meta.dateTR || 'Rapor'}.xlsx`;
    downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname);
    showToast('Excel indirildi: ' + fname);
  } finally { setBusy(false); }
}

async function exportKapatmaPdfOnly() {
  setBusy(true, 'Kapatma PDF raporu hazırlanıyor...');
  try {
    const meta = getKapMeta();
    const pdfBytes = await PdfEngine.buildKapatmaPdf({ meta, checklistItems: CHECKLIST_ITEMS, checklistState: forms.kap.checklist, notes: forms.kap.notes, photos: forms.kap.photos });
    const fname = `${(meta.area || 'Kapatma_Formu').replace(/[\\/:*?"<>|]/g, '').trim()}_${meta.dateTR || 'Rapor'}.pdf`;
    downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), fname);
    showToast('PDF indirildi: ' + fname);
  } catch (err) { alert('PDF hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function exportKapatmaBoth() {
  setBusy(true, 'Kapatma Excel + PDF hazırlanıyor...');
  try {
    const meta = getKapMeta();
    const base = `${(meta.area || 'Kapatma_Formu').replace(/[\\/:*?"<>|]/g, '').trim()}_${meta.dateTR || 'Rapor'}`;
    const xlsxBytes = await XlsxEngine.buildKapatmaXlsx({ meta, checklistItems: CHECKLIST_ITEMS, checklistState: forms.kap.checklist, notes: forms.kap.notes, photos: forms.kap.photos });
    document.getElementById('busyText').textContent = 'PDF oluşturuluyor...';
    const pdfBytes = await PdfEngine.buildKapatmaPdf({ meta, checklistItems: CHECKLIST_ITEMS, checklistState: forms.kap.checklist, notes: forms.kap.notes, photos: forms.kap.photos });
    downloadBothFiles(xlsxBytes, base + '.xlsx', pdfBytes, base + '.pdf');
    showToast('Excel ve PDF indirildi: ' + base);
  } catch (err) { alert('Dışa aktarma hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function publishKapatma(alsoPushRemarks) {
  const meta = getKapMeta();
  if (!meta.area) return showToast('Lütfen Kapatılacak Bölge adını girin.');
  setBusy(true, 'Excel hazırlanıyor ve Drive\'a yayınlanıyor...');
  try {
    const bytes = await XlsxEngine.buildKapatmaXlsx({ meta, checklistItems: CHECKLIST_ITEMS, checklistState: forms.kap.checklist, notes: forms.kap.notes, photos: forms.kap.photos });
    const fname = `${meta.area.replace(/[\\/:*?"<>|]/g, '').trim()}_${meta.dateTR || 'Rapor'}.xlsx`;
    // Always download BOTH Excel and PDF locally too
    document.getElementById('busyText').textContent = 'PDF hazırlanıyor...';
    const pdfBytes = await PdfEngine.buildKapatmaPdf({ meta, checklistItems: CHECKLIST_ITEMS, checklistState: forms.kap.checklist, notes: forms.kap.notes, photos: forms.kap.photos });
    downloadBothFiles(bytes, fname, pdfBytes, fname.replace(/\.xlsx$/i, '.pdf'));

    // Build remark items from photos with comments (or open checklist items if no photo comments)
    const remarkPayload = [];
    const repNo = meta.reportNo || ('KPT-' + (meta.dateTR || '').replace(/\./g, ''));
    let subIdx = 1;
    for (const p of forms.kap.photos) {
      if (!p.comment.trim()) continue;
      const firstCat = p.cats && p.cats.length ? p.cats[0] : 6;
      const pBytes = new Uint8Array(await p.blob.arrayBuffer());
      remarkPayload.push({
        raporNo: repNo,
        remarkNo: `${repNo}.${String(subIdx++).padStart(2, '0')}`,
        departman: itemNoToDept(firstCat),
        aciklama: p.comment.trim(),
        yazilmaTarihi: meta.dateTR,
        lokasyon: meta.area,
        durum: 'Open',
        notText: 'Kapatma Formundan aktarıldı',
        kaynakForm: 'Kapatma Formu',
        photoBase64: XlsxEngine.uint8ToBase64(pBytes),
      });
    }

    if (!session.apiUrl) throw new Error('Sunucu bağlantısı yapılandırılmamış.');

    await apiCall('publishForm', {
      formTipi: 'Kapatma',
      tarih: meta.dateTR,
      raporNo: repNo,
      lokasyon: meta.area,
      konu: 'Kaba Zemin & Duvar Kapama Öncesi Kontrol',
      fileName: fname,
      fileBase64: XlsxEngine.uint8ToBase64(bytes),
      ozet: forms.kap.notes,
    });

    if (alsoPushRemarks && remarkPayload.length > 0) {
      document.getElementById('busyText').textContent = `${remarkPayload.length} açık remark takip listesine aktarılıyor...`;
      // Push in batches of 8 to keep Apps Script payload fast
      for (let i = 0; i < remarkPayload.length; i += 8) {
        await apiCall('addRemarks', { items: remarkPayload.slice(i, i + 8) });
      }
    }

    await syncDashboard(false);
    showToast(`Form Drive'a yayınlandı ve ${remarkPayload.length} remark Takip Listesine aktarıldı!`);
  } catch (err) {
    alert('Yayınlama hatası: ' + err.message);
  } finally { setBusy(false); }
}

// =========================================================================
// 10. BORU DEVRE KONTROL MODULE
// =========================================================================
function onBoruResultChange() {
  const res = document.getElementById('boruResult').value;
  const ta = document.getElementById('boruNotes');
  if (res.includes('Uygun (Kaçak Yok)') && !ta.value.trim()) {
    ta.value = 'Yapılan test sonucunda herhangi bir kaçak veya basınç kaybı tespit edilmemiştir.';
  }
  saveFormsDraft();
}

async function handleBoruPhotos(fileList) {
  const files = Array.from(fileList).filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name));
  if (!files.length) return;
  setBusy(true, 'Test fotoğrafları ekleniyor...');
  try {
    for (const f of files) {
      const res = await compressImageFile(f, 1200);
      const obj = {
        id: 'boru_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        owner: 'boru', name: f.name || 'TestFoto.jpg',
        blob: res.blob, origBlob: null, thumbUrl: URL.createObjectURL(res.blob),
        width: res.width, height: res.height, comment: '', annotations: [],
      };
      forms.boru.photos.push(obj);
      await savePhotoRec(obj);
    }
    await saveFormsDraftNow();
    renderBoruPhotos();
  } finally {
    setBusy(false);
    document.getElementById('boruPhotoInput').value = '';
    document.getElementById('boruCamInput').value = '';
  }
}

function renderBoruPhotos() {
  document.getElementById('boruPhotoList').innerHTML = forms.boru.photos.map((p, idx) => `
    <div class="photo-card">
      <div class="photo-preview-wrap" onclick="openAnnotator('boru', ${idx})">
        <img src="${p.thumbUrl}" loading="lazy">
        <span class="photo-index-badge">FOTO #${idx + 1}</span>
        ${(p.annotations || []).length ? `<span class="photo-annot-badge">✎ ${p.annotations.length}</span>` : ''}
        <button type="button" class="photo-edit-fab" onclick="event.stopPropagation(); openAnnotator('boru', ${idx})">✏️ İşaretle</button>
      </div>
      <div class="photo-editor">
        <div class="photo-editor-top">
          <span class="photo-fname">${esc(p.name)}</span>
          <div class="photo-tools">
            <button type="button" class="btn btn-warn btn-sm" onclick="openAnnotator('boru', ${idx})">✏️ İşaretle</button>
            <button type="button" class="btn btn-icon btn-sm btn-danger" onclick="removeBoruPhoto(${idx})">✕</button>
          </div>
        </div>
        <textarea placeholder="Fotoğraf açıklaması (Örn: Test başlangıç manometre 6 bar, kaçak tespiti vb.)" oninput="onBoruPhotoCmt(${idx}, this.value)">${esc(p.comment)}</textarea>
      </div>
    </div>`).join('');
}

function onBoruPhotoCmt(idx, val) { forms.boru.photos[idx].comment = val; savePhotoRec(forms.boru.photos[idx]); }
async function removeBoruPhoto(idx) {
  const rm = forms.boru.photos.splice(idx, 1)[0];
  if (rm) { if (rm.thumbUrl) URL.revokeObjectURL(rm.thumbUrl); await dbDelete('photos', rm.id); }
  saveFormsDraft(); renderBoruPhotos();
}
async function clearBoruPhotos() {
  if (!forms.boru.photos.length || !confirm('Tüm test fotoğrafları silinsin mi?')) return;
  for (const p of forms.boru.photos) { if (p.thumbUrl) URL.revokeObjectURL(p.thumbUrl); await dbDelete('photos', p.id); }
  forms.boru.photos = []; saveFormsDraft(); renderBoruPhotos();
}
async function resetBoru() {
  if (!confirm('Boru Devre formu sıfırlansın mı?')) return;
  await clearBoruPhotos();
  document.getElementById('boruReportNo').value = '';
  document.getElementById('boruLocation').value = '';
  document.getElementById('boruSubject').value = '';
  document.getElementById('boruWorkP').value = '';
  document.getElementById('boruTestP').value = '';
  document.getElementById('boruDocs').value = '';
  saveFormsDraft();
}

function getBoruMeta() {
  return {
    project: document.getElementById('boruProject').value.trim() || 'M/Y DAYS',
    reportNo: document.getElementById('boruReportNo').value.trim(),
    dateTR: fmtDateTR(document.getElementById('boruDate').value),
    deck: document.getElementById('boruDeck').value,
    location: document.getElementById('boruLocation').value.trim(),
    subject: document.getElementById('boruSubject').value.trim(),
    workingPressure: document.getElementById('boruWorkP').value.trim(),
    testPressure: document.getElementById('boruTestP').value.trim(),
    testMedium: document.getElementById('boruMedium').value.trim(),
    result: document.getElementById('boruResult').value,
    notes: document.getElementById('boruNotes').value.trim(),
    relatedDocs: document.getElementById('boruDocs').value.trim(),
  };
}

async function exportBoruOnly() {
  setBusy(true, 'Boru Devre Excel hazırlanıyor...');
  try {
    const meta = getBoruMeta();
    const bytes = await XlsxEngine.buildBoruXlsx({ meta, photos: forms.boru.photos });
    const fname = `${(meta.location || meta.reportNo || 'Boru_Devre').replace(/[\\/:*?"<>|]/g, '').trim()}_${meta.dateTR || 'Rapor'}.xlsx`;
    document.getElementById('busyText').textContent = 'PDF hazırlanıyor...';
    const pdfBytes = await PdfEngine.buildBoruPdf({ meta, photos: forms.boru.photos });
    downloadBothFiles(bytes, fname, pdfBytes, fname.replace(/\.xlsx$/i, '.pdf'));
    showToast('Excel indirildi: ' + fname);
  } finally { setBusy(false); }
}

async function exportBoruPdfOnly() {
  setBusy(true, 'Boru Devre PDF hazırlanıyor...');
  try {
    const meta = getBoruMeta();
    const pdfBytes = await PdfEngine.buildBoruPdf({ meta, photos: forms.boru.photos });
    const fname = `${(meta.location || meta.reportNo || 'Boru_Devre').replace(/[\\/:*?"<>|]/g, '').trim()}_${meta.dateTR || 'Rapor'}.pdf`;
    downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), fname);
    showToast('PDF indirildi: ' + fname);
  } catch (err) { alert('PDF hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function exportBoruBoth() {
  setBusy(true, 'Boru Devre Excel + PDF hazırlanıyor...');
  try {
    const meta = getBoruMeta();
    const base = `${(meta.location || meta.reportNo || 'Boru_Devre').replace(/[\\/:*?"<>|]/g, '').trim()}_${meta.dateTR || 'Rapor'}`;
    const xlsxBytes = await XlsxEngine.buildBoruXlsx({ meta, photos: forms.boru.photos });
    document.getElementById('busyText').textContent = 'PDF oluşturuluyor...';
    const pdfBytes = await PdfEngine.buildBoruPdf({ meta, photos: forms.boru.photos });
    downloadBothFiles(xlsxBytes, base + '.xlsx', pdfBytes, base + '.pdf');
    showToast('Excel ve PDF indirildi: ' + base);
  } catch (err) { alert('Dışa aktarma hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function publishBoru(pushIfNc) {
  const meta = getBoruMeta();
  if (!meta.location && !meta.subject) return showToast('Lütfen Lokasyon veya Konu bilgisini girin.');
  setBusy(true, 'Boru Devre Raporu yayınlanıyor...');
  try {
    const bytes = await XlsxEngine.buildBoruXlsx({ meta, photos: forms.boru.photos });
    const fname = `${(meta.location || meta.reportNo || 'Boru_Devre').replace(/[\\/:*?"<>|]/g, '').trim()}_${meta.dateTR || 'Rapor'}.xlsx`;
    downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname);

    const isNc = meta.result.includes('Uygun Değil');
    if (!session.apiUrl) throw new Error('Sunucu bağlantısı yapılandırılmamış.');

    await apiCall('publishForm', {
      formTipi: 'Boru Devre', tarih: meta.dateTR, raporNo: meta.reportNo,
      lokasyon: meta.location || meta.deck, konu: meta.subject,
      fileName: fname, fileBase64: XlsxEngine.uint8ToBase64(bytes),
      ozet: `WP: ${meta.workingPressure} | TP: ${meta.testPressure} | ${meta.result}`,
    });

    if (pushIfNc && isNc) {
      const firstPhoto = forms.boru.photos[0];
      const photoB64 = firstPhoto ? XlsxEngine.uint8ToBase64(new Uint8Array(await firstPhoto.blob.arrayBuffer())) : '';
      await apiCall('addRemarks', {
        items: [{
          raporNo: meta.reportNo || 'BORU',
          remarkNo: (meta.reportNo || 'BORU') + '.01',
          departman: 'Boru',
          aciklama: `${meta.subject} — ${meta.notes}`,
          yazilmaTarihi: meta.dateTR,
          lokasyon: meta.location || meta.deck,
          durum: 'Open',
          notText: `WP: ${meta.workingPressure} / TP: ${meta.testPressure}`,
          kaynakForm: 'Boru Devre',
          photoBase64: photoB64,
        }],
      });
    }
    await syncDashboard(false);
    showToast('Boru Devre Raporu Drive\'a yayınlandı!');
  } catch (err) {
    alert('Yayınlama hatası: ' + err.message);
  } finally { setBusy(false); }
}

// =========================================================================
// 11. KK REMARK RAPORU MODULE (KK-41 FORMAT)
// =========================================================================
let _kkTargetIdx = -1;

function nextKKRemarkNo(idx) {
  const rep = (document.getElementById('kkReportNo').value.trim() || 'KK-01');
  return `${rep}.${String(idx + 1).padStart(2, '0')}`;
}
function onKKReportNoChange() {
  forms.kk.items.forEach((it, i) => { it.remarkNo = nextKKRemarkNo(i); savePhotoRec(it); });
  renderKKItems();
  saveFormsDraft();
}

function addKKItem(photoRes = null, fname = '') {
  const idx = forms.kk.items.length;
  const obj = {
    id: 'kk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    owner: 'kk',
    remarkNo: nextKKRemarkNo(idx),
    departman: 'Üretim',
    aciklama: '',
    name: fname,
    blob: photoRes ? photoRes.blob : null,
    origBlob: null,
    thumbUrl: photoRes ? URL.createObjectURL(photoRes.blob) : '',
    width: photoRes ? photoRes.width : 0,
    height: photoRes ? photoRes.height : 0,
    annotations: [],
  };
  forms.kk.items.push(obj);
  savePhotoRec(obj);
  saveFormsDraft();
  renderKKItems();
}

async function handleKKQuickPhoto(fileList) {
  const files = Array.from(fileList).filter(f => f.type.startsWith('image/'));
  if (!files.length) return;
  setBusy(true, 'Fotoğraf ekleniyor...');
  try {
    for (const f of files) {
      const res = await compressImageFile(f, 1200);
      addKKItem(res, f.name);
    }
  } finally { setBusy(false); document.getElementById('kkCamInput').value = ''; }
}

function pickKKItemPhoto(idx) {
  _kkTargetIdx = idx;
  document.getElementById('kkItemPhotoInput').click();
}

async function handleKKItemPhoto(fileList) {
  const f = fileList[0];
  if (!f || _kkTargetIdx < 0) return;
  setBusy(true, 'Fotoğraf ekleniyor...');
  try {
    const res = await compressImageFile(f, 1200);
    const it = forms.kk.items[_kkTargetIdx];
    if (it.thumbUrl) URL.revokeObjectURL(it.thumbUrl);
    it.blob = res.blob; it.origBlob = null; it.annotations = [];
    it.width = res.width; it.height = res.height; it.name = f.name;
    it.thumbUrl = URL.createObjectURL(res.blob);
    await savePhotoRec(it);
    renderKKItems();
  } finally { setBusy(false); document.getElementById('kkItemPhotoInput').value = ''; }
}

function renderKKItems() {
  const el = document.getElementById('kkItemList');
  if (!forms.kk.items.length) {
    el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Henüz alt remark eklenmedi. Yukarıdan "➕ Remark Maddesi Ekle" veya "📷 Fotoğraf Çekerek Ekle" butonuna basın.</div>';
    return;
  }
  const depts = ['Üretim', 'Boru', 'Elektrik', 'İzolasyon', 'Boya', 'Interior', 'HVAC', 'Dizayn'];
  el.innerHTML = forms.kk.items.map((it, idx) => `
    <div class="photo-card">
      <div class="photo-preview-wrap" onclick="${it.blob ? `openAnnotator('kk', ${idx})` : `pickKKItemPhoto(${idx})`}">
        ${it.thumbUrl ? `<img src="${it.thumbUrl}" loading="lazy">` : '<div style="color:var(--text-muted);font-size:12.5px;text-align:center;padding:16px;">📷 Fotoğraf Eklemek İçin Dokun</div>'}
        <span class="photo-index-badge">${esc(it.remarkNo)}</span>
        ${it.blob ? `<button type="button" class="photo-edit-fab" onclick="event.stopPropagation(); openAnnotator('kk', ${idx})">✏️ İşaretle</button>` : ''}
      </div>
      <div class="photo-editor">
        <div class="photo-editor-top">
          <select style="width:auto; padding:5px 8px; font-size:12px;" onchange="onKKItemField(${idx},'departman',this.value)">
            ${depts.map(d => `<option value="${d}" ${it.departman===d?'selected':''}>${d}</option>`).join('')}
          </select>
          <div class="photo-tools">
            <button type="button" class="btn btn-sm" onclick="pickKKItemPhoto(${idx})">📷 Foto</button>
            ${it.blob ? `<button type="button" class="btn btn-warn btn-sm" onclick="openAnnotator('kk', ${idx})">✏️</button>` : ''}
            <button type="button" class="btn btn-icon btn-sm btn-danger" onclick="removeKKItem(${idx})">✕</button>
          </div>
        </div>
        <textarea placeholder="Remark açıklaması (Örn: Braketin devam edip hollanda profiline saplanması gerekmektedir.)" oninput="onKKItemField(${idx},'aciklama',this.value)">${esc(it.aciklama)}</textarea>
        <div class="quick-chips">
          ${QUICK_CHIPS.slice(0, 8).map((q, qi) => `<button type="button" class="qchip" onclick="appendKKChip(${idx},${qi})">+ ${q.label}</button>`).join('')}
        </div>
      </div>
    </div>`).join('');
}

function onKKItemField(idx, field, val) { forms.kk.items[idx][field] = val; savePhotoRec(forms.kk.items[idx]); }
function appendKKChip(idx, qi) {
  const txt = QUICK_CHIPS[qi].text;
  const it = forms.kk.items[idx];
  const cur = it.aciklama.trim();
  it.aciklama = cur ? (cur.endsWith('.') ? cur + ' ' + txt : cur + '. ' + txt) : txt;
  savePhotoRec(it); renderKKItems();
}
async function removeKKItem(idx) {
  const rm = forms.kk.items.splice(idx, 1)[0];
  if (rm) { if (rm.thumbUrl) URL.revokeObjectURL(rm.thumbUrl); await dbDelete('photos', rm.id); }
  forms.kk.items.forEach((x, i) => { x.remarkNo = nextKKRemarkNo(i); savePhotoRec(x); });
  saveFormsDraft(); renderKKItems();
}
async function resetKK() {
  if (!confirm('KK Remark raporu sıfırlansın mı?')) return;
  for (const it of forms.kk.items) { if (it.thumbUrl) URL.revokeObjectURL(it.thumbUrl); await dbDelete('photos', it.id); }
  forms.kk.items = [];
  document.getElementById('kkReportNo').value = '';
  document.getElementById('kkLocation').value = '';
  document.getElementById('kkSubject').value = '';
  document.getElementById('kkGeneralNote').value = '';
  saveFormsDraft(); renderKKItems();
}

function getKKMeta() {
  return {
    project: document.getElementById('kkProject').value.trim() || 'M/Y DAYS',
    reportNo: document.getElementById('kkReportNo').value.trim() || 'KK-01',
    dateTR: fmtDateTR(document.getElementById('kkDate').value),
    location: document.getElementById('kkLocation').value.trim(),
    subject: document.getElementById('kkSubject').value.trim(),
    preparer: document.getElementById('kkPreparer').value.trim() || 'Muhammet Furkan Lafcı',
    generalNote: document.getElementById('kkGeneralNote').value.trim(),
  };
}

async function exportKKOnly() {
  setBusy(true, 'KK Remark Excel hazırlanıyor...');
  try {
    const meta = getKKMeta();
    const bytes = await XlsxEngine.buildKKRemarkXlsx({ meta, items: forms.kk.items });
    const fname = `Kalite_Kontrol_Raporu_${meta.reportNo.replace(/[\\/:*?"<>|]/g, '')}_${meta.dateTR || ''}.xlsx`;
    document.getElementById('busyText').textContent = 'PDF hazırlanıyor...';
    const pdfBytes = await PdfEngine.buildKKRemarkPdf({ meta, items: forms.kk.items });
    downloadBothFiles(bytes, fname, pdfBytes, fname.replace(/\.xlsx$/i, '.pdf'));
    showToast('Excel indirildi: ' + fname);
  } finally { setBusy(false); }
}

async function exportKKPdfOnly() {
  setBusy(true, 'KK Remark PDF hazırlanıyor...');
  try {
    const meta = getKKMeta();
    const pdfBytes = await PdfEngine.buildKKRemarkPdf({ meta, items: forms.kk.items });
    const fname = `Kalite_Kontrol_Raporu_${meta.reportNo.replace(/[\\/:*?"<>|]/g, '')}_${meta.dateTR || ''}.pdf`;
    downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), fname);
    showToast('PDF indirildi: ' + fname);
  } catch (err) { alert('PDF hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function exportKKBoth() {
  setBusy(true, 'KK Remark Excel + PDF hazırlanıyor...');
  try {
    const meta = getKKMeta();
    const base = `Kalite_Kontrol_Raporu_${meta.reportNo.replace(/[\\/:*?"<>|]/g, '')}_${meta.dateTR || ''}`;
    const xlsxBytes = await XlsxEngine.buildKKRemarkXlsx({ meta, items: forms.kk.items });
    document.getElementById('busyText').textContent = 'PDF oluşturuluyor...';
    const pdfBytes = await PdfEngine.buildKKRemarkPdf({ meta, items: forms.kk.items });
    downloadBothFiles(xlsxBytes, base + '.xlsx', pdfBytes, base + '.pdf');
    showToast('Excel ve PDF indirildi: ' + base);
  } catch (err) { alert('Dışa aktarma hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function publishKK(pushRemarks) {
  const meta = getKKMeta();
  if (!forms.kk.items.length) return showToast('En az 1 alt remark maddesi ekleyin.');
  setBusy(true, 'KK Raporu yayınlanıyor ve Takip Listesine aktarılıyor...');
  try {
    const bytes = await XlsxEngine.buildKKRemarkXlsx({ meta, items: forms.kk.items });
    const fname = `Kalite_Kontrol_Raporu_${meta.reportNo.replace(/[\\/:*?"<>|]/g, '')}_${meta.dateTR || ''}.xlsx`;
    downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname);

    const payloadItems = [];
    for (const it of forms.kk.items) {
      if (!it.aciklama.trim()) continue;
      const pB64 = it.blob ? XlsxEngine.uint8ToBase64(new Uint8Array(await it.blob.arrayBuffer())) : '';
      payloadItems.push({
        raporNo: meta.reportNo,
        remarkNo: it.remarkNo,
        departman: it.departman || 'Üretim',
        aciklama: it.aciklama.trim(),
        yazilmaTarihi: meta.dateTR,
        lokasyon: meta.location || meta.subject,
        durum: 'Open',
        notText: meta.subject,
        kaynakForm: 'KK Raporu',
        photoBase64: pB64,
      });
    }

    if (!session.apiUrl) throw new Error('Sunucu bağlantısı yapılandırılmamış.');

    await apiCall('publishForm', {
      formTipi: 'KK Raporu', tarih: meta.dateTR, raporNo: meta.reportNo,
      lokasyon: meta.location, konu: meta.subject, fileName: fname,
      fileBase64: XlsxEngine.uint8ToBase64(bytes), ozet: meta.generalNote, olusturan: meta.preparer,
    });
    if (pushRemarks && payloadItems.length) {
      for (let i = 0; i < payloadItems.length; i += 8) {
        await apiCall('addRemarks', { items: payloadItems.slice(i, i + 8) });
      }
    }
    await syncDashboard(false);
    showToast(`KK Raporu yayınlandı ve ${payloadItems.length} remark Takip Listesine eklendi!`);
  } catch (err) {
    alert('Hata: ' + err.message);
  } finally { setBusy(false); }
}

// =========================================================================
// 12. ARCHIVE, QC REMARKS TRACKING, DRAWINGS & WEEKLY CLASS EXCEL VIEWER
// =========================================================================
function isQcTrackingExcelName(name) {
  const n = normTR(name || '');
  return n.includes('takip') || n.includes('tracking') || n.includes('remark list') || n.includes('remark_list');
}

function getQcTrackingExcelFiles() {
  const seen = new Set();
  const out = [];
  const pushIfTracking = (item) => {
    if (!item || !item.id || seen.has(item.id)) return;
    if (!isQcTrackingExcelName(item.name)) return;
    seen.add(item.id);
    out.push(item);
  };
  for (const pf of (serverData.publishedForms || [])) {
    if (isQcTrackingExcelName(pf.dosyaAdi) || isQcTrackingExcelName(pf.lokasyon) || pf.formTipi === 'QC Takip') {
      if (pf.driveFileId && !seen.has(pf.driveFileId)) {
        seen.add(pf.driveFileId);
        out.push({ id: pf.driveFileId, name: pf.dosyaAdi || pf.lokasyon, size: 0, updatedAt: pf.tarih || '' });
      }
    }
  }
  for (const f of (serverData.driveForms.kk || [])) pushIfTracking(f);
  for (const f of (serverData.driveForms.kapatma || [])) pushIfTracking(f);
  for (const f of (serverData.driveForms.boru || [])) pushIfTracking(f);
  out.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  return out;
}

function getIndividualFormItems() {
  const seenIds = new Set();
  const list = [];
  for (const pf of (serverData.publishedForms || [])) {
    if (isQcTrackingExcelName(pf.dosyaAdi) || isQcTrackingExcelName(pf.lokasyon) || pf.formTipi === 'QC Takip') continue;
    seenIds.add(pf.driveFileId);
    list.push(pf);
  }
  const addManual = (arr, formTipi) => {
    for (const f of (arr || [])) {
      if (seenIds.has(f.id) || isQcTrackingExcelName(f.name)) continue;
      list.push({
        id: f.id, tarih: (f.updatedAt || '').slice(0, 10), formTipi,
        raporNo: '', lokasyon: f.name.replace(/\.xlsx$/i, ''), konu: 'Drive klasörüne yüklendi',
        dosyaAdi: f.name, driveFileId: f.id, ozet: fmtSize(f.size), olusturan: '',
      });
    }
  };
  addManual(serverData.driveForms.kapatma, 'Kapatma');
  addManual(serverData.driveForms.boru, 'Boru Devre');
  addManual(serverData.driveForms.kk, 'KK Raporu');
  return list;
}

function renderAllViews() {
  renderArchive();
  renderQcTrackingFiles();
  renderClosureFiles();
  renderRemarks();
  renderDrawings();
  renderClassFiles();
  renderKapPhotos();
  renderKapChecklist();
  renderBoruPhotos();
  renderKKItems();

  // Update tab counters accurately
  const indivForms = getIndividualFormItems();
  const qcExcelFiles = getQcTrackingExcelFiles();
  const closureCount = (serverData.closureFiles || []).length;
  const openRemCount = (serverData.remarks || []).filter(r => !String(r.durum || '').toLowerCase().includes('close')).length;

  document.getElementById('navCountForms').textContent = indivForms.length;
  document.getElementById('navCountRemarks').textContent = openRemCount + qcExcelFiles.length + closureCount;
  const _dr = dwgExplorer.current || serverData.drawingsRoot || { folders: [], files: [] };
  document.getElementById('navCountDrawings').textContent = (_dr.folders || []).length + (_dr.files || []).length;
  document.getElementById('navCountClass').textContent = (serverData.weeklyPlanFiles || []).length + (serverData.weeklySurveyFiles || []).length;
}

function renderArchive() {
  const q = normTR(document.getElementById('archSearch').value);
  const tFilter = document.getElementById('archType').value;
  const list = getIndividualFormItems();

  const filtered = list.filter(x => {
    if (tFilter && x.formTipi !== tFilter) return false;
    if (q && !normTR(`${x.raporNo} ${x.lokasyon} ${x.konu} ${x.dosyaAdi} ${x.ozet}`).includes(q)) return false;
    return true;
  });

  const el = document.getElementById('archiveList');
  if (!filtered.length) {
    el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Henüz yayınlanmış form bulunmuyor. Yönetici form yayınladığında veya Drive klasörüne yüklediğinde burada otomatik listelenir.</div>';
    return;
  }
  el.innerHTML = filtered.map(f => `
    <div class="item-card">
      <div class="item-card-top">
        <div class="item-card-title">${esc(f.lokasyon || f.dosyaAdi)}</div>
        <span class="tag tag-blue">${esc(f.formTipi)}</span>
      </div>
      <div class="item-card-meta">
        ${f.raporNo ? `<span>🔖 ${esc(f.raporNo)}</span>` : ''}
        ${f.tarih ? `<span>📅 ${esc(f.tarih)}</span>` : ''}
        <span>📄 ${esc(f.dosyaAdi)}</span>
      </div>
      ${f.ozet ? `<div class="item-card-desc">${esc(f.ozet.slice(0, 180))}${f.ozet.length > 180 ? '...' : ''}</div>` : ''}
      <div class="item-card-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="downloadDriveFile('${esc(f.driveFileId)}','${esc(f.dosyaAdi)}')">⬇ Excel İndir</button>
        <button type="button" class="btn btn-sm btn-danger admin-only" onclick="deleteRemoteFile('${esc(f.driveFileId)}')">🗑 Sil</button>
      </div>
    </div>`).join('');
}

// --- QC REMARKS ---
function renderQcTrackingFiles() {
  const files = getQcTrackingExcelFiles();
  const el = document.getElementById('qcTrackingFileList');
  if (!el) return;
  if (!files.length) {
    el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Henüz yüklü QC Remark Takip Excel dosyası yok. Yukarıdan <strong>⬆ Takip Excel Yükle</strong> ile ekleyebilir veya Drive\'daki <strong>04_KK_Remark_Raporlari</strong> klasörüne bırakabilirsiniz.</div>';
    return;
  }
  el.innerHTML = files.map(f => `
    <div class="item-card">
      <div class="item-card-top">
        <div class="item-card-title">📊 ${esc(f.name)}</div>
        <span class="tag tag-gold">QC Takip</span>
      </div>
      <div class="item-card-meta">
        ${f.updatedAt ? `<span>📅 ${esc(String(f.updatedAt).slice(0, 10))}</span>` : ''}
        ${f.size ? `<span>${fmtSize(f.size)}</span>` : ''}
      </div>
      <div class="item-card-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="openClassExcel('${esc(f.id)}','${esc(f.name)}','qcExcelViewerHost')">👁 Tabloyu &amp; Grafikleri İncele</button>
        <button type="button" class="btn btn-blue btn-sm admin-only" onclick="importQcExcelToLive('${esc(f.id)}','${esc(f.name)}')" title="Bu Excel'deki remarkları Canlı Takip Listesine aktar">📥 Canlı Listeye Aktar</button>
        <button type="button" class="btn btn-sm" onclick="downloadDriveFile('${esc(f.id)}','${esc(f.name)}')">⬇ İndir</button>
        <button type="button" class="btn btn-sm btn-danger admin-only" onclick="deleteRemoteFile('${esc(f.id)}')">🗑</button>
      </div>
    </div>`).join('');
}

async function uploadQcTrackingExcel(ev) {
  const f = ev.target.files[0];
  if (!f) return;
  setBusy(true, 'QC Remark Takip Excel Drive\'a yükleniyor...');
  try {
    const buf = new Uint8Array(await f.arrayBuffer());
    const finalName = isQcTrackingExcelName(f.name) ? f.name : ('QC_Remark_Takip_' + f.name);
    await apiCall('publishForm', {
      formTipi: 'KK Raporu',
      tarih: fmtDateTR(todayIso()),
      raporNo: 'TAKİP',
      lokasyon: finalName.replace(/\.xlsx$/i, ''),
      konu: 'QC Remark Takip Listesi',
      fileName: finalName,
      fileBase64: XlsxEngine.uint8ToBase64(buf),
      ozet: 'QC Remark Takip Excel',
    });
    await syncDashboard(false);
    showToast('Takip Excel dosyası yüklendi!');
  } catch (err) { alert('Yükleme hatası: ' + err.message); }
  finally { setBusy(false); ev.target.value = ''; }
}

async function importQcExcelToLive(fileId, fileName) {
  if (!confirm(`"${fileName}" içindeki remark kayıtları Canlı QC Remark Takip Listesine (Google Sheets) aktarılsın mı?\n(Aynı Remark No zaten varsa tekrar eklenmez.)`)) return;
  setBusy(true, 'Excel okunuyor ve kayıtlar hazırlanıyor...');
  try {
    const { blob } = await fetchDriveFileBlob(fileId, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const parsed = await XlsxEngine.parseXlsxBuffer(await blob.arrayBuffer());
    if (!parsed.sheets.length) throw new Error('Excel içinde sayfa bulunamadı.');
    const ps = analyzeExcelSheet(parsed.sheets[0]);
    const h = ps.headers;
    const findCol = (rx) => h.findIndex(x => rx.test(x));
    const cRapor = findCol(/rapor\s*no/i);
    const cRemNo = findCol(/remark\s*no/i);
    const cDept  = findCol(/departman/i);
    const cDesc  = findCol(/açıklama|aciklama|description|remark$/i);
    const cDate  = findCol(/yazılma|yazilma|issue\s*date|^date$/i);
    const cClose = findCol(/kapama|closure|complet/i);
    const cLoc   = findCol(/lokasyon|mahal|location/i);
    const cStat  = ps.stCol;
    const cNot   = findCol(/^not$|^notlar$|notes/i);

    if (cDesc < 0) throw new Error('Excel içinde "Açıklama" sütunu bulunamadı.');

    const existingRemNos = new Set((serverData.remarks || []).map(r => String(r.remarkNo || '').trim().toUpperCase()).filter(Boolean));
    const toImport = [];
    for (const r of ps.rows) {
      const desc = String(r[cDesc] || '').trim();
      if (!desc) continue;
      const remNo = cRemNo >= 0 ? String(r[cRemNo] || '').trim() : '';
      if (remNo && existingRemNos.has(remNo.toUpperCase())) continue;
      if (remNo) existingRemNos.add(remNo.toUpperCase());
      const stRaw = cStat >= 0 ? String(r[cStat] || '').trim() : 'Open';
      const isCl = /close|kapal/i.test(stRaw);
      toImport.push({
        raporNo: cRapor >= 0 ? String(r[cRapor] || '').trim() : '',
        remarkNo: remNo,
        departman: cDept >= 0 ? (String(r[cDept] || '').trim() || 'Üretim') : 'Üretim',
        aciklama: desc,
        yazilmaTarihi: cDate >= 0 ? String(r[cDate] || '').trim() : '',
        kapamaTarihi: cClose >= 0 ? String(r[cClose] || '').trim() : '',
        lokasyon: cLoc >= 0 ? String(r[cLoc] || '').trim() : '',
        durum: isCl ? 'Close' : 'Open',
        notText: cNot >= 0 ? String(r[cNot] || '').trim() : '',
        kaynakForm: fileName,
      });
    }

    if (!toImport.length) {
      showToast('Aktarılacak yeni remark bulunamadı (tümü zaten canlı listede mevcut).');
      return;
    }

    if (!session.apiUrl) throw new Error('Sunucu bağlantısı yapılandırılmamış.');

    for (let i = 0; i < toImport.length; i += 20) {
      document.getElementById('busyText').textContent = `Canlı listeye aktarılıyor (${Math.min(i + 20, toImport.length)} / ${toImport.length})...`;
      await apiCall('addRemarks', { items: toImport.slice(i, i + 20) });
    }
    await syncDashboard(false);
    showToast(`${toImport.length} remark Canlı QC Takip Listesine aktarıldı!`);
  } catch (err) {
    alert('Aktarım hatası: ' + err.message);
  } finally { setBusy(false); }
}

function renderClosureFiles() {
  const files = serverData.closureFiles || [];
  const el = document.getElementById('closureFileList');
  if (!el) return;
  if (!files.length) {
    el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Henüz yüklü Kapanan Alanlar Listesi yok. Yukarıdan <strong>⬆ Kapanan Alanlar Excel Yükle</strong> ile ekleyebilir veya Drive\'daki <strong>07_Kapanan_Alanlar_Listesi</strong> klasörüne bırakabilirsiniz.</div>';
    return;
  }
  el.innerHTML = files.map(f => `
    <div class="item-card">
      <div class="item-card-top">
        <div class="item-card-title">🏗️ ${esc(f.name)}</div>
        <span class="tag tag-blue">Kapanan Alanlar</span>
      </div>
      <div class="item-card-meta">
        <span>📅 ${esc((f.updatedAt || '').slice(0, 10))}</span>
        <span>${fmtSize(f.size)}</span>
      </div>
      <div class="item-card-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="openClassExcel('${esc(f.id)}','${esc(f.name)}','closureExcelViewerHost')">👁 Tabloyu &amp; Grafikleri İncele</button>
        <button type="button" class="btn btn-sm" onclick="downloadDriveFile('${esc(f.id)}','${esc(f.name)}')">⬇ İndir</button>
        <button type="button" class="btn btn-sm btn-danger admin-only" onclick="deleteRemoteFile('${esc(f.id)}')">🗑</button>
      </div>
    </div>`).join('');
}

async function uploadClosureExcel(ev) {
  const f = ev.target.files[0];
  if (!f) return;
  setBusy(true, 'Kapanan Alanlar Excel Drive\'a yükleniyor...');
  try {
    const buf = new Uint8Array(await f.arrayBuffer());
    await apiCall('uploadFile', {
      target: 'closureList',
      fileName: f.name,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      fileBase64: XlsxEngine.uint8ToBase64(buf),
    });
    await syncDashboard(false);
    showToast('Kapanan Alanlar Listesi yüklendi!');
  } catch (err) { alert('Yükleme hatası: ' + err.message); }
  finally { setBusy(false); ev.target.value = ''; }
}


function toggleQuickRemarkBox() {
  const b = document.getElementById('quickRemarkBox');
  b.style.display = b.style.display === 'none' ? 'block' : 'none';
}

async function submitQuickRemark() {
  const desc = document.getElementById('qrDesc').value.trim();
  if (!desc) return showToast('Lütfen açıklama yazın.');
  setBusy(true, 'Remark kaydediliyor...');
  try {
    let photoBase64 = '';
    const pf = document.getElementById('qrPhoto').files[0];
    if (pf) {
      const comp = await compressImageFile(pf, 1000);
      photoBase64 = XlsxEngine.uint8ToBase64(new Uint8Array(await comp.blob.arrayBuffer()));
    }
    const item = {
      raporNo: document.getElementById('qrRaporNo').value.trim() || 'KK',
      remarkNo: document.getElementById('qrRemarkNo').value.trim() || ('KK-' + (serverData.remarks.length + 1)),
      departman: document.getElementById('qrDept').value,
      lokasyon: document.getElementById('qrLoc').value.trim() || 'Tekne Geneli',
      aciklama: desc,
      notText: document.getElementById('qrNot').value.trim(),
      yazilmaTarihi: fmtDateTR(todayIso()),
      durum: 'Open',
      kaynakForm: 'Hızlı Remark',
      photoBase64,
    };
    await apiCall('addRemarks', { items: [item] });
      await syncDashboard(false);
    document.getElementById('qrDesc').value = '';
    document.getElementById('qrNot').value = '';
    document.getElementById('qrPhoto').value = '';
    toggleQuickRemarkBox();
    showToast('Remark eklendi.');
  } catch (err) { alert('Hata: ' + err.message); }
  finally { setBusy(false); }
}

let remUi = {
  viewMode: 'table', // 'table' | 'card'
  sortCol: 'siraNo',
  sortDir: -1,
};

function setRemViewMode(mode) {
  remUi.viewMode = mode;
  document.getElementById('remViewTableBtn').classList.toggle('active', mode === 'table');
  document.getElementById('remViewCardBtn').classList.toggle('active', mode === 'card');
  renderRemarks();
}

function setRemStatusFilter(st) {
  const sel = document.getElementById('remFilterStatus');
  if (sel) sel.value = st;
  document.querySelectorAll('#remStatusPills .filter-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.st === st);
  });
  renderRemarks();
}

function clickRemChartStatus(key) {
  const cur = document.getElementById('remFilterStatus').value;
  setRemStatusFilter(cur === key ? '' : key);
}

function clickRemChartDept(dept) {
  const sel = document.getElementById('remFilterDept');
  sel.value = (sel.value === dept) ? '' : dept;
  renderRemarks();
}

function sortRemBy(col) {
  if (remUi.sortCol === col) remUi.sortDir *= -1;
  else { remUi.sortCol = col; remUi.sortDir = 1; }
  renderRemarks();
}

function openRemarkDetail(id) {
  const r = (serverData.remarks || []).find(x => x.id === id);
  if (!r) return;
  const pairs = [
    ['Sıra No', r.siraNo],
    ['Rapor No', r.raporNo],
    ['Remark No', r.remarkNo],
    ['Durum', r.durum],
    ['İlgili Departman', r.departman],
    ['Lokasyon', r.lokasyon],
    ['Remark Yazılma Tarihi', r.yazilmaTarihi],
    ['Remark Kapama Tarihi', r.kapamaTarihi],
    ['Açıklama', r.aciklama],
    ['Not', r.notText],
    ['Kaynak Form', r.kaynakForm],
  ].filter(p => String(p[1] ?? '').trim() !== '');
  openDetailModal(`Remark Detayı · ${r.remarkNo || r.raporNo || ('#' + r.siraNo)}`, pairs);
}

function getFilteredRemarks() {
  const q = normTR(document.getElementById('remSearch').value);
  const st = document.getElementById('remFilterStatus').value;
  const dp = document.getElementById('remFilterDept').value;
  const lc = document.getElementById('remFilterLoc').value;
  const filtered = (serverData.remarks || []).filter(r => {
    const isClose = String(r.durum || '').toLowerCase().includes('close');
    if (st === 'Open' && isClose) return false;
    if (st === 'Close' && !isClose) return false;
    if (dp && r.departman !== dp) return false;
    if (lc && r.lokasyon !== lc) return false;
    if (q && !normTR(`${r.raporNo} ${r.remarkNo} ${r.departman} ${r.lokasyon} ${r.aciklama} ${r.notText}`).includes(q)) return false;
    return true;
  });
  filtered.sort((a, b) => {
    const av = a[remUi.sortCol] ?? '';
    const bv = b[remUi.sortCol] ?? '';
    if (remUi.sortCol === 'siraNo') return (Number(av) - Number(bv)) * remUi.sortDir;
    return String(av).localeCompare(String(bv), 'tr', { numeric: true }) * remUi.sortDir;
  });
  return filtered;
}

function renderRemarks() {
  const all = serverData.remarks || [];
  const openCnt = all.filter(r => !String(r.durum || '').toLowerCase().includes('close')).length;
  const closeCnt = all.length - openCnt;
  const rate = all.length ? Math.round((closeCnt / all.length) * 100) : 0;

  document.getElementById('remKpiTotal').textContent = all.length;
  document.getElementById('remKpiOpen').textContent = openCnt;
  document.getElementById('remKpiClose').textContent = closeCnt;
  document.getElementById('remKpiRate').textContent = rate + '%';

  // Render Live Charts on QC Remark Tracking page
  const chartsEl = document.getElementById('remChartsGrid');
  if (chartsEl && window.QcCharts) {
    if (!all.length) {
      chartsEl.innerHTML = '';
    } else {
      const curSt = document.getElementById('remFilterStatus').value;
      const curDp = document.getElementById('remFilterDept').value;
      const donutHtml = QcCharts.renderDonut(
        'QC Remark Durum Dağılımı',
        'Filtrelemek için dilime veya etikete tıklayın',
        [
          { key: 'Open', label: 'Open (Açık)', value: openCnt, color: '#ef4444' },
          { key: 'Close', label: 'Close (Kapalı)', value: closeCnt, color: '#10b981' },
        ],
        { centerTop: rate + '%', centerSub: 'KAPALI', onSliceClickFn: 'clickRemChartStatus', activeKey: curSt }
      );
      const deptMap = {};
      for (const r of all) {
        const d = (r.departman || 'Üretim').trim();
        if (!deptMap[d]) deptMap[d] = { open: 0, close: 0 };
        if (String(r.durum || '').toLowerCase().includes('close')) deptMap[d].close++;
        else deptMap[d].open++;
      }
      const barRows = Object.entries(deptMap)
        .map(([k, v]) => ({
          key: k, label: k, total: v.open + v.close,
          segments: [
            { label: 'Open', short: 'Açık', value: v.open, color: '#ef4444' },
            { label: 'Close', short: 'Kapalı', value: v.close, color: '#10b981' },
          ],
        }))
        .sort((a, b) => b.total - a.total);
      const barHtml = QcCharts.renderStackedBars(
        'Departman Bazlı Dağılım',
        'Filtrelemek için departman çubuğuna tıklayın',
        barRows,
        {
          onBarClickFn: 'clickRemChartDept', activeKey: curDp,
          legend: [{ label: 'Open', color: '#ef4444' }, { label: 'Close', color: '#10b981' }],
        }
      );
      chartsEl.innerHTML = donutHtml + barHtml;
    }
  }

  // Sync status pills count
  const pills = document.querySelectorAll('#remStatusPills .filter-pill');
  if (pills.length >= 3) {
    pills[0].textContent = `Tümü (${all.length})`;
    pills[1].textContent = `🔴 Open (${openCnt})`;
    pills[2].textContent = `🟢 Close (${closeCnt})`;
  }

  // Dynamic dept & loc dropdowns
  const deptSel = document.getElementById('remFilterDept');
  const locSel = document.getElementById('remFilterLoc');
  const curD = deptSel.value, curL = locSel.value;
  const depts = [...new Set(all.map(r => r.departman).filter(Boolean))].sort();
  const locs = [...new Set(all.map(r => r.lokasyon).filter(Boolean))].sort();
  deptSel.innerHTML = '<option value="">Tüm Departmanlar</option>' + depts.map(d => `<option value="${esc(d)}" ${d===curD?'selected':''}>${esc(d)}</option>`).join('');
  locSel.innerHTML = '<option value="">Tüm Lokasyonlar</option>' + locs.map(l => `<option value="${esc(l)}" ${l===curL?'selected':''}>${esc(l)}</option>`).join('');

  const list = getFilteredRemarks();
  const container = document.getElementById('remarkListContainer');
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">Filtreye uyan QC remark kaydı bulunamadı.</div>';
    return;
  }

  if (remUi.viewMode === 'table') {
    const sIco = (c) => remUi.sortCol === c ? `<span class="sort-ico">${remUi.sortDir > 0 ? '▲' : '▼'}</span>` : '';
    container.innerHTML = `
      <div class="excel-grid-wrap">
        <table class="excel-grid">
          <thead>
            <tr>
              <th onclick="sortRemBy('siraNo')" style="width:52px;">No${sIco('siraNo')}</th>
              <th onclick="sortRemBy('raporNo')">Rapor No${sIco('raporNo')}</th>
              <th onclick="sortRemBy('remarkNo')">Remark No${sIco('remarkNo')}</th>
              <th onclick="sortRemBy('departman')">Departman${sIco('departman')}</th>
              <th onclick="sortRemBy('lokasyon')">Lokasyon${sIco('lokasyon')}</th>
              <th onclick="sortRemBy('aciklama')" style="min-width:260px;">Açıklama${sIco('aciklama')}</th>
              <th onclick="sortRemBy('yazilmaTarihi')">Yazılma${sIco('yazilmaTarihi')}</th>
              <th onclick="sortRemBy('kapamaTarihi')">Kapama${sIco('kapamaTarihi')}</th>
              <th onclick="sortRemBy('durum')">Durum${sIco('durum')}</th>
              <th>İşlem</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(r => {
              const isClose = String(r.durum || '').toLowerCase().includes('close');
              return `<tr class="${isClose ? 'tr-close' : 'tr-open'}" onclick="openRemarkDetail('${esc(r.id)}')">
                <td class="cell-num">${r.siraNo || ''}</td>
                <td class="cell-nowrap"><strong>${esc(r.raporNo || '-')}</strong></td>
                <td class="cell-nowrap" style="color:var(--accent-bright);font-weight:700;">${esc(r.remarkNo || '-')}</td>
                <td class="cell-nowrap"><span class="tag tag-gray">${esc(r.departman || 'Üretim')}</span></td>
                <td class="cell-nowrap">${esc(r.lokasyon || '-')}</td>
                <td><div class="cell-clamp">${esc(r.aciklama)}</div>${r.notText ? `<div style="font-size:11px;color:var(--accent-bright);margin-top:2px;">Not: ${esc(r.notText)}</div>` : ''}</td>
                <td class="cell-nowrap">${esc(r.yazilmaTarihi || '-')}</td>
                <td class="cell-nowrap">${esc(r.kapamaTarihi || '-')}</td>
                <td class="cell-nowrap"><span class="tag ${isClose ? 'tag-close' : 'tag-open'}">${isClose ? 'CLOSE' : 'OPEN'}</span></td>
                <td class="cell-nowrap" onclick="event.stopPropagation()">
                  <div style="display:flex;gap:4px;">
                    ${r.fotoFileId ? `<button type="button" class="btn btn-blue btn-sm btn-icon" title="Fotoğraf" onclick="previewDriveImage('${esc(r.fotoFileId)}','${esc(r.remarkNo || 'Foto')}')">🖼️</button>` : ''}
                    <button type="button" class="btn ${isClose ? 'btn-warn' : 'btn-ok'} btn-sm btn-icon admin-only" title="${isClose ? 'Yeniden Aç' : 'Kapat'}" onclick="toggleRemarkStatus('${esc(r.id)}','${isClose ? 'Open' : 'Close'}')">${isClose ? '↩' : '✓'}</button>
                    <button type="button" class="btn btn-sm btn-icon admin-only" title="Not" onclick="editRemarkNote('${esc(r.id)}')">✏</button>
                    <button type="button" class="btn btn-sm btn-icon btn-danger admin-only" title="Sil" onclick="deleteRemarkItem('${esc(r.id)}')">🗑</button>
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  } else {
    container.innerHTML = `<div class="card-grid">` + list.map(r => {
      const isClose = String(r.durum || '').toLowerCase().includes('close');
      return `
      <div class="item-card ${isClose ? 'status-close' : 'status-open'}">
        <div class="item-card-top">
          <div class="item-card-title">#${r.siraNo || ''} · ${esc(r.remarkNo || r.raporNo)} <span style="color:var(--text-muted);font-weight:500;">(${esc(r.lokasyon || '-')})</span></div>
          <span class="tag ${isClose ? 'tag-close' : 'tag-open'}">${isClose ? 'CLOSE' : 'OPEN'}</span>
        </div>
        <div class="item-card-meta">
          <span class="tag tag-gray">${esc(r.departman || 'Üretim')}</span>
          ${r.raporNo ? `<span>📄 ${esc(r.raporNo)}</span>` : ''}
          ${r.yazilmaTarihi ? `<span>📅 ${esc(r.yazilmaTarihi)}</span>` : ''}
          ${r.kapamaTarihi ? `<span>✅ ${esc(r.kapamaTarihi)}</span>` : ''}
        </div>
        <div class="item-card-desc">${esc(r.aciklama)}</div>
        ${r.notText ? `<div style="font-size:11.5px;color:var(--accent-bright);">Not: ${esc(r.notText)}</div>` : ''}
        <div class="item-card-actions">
          ${r.fotoFileId ? `<button type="button" class="btn btn-blue btn-sm" onclick="previewDriveImage('${esc(r.fotoFileId)}','${esc(r.remarkNo || 'Foto')}')">🖼️ Fotoğrafı Gör</button>` : ''}
          <button type="button" class="btn ${isClose ? 'btn-warn' : 'btn-ok'} btn-sm admin-only" onclick="toggleRemarkStatus('${esc(r.id)}','${isClose ? 'Open' : 'Close'}')">${isClose ? '↩ Yeniden Aç' : '✓ Kapat (Close)'}</button>
          <button type="button" class="btn btn-sm admin-only" onclick="editRemarkNote('${esc(r.id)}')">✏ Not</button>
          <button type="button" class="btn btn-sm btn-danger admin-only" onclick="deleteRemarkItem('${esc(r.id)}')">🗑</button>
        </div>
      </div>`;
    }).join('') + `</div>`;
  }
}

async function toggleRemarkStatus(id, nextStatus) {
  const kapamaTarihi = nextStatus === 'Close' ? fmtDateTR(todayIso()) : '';
  setBusy(true, 'Durum güncelleniyor...');
  try {
    await apiCall('updateRemark', { id, durum: nextStatus, kapamaTarihi });
      await syncDashboard(false);
    showToast(`Remark durumu "${nextStatus}" olarak güncellendi.`);
  } catch (err) { alert(err.message); }
  finally { setBusy(false); }
}

async function editRemarkNote(id) {
  const r = serverData.remarks.find(x => x.id === id);
  const val = prompt('Remark notunu girin:', (r && r.notText) || '');
  if (val === null) return;
  setBusy(true, 'Not güncelleniyor...');
  try {
    await apiCall('updateRemark', { id, notText: val });
      await syncDashboard(false);
    showToast('Not güncellendi.');
  } catch (err) { alert(err.message); }
  finally { setBusy(false); }
}

async function deleteRemarkItem(id) {
  if (!confirm('Bu remark kaydı silinsin mi?')) return;
  setBusy(true, 'Siliniyor...');
  try {
    await apiCall('deleteRemark', { id });
      await syncDashboard(false);
    showToast('Remark silindi.');
  } catch (err) { alert(err.message); }
  finally { setBusy(false); }
}

async function exportRemarkListExcel() {
  const list = getFilteredRemarks();
  if (!list.length) return showToast('Dışa aktarılacak remark yok.');
  setBusy(true, 'QC Remark Takip Listesi (.xlsx) oluşturuluyor...');
  try {
    const bytes = await XlsxEngine.buildRemarkListXlsx({ remarks: list, dateTR: fmtDateTR(todayIso()), photoMap: {} });
    const fname = `MY_DAYS_QC_Remark_Takip_Listesi_${fmtDateTR(todayIso())}.xlsx`;
    downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname);
    showToast('Takip Listesi Excel indirildi.');
  } finally { setBusy(false); }
}

async function exportRemarkListPdf() {
  const list = getFilteredRemarks();
  if (!list.length) return showToast('Dışa aktarılacak remark yok.');
  setBusy(true, 'QC Remark Takip Listesi (.pdf) oluşturuluyor...');
  try {
    const pdfBytes = await PdfEngine.buildRemarkListPdf({ remarks: list, dateTR: fmtDateTR(todayIso()) });
    const fname = `MY_DAYS_QC_Remark_Takip_Listesi_${fmtDateTR(todayIso())}.pdf`;
    downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), fname);
    showToast('Takip Listesi PDF indirildi.');
  } catch (err) { alert('PDF hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function exportRemarkListBoth() {
  const list = getFilteredRemarks();
  if (!list.length) return showToast('Dışa aktarılacak remark yok.');
  setBusy(true, 'Takip Listesi Excel + PDF oluşturuluyor...');
  try {
    const dt = fmtDateTR(todayIso());
    const base = `MY_DAYS_QC_Remark_Takip_Listesi_${dt}`;
    const xlsxBytes = await XlsxEngine.buildRemarkListXlsx({ remarks: list, dateTR: dt, photoMap: {} });
    const pdfBytes = await PdfEngine.buildRemarkListPdf({ remarks: list, dateTR: dt });
    downloadBothFiles(xlsxBytes, base + '.xlsx', pdfBytes, base + '.pdf');
    showToast('Takip Listesi Excel ve PDF indirildi.');
  } catch (err) { alert('Dışa aktarma hatası: ' + err.message); }
  finally { setBusy(false); }
}

// --- APPROVED CLASS DRAWINGS (MULTI-LEVEL FOLDER EXPLORER + DEEP SEARCH) ---
function toggleDrawingUpload() {
  const b = document.getElementById('drawingUploadBox');
  const nextOpen = b.style.display === 'none';
  b.style.display = nextOpen ? 'block' : 'none';
  if (nextOpen) {
    const pathTxt = (dwgExplorer.current.breadcrumbs || []).map(x => x.name).join(' / ') || 'Onaylı Çizimler';
    document.getElementById('dwgUploadTargetPath').textContent = pathTxt;
  }
}

async function uploadDrawings() {
  const files = Array.from(document.getElementById('dwgUploadInput').files || []);
  const newSub = (document.getElementById('dwgUploadNewSub').value || '').trim();
  if (!files.length) return showToast('Lütfen en az bir dosya seçin.');
  setBusy(true, `${files.length} dosya Drive'a yükleniyor...`);
  try {
    for (let i = 0; i < files.length; i++) {
      document.getElementById('busyText').textContent = `Yükleniyor (${i + 1}/${files.length}): ${files[i].name}`;
      const buf = new Uint8Array(await files[i].arrayBuffer());
      await apiCall('uploadFile', {
        target: 'drawing',
        folderId: dwgExplorer.current.folderId || '',
        newSubfolder: newSub,
        fileName: files[i].name,
        mimeType: files[i].type || 'application/pdf',
        fileBase64: XlsxEngine.uint8ToBase64(buf),
      });
    }
    document.getElementById('dwgUploadInput').value = '';
    document.getElementById('dwgUploadNewSub').value = '';
    toggleDrawingUpload();
    delete dwgExplorer.cache[dwgExplorer.current.folderId];
    await openDrawingFolder(dwgExplorer.current.folderId || '', true);
    showToast('Dosyalar yüklendi!');
  } catch (err) { alert('Yükleme hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function openDrawingFolder(folderId, forceRefresh = false) {
  dwgExplorer.searchMode = false;
  document.getElementById('dwgClearSearchBtn').style.display = 'none';
  document.getElementById('dwgSearch').value = '';

  const key = folderId || (dwgExplorer.current.rootId || '');
  if (!forceRefresh && key && dwgExplorer.cache[key]) {
    dwgExplorer.current = dwgExplorer.cache[key];
    renderDrawings();
    return;
  }
  if (!session.apiUrl) {
    renderDrawings();
    return;
  }
  setBusy(true, 'Klasör içeriği yükleniyor...');
  try {
    const res = await apiCall('browseDrawings', { folderId: folderId || '' });
    dwgExplorer.current = res;
    if (res.folderId) dwgExplorer.cache[res.folderId] = res;
    if (!folderId || folderId === res.rootId) serverData.drawingsRoot = res;
    renderDrawings();
    document.getElementById('navCountDrawings').textContent = (res.folders || []).length + (res.files || []).length;
  } catch (err) {
    alert('Klasör açılamadı: ' + err.message);
  } finally {
    setBusy(false);
  }
}

function goDrawingParent() {
  if (dwgExplorer.searchMode) {
    clearDeepDrawingSearch();
    return;
  }
  const crumbs = dwgExplorer.current.breadcrumbs || [];
  if (crumbs.length >= 2) {
    openDrawingFolder(crumbs[crumbs.length - 2].id);
  }
}

async function runDeepDrawingSearch() {
  const q = (document.getElementById('dwgSearch').value || '').trim();
  if (q.length < 2) return showToast('Derin arama için en az 2 karakter yazın.');
  if (!session.apiUrl) return showToast('Derin arama için sunucu bağlantısı gerekir.');
  setBusy(true, `"${q}" tüm alt klasörlerde aranıyor...`);
  try {
    const res = await apiCall('searchDrawings', { query: q });
    dwgExplorer.searchMode = true;
    dwgExplorer.searchQuery = q;
    dwgExplorer.searchResults = { folders: res.folders || [], files: res.files || [] };
    document.getElementById('dwgClearSearchBtn').style.display = 'inline-flex';
    renderDrawings();
    const total = dwgExplorer.searchResults.folders.length + dwgExplorer.searchResults.files.length;
    showToast(`${total} eşleşme bulundu.`);
  } catch (err) {
    alert('Arama hatası: ' + err.message);
  } finally {
    setBusy(false);
  }
}

function clearDeepDrawingSearch() {
  dwgExplorer.searchMode = false;
  dwgExplorer.searchQuery = '';
  document.getElementById('dwgSearch').value = '';
  document.getElementById('dwgClearSearchBtn').style.display = 'none';
  renderDrawings();
}

function fileIconForName(name, mime) {
  const n = (name || '').toLowerCase();
  if (n.endsWith('.pdf') || (mime || '').includes('pdf')) return '📄';
  if (n.endsWith('.xlsx') || n.endsWith('.xls')) return '📊';
  if (n.endsWith('.dwg') || n.endsWith('.dxf')) return '📐';
  if (/\.(png|jpe?g|webp)$/.test(n) || (mime || '').startsWith('image/')) return '🖼️';
  return '📎';
}

function renderDrawings() {
  const bcEl = document.getElementById('dwgBreadcrumb');
  const fWrap = document.getElementById('drawingFoldersWrap');
  const flWrap = document.getElementById('drawingFilesWrap');
  const backBtn = document.getElementById('dwgBackBtn');

  let folders = [];
  let files = [];

  if (dwgExplorer.searchMode) {
    backBtn.style.display = 'inline-flex';
    bcEl.innerHTML = `<button type="button" class="crumb-btn" onclick="clearDeepDrawingSearch()">📐 Onaylı Çizimler</button>
      <span class="crumb-sep">›</span>
      <span class="crumb-btn active">🔍 Derin Arama: "${esc(dwgExplorer.searchQuery)}" (${dwgExplorer.searchResults.folders.length} klasör, ${dwgExplorer.searchResults.files.length} dosya)</span>`;
    folders = dwgExplorer.searchResults.folders || [];
    files = dwgExplorer.searchResults.files || [];
  } else {
    const cur = dwgExplorer.current || serverData.drawingsRoot || { breadcrumbs: [{ id: '', name: 'Onaylı Çizimler' }], folders: [], files: [] };
    const crumbs = (cur.breadcrumbs && cur.breadcrumbs.length) ? cur.breadcrumbs : [{ id: cur.rootId || '', name: 'Onaylı Çizimler' }];
    backBtn.style.display = crumbs.length > 1 ? 'inline-flex' : 'none';
    bcEl.innerHTML = crumbs.map((c, i) => {
      const isLast = i === crumbs.length - 1;
      return `${i > 0 ? '<span class="crumb-sep">›</span>' : ''}<button type="button" class="crumb-btn ${isLast ? 'active' : ''}" onclick="openDrawingFolder('${esc(c.id)}')">${i === 0 ? '📐 ' : '📁 '}${esc(c.name)}</button>`;
    }).join('');

    const q = normTR(document.getElementById('dwgSearch').value);
    folders = (cur.folders || []).filter(d => !q || normTR(d.name).includes(q));
    files = (cur.files || []).filter(f => !q || normTR(f.name).includes(q));
  }

  // Render Subfolders
  if (folders.length) {
    fWrap.innerHTML = `
      <div class="dwg-section-hdr">📁 Klasörler (${folders.length})</div>
      <div class="card-grid-3">
        ${folders.map(d => `
          <div class="folder-card" onclick="openDrawingFolder('${esc(d.id)}')">
            <div class="folder-card-left">
              <span class="folder-ico">📁</span>
              <div style="min-width:0;">
                <div class="folder-name">${esc(d.name)}</div>
                <div class="folder-sub">${d.path ? esc(d.path) : (d.updatedAt ? 'Güncelleme: ' + esc(d.updatedAt.slice(0, 10)) : 'Açmak için dokun')}</div>
              </div>
            </div>
            <span class="folder-chev">›</span>
          </div>`).join('')}
      </div>`;
  } else {
    fWrap.innerHTML = '';
  }

  // Render Files
  if (files.length) {
    flWrap.innerHTML = `
      <div class="dwg-section-hdr">📄 Dosyalar &amp; Çizimler (${files.length})</div>
      <div class="card-grid-3">
        ${files.map(f => {
          const isOff = cachedFileIds.has(f.id);
          const nLow = (f.name || '').toLowerCase();
          const isPdf = nLow.endsWith('.pdf') || (f.mimeType || '').includes('pdf');
          const isImg = /\.(png|jpe?g|webp)$/.test(nLow) || (f.mimeType || '').startsWith('image/');
          const isXlsx = nLow.endsWith('.xlsx');
          const ico = fileIconForName(f.name, f.mimeType);
          return `
          <div class="item-card">
            <div class="item-card-top">
              <div class="item-card-title">${ico} ${esc(f.name)}</div>
              ${isOff ? '<span class="tag tag-close">Offline</span>' : ''}
            </div>
            <div class="item-card-meta">
              ${f.path ? `<span>📁 ${esc(f.path)}</span>` : ''}
              <span>${fmtSize(f.size)}</span>
              ${f.updatedAt ? `<span>📅 ${esc(f.updatedAt.slice(0, 10))}</span>` : ''}
            </div>
            <div class="item-card-actions">
              ${isPdf ? `<button type="button" class="btn btn-primary btn-sm" onclick="openDrivePdf('${esc(f.id)}','${esc(f.name)}',false)">👁 PDF Aç</button>` : ''}
              ${isImg ? `<button type="button" class="btn btn-primary btn-sm" onclick="previewDriveImage('${esc(f.id)}','${esc(f.name)}')">👁 Gör</button>` : ''}
              ${isXlsx ? `<button type="button" class="btn btn-primary btn-sm" onclick="switchPage('class');openClassExcel('${esc(f.id)}','${esc(f.name)}')">👁 Tablo</button>` : ''}
              <button type="button" class="btn btn-sm" onclick="openDrivePdf('${esc(f.id)}','${esc(f.name)}',true)">⬇ İndir</button>
              ${f.parentId ? `<button type="button" class="btn btn-sm" onclick="openDrawingFolder('${esc(f.parentId)}')">📁 Klasöre Git</button>` : ''}
              <button type="button" class="btn btn-sm btn-danger admin-only" onclick="deleteRemoteFile('${esc(f.id)}')">🗑</button>
            </div>
          </div>`;
        }).join('')}
      </div>`;
  } else if (!folders.length) {
    flWrap.innerHTML = `<div class="empty-state">${dwgExplorer.searchMode ? 'Aramanızla eşleşen klasör veya dosya bulunamadı.' : 'Bu klasör boş. Diğer alt klasörlerde aramak için üstteki <strong>🔍 Tüm Alt Klasörlerde Ara</strong> butonunu kullanabilirsiniz.'}</div>`;
  } else {
    flWrap.innerHTML = '';
  }
}

async function fetchDriveFileBlob(fileId, fallbackName, fallbackMime) {
  // Check local offline IndexedDB cache first!
  const cached = await dbGet('fileCache', fileId);
  if (cached && cached.blob) return { blob: cached.blob, name: cached.name || fallbackName };

  const res = await apiCall('getFileBase64', { fileId });
  const bytes = XlsxEngine.base64ToUint8(res.base64);
  const blob = new Blob([bytes], { type: res.mimeType || fallbackMime || 'application/octet-stream' });
  // Cache in IndexedDB for instant offline re-opening!
  await dbPut('fileCache', { id: fileId, name: res.name || fallbackName, blob, ts: Date.now() });
  cachedFileIds.add(fileId);
  return { blob, name: res.name || fallbackName };
}

async function openDrivePdf(fileId, fileName, directDownload) {
  setBusy(true, 'PDF yükleniyor...');
  try {
    const { blob, name } = await fetchDriveFileBlob(fileId, fileName, 'application/pdf');
    renderDrawings();
    if (directDownload) {
      downloadBlob(blob, name);
      showToast('İndirildi: ' + name);
      return;
    }
    viewerFileBlob = blob;
    viewerFileName = name;
    const url = URL.createObjectURL(blob);
    document.getElementById('viewerTitle').textContent = name;
    document.getElementById('viewerBody').innerHTML = `<div style="width:100%;height:100%;display:flex;flex-direction:column;">
      <div style="padding:8px 12px;background:#131c19;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--text-muted);">
        <span>Telefonda PDF önizleme görünmezse doğrudan indirin veya yeni sekmede açın.</span>
        <a href="${url}" target="_blank" rel="noopener" class="btn btn-blue btn-sm" style="text-decoration:none;">↗ Yeni Sekmede Aç</a>
      </div>
      <iframe src="${url}" style="flex:1;width:100%;border:none;background:#fff;"></iframe>
    </div>`;
    document.getElementById('viewerModal').classList.add('open');
  } catch (err) { alert('PDF açılamadı: ' + err.message); }
  finally { setBusy(false); }
}

async function previewDriveImage(fileId, title) {
  setBusy(true, 'Fotoğraf yükleniyor...');
  try {
    const { blob, name } = await fetchDriveFileBlob(fileId, title + '.jpg', 'image/jpeg');
    viewerFileBlob = blob;
    viewerFileName = name;
    const url = URL.createObjectURL(blob);
    document.getElementById('viewerTitle').textContent = title;
    document.getElementById('viewerBody').innerHTML = `<img src="${url}">`;
    document.getElementById('viewerModal').classList.add('open');
  } catch (err) { alert('Fotoğraf açılamadı: ' + err.message); }
  finally { setBusy(false); }
}

async function downloadDriveFile(fileId, fileName) {
  setBusy(true, 'Dosya indiriliyor...');
  try {
    const { blob, name } = await fetchDriveFileBlob(fileId, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    downloadBlob(blob, name);
    showToast('İndirildi: ' + name);
  } catch (err) { alert('İndirme hatası: ' + err.message); }
  finally { setBusy(false); }
}

async function deleteRemoteFile(fileId) {
  if (!confirm('Bu dosya Drive klasöründen çöp kutusuna taşınsın mı?')) return;
  setBusy(true, 'Siliniyor...');
  try {
    await apiCall('deleteDriveFile', { fileId });
    await dbDelete('fileCache', fileId);
    cachedFileIds.delete(fileId);
    await syncDashboard(false);
    showToast('Dosya silindi.');
  } catch (err) { alert(err.message); }
  finally { setBusy(false); }
}

function closeViewer() {
  document.getElementById('viewerModal').classList.remove('open');
  document.getElementById('viewerBody').innerHTML = '';
}
function downloadViewerFile() {
  if (viewerFileBlob) downloadBlob(viewerFileBlob, viewerFileName || 'dosya');
}

// --- WEEKLY CLASS PLAN APPROVAL / SITE SURVEY / CLOSURE LIST EXCEL VIEWER ---
function getActiveClassFiles() {
  return activeClassSub === 'survey' ? (serverData.weeklySurveyFiles || []) : (serverData.weeklyPlanFiles || []);
}

function renderClassFiles() {
  const files = getActiveClassFiles();
  const el = document.getElementById('classFileList');
  if (!files.length) {
    el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">Bu kategoride yüklü haftalık Excel bulunmuyor. Yönetici "⬆ Haftalık Excel Yükle" ile ekleyebilir veya "📂 Cihazdan Excel Önizle" ile telefondaki bir Excel\'i anında inceleyebilirsiniz.</div>';
    return;
  }
  el.innerHTML = files.map(f => `
    <div class="item-card">
      <div class="item-card-top">
        <div class="item-card-title">📊 ${esc(f.name)}</div>
      </div>
      <div class="item-card-meta">
        <span>📅 ${esc((f.updatedAt || '').slice(0, 10))}</span>
        <span>${fmtSize(f.size)}</span>
      </div>
      <div class="item-card-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="openClassExcel('${esc(f.id)}','${esc(f.name)}','classExcelViewerHost')">👁 Tabloyu &amp; Grafikleri İncele</button>
        <button type="button" class="btn btn-sm" onclick="downloadDriveFile('${esc(f.id)}','${esc(f.name)}')">⬇ İndir</button>
        <button type="button" class="btn btn-sm btn-danger admin-only" onclick="deleteRemoteFile('${esc(f.id)}')">🗑</button>
      </div>
    </div>`).join('');
}

async function uploadWeeklyExcel(ev) {
  const f = ev.target.files[0];
  if (!f) return;
  const target = activeClassSub === 'survey' ? 'weeklySurvey' : 'weeklyPlan';
  setBusy(true, 'Haftalık Excel Drive\'a yükleniyor...');
  try {
    const buf = new Uint8Array(await f.arrayBuffer());
    await apiCall('uploadFile', {
      target: target,
      fileName: f.name,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      fileBase64: XlsxEngine.uint8ToBase64(buf),
    });
    await syncDashboard(false);
    showToast('Haftalık Excel yüklendi!');
  } catch (err) { alert('Yükleme hatası: ' + err.message); }
  finally { setBusy(false); ev.target.value = ''; }
}

async function openClassExcel(fileId, fileName, hostId = 'classExcelViewerHost') {
  setBusy(true, 'Excel okunuyor...');
  try {
    const { blob, name } = await fetchDriveFileBlob(fileId, fileName, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const parsed = await XlsxEngine.parseXlsxBuffer(await blob.arrayBuffer());
    activeExcelWorkbook = parsed;
    activeExcelSheetIdx = 0;
    activeExcelFileMeta = { blob, name };
    showExcelViewer(name, hostId);
  } catch (err) { alert('Excel okunamadı: ' + err.message); }
  finally { setBusy(false); }
}

async function previewLocalExcel(ev, hostId = 'classExcelViewerHost') {
  const f = ev.target.files[0];
  if (!f) return;
  setBusy(true, 'Excel okunuyor...');
  try {
    const parsed = await XlsxEngine.parseXlsxBuffer(await f.arrayBuffer());
    activeExcelWorkbook = parsed;
    activeExcelSheetIdx = 0;
    activeExcelFileMeta = { blob: f, name: f.name };
    showExcelViewer(f.name, hostId);
  } catch (err) { alert('Excel okunamadı: ' + err.message); }
  finally { setBusy(false); ev.target.value = ''; }
}

let xlsUi = {
  viewMode: 'table', // 'table' | 'card'
  showCharts: true,
  statusFilter: '',
  groupFilter: '',
  sortCol: -1,
  sortDir: 1,
  page: 1,
  parsedSheet: null, // cached analyzed sheet
  filteredRows: [],
};

function openDetailModal(title, pairs) {
  document.getElementById('detailTitle').textContent = title;
  document.getElementById('detailBody').innerHTML = pairs.map(([k, v]) => `
    <div class="detail-kv">
      <div class="detail-k">${esc(k)}</div>
      <div class="detail-v">${esc(v)}</div>
    </div>`).join('');
  document.getElementById('detailModal').classList.add('open');
}

function closeDetailModal() {
  document.getElementById('detailModal').classList.remove('open');
}

function setExcelViewMode(mode) {
  xlsUi.viewMode = mode;
  document.getElementById('xlsViewTableBtn').classList.toggle('active', mode === 'table');
  document.getElementById('xlsViewCardBtn').classList.toggle('active', mode === 'card');
  renderActiveExcelSheet(false);
}

function toggleExcelCharts() {
  xlsUi.showCharts = !xlsUi.showCharts;
  const g = document.getElementById('excelChartsGrid');
  if (g) g.style.display = xlsUi.showCharts ? 'grid' : 'none';
}

function setExcelStatusFilter(st) {
  xlsUi.statusFilter = (xlsUi.statusFilter === st && st !== '') ? '' : st;
  xlsUi.page = 1;
  renderActiveExcelSheet(false);
}

function clickExcelChartGroup(val) {
  const sel = document.getElementById('excelGroupFilter');
  xlsUi.groupFilter = (xlsUi.groupFilter === val) ? '' : val;
  if (sel) sel.value = xlsUi.groupFilter;
  xlsUi.page = 1;
  renderActiveExcelSheet(false);
}

function onExcelFilterChange() {
  const sel = document.getElementById('excelGroupFilter');
  xlsUi.groupFilter = sel ? sel.value : '';
  xlsUi.page = 1;
  renderActiveExcelSheet(false);
}

function resetExcelFilters() {
  document.getElementById('excelSearch').value = '';
  xlsUi.statusFilter = '';
  xlsUi.groupFilter = '';
  const sel = document.getElementById('excelGroupFilter');
  if (sel) sel.value = '';
  xlsUi.sortCol = -1;
  xlsUi.page = 1;
  renderActiveExcelSheet(false);
}

function sortExcelBy(ci) {
  if (xlsUi.sortCol === ci) xlsUi.sortDir *= -1;
  else { xlsUi.sortCol = ci; xlsUi.sortDir = 1; }
  xlsUi.page = 1;
  renderActiveExcelSheet(false);
}

function gotoExcelPage(p) {
  xlsUi.page = p;
  renderActiveExcelSheet(false);
  const w = document.querySelector('#excelRowsContainer .excel-grid-wrap');
  if (w) w.scrollTop = 0;
}

function openExcelRowDetail(rowIdxInFiltered) {
  const ps = xlsUi.parsedSheet;
  const r = xlsUi.filteredRows[rowIdxInFiltered];
  if (!ps || !r) return;
  const pairs = [];
  for (let c = 0; c < ps.headers.length; c++) {
    const val = String(r[c] ?? '').trim();
    if (!val) continue;
    pairs.push([ps.headers[c], val]);
  }
  openDetailModal(`${ps.sheetName} · Satır #${rowIdxInFiltered + 1}`, pairs);
}

async function exportFilteredClassExcel() {
  const ps = xlsUi.parsedSheet;
  if (!ps || !xlsUi.filteredRows.length) return showToast('Dışa aktarılacak satır yok.');
  setBusy(true, 'Filtrelenmiş Excel oluşturuluyor...');
  try {
    const baseName = (activeExcelFileMeta ? activeExcelFileMeta.name : 'Tablo').replace(/\.xlsx$/i, '');
    const bytes = await XlsxEngine.buildGenericTableXlsx({
      title: `${baseName} — ${ps.sheetName}`,
      sheetName: ps.sheetName,
      headers: ps.headers,
      rows: xlsUi.filteredRows,
    });
    const fname = `${baseName}_${ps.sheetName}_Filtreli.xlsx`.replace(/[\\/:*?"<>|]/g, '_');
    downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname);
    showToast(`Filtreli Excel indirildi (${xlsUi.filteredRows.length} satır).`);
  } finally { setBusy(false); }
}

async function exportFilteredClassPdf() {
  const ps = xlsUi.parsedSheet;
  if (!ps || !xlsUi.filteredRows.length) return showToast('Dışa aktarılacak satır yok.');
  setBusy(true, 'Filtrelenmiş PDF oluşturuluyor...');
  try {
    const baseName = (activeExcelFileMeta ? activeExcelFileMeta.name : 'Tablo').replace(/\.xlsx$/i, '');
    const pdfBytes = await PdfEngine.buildGenericTablePdf({
      title: `${baseName} — ${ps.sheetName}`,
      subtitle: `Filtreli Görünüm (${xlsUi.filteredRows.length} satır)  |  Tarih: ${fmtDateTR(todayIso())}`,
      headers: ps.headers,
      rows: xlsUi.filteredRows,
    });
    const fname = `${baseName}_${ps.sheetName}_Filtreli.pdf`.replace(/[\\/:*?"<>|]/g, '_');
    downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), fname);
    showToast(`Filtreli PDF indirildi (${xlsUi.filteredRows.length} satır).`);
  } catch (err) { alert('PDF hatası: ' + err.message); }
  finally { setBusy(false); }
}

function showExcelViewer(title, hostId = 'classExcelViewerHost') {
  const panel = document.getElementById('excelViewerPanel');
  const host = document.getElementById(hostId) || document.getElementById('classExcelViewerHost');
  if (panel && host && panel.parentElement !== host) {
    host.appendChild(panel);
  }
  document.getElementById('excelViewerTitle').textContent = '📊 ' + title;
  panel.style.display = 'block';
  document.getElementById('excelSearch').value = '';
  xlsUi.statusFilter = '';
  xlsUi.groupFilter = '';
  xlsUi.sortCol = -1;
  xlsUi.sortDir = 1;
  xlsUi.page = 1;
  renderExcelSheetTabs();
  renderActiveExcelSheet(true);
  document.getElementById('excelViewerPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeExcelViewer() {
  document.getElementById('excelViewerPanel').style.display = 'none';
  activeExcelWorkbook = null;
  xlsUi.parsedSheet = null;
}

function downloadActiveClassExcel() {
  if (activeExcelFileMeta && activeExcelFileMeta.blob) {
    downloadBlob(activeExcelFileMeta.blob, activeExcelFileMeta.name);
  }
}

function renderExcelSheetTabs() {
  if (!activeExcelWorkbook) return;
  document.getElementById('excelSheetTabs').innerHTML = activeExcelWorkbook.sheets.map((s, idx) =>
    `<button type="button" class="filter-pill ${idx===activeExcelSheetIdx?'active':''}" onclick="selectExcelSheet(${idx})">${esc(s.name)} (${Math.max(0, s.rows.length - 1)})</button>`
  ).join('');
}

function selectExcelSheet(idx) {
  activeExcelSheetIdx = idx;
  xlsUi.statusFilter = '';
  xlsUi.groupFilter = '';
  xlsUi.sortCol = -1;
  xlsUi.page = 1;
  document.getElementById('excelSearch').value = '';
  renderExcelSheetTabs();
  renderActiveExcelSheet(true);
}

// Classify any status cell cleanly for badges, KPIs & charts
function classifyStatusVal(raw) {
  const s = String(raw || '').trim();
  const u = s.toUpperCase();
  if (!s || s === '-') return { bucket: 'other', label: s || 'Boş', cls: 'tag-gray', color: '#64748b' };
  if (u === 'NOT READY' || u === 'NOTREADY') return { bucket: 'open', label: 'NOT READY', cls: 'tag-open', color: '#f97316' };
  if (u === 'READY') return { bucket: 'warn', label: 'READY', cls: 'tag-warn', color: '#f59e0b' };
  if (/\bOPEN\b|^AÇIK$|^ACIK$/.test(u)) return { bucket: 'open', label: u.includes('AÇIK') || u.includes('ACIK') ? 'Açık' : 'OPEN', cls: 'tag-open', color: '#ef4444' };
  if (/\bCLOSE|KAPATILDI|KAPALI|APPROVED|ONAYLANDI/.test(u) || s === '+') return { bucket: 'close', label: s === '+' ? 'Kontrol (+)' : (u.includes('KAPAT') ? 'Kapatıldı' : 'CLOSE'), cls: 'tag-close', color: '#10b981' };
  if (/DEVAM|PROGRESS|BEKL|PENDING/.test(u) || s === '/') return { bucket: 'warn', label: s === '/' ? 'Beklemede (/)' : s, cls: 'tag-warn', color: '#f59e0b' };
  if (/KAPSAM DIŞI|N\/A/.test(u)) return { bucket: 'na', label: 'Kapsam Dışı', cls: 'tag-gray', color: '#64748b' };
  return { bucket: 'other', label: s, cls: 'tag-blue', color: '#60a5fa' };
}

function analyzeExcelSheet(sheet) {
  const rawRows = sheet.rows || [];
  if (!rawRows.length) return { sheetName: sheet.name, headers: [], rows: [], stCol: -1, grpCol: -1, kind: 'empty' };

  // Find real header row: prefer row containing classic table header keywords, else first row with >= 3 filled cols
  let hdrIdx = 0;
  let bestScore = -1;
  const hdrRegex = /(remark\s*no|status|durum|subject|finding|discipline|drw\s*no|drawing|mahal|related\s*person|departman|not\s*ready|reviewer|kategori|disiplin|send\s*date)/i;
  for (let i = 0; i < Math.min(10, rawRows.length); i++) {
    const filled = rawRows[i].filter(c => String(c || '').trim() !== '').length;
    const kwHits = rawRows[i].filter(c => hdrRegex.test(String(c || ''))).length;
    const score = kwHits * 10 + (filled >= 3 ? filled : 0);
    if (score > bestScore && filled >= 2) { bestScore = score; hdrIdx = i; }
  }

  // Keep only columns that actually have header OR data in at least 1 row
  const maxC = Math.max(...rawRows.slice(hdrIdx).map(r => r.length), 0);
  const activeCols = [];
  for (let c = 0; c < maxC; c++) {
    const h = String((rawRows[hdrIdx] && rawRows[hdrIdx][c]) || '').trim();
    const hasData = rawRows.slice(hdrIdx + 1).some(r => String((r && r[c]) || '').trim() !== '');
    if (h || hasData) activeCols.push(c);
  }

  const headers = activeCols.map((c, idx) => {
    const h = String((rawRows[hdrIdx] && rawRows[hdrIdx][c]) || '').trim();
    if (h) return h;
    // Smart fallback for unnamed columns (Surveyor Control Date & QC Remark Lokasyon)
    const prev = idx > 0 ? String((rawRows[hdrIdx] && rawRows[hdrIdx][activeCols[idx - 1]]) || '') : '';
    const next = idx + 1 < activeCols.length ? String((rawRows[hdrIdx] && rawRows[hdrIdx][activeCols[idx + 1]]) || '') : '';
    if (/surveyor\s*control/i.test(prev)) return 'CONTROL DATE';
    if (/kapama\s*tarihi/i.test(prev) || /fotoğraf|fotograf/i.test(next)) return 'Lokasyon';
    return 'Sütun ' + (idx + 1);
  });

  const rows = rawRows.slice(hdrIdx + 1)
    .map(r => activeCols.map(c => String((r && r[c]) ?? '').trim()))
    .filter(r => r.some(v => v !== ''));

  // Detect primary Status column
  let stCol = headers.findIndex(h => /^status$|^finding\s*status$|^durum$|^surveyor\s*control$/i.test(h.trim()));
  if (stCol < 0) stCol = headers.findIndex(h => /status|durum|surveyor\s*control/i.test(h));

  // Detect Closure Matrix (ICE68 Interior / Technical Area: multiple bulkhead/ceiling/floor columns)
  const matrixCols = headers.map((h, i) => /bulkhead|ceiling|floor/i.test(h) ? i : -1).filter(i => i >= 0);

  // Detect best Group column (prefer one with >= 2 distinct values so charts are always meaningful!)
  const grpPatterns = [
    /related\s*person|sorumlu/i,
    /wbs\s*discipline|disiplin/i,
    /^deck$/i,
    /departman/i,
    /lokasyon|mahal/i,
    /finding\s*type/i,
    /durum\s*kategorisi|kategori/i,
    /reviewer/i,
  ];
  let grpCol = -1;
  let fallbackGrpCol = -1;
  for (const pat of grpPatterns) {
    const found = headers.findIndex((h, i) => i !== stCol && pat.test(h));
    if (found >= 0) {
      if (fallbackGrpCol < 0) fallbackGrpCol = found;
      const uniq = new Set(rows.map(r => String(r[found] || '').trim()).filter(Boolean));
      if (uniq.size >= 2) { grpCol = found; break; }
    }
  }
  if (grpCol < 0) grpCol = fallbackGrpCol;

  // Detect Time-Series Trend sheet (rows labeled Open / Close / Total across columns OR columns Open / Close / Total)
  let trendPoints = null;
  const openRowIdx = rawRows.findIndex(r => /^open$/i.test(String(r[0] || '').trim()) || /^open$/i.test(String(r[1] || '').trim()));
  const closeRowIdx = rawRows.findIndex(r => /^close$/i.test(String(r[0] || '').trim()) || /^close$/i.test(String(r[1] || '').trim()));
  const totalRowIdx = rawRows.findIndex(r => /^total$/i.test(String(r[0] || '').trim()) || /^total$/i.test(String(r[1] || '').trim()));
  if (openRowIdx >= 0 && closeRowIdx >= 0 && openRowIdx > 0) {
    const labelRow = rawRows[openRowIdx - 1] || [];
    const pts = [];
    for (let c = 1; c < Math.max(labelRow.length, rawRows[openRowIdx].length); c++) {
      const ov = Number(rawRows[openRowIdx][c]);
      const cv = Number(rawRows[closeRowIdx][c]);
      const tv = totalRowIdx >= 0 ? Number(rawRows[totalRowIdx][c]) : (ov + cv);
      if (Number.isFinite(ov) && Number.isFinite(cv) && (ov > 0 || cv > 0)) {
        const lbl = String(labelRow[c] || labelRow[c - 1] || ('#' + (pts.length + 1))).trim();
        pts.push({ label: lbl, open: ov, close: cv, total: Number.isFinite(tv) ? tv : (ov + cv) });
      }
    }
    if (pts.length >= 2) trendPoints = pts;
  }

  // Detect Summary/Chart Table sheet (small table <= 25 rows with numeric counts like Class Remark Status / Analiz / Drawings Chart)
  let summaryInfo = null;
  if (!trendPoints && matrixCols.length === 0 && stCol < 0 && rows.length >= 2 && rows.length <= 28) {
    const numCols = [];
    for (let c = 1; c < headers.length; c++) {
      const numHits = rows.filter(r => /^\d+(\.\d+)?$/.test(r[c])).length;
      if (numHits >= Math.max(2, Math.floor(rows.length * 0.5))) numCols.push(c);
    }
    if (numCols.length >= 1) {
      summaryInfo = { labelCol: 0, numCols };
    }
  }

  return { sheetName: sheet.name, headers, rows, stCol, grpCol, matrixCols, trendPoints, summaryInfo };
}

function buildExcelChartsHtml(ps) {
  if (!window.QcCharts || !ps || !ps.rows.length) return '';

  // Case 1: Trend Line Sheet (e.g. Analysis of Class Remarks, Approved Drawing Controls)
  if (ps.trendPoints && ps.trendPoints.length >= 2) {
    return QcCharts.renderTrendLine(
      `${ps.sheetName} — Zaman İçinde Open / Close Grafiği`,
      `${ps.trendPoints.length} dönem kaydı`,
      ps.trendPoints
    );
  }

  // Case 2: Closure Matrix Sheet (ICE68 Interior / Technical Area)
  if (ps.matrixCols && ps.matrixCols.length >= 3) {
    const counts = { 'Kapatıldı': 0, 'Açık': 0, 'Devam Ediyor': 0, 'Kapsam Dışı': 0 };
    const byDeck = {};
    const deckCol = ps.headers.findIndex(h => /^deck$/i.test(h));
    for (const r of ps.rows) {
      const dk = deckCol >= 0 ? (r[deckCol] || 'Diğer') : 'Genel';
      if (!byDeck[dk]) byDeck[dk] = { closed: 0, open: 0, prog: 0 };
      for (const mc of ps.matrixCols) {
        const v = String(r[mc] || '').trim();
        if (/kapat/i.test(v)) { counts['Kapatıldı']++; byDeck[dk].closed++; }
        else if (/açık|acik/i.test(v)) { counts['Açık']++; byDeck[dk].open++; }
        else if (/devam/i.test(v)) { counts['Devam Ediyor']++; byDeck[dk].prog++; }
        else if (/kapsam/i.test(v)) counts['Kapsam Dışı']++;
      }
    }
    const activeTotal = counts['Kapatıldı'] + counts['Açık'] + counts['Devam Ediyor'];
    const pct = activeTotal ? Math.round((counts['Kapatıldı'] / activeTotal) * 100) : 0;
    const donut = QcCharts.renderDonut(
      'Yüzey Kapama Durumu (Duvar / Tavan / Zemin)',
      `Kapsam içi ${activeTotal} yüzey`,
      [
        { key: 'Kapatıldı', label: 'Kapatıldı', value: counts['Kapatıldı'], color: '#10b981' },
        { key: 'Açık', label: 'Açık', value: counts['Açık'], color: '#ef4444' },
        { key: 'Devam Ediyor', label: 'Devam Ediyor', value: counts['Devam Ediyor'], color: '#f59e0b' },
        { key: 'Kapsam Dışı', label: 'Kapsam Dışı', value: counts['Kapsam Dışı'], color: '#64748b' },
      ],
      { centerTop: pct + '%', centerSub: 'KAPANDI' }
    );
    const barRows = Object.entries(byDeck).map(([k, v]) => ({
      key: k, label: k, total: v.closed + v.open + v.prog,
      segments: [
        { label: 'Açık', short: 'Açık', value: v.open, color: '#ef4444' },
        { label: 'Devam', short: 'Devam', value: v.prog, color: '#f59e0b' },
        { label: 'Kapatıldı', short: 'Kapalı', value: v.closed, color: '#10b981' },
      ],
    })).sort((a, b) => b.total - a.total);
    const bars = QcCharts.renderStackedBars(
      'Güverte (Deck) Bazlı Kapama İlerlemesi',
      'Filtrelemek için güverteye tıklayın',
      barRows,
      {
        onBarClickFn: deckCol >= 0 ? 'clickExcelChartGroup' : null,
        activeKey: xlsUi.groupFilter,
        legend: [{ label: 'Açık', color: '#ef4444' }, { label: 'Devam', color: '#f59e0b' }, { label: 'Kapatıldı', color: '#10b981' }],
      }
    );
    return donut + bars;
  }

  // Case 3: Summary / Analysis Sheet (e.g. Class Remark Status, Teknik/Surveyor Analiz, Drawings Chart)
  if (ps.summaryInfo) {
    const { labelCol, numCols } = ps.summaryInfo;
    const dataOnly = ps.rows.filter(r => r[labelCol] && !/^(toplam|total)/i.test(r[labelCol]));
    const openC = ps.headers.findIndex(h => /^open$/i.test(h.trim()));
    const closeC = ps.headers.findIndex(h => /^close/i.test(h.trim()));
    const readyC = ps.headers.findIndex(h => /^ready$/i.test(h.trim()));
    const notReadyC = ps.headers.findIndex(h => /not\s*ready/i.test(h.trim()));

    if (openC >= 0 && closeC >= 0) {
      let totOpen = 0, totClose = 0, totReady = 0, totNR = 0;
      const barRows = dataOnly.map(r => {
        const o = Number(r[openC]) || 0, cl = Number(r[closeC]) || 0;
        const rd = readyC >= 0 ? (Number(r[readyC]) || 0) : 0;
        const nr = notReadyC >= 0 ? (Number(r[notReadyC]) || 0) : 0;
        totOpen += o; totClose += cl; totReady += rd; totNR += nr;
        const segs = [];
        if (nr > 0 || notReadyC >= 0) segs.push({ label: 'Not Ready', short: 'NR', value: nr, color: '#f97316' });
        else segs.push({ label: 'Open', short: 'Open', value: o, color: '#ef4444' });
        if (rd > 0 || readyC >= 0) segs.push({ label: 'Ready', short: 'Rdy', value: rd, color: '#f59e0b' });
        segs.push({ label: 'Close', short: 'Close', value: cl, color: '#10b981' });
        return { key: r[labelCol], label: r[labelCol], total: cl + (notReadyC >= 0 ? (nr + rd) : o), segments: segs };
      });
      const slices = notReadyC >= 0
        ? [
            { label: 'Close', value: totClose, color: '#10b981' },
            { label: 'Not Ready', value: totNR, color: '#f97316' },
            { label: 'Ready', value: totReady, color: '#f59e0b' },
          ]
        : [
            { label: 'Close', value: totClose, color: '#10b981' },
            { label: 'Open', value: totOpen, color: '#ef4444' },
          ];
      const totAll = slices.reduce((a, b) => a + b.value, 0);
      const rate = totAll ? Math.round((totClose / totAll) * 100) : 0;
      return QcCharts.renderDonut(`${ps.sheetName} — Genel Dağılım`, `Toplam ${totAll} kayıt`, slices, { centerTop: rate + '%', centerSub: 'KAPALI' })
           + QcCharts.renderStackedBars(`${ps.sheetName} — Kişi / Birim Bazlı`, 'Excel özet tablosundan üretildi', barRows, {
               legend: notReadyC >= 0
                 ? [{ label: 'Not Ready', color: '#f97316' }, { label: 'Ready', color: '#f59e0b' }, { label: 'Close', color: '#10b981' }]
                 : [{ label: 'Open', color: '#ef4444' }, { label: 'Close', color: '#10b981' }]
             });
    } else {
      const valCol = numCols[0];
      const slices = dataOnly.map((r, i) => ({
        label: r[labelCol], value: Number(r[valCol]) || 0, color: QcCharts.PALETTE[i % QcCharts.PALETTE.length]
      })).filter(s => s.value > 0);
      const barRows = slices.map(s => ({
        label: s.label, total: s.value, segments: [{ label: ps.headers[valCol], value: s.value, color: s.color }]
      })).sort((a, b) => b.total - a.total);
      return QcCharts.renderDonut(`${ps.sheetName} — Oran Grafiği`, ps.headers[valCol], slices)
           + QcCharts.renderStackedBars(`${ps.sheetName} — Sıralı Dağılım`, ps.headers[valCol], barRows);
    }
  }

  // Case 4: Standard Operational Table (Remark Tracking List, Finding Report, Drawing List, etc.)
  let outHtml = '';
  if (ps.stCol >= 0) {
    const stMap = {};
    for (const r of ps.rows) {
      const raw = String(r[ps.stCol] || '').trim();
      const info = classifyStatusVal(raw);
      const key = raw || '(Boş)';
      if (!stMap[key]) stMap[key] = { key, label: info.label, value: 0, color: info.color, bucket: info.bucket };
      stMap[key].value++;
    }
    const slices = Object.values(stMap).sort((a, b) => b.value - a.value);
    const total = ps.rows.length;
    const closedTotal = slices.filter(s => s.bucket === 'close').reduce((a, b) => a + b.value, 0);
    const pct = total ? Math.round((closedTotal / total) * 100) : 0;
    outHtml += QcCharts.renderDonut(
      `${ps.headers[ps.stCol]} Dağılımı`,
      'Tabloyu filtrelemek için dilime veya etikete tıklayın',
      slices,
      { centerTop: pct + '%', centerSub: 'TAMAMLANDI', onSliceClickFn: 'setExcelStatusFilter', activeKey: xlsUi.statusFilter }
    );
  }

  if (ps.grpCol >= 0) {
    const gMap = {};
    for (const r of ps.rows) {
      const g = (r[ps.grpCol] || 'Belirtilmemiş').trim();
      if (!gMap[g]) gMap[g] = { open: 0, warn: 0, close: 0, other: 0 };
      if (ps.stCol >= 0) {
        const b = classifyStatusVal(r[ps.stCol]).bucket;
        if (b === 'open') gMap[g].open++;
        else if (b === 'warn') gMap[g].warn++;
        else if (b === 'close') gMap[g].close++;
        else gMap[g].other++;
      } else {
        gMap[g].other++;
      }
    }
    const barRows = Object.entries(gMap).map(([k, v]) => {
      const total = v.open + v.warn + v.close + v.other;
      const segs = ps.stCol >= 0
        ? [
            { label: 'Open', short: 'Açık', value: v.open, color: '#ef4444' },
            { label: 'Ready/Devam', short: 'Bekl', value: v.warn, color: '#f59e0b' },
            { label: 'Close', short: 'Kapalı', value: v.close, color: '#10b981' },
            { label: 'Diğer', short: 'Diğer', value: v.other, color: '#af865e' },
          ]
        : [{ label: 'Kayıt', value: total, color: '#af865e' }];
      return { key: k, label: k, total, segments: segs };
    }).sort((a, b) => b.total - a.total);

    outHtml += QcCharts.renderStackedBars(
      `${ps.headers[ps.grpCol]} Bazlı Dağılım`,
      'Filtrelemek için çubuğa tıklayın',
      barRows,
      {
        onBarClickFn: 'clickExcelChartGroup',
        activeKey: xlsUi.groupFilter,
        legend: ps.stCol >= 0
          ? [{ label: 'Open', color: '#ef4444' }, { label: 'Ready/Devam', color: '#f59e0b' }, { label: 'Close', color: '#10b981' }]
          : [],
      }
    );
  }
  return outHtml;
}

function renderActiveExcelSheet(reAnalyze = true) {
  if (!activeExcelWorkbook || !activeExcelWorkbook.sheets[activeExcelSheetIdx]) return;
  const sheet = activeExcelWorkbook.sheets[activeExcelSheetIdx];
  if (reAnalyze || !xlsUi.parsedSheet || xlsUi.parsedSheet.sheetName !== sheet.name) {
    xlsUi.parsedSheet = analyzeExcelSheet(sheet);
  }
  const ps = xlsUi.parsedSheet;
  const rows = ps.rows || [];

  if (!rows.length) {
    document.getElementById('excelRowsContainer').innerHTML = '<div class="empty-state">Bu sayfa boş.</div>';
    document.getElementById('excelKpis').innerHTML = '';
    document.getElementById('excelChartsGrid').innerHTML = '';
    document.getElementById('excelStatusPills').innerHTML = '';
    document.getElementById('excelPager').innerHTML = '';
    return;
  }

  // KPI Calculation (exact bucket tallies)
  let openCnt = 0, warnCnt = 0, closedCnt = 0;
  const statusCounts = {};
  if (ps.stCol >= 0) {
    for (const r of rows) {
      const raw = String(r[ps.stCol] || '').trim() || '(Boş)';
      const info = classifyStatusVal(raw);
      if (info.bucket === 'open') openCnt++;
      else if (info.bucket === 'warn') warnCnt++;
      else if (info.bucket === 'close') closedCnt++;
      if (!statusCounts[raw]) statusCounts[raw] = { raw, info, count: 0 };
      statusCounts[raw].count++;
    }
  } else if (ps.matrixCols && ps.matrixCols.length >= 3) {
    for (const r of rows) {
      const joined = ps.matrixCols.map(c => r[c] || '').join(' ');
      if (/açık|acik/i.test(joined)) openCnt++;
      else if (/devam/i.test(joined)) warnCnt++;
      else if (/kapat/i.test(joined)) closedCnt++;
    }
  }
  const rate = rows.length ? Math.round((closedCnt / rows.length) * 100) : 0;

  document.getElementById('excelKpis').innerHTML = `
    <div class="kpi-card k-gold"><div class="kpi-label">Toplam Kayıt</div><div class="kpi-val gold">${rows.length}</div></div>
    <div class="kpi-card k-danger"><div class="kpi-label">Open / Açık</div><div class="kpi-val danger">${openCnt}</div></div>
    <div class="kpi-card k-warn"><div class="kpi-label">Ready / Devam</div><div class="kpi-val warn">${warnCnt}</div></div>
    <div class="kpi-card k-ok"><div class="kpi-label">Close / Kapalı</div><div class="kpi-val ok">${closedCnt}</div></div>
    <div class="kpi-card k-blue"><div class="kpi-label">Tamamlanma</div><div class="kpi-val blue">${rate}%</div></div>
  `;

  // Live Charts
  const chartsEl = document.getElementById('excelChartsGrid');
  const chartsHtml = buildExcelChartsHtml(ps);
  chartsEl.innerHTML = chartsHtml;
  chartsEl.style.display = (xlsUi.showCharts && chartsHtml) ? 'grid' : 'none';

  // Quick Status Filter Pills
  const pillsEl = document.getElementById('excelStatusPills');
  const stVals = Object.values(statusCounts).sort((a, b) => b.count - a.count);
  if (ps.stCol >= 0 && stVals.length >= 2 && stVals.length <= 12) {
    pillsEl.innerHTML = `<button type="button" class="filter-pill ${xlsUi.statusFilter===''?'active':''}" onclick="setExcelStatusFilter('')">Tümü (${rows.length})</button>` +
      stVals.map(sv => {
        const cls = sv.info.bucket === 'open' ? 'p-open' : (sv.info.bucket === 'close' ? 'p-close' : (sv.info.bucket === 'warn' ? 'p-warn' : ''));
        return `<button type="button" class="filter-pill ${cls} ${xlsUi.statusFilter===sv.raw?'active':''}" onclick="setExcelStatusFilter('${esc(sv.raw)}')">${esc(sv.info.label)} (${sv.count})</button>`;
      }).join('');
  } else {
    pillsEl.innerHTML = '';
  }

  // Group Filter Dropdown
  const grpSel = document.getElementById('excelGroupFilter');
  if (ps.grpCol >= 0) {
    const uniqG = [...new Set(rows.map(r => (r[ps.grpCol] || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
    if (uniqG.length >= 2 && uniqG.length <= 80) {
      grpSel.style.display = 'block';
      grpSel.innerHTML = `<option value="">Tüm ${esc(ps.headers[ps.grpCol])} (${uniqG.length})</option>` +
        uniqG.map(g => `<option value="${esc(g)}" ${xlsUi.groupFilter===g?'selected':''}>${esc(g)}</option>`).join('');
    } else {
      grpSel.style.display = 'none';
    }
  } else {
    grpSel.style.display = 'none';
  }

  // Filter rows
  const q = normTR(document.getElementById('excelSearch').value);
  let filtered = rows.filter(r => {
    if (xlsUi.statusFilter && ps.stCol >= 0) {
      const cellVal = String(r[ps.stCol] || '').trim() || '(Boş)';
      if (cellVal !== xlsUi.statusFilter) return false;
    }
    if (xlsUi.groupFilter && ps.grpCol >= 0) {
      if (String(r[ps.grpCol] || '').trim() !== xlsUi.groupFilter) return false;
    }
    if (q && !normTR(r.join(' ')).includes(q)) return false;
    return true;
  });

  // Sort rows
  if (xlsUi.sortCol >= 0 && xlsUi.sortCol < ps.headers.length) {
    const sc = xlsUi.sortCol, sd = xlsUi.sortDir;
    filtered = filtered.slice().sort((a, b) => {
      const av = String(a[sc] || ''), bv = String(b[sc] || '');
      const an = Number(av), bn = Number(bv);
      if (av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)) return (an - bn) * sd;
      return av.localeCompare(bv, 'tr', { numeric: true }) * sd;
    });
  }
  xlsUi.filteredRows = filtered;

  // Reset button visibility
  const hasFilter = !!(q || xlsUi.statusFilter || xlsUi.groupFilter || xlsUi.sortCol >= 0);
  document.getElementById('excelResetFiltersBtn').style.display = hasFilter ? 'inline-flex' : 'none';

  // Pagination
  const pageSize = parseInt(document.getElementById('excelPageSize').value, 10) || 50;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  if (xlsUi.page > totalPages) xlsUi.page = totalPages;
  const startIdx = (xlsUi.page - 1) * pageSize;
  const pageSlice = filtered.slice(startIdx, startIdx + pageSize);

  const container = document.getElementById('excelRowsContainer');
  const pagerEl = document.getElementById('excelPager');

  if (!filtered.length) {
    container.innerHTML = '<div class="empty-state">Seçilen filtreye uygun satır bulunamadı.</div>';
    pagerEl.innerHTML = '';
    return;
  }

  const renderCellHtml = (val, colIdx) => {
    const v = String(val ?? '').trim();
    if (!v) return '<span style="color:var(--text-dim);">-</span>';
    if (colIdx === ps.stCol || (ps.matrixCols && ps.matrixCols.includes(colIdx))) {
      const st = classifyStatusVal(v);
      return `<span class="tag ${st.cls}">${esc(v)}</span>`;
    }
    if (v.length > 90) return `<div class="cell-clamp" title="${esc(v)}">${esc(v)}</div>`;
    return esc(v);
  };

  if (xlsUi.viewMode === 'table') {
    const ths = ps.headers.map((h, ci) => {
      const ico = xlsUi.sortCol === ci ? `<span class="sort-ico">${xlsUi.sortDir > 0 ? '▲' : '▼'}</span>` : '';
      return `<th onclick="sortExcelBy(${ci})">${esc(h)}${ico}</th>`;
    }).join('');

    const trs = pageSlice.map((r, i) => {
      const globalIdx = startIdx + i;
      const stBucket = ps.stCol >= 0 ? classifyStatusVal(r[ps.stCol]).bucket : '';
      const trCls = stBucket === 'open' ? 'tr-open' : (stBucket === 'close' ? 'tr-close' : (stBucket === 'warn' ? 'tr-warn' : ''));
      const tds = ps.headers.map((h, ci) => {
        const isShort = ci === 0 || ci === ps.stCol || /date|tarih|rev|no\.?$|deck|status|durum/i.test(h);
        return `<td class="${isShort ? 'cell-nowrap' : ''}">${renderCellHtml(r[ci], ci)}</td>`;
      }).join('');
      return `<tr class="${trCls}" onclick="openExcelRowDetail(${globalIdx})">${tds}</tr>`;
    }).join('');

    container.innerHTML = `
      <div class="excel-grid-wrap">
        <table class="excel-grid">
          <thead><tr>${ths}</tr></thead>
          <tbody>${trs}</tbody>
        </table>
      </div>`;
  } else {
    container.innerHTML = `<div class="card-grid">` + pageSlice.map((r, i) => {
      const globalIdx = startIdx + i;
      const stVal = ps.stCol >= 0 ? String(r[ps.stCol] || '') : '';
      const stInfo = ps.stCol >= 0 ? classifyStatusVal(stVal) : null;
      const cardCls = stInfo ? (stInfo.bucket === 'open' ? 'status-open' : (stInfo.bucket === 'close' ? 'status-close' : (stInfo.bucket === 'warn' ? 'status-warn' : ''))) : '';
      const pairs = ps.headers.map((h, c) => {
        const v = String(r[c] || '').trim();
        if (!v) return '';
        return `<div style="font-size:12px;"><strong style="color:var(--accent-bright);">${esc(h)}:</strong> <span style="color:var(--text);">${esc(v)}</span></div>`;
      }).filter(Boolean).join('');
      return `<div class="item-card ${cardCls}" style="cursor:pointer;" onclick="openExcelRowDetail(${globalIdx})">
        ${stVal ? `<div class="item-card-top"><span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">${esc(r[0] || '')}</span><span class="tag ${stInfo.cls}">${esc(stVal)}</span></div>` : ''}
        ${pairs}
      </div>`;
    }).join('') + `</div>`;
  }

  pagerEl.innerHTML = `
    <span>Gösterilen: <strong>${startIdx + 1}–${Math.min(startIdx + pageSize, filtered.length)}</strong> / <strong>${filtered.length}</strong> satır (Satıra tıklayarak tam detayı görebilirsiniz)</span>
    <div style="display:flex;gap:6px;align-items:center;">
      <button type="button" class="btn btn-sm" ${xlsUi.page<=1?'disabled':''} onclick="gotoExcelPage(${xlsUi.page-1})">‹ Önceki</button>
      <span>Sayfa <strong>${xlsUi.page}</strong> / ${totalPages}</span>
      <button type="button" class="btn btn-sm" ${xlsUi.page>=totalPages?'disabled':''} onclick="gotoExcelPage(${xlsUi.page+1})">Sonraki ›</button>
    </div>`;
}

async function clearOfflineCache() {
  await dbClear('fileCache');
  cachedFileIds.clear();
  renderDrawings();
  showToast('Offline dosya önbelleği temizlendi.');
}

// =========================================================================
// 13. SHARED FULL-SCREEN TOUCH PHOTO ANNOTATOR (KAPATMA + BORU + KK)
// =========================================================================
let annotState = {
  open: false, target: null, idx: -1,
  img: null, imgUrl: null, origBlob: null, width: 0, height: 0,
  tool: 'arrow', color: '#ff1e1e', thickRatio: 0.008,
  shapes: [], draft: null, drawing: false,
};

function drawShape(ctx, sh, w, h) {
  const minD = Math.min(w, h);
  const lw = Math.max(2.5, sh.thickRatio * minD);
  ctx.save();
  ctx.strokeStyle = sh.color; ctx.fillStyle = sh.color;
  ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = lw * 0.8;
  if (sh.type === 'free') {
    if (!sh.pts || sh.pts.length < 2) { ctx.restore(); return; }
    ctx.beginPath(); ctx.moveTo(sh.pts[0].x * w, sh.pts[0].y * h);
    for (let i = 1; i < sh.pts.length; i++) ctx.lineTo(sh.pts[i].x * w, sh.pts[i].y * h);
    ctx.stroke();
  } else if (sh.type === 'rect') {
    ctx.strokeRect(Math.min(sh.x1, sh.x2) * w, Math.min(sh.y1, sh.y2) * h, Math.abs(sh.x2 - sh.x1) * w, Math.abs(sh.y2 - sh.y1) * h);
  } else if (sh.type === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(((sh.x1 + sh.x2) / 2) * w, ((sh.y1 + sh.y2) / 2) * h, Math.max(1, Math.abs(sh.x2 - sh.x1) * w / 2), Math.max(1, Math.abs(sh.y2 - sh.y1) * h / 2), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (sh.type === 'arrow') {
    const x1 = sh.x1 * w, y1 = sh.y1 * h, x2 = sh.x2 * w, y2 = sh.y2 * h;
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 3) { ctx.restore(); return; }
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const hl = Math.min(len * 0.45, Math.max(lw * 4.2, minD * 0.04));
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(ang) * hl * 0.65, y2 - Math.sin(ang) * hl * 0.65); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - Math.PI / 6.5), y2 - hl * Math.sin(ang - Math.PI / 6.5));
    ctx.lineTo(x2 - hl * Math.cos(ang + Math.PI / 6.5), y2 - hl * Math.sin(ang + Math.PI / 6.5));
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

async function bakeAnnotated(origBlob, w, h, shapes) {
  if (!shapes || !shapes.length) return origBlob;
  const url = URL.createObjectURL(origBlob);
  const c = document.createElement('canvas');
  try {
    const im = await loadImage(url);
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0, 0, w, h);
    for (const sh of shapes) drawShape(ctx, sh, w, h);
    return await canvasToBlob(c, 0.84);
  } finally { URL.revokeObjectURL(url); c.width = 0; c.height = 0; }
}

function getAnnotRecord(target, idx) {
  if (target === 'kap') return forms.kap.photos[idx];
  if (target === 'boru') return forms.boru.photos[idx];
  if (target === 'kk') return forms.kk.items[idx];
  return null;
}

async function openAnnotator(target, idx) {
  const rec = getAnnotRecord(target, idx);
  if (!rec || !rec.blob) return;
  if (annotState.imgUrl) URL.revokeObjectURL(annotState.imgUrl);
  annotState.open = true; annotState.target = target; annotState.idx = idx;
  annotState.origBlob = rec.origBlob || rec.blob;
  annotState.width = rec.width; annotState.height = rec.height;
  annotState.shapes = JSON.parse(JSON.stringify(rec.annotations || []));
  annotState.draft = null; annotState.drawing = false;

  document.getElementById('annotTitle').textContent = `İşaretle · #${idx + 1}`;
  document.getElementById('annotModal').classList.add('open');
  document.body.style.overflow = 'hidden';
  annotState.imgUrl = URL.createObjectURL(annotState.origBlob);
  annotState.img = await loadImage(annotState.imgUrl);
  resizeAnnot();
}

function closeAnnotator() {
  annotState.open = false; annotState.target = null; annotState.idx = -1;
  document.getElementById('annotModal').classList.remove('open');
  document.body.style.overflow = '';
  if (annotState.imgUrl) { URL.revokeObjectURL(annotState.imgUrl); annotState.imgUrl = null; }
}

function resizeAnnot() {
  const st = document.getElementById('annotStage');
  const cv = document.getElementById('annotCanvas');
  if (!annotState.img || !st.clientWidth) return;
  const sc = Math.min((st.clientWidth - 16) / annotState.width, (st.clientHeight - 16) / annotState.height);
  const dw = Math.max(120, Math.floor(annotState.width * sc));
  const dh = Math.max(120, Math.floor(annotState.height * sc));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.style.width = dw + 'px'; cv.style.height = dh + 'px';
  cv.width = Math.round(dw * dpr); cv.height = Math.round(dh * dpr);
  redrawAnnot();
}

function redrawAnnot() {
  const cv = document.getElementById('annotCanvas');
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (annotState.img) ctx.drawImage(annotState.img, 0, 0, cv.width, cv.height);
  for (const sh of annotState.shapes) drawShape(ctx, sh, cv.width, cv.height);
  if (annotState.draft) drawShape(ctx, annotState.draft, cv.width, cv.height);
}

function initAnnotEvents() {
  const cv = document.getElementById('annotCanvas');
  const getPt = (ev) => {
    const r = cv.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)) };
  };
  cv.addEventListener('pointerdown', ev => {
    ev.preventDefault(); cv.setPointerCapture(ev.pointerId);
    const pt = getPt(ev); annotState.drawing = true;
    annotState.draft = annotState.tool === 'free'
      ? { type: 'free', color: annotState.color, thickRatio: annotState.thickRatio, pts: [pt] }
      : { type: annotState.tool, color: annotState.color, thickRatio: annotState.thickRatio, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
    redrawAnnot();
  });
  cv.addEventListener('pointermove', ev => {
    if (!annotState.drawing || !annotState.draft) return;
    ev.preventDefault(); const pt = getPt(ev);
    if (annotState.draft.type === 'free') {
      const l = annotState.draft.pts[annotState.draft.pts.length - 1];
      if (Math.hypot(pt.x - l.x, pt.y - l.y) > 0.003) annotState.draft.pts.push(pt);
    } else { annotState.draft.x2 = pt.x; annotState.draft.y2 = pt.y; }
    redrawAnnot();
  });
  const end = ev => {
    if (!annotState.drawing || !annotState.draft) return;
    ev.preventDefault(); const sh = annotState.draft;
    annotState.drawing = false; annotState.draft = null;
    if ((sh.type === 'free' && sh.pts.length >= 2) || (sh.type !== 'free' && Math.hypot(sh.x2 - sh.x1, sh.y2 - sh.y1) > 0.015)) {
      annotState.shapes.push(sh);
    }
    redrawAnnot();
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  window.addEventListener('resize', () => { if (annotState.open) resizeAnnot(); });
}

function setAnnotTool(t) { annotState.tool = t; document.querySelectorAll('.tool-btn[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === t)); }
function setAnnotColor(c) { annotState.color = c; document.querySelectorAll('.color-dot').forEach(b => b.classList.toggle('active', b.dataset.color === c)); }
function setAnnotThick(v) { annotState.thickRatio = v; document.querySelectorAll('.thick-btn').forEach(b => b.classList.toggle('active', parseFloat(b.dataset.thick) === v)); }
function annotUndo() { if (annotState.shapes.length) { annotState.shapes.pop(); redrawAnnot(); } }
function annotClear() { annotState.shapes = []; redrawAnnot(); }

async function annotRotate() {
  const url = URL.createObjectURL(annotState.origBlob);
  const c = document.createElement('canvas');
  try {
    const im = await loadImage(url);
    c.width = im.naturalHeight; c.height = im.naturalWidth;
    const ctx = c.getContext('2d');
    ctx.translate(c.width / 2, c.height / 2); ctx.rotate(Math.PI / 2);
    ctx.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
    annotState.origBlob = await canvasToBlob(c, 0.84);
    annotState.width = c.width; annotState.height = c.height;
    annotState.shapes = annotState.shapes.map(s => {
      const cp = JSON.parse(JSON.stringify(s));
      if (cp.type === 'free') cp.pts = cp.pts.map(p => ({ x: 1 - p.y, y: p.x }));
      else { const x1 = 1 - cp.y1, y1 = cp.x1, x2 = 1 - cp.y2, y2 = cp.x2; cp.x1 = x1; cp.y1 = y1; cp.x2 = x2; cp.y2 = y2; }
      return cp;
    });
    if (annotState.imgUrl) URL.revokeObjectURL(annotState.imgUrl);
    annotState.imgUrl = URL.createObjectURL(annotState.origBlob);
    annotState.img = await loadImage(annotState.imgUrl);
    resizeAnnot();
  } finally { URL.revokeObjectURL(url); c.width = 0; c.height = 0; }
}

async function saveAnnotator() {
  const rec = getAnnotRecord(annotState.target, annotState.idx);
  if (!rec) return;
  setBusy(true, 'İşaretlemeler kaydediliyor...');
  try {
    rec.width = annotState.width; rec.height = annotState.height;
    rec.annotations = JSON.parse(JSON.stringify(annotState.shapes));
    if (rec.annotations.length) {
      rec.origBlob = annotState.origBlob;
      rec.blob = await bakeAnnotated(rec.origBlob, rec.width, rec.height, rec.annotations);
    } else {
      rec.origBlob = null;
      rec.blob = annotState.origBlob;
    }
    if (rec.thumbUrl) URL.revokeObjectURL(rec.thumbUrl);
    rec.thumbUrl = URL.createObjectURL(rec.blob);
    await savePhotoRec(rec);
    const t = annotState.target;
    closeAnnotator();
    if (t === 'kap') renderKapPhotos();
    else if (t === 'boru') renderBoruPhotos();
    else if (t === 'kk') renderKKItems();
    showToast('İşaretleme kaydedildi.');
  } finally { setBusy(false); }
}

// =========================================================================
// 14. APP BOOTSTRAP
// =========================================================================

async function runConnectionDiag() {
  const out = document.getElementById('diagOutput');
  out.style.display = 'block';
  const lines = [];
  const log = (s) => { lines.push(s); out.textContent = lines.join('\n'); };

  log('=== ICE68 QC SUITE v5.9 BAĞLANTI TANISI ===');
  log('Mod: ONLINE (Sunucu Zorunlu)');
  log('Rol: ' + session.role);
  const url = (document.getElementById('setApiUrl').value || session.apiUrl || DEFAULT_API_URL || '').trim();
  log('URL: ' + (url || '(BOŞ!)'));
  if (!url) {
    log('❌ HATA: Sunucu URL boş. Apps Script Web App "/exec" adresini yapıştırın.');
    return;
  }
  if (!session.pin) {
    log('❌ HATA: Giriş kodu (PIN) kayıtlı değil. "🔑 Rol Değiştir / Çıkış Yap" ile kodunuzu girin.');
    return;
  }
  try {
    log('1/2 Sunucuya auth testi gönderiliyor (GET)...');
    const a = await apiCall('auth');
    log('✅ Auth OK! Rol=' + a.role + ' | Sunucu Sürüm=' + (a.apiVersion || 'v4.0 (ESKİ!)'));
    if (a.drawingsFolderCount !== undefined) {
      log('✅ 01_Onayli_Cizimler kökünde: ' + a.drawingsFolderCount + ' klasör, ' + a.drawingsFileCount + ' dosya görüldü.');
    }
    log('2/2 getDashboard testi gönderiliyor...');
    const d = await apiCall('getDashboard');
    if (d.drawingsRoot) {
      log('✅ getDashboard OK! Klasörler: ' + (d.drawingsRoot.folders || []).map(x => x.name).join(', '));
      log('✅ Dosyalar (kök): ' + (d.drawingsRoot.files || []).length + ' | Remarklar: ' + (d.remarks || []).length);
    } else {
      log('❌ HATA: Sunucu hâlâ eski v4.0 kodunu çalıştırıyor! Apps Script -> Dağıt -> Dağıtımları yönet -> Kalem -> Sürüm: "Yeni sürüm" -> Dağıt yapmalısınız.');
    }
  } catch (err) {
    log('❌ BAĞLANTI HATASI: ' + err.message);
  }
}

async function forceAppUpdate() {
  setBusy(true, 'Uygulama önbelleği temizleniyor...');
  try {
    if ('caches' in window) {
      const ks = await caches.keys();
      await Promise.all(ks.map(k => caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
    showToast('Önbellek temizlendi, sayfa yenileniyor...');
    setTimeout(() => location.reload(), 600);
  } finally { setBusy(false); }
}

window.__QC_APP_LOADED = true;

async function boot() {
  const stEl = document.getElementById('loginBootStatus');
  if (stEl) {
    stEl.textContent = '● v5.9 Hazır';
    stEl.style.color = '#34d399';
    stEl.style.borderColor = 'rgba(16,185,129,0.45)';
  }
  const logoSrc = 'data:image/png;base64,' + window.COMPANY_LOGO_B64;
  document.getElementById('loginLogo').src = logoSrc;
  document.getElementById('brandLogo').src = logoSrc;
  document.getElementById('kapDate').value = todayIso();
  document.getElementById('boruDate').value = todayIso();
  document.getElementById('kkDate').value = todayIso();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  initAnnotEvents();
  setupGuards();
  await openDB();
  await restoreLocalDrafts();

  // Restore saved session if present
  try {
    const raw = localStorage.getItem('ice68_session');
    if (raw) {
      const s = JSON.parse(raw);
      // If developer hardcoded DEFAULT_API_URL in app.js, always sync it over empty/old URL
      if (DEFAULT_API_URL && s && !s.apiUrl) s.apiUrl = DEFAULT_API_URL;
      if (DEFAULT_API_URL && s && s.apiUrl && s.apiUrl !== DEFAULT_API_URL) {
        s.apiUrl = DEFAULT_API_URL;
        localStorage.setItem('ice68_session', JSON.stringify(s));
      }
      // Purge any legacy offlineMode session from earlier versions
      if (s && s.offlineMode) {
        localStorage.removeItem('ice68_session');
      } else if (s && s.apiUrl && s.pin) {
        session = s;
        document.getElementById('loginGate').classList.add('hidden');
        applyRoleUI();
        renderAllViews();
        syncDashboard(false);
        return;
      }
    }
  } catch (e) {}

  if (DEFAULT_API_URL) session.apiUrl = DEFAULT_API_URL;
  renderAllViews();
  setTimeout(() => document.getElementById('loginPin')?.focus(), 80);
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
