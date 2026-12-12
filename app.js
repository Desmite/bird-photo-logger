const DB_NAME = 'birdcollection';
const DB_VERSION = 2;
const STORE = 'kv';
const ORIGINALS = 'originals';
const DATA_KEY = 'data';
const nativeStore = typeof window !== 'undefined' && window.birdStore ? window.birdStore : null;

const els = {
  collectionView: document.getElementById('collectionView'),
  overviewView: document.getElementById('overviewView'),
  birdGrid: document.getElementById('birdGrid'),
  emptyCollection: document.getElementById('emptyCollection'),
  overviewGrid: document.getElementById('overviewGrid'),
  overviewSummary: document.getElementById('overviewSummary'),
  emptyOverview: document.getElementById('emptyOverview'),
  collectionCount: document.getElementById('collectionCount'),
  searchInput: document.getElementById('searchInput'),
  addBtn: document.getElementById('addBtn'),
  modal: document.getElementById('modal'),
  modalTitle: document.getElementById('modalTitle'),
  birdForm: document.getElementById('birdForm'),
  photoInput: document.getElementById('photoInput'),
  photoDrop: document.getElementById('photoDrop'),
  speciesInput: document.getElementById('speciesInput'),
  dateInput: document.getElementById('dateInput'),
  locationInput: document.getElementById('locationInput'),
  notesInput: document.getElementById('notesInput'),
  favInput: document.getElementById('favInput'),
  closeModal: document.getElementById('closeModal'),
  cancelBtn: document.getElementById('cancelBtn'),
  exportBtn: document.getElementById('exportBtn'),
  importBtn: document.getElementById('importBtn'),
  importInput: document.getElementById('importInput'),
  speciesList: document.getElementById('speciesList'),
  openFolderBtn: document.getElementById('openFolderBtn'),
  viewer: document.getElementById('viewer'),
  viewerTitle: document.getElementById('viewerTitle'),
  viewerMeta: document.getElementById('viewerMeta'),
  viewerImg: document.getElementById('viewerImg'),
  closeViewer: document.getElementById('closeViewer'),
  downloadOriginal: document.getElementById('downloadOriginal'),
  batchBtn: document.getElementById('batchBtn'),
  batchModal: document.getElementById('batchModal'),
  batchSub: document.getElementById('batchSub'),
  batchPicker: document.getElementById('batchPicker'),
  batchEditor: document.getElementById('batchEditor'),
  batchForm: document.getElementById('batchForm'),
  batchDrop: document.getElementById('batchDrop'),
  pickFilesBtn: document.getElementById('pickFilesBtn'),
  pickFolderBtn: document.getElementById('pickFolderBtn'),
  batchFilesInput: document.getElementById('batchFilesInput'),
  batchFolderInput: document.getElementById('batchFolderInput'),
  batchSpeciesAll: document.getElementById('batchSpeciesAll'),
  batchLocationAll: document.getElementById('batchLocationAll'),
  applyLocationAllBtn: document.getElementById('applyLocationAllBtn'),
  applyAllBtn: document.getElementById('applyAllBtn'),
  batchAddFilesBtn: document.getElementById('batchAddFilesBtn'),
  batchAddFolderBtn: document.getElementById('batchAddFolderBtn'),
  batchCount: document.getElementById('batchCount'),
  batchChips: document.getElementById('batchChips'),
  batchPreviewImg: document.getElementById('batchPreviewImg'),
  batchFileName: document.getElementById('batchFileName'),
  batchProgress: document.getElementById('batchProgress'),
  batchFormSub: document.getElementById('batchFormSub'),
  batchSpeciesInput: document.getElementById('batchSpeciesInput'),
  batchError: document.getElementById('batchError'),
  batchDateInput: document.getElementById('batchDateInput'),
  batchLocationInput: document.getElementById('batchLocationInput'),
  batchNotesInput: document.getElementById('batchNotesInput'),
  batchFavInput: document.getElementById('batchFavInput'),
  batchSkipBtn: document.getElementById('batchSkipBtn'),
  batchSaveNextBtn: document.getElementById('batchSaveNextBtn'),
  closeBatch: document.getElementById('closeBatch'),
};

const ICONS = {
  feather: '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.5" y2="16.5"/></svg>',
  camera: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.3-2h7l1.3 2h1.7A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><circle cx="12" cy="12.5" r="3.3"/></svg>',
};

const starSVG = filled => `<svg viewBox="0 0 24 24" width="18" height="18" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 2.6l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.9 6.1 20.4l1.2-6.6L2.5 9.6l6.6-.9z"/></svg>`;

let state = { birds: [] };
let editingId = null;
let pendingPhoto = null;
let pendingOriginalFile = null;
let searchTerm = '';
let viewerUrl = null;
let viewerToken = 0;
let viewerZoom = null;
let batchZoom = null;
let batchItems = [];
let batchBusy = false;
let batchKey = 0;
let batchTotal = 0;
let batchDone = 0;

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

function speciesKey(name) {
  return String(name || '').trim().toLowerCase();
}

function speciesCount() {
  return new Set(state.birds.map(b => speciesKey(b.species))).size;
}

function formatDate(value) {
  if (!value) return '';
  const d = new Date(value + 'T00:00:00');
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatBytes(bytes) {
  if (!bytes) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return (n >= 10 || i === 0 ? Math.round(n) : n.toFixed(1)) + ' ' + units[i];
}

function createZoom(container, img, controls, options) {
  const opts = options || {};
  const initialMode = opts.initial === 'actual' ? 'actual' : 'fit';
  const state = { scale: 1, tx: 0, ty: 0, fit: 1, naturalW: 0, naturalH: 0, dragging: false, lastX: 0, lastY: 0 };
  const maxScale = 6;

  function update() {
    img.style.transform = 'translate(' + state.tx + 'px, ' + state.ty + 'px) scale(' + state.scale + ')';
    const zoomed = state.scale > state.fit + 0.001;
    img.style.cursor = zoomed ? (state.dragging ? 'grabbing' : 'grab') : 'default';
    container.style.touchAction = zoomed ? 'none' : '';
    if (controls && controls.label) controls.label.textContent = Math.round(state.scale * 100) + '%';
  }

  function measure() {
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!nw || !nh) return false;
    state.naturalW = nw;
    state.naturalH = nh;
    img.style.width = nw + 'px';
    img.style.height = nh + 'px';
    img.style.marginLeft = (-nw / 2) + 'px';
    img.style.marginTop = (-nh / 2) + 'px';
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    state.fit = cw && ch ? Math.min(1, cw / nw, ch / nh) : 1;
    if (!isFinite(state.fit) || state.fit <= 0) state.fit = 1;
    return true;
  }

  function clamp() {
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    if (!cw || !ch || !state.naturalW || !state.naturalH) return;
    const contentW = state.naturalW * state.scale;
    const contentH = state.naturalH * state.scale;
    const maxX = Math.max(0, (contentW - cw) / 2);
    const maxY = Math.max(0, (contentH - ch) / 2);
    state.tx = Math.min(maxX, Math.max(-maxX, state.tx));
    state.ty = Math.min(maxY, Math.max(-maxY, state.ty));
  }

  function setScale(next, clientX, clientY) {
    if (!state.naturalW) return;
    const rect = container.getBoundingClientRect();
    const ax = typeof clientX === 'number' ? clientX - (rect.left + rect.width / 2) : 0;
    const ay = typeof clientY === 'number' ? clientY - (rect.top + rect.height / 2) : 0;
    const localX = (ax - state.tx) / state.scale;
    const localY = (ay - state.ty) / state.scale;
    const clamped = Math.min(maxScale, Math.max(state.fit, next));
    if (Math.abs(clamped - state.scale) < 1e-6) return;
    state.scale = clamped;
    state.tx = ax - localX * state.scale;
    state.ty = ay - localY * state.scale;
    clamp();
    update();
  }

  function fit() {
    state.scale = state.fit || 1;
    state.tx = 0;
    state.ty = 0;
    state.dragging = false;
    clamp();
    update();
  }

  function actual() {
    state.scale = 1;
    state.tx = 0;
    state.ty = 0;
    state.dragging = false;
    clamp();
    update();
  }

  function reset() {
    if (initialMode === 'actual') actual();
    else fit();
  }

  function zoomIn() {
    setScale(state.scale * 1.35);
  }

  function zoomOut() {
    setScale(state.scale / 1.35);
  }

  function onImageLoad() {
    if (!measure()) return;
    reset();
  }
  img.addEventListener('load', onImageLoad);
  if (img.complete && img.naturalWidth) {
    setTimeout(() => {
      if (img.complete && img.naturalWidth) onImageLoad();
    }, 0);
  }

  container.addEventListener('wheel', e => {
    if (!state.naturalW) return;
    const next = state.scale * Math.exp(-e.deltaY * 0.0015);
    if (state.scale <= state.fit + 0.001 && next <= state.scale) return;
    e.preventDefault();
    setScale(next, e.clientX, e.clientY);
  }, { passive: false });

  container.addEventListener('dblclick', e => {
    if (!state.naturalW) return;
    e.preventDefault();
    const atFit = Math.abs(state.scale - state.fit) < 0.002;
    if (atFit && state.fit < 0.999) setScale(1, e.clientX, e.clientY);
    else fit();
  });

  container.addEventListener('pointerdown', e => {
    if (state.scale <= state.fit + 0.001 || e.button !== 0) return;
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    if (container.setPointerCapture) {
      try {
        container.setPointerCapture(e.pointerId);
      } catch (err) {
        console.warn(err);
      }
    }
    update();
    e.preventDefault();
  });

  container.addEventListener('pointermove', e => {
    if (!state.dragging) return;
    state.tx += e.clientX - state.lastX;
    state.ty += e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    clamp();
    update();
    e.preventDefault();
  });

  function endDrag() {
    if (!state.dragging) return;
    state.dragging = false;
    update();
  }
  container.addEventListener('pointerup', endDrag);
  container.addEventListener('pointercancel', endDrag);

  if (controls) {
    if (controls.inBtn) controls.inBtn.addEventListener('click', zoomIn);
    if (controls.outBtn) controls.outBtn.addEventListener('click', zoomOut);
    if (controls.fitBtn) controls.fitBtn.addEventListener('click', fit);
    if (controls.resetBtn) controls.resetBtn.addEventListener('click', actual);
    if (controls.root) {
      controls.root.addEventListener('pointerdown', e => e.stopPropagation());
      controls.root.addEventListener('dblclick', e => e.stopPropagation());
      controls.root.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
    }
  }

  img.addEventListener('dragstart', e => e.preventDefault());
  update();

  return {
    reset,
    fit,
    actual,
    zoomIn,
    zoomOut,
    get scale() {
      return state.scale;
    },
  };
}

function normalizeBird(raw) {
  const photo = raw.photo || raw.thumb || (typeof raw.original === 'string' ? raw.original : '') || '';
  return {
    id: raw.id || uid(),
    species: String(raw.species || 'Unknown bird').trim() || 'Unknown bird',
    photo,
    fileName: raw.fileName || '',
    fileType: raw.fileType || '',
    fileSize: raw.fileSize || 0,
    date: raw.date || '',
    location: raw.location || '',
    notes: raw.notes || '',
    favourite: !!raw.favourite,
    createdAt: raw.createdAt || Date.now(),
  };
}

function enforceFavourites() {
  const seen = new Set();
  state.birds.forEach(b => {
    const key = speciesKey(b.species);
    if (b.favourite) {
      if (seen.has(key)) b.favourite = false;
      else seen.add(key);
    }
  });
}

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      if (!db.objectStoreNames.contains(ORIGINALS)) db.createObjectStore(ORIGINALS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbGetOriginal(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ORIGINALS, 'readonly');
    const req = tx.objectStore(ORIGINALS).get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbPutOriginal(id, blob) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ORIGINALS, 'readwrite');
    tx.objectStore(ORIGINALS).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDeleteOriginal(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ORIGINALS, 'readwrite');
    tx.objectStore(ORIGINALS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbReplaceOriginals(entries) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ORIGINALS, 'readwrite');
    const store = tx.objectStore(ORIGINALS);
    store.clear();
    entries.forEach(entry => store.put(entry.blob, entry.id));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('aborted'));
  });
}

async function storeGetState() {
  if (nativeStore) return nativeStore.getState();
  return idbGet(DATA_KEY);
}

async function storeSaveState(value) {
  if (nativeStore) return nativeStore.saveState(value);
  return idbSet(DATA_KEY, value);
}

async function storeGetOriginal(id) {
  if (nativeStore) {
    const result = await nativeStore.getOriginal(id);
    if (!result) return undefined;
    return new Blob([result.buffer], { type: result.type || '' });
  }
  return idbGetOriginal(id);
}

async function storePutOriginal(id, file) {
  if (nativeStore) {
    const buffer = await file.arrayBuffer();
    await nativeStore.putOriginal({
      id,
      name: file.name || '',
      type: file.type || '',
      buffer,
    });
    return;
  }
  return idbPutOriginal(id, file);
}

async function storeDeleteOriginal(id) {
  if (nativeStore) return nativeStore.deleteOriginal(id);
  return idbDeleteOriginal(id);
}

async function storeReplaceOriginals(entries) {
  if (nativeStore) {
    const payload = [];
    for (const entry of entries) {
      const buffer = await entry.blob.arrayBuffer();
      payload.push({
        id: entry.id,
        name: entry.blob.name || '',
        type: entry.blob.type || '',
        buffer,
      });
    }
    return nativeStore.replaceOriginals(payload);
  }
  return idbReplaceOriginals(entries);
}

function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.readAsDataURL(blob);
  });
}

function dataURLToBlob(dataURL) {
  try {
    const parts = dataURL.split(',');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : '';
    const binary = atob(parts[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch (err) {
    console.warn('Could not decode image data.', err);
    return null;
  }
}

async function save() {
  try {
    await storeSaveState(state);
  } catch (err) {
    console.error(err);
    alert('Your collection could not be saved. Export a backup and try again.');
  }
}

async function toggleFavourite(id) {
  const bird = state.birds.find(b => b.id === id);
  if (!bird) return;
  const key = speciesKey(bird.species);
  const makeFav = !bird.favourite;
  state.birds.forEach(b => {
    if (speciesKey(b.species) === key) b.favourite = b.id === id ? makeFav : false;
  });
  await save();
  render();
}

async function deleteBird(id) {
  const bird = state.birds.find(b => b.id === id);
  if (!bird) return;
  if (!confirm('Remove the photo of "' + bird.species + '"?')) return;
  state.birds = state.birds.filter(b => b.id !== id);
  try {
    await storeDeleteOriginal(id);
  } catch (err) {
    console.warn('Could not remove the stored original.', err);
  }
  await save();
  render();
}

function emptyMarkup(icon, title, text, showButton) {
  return (
    '<span class="empty-icon">' + (ICONS[icon] || ICONS.feather) + '</span>' +
    '<h2>' + title + '</h2>' +
    '<p>' + text + '</p>' +
    (showButton ? '<button class="btn btn-primary" id="emptyAddBtn" type="button">+ Add your first bird</button>' : '')
  );
}

function birdCard(bird) {
  const card = document.createElement('article');
  card.className = 'card';

  const media = document.createElement('div');
  media.className = 'card-media';
  media.tabIndex = 0;
  media.setAttribute('role', 'button');
  media.title = 'View the original photo';
  media.setAttribute('aria-label', 'View the original photo of ' + bird.species);
  const img = document.createElement('img');
  img.src = bird.photo;
  img.alt = bird.species;
  img.loading = 'lazy';
  media.appendChild(img);
  media.addEventListener('click', () => openViewer(bird.id));
  media.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openViewer(bird.id);
    }
  });

  if (bird.favourite) {
    const ribbon = document.createElement('span');
    ribbon.className = 'fav-ribbon';
    ribbon.textContent = 'Favourite';
    media.appendChild(ribbon);
  }

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.className = 'fav-btn' + (bird.favourite ? ' active' : '');
  favBtn.innerHTML = starSVG(bird.favourite);
  favBtn.title = bird.favourite ? 'Remove favourite' : 'Set as favourite for this species';
  favBtn.setAttribute('aria-label', favBtn.title);
  favBtn.addEventListener('click', e => {
    e.stopPropagation();
    toggleFavourite(bird.id);
  });
  media.appendChild(favBtn);

  const body = document.createElement('div');
  body.className = 'card-body';

  const species = document.createElement('h3');
  species.className = 'card-species';
  species.textContent = bird.species;
  body.appendChild(species);

  const metaParts = [];
  if (bird.date) metaParts.push(formatDate(bird.date));
  if (bird.location) metaParts.push(bird.location);
  if (metaParts.length) {
    const meta = document.createElement('p');
    meta.className = 'card-meta';
    meta.textContent = metaParts.join(' · ');
    body.appendChild(meta);
  }

  if (bird.notes) {
    const notes = document.createElement('p');
    notes.className = 'card-notes';
    notes.textContent = bird.notes;
    body.appendChild(notes);
  }

  const actions = document.createElement('div');
  actions.className = 'card-actions';
  const viewBtn = document.createElement('button');
  viewBtn.type = 'button';
  viewBtn.className = 'mini-btn';
  viewBtn.textContent = 'View';
  viewBtn.addEventListener('click', () => openViewer(bird.id));
  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'mini-btn';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openEdit(bird.id));
  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'mini-btn danger';
  delBtn.textContent = 'Delete';
  delBtn.addEventListener('click', () => deleteBird(bird.id));
  actions.append(viewBtn, editBtn, delBtn);
  body.appendChild(actions);

  card.append(media, body);
  return card;
}

function renderCollection() {
  const term = searchTerm.trim().toLowerCase();
  let birds = state.birds.slice();
  if (term) {
    birds = birds.filter(b =>
      (b.species + ' ' + (b.location || '') + ' ' + (b.notes || '')).toLowerCase().includes(term)
    );
  }
  birds.sort((a, b) => a.species.localeCompare(b.species) || (b.date || '').localeCompare(a.date || ''));

  els.birdGrid.innerHTML = '';
  birds.forEach(b => els.birdGrid.appendChild(birdCard(b)));

  const total = state.birds.length;
  els.collectionCount.textContent = term
    ? birds.length + ' of ' + total + ' photo' + (total === 1 ? '' : 's')
    : total + ' photo' + (total === 1 ? '' : 's') + ' · ' + speciesCount() + ' species';

  if (total === 0) {
    els.emptyCollection.innerHTML = emptyMarkup('feather', 'No birds yet', 'Add your first photographed bird to begin your collection.', true);
    els.emptyCollection.classList.remove('hidden');
    els.birdGrid.classList.add('hidden');
    const btn = document.getElementById('emptyAddBtn');
    if (btn) btn.addEventListener('click', openAdd);
  } else if (birds.length === 0) {
    els.emptyCollection.innerHTML = emptyMarkup('search', 'No matches', 'No birds match your search. Try another species, place or note.', false);
    els.emptyCollection.classList.remove('hidden');
    els.birdGrid.classList.add('hidden');
  } else {
    els.emptyCollection.classList.add('hidden');
    els.birdGrid.classList.remove('hidden');
  }
}

function overviewCard(group, fav) {
  const card = document.createElement('article');
  card.className = 'ov-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', 'View photos of ' + group.name);
  card.addEventListener('click', () => filterBySpecies(group.name));
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      filterBySpecies(group.name);
    }
  });

  const media = document.createElement('div');
  media.className = 'ov-media';

  if (fav) {
    const img = document.createElement('img');
    img.src = fav.photo;
    img.alt = group.name;
    img.loading = 'lazy';
    media.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'ov-placeholder';
    ph.innerHTML = ICONS.camera + '<span>No favourite yet</span>';
    media.appendChild(ph);
  }

  const body = document.createElement('div');
  body.className = 'ov-body';
  const species = document.createElement('h3');
  species.className = 'ov-species';
  species.textContent = group.name;
  const count = document.createElement('span');
  count.className = 'ov-count';
  count.textContent = group.birds.length + ' photo' + (group.birds.length === 1 ? '' : 's');
  body.append(species, count);

  card.append(media, body);
  return card;
}

function renderOverview() {
  const groupsMap = new Map();
  state.birds.forEach(b => {
    const key = speciesKey(b.species);
    if (!groupsMap.has(key)) groupsMap.set(key, { name: b.species, birds: [] });
    groupsMap.get(key).birds.push(b);
  });
  const groups = [...groupsMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  const favCount = groups.filter(g => g.birds.some(b => b.favourite)).length;

  els.overviewSummary.innerHTML =
    '<div class="stat"><b>' + groups.length + '</b><span>Species</span></div>' +
    '<div class="stat"><b>' + state.birds.length + '</b><span>Photos</span></div>' +
    '<div class="stat"><b>' + favCount + '</b><span>Favourites</span></div>';

  els.overviewGrid.innerHTML = '';
  groups.forEach(g => els.overviewGrid.appendChild(overviewCard(g, g.birds.find(b => b.favourite))));

  if (state.birds.length === 0) {
    els.emptyOverview.innerHTML = emptyMarkup('feather', 'Nothing to overview yet', 'Add a few birds and this page will show every species you have seen, with your favourite photograph.', false);
    els.emptyOverview.classList.remove('hidden');
    els.overviewGrid.classList.add('hidden');
    els.overviewSummary.classList.add('hidden');
  } else {
    els.emptyOverview.classList.add('hidden');
    els.overviewGrid.classList.remove('hidden');
    els.overviewSummary.classList.remove('hidden');
  }
}

function updateSpeciesDatalist() {
  const names = [...new Set([
    ...state.birds.map(b => b.species),
    ...batchItems.map(i => (i.species || '').trim()).filter(Boolean),
  ])].sort((a, b) => a.localeCompare(b));
  els.speciesList.innerHTML = '';
  names.forEach(n => {
    const opt = document.createElement('option');
    opt.value = n;
    els.speciesList.appendChild(opt);
  });
}

function render() {
  updateSpeciesDatalist();
  renderCollection();
  renderOverview();
}

function setView(view) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === view));
  els.collectionView.classList.toggle('hidden', view !== 'collection');
  els.overviewView.classList.toggle('hidden', view !== 'overview');
}

function filterBySpecies(name) {
  searchTerm = name;
  els.searchInput.value = name;
  setView('collection');
  renderCollection();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showPreview(src) {
  els.photoDrop.innerHTML = '';
  const img = document.createElement('img');
  img.src = src;
  img.alt = 'Selected photo preview';
  els.photoDrop.appendChild(img);
  els.photoDrop.classList.add('has-photo');
}

function resetPhotoPicker() {
  els.photoDrop.innerHTML =
    '<span class="photo-hint"><span class="hint-icon">' + ICONS.camera + '</span>Click or drop a photo here</span>';
  els.photoDrop.classList.remove('has-photo');
}

function compressImage(file, maxDim, quality) {
  const limit = maxDim || 1200;
  const q = quality || 0.82;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode failed'));
      img.onload = () => {
        const scale = Math.min(1, limit / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', q));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handlePhoto(file) {
  try {
    const source = isRawFile(file) ? await extractRawPreview(file) : file;
    const thumb = await compressImage(source);
    pendingPhoto = thumb;
    pendingOriginalFile = file;
    showPreview(thumb);
  } catch (err) {
    console.error(err);
    alert(isRawFile(file)
      ? 'Sorry, no preview could be read from that RAW file.'
      : 'Sorry, that image could not be read.');
  }
}

function openAdd() {
  editingId = null;
  pendingPhoto = null;
  pendingOriginalFile = null;
  els.modalTitle.textContent = 'Add a bird';
  els.birdForm.reset();
  els.photoInput.value = '';
  resetPhotoPicker();
  els.modal.classList.remove('hidden');
  document.body.classList.add('modal-open');
  setTimeout(() => els.speciesInput.focus(), 50);
}

function openEdit(id) {
  const bird = state.birds.find(b => b.id === id);
  if (!bird) return;
  editingId = id;
  pendingPhoto = null;
  pendingOriginalFile = null;
  els.modalTitle.textContent = 'Edit bird';
  els.birdForm.reset();
  els.photoInput.value = '';
  els.speciesInput.value = bird.species;
  els.dateInput.value = bird.date || '';
  els.locationInput.value = bird.location || '';
  els.notesInput.value = bird.notes || '';
  els.favInput.checked = !!bird.favourite;
  showPreview(bird.photo);
  els.modal.classList.remove('hidden');
  document.body.classList.add('modal-open');
  setTimeout(() => els.speciesInput.focus(), 50);
}

function closeModal() {
  els.modal.classList.add('hidden');
  if (els.viewer.classList.contains('hidden')) document.body.classList.remove('modal-open');
  editingId = null;
  pendingPhoto = null;
  pendingOriginalFile = null;
  els.photoInput.value = '';
}

async function openViewer(id) {
  const bird = state.birds.find(b => b.id === id);
  if (!bird) return;
  const token = ++viewerToken;
  const baseMeta = [formatDate(bird.date), bird.location].filter(Boolean).join(' · ');
  els.viewerTitle.textContent = bird.species;
  els.viewerMeta.textContent = baseMeta || 'Loading photo...';
  els.viewer.classList.remove('hidden');
  document.body.classList.add('modal-open');
  if (viewerZoom) viewerZoom.reset();
  if (viewerUrl) {
    URL.revokeObjectURL(viewerUrl);
    viewerUrl = null;
  }
  els.viewerImg.removeAttribute('src');
  els.viewerImg.alt = bird.species;
  els.downloadOriginal.setAttribute('aria-disabled', 'true');
  els.downloadOriginal.removeAttribute('href');

  try {
    const blob = await storeGetOriginal(id);
    if (token !== viewerToken) return;
    const rawOriginal = isRawFile({ name: bird.fileName, type: bird.fileType });
    let src = null;
    let meta = baseMeta;
    if (blob) {
      viewerUrl = URL.createObjectURL(blob);
      if (rawOriginal && bird.photo) {
        src = bird.photo;
        meta = [baseMeta, formatBytes(blob.size), 'raw · showing preview'].filter(Boolean).join(' · ');
      } else {
        src = viewerUrl;
        meta = [baseMeta, formatBytes(blob.size), 'original'].filter(Boolean).join(' · ');
      }
    } else if (bird.photo) {
      src = bird.photo;
      meta = [baseMeta, 'compressed copy (original unavailable)'].filter(Boolean).join(' · ');
    }
    els.viewerMeta.textContent = meta;
    if (src) {
      els.viewerImg.src = src;
      els.downloadOriginal.href = viewerUrl || src;
      els.downloadOriginal.download = bird.fileName || (bird.species.replace(/[^\w\-]+/g, '-') + '.jpg');
      els.downloadOriginal.removeAttribute('aria-disabled');
    }
  } catch (err) {
    console.error(err);
    if (token === viewerToken) {
      els.viewerMeta.textContent = [baseMeta, 'could not load original'].filter(Boolean).join(' · ');
    }
  }
}

function closeViewer() {
  viewerToken++;
  if (viewerZoom) viewerZoom.reset();
  els.viewer.classList.add('hidden');
  if (els.modal.classList.contains('hidden')) document.body.classList.remove('modal-open');
  els.viewerImg.removeAttribute('src');
  if (viewerUrl) {
    URL.revokeObjectURL(viewerUrl);
    viewerUrl = null;
  }
}

function fileDate(file) {
  const d = new Date(file.lastModified || Date.now());
  if (isNaN(d.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function readAscii(view, offset, length, len) {
  if (offset < 0 || offset + length > len) return '';
  let s = '';
  for (let i = 0; i < length; i++) {
    const c = view.getUint8(offset + i);
    if (c === 0) break;
    s += String.fromCharCode(c);
  }
  return s;
}

function readTiffIfd(view, ifdOffset, len, little) {
  if (ifdOffset < 0 || ifdOffset + 2 > len) return null;
  const count = view.getUint16(ifdOffset, little);
  const entries = [];
  for (let i = 0; i < count; i++) {
    const entry = ifdOffset + 2 + i * 12;
    if (entry + 12 > len) break;
    entries.push({
      tag: view.getUint16(entry, little),
      type: view.getUint16(entry + 2, little),
      num: view.getUint32(entry + 4, little),
      fieldOffset: entry + 8,
    });
  }
  return entries;
}

function readAsciiEntry(view, tiff, entry, len, little) {
  if (entry.type !== 2 || !entry.num) return '';
  let start;
  if (entry.num <= 4) start = entry.fieldOffset;
  else {
    const rel = view.getUint32(entry.fieldOffset, little);
    start = tiff + rel;
  }
  return readAscii(view, start, entry.num, len);
}

function exifDate(value) {
  const m = /^(\d{4}):(\d{2}):(\d{2})/.exec(value || '');
  return m ? m[1] + '-' + m[2] + '-' + m[3] : '';
}

function readExifDateFromTiff(view, tiff, len, little) {
  if (tiff + 8 > len || view.getUint16(tiff + 2, little) !== 0x2a) return '';
  const ifd0 = tiff + view.getUint32(tiff + 4, little);
  const entries = readTiffIfd(view, ifd0, len, little);
  if (!entries) return '';
  const exifEntry = entries.find(e => e.tag === 0x8769);
  if (exifEntry) {
    const exifIfd = tiff + view.getUint32(exifEntry.fieldOffset, little);
    const exifEntries = readTiffIfd(view, exifIfd, len, little);
    if (exifEntries) {
      const dt = exifEntries.find(e => e.tag === 0x9003) || exifEntries.find(e => e.tag === 0x9004);
      if (dt) {
        const d = exifDate(readAsciiEntry(view, tiff, dt, len, little));
        if (d) return d;
      }
    }
  }
  const dt0 = entries.find(e => e.tag === 0x0132);
  if (dt0) {
    const d = exifDate(readAsciiEntry(view, tiff, dt0, len, little));
    if (d) return d;
  }
  return '';
}

async function readExifDate(file) {
  try {
    const buffer = await file.slice(0, 262144).arrayBuffer();
    const view = new DataView(buffer);
    const len = buffer.byteLength;
    if (len < 8) return '';
    const first = view.getUint16(0);
    if (first === 0x4949 || first === 0x4d4d) {
      return readExifDateFromTiff(view, 0, len, first === 0x4949);
    }
    if (first !== 0xffd8) return '';
    let offset = 2;
    while (offset + 4 <= len) {
      if (view.getUint8(offset) !== 0xff) {
        offset++;
        continue;
      }
      const marker = view.getUint8(offset + 1);
      if (marker === 0xd8) {
        offset += 2;
        continue;
      }
      if (marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      const size = view.getUint16(offset + 2);
      if (size < 2) break;
      if (marker === 0xe1 && offset + 10 <= len && readAscii(view, offset + 4, 4, len) === 'Exif') {
        const tiff = offset + 10;
        const endian = view.getUint16(tiff);
        let little = null;
        if (endian === 0x4949) little = true;
        else if (endian === 0x4d4d) little = false;
        if (little !== null) {
          const d = readExifDateFromTiff(view, tiff, len, little);
          if (d) return d;
        }
      }
      offset += 2 + size;
    }
  } catch (err) {
    console.warn('Could not read the photo date.', err);
  }
  return '';
}

const RAW_EXTENSIONS = /\.(cr2|cr3|crw|nef|arw|dng|raf|orf|rw2|pef|srw|raw)$/i;

function isRawFile(file) {
  if (!file) return false;
  const name = file.name || file.fileName || '';
  const type = file.type || file.fileType || '';
  return RAW_EXTENSIONS.test(name) || /(x-canon-cr[23]|x-adobe-dng|image\/raw)/i.test(type);
}

function findJpegEnd(bytes, start) {
  const len = bytes.length;
  let i = start + 2;
  let sawFrame = false;
  while (i + 1 < len) {
    if (bytes[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = bytes[i + 1];
    if (marker === 0xff) {
      i++;
      continue;
    }
    if (marker === 0xd8) return -1;
    if (marker === 0xd9) return sawFrame ? i + 2 : -1;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    if (i + 3 >= len) return -1;
    const size = (bytes[i + 2] << 8) | bytes[i + 3];
    if (size < 2) return -1;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) sawFrame = true;
    if (marker === 0xda) {
      let j = i + 2 + size;
      while (j + 1 < len) {
        if (bytes[j] !== 0xff) {
          j++;
          continue;
        }
        const next = bytes[j + 1];
        if (next === 0xd9) return j + 2;
        if (next === 0x00) {
          j += 2;
          continue;
        }
        if (next >= 0xd0 && next <= 0xd7) {
          j += 2;
          continue;
        }
        break;
      }
      if (j + 1 >= len) return -1;
      i = j;
      continue;
    }
    i += 2 + size;
  }
  return -1;
}

function findLargestJpeg(bytes) {
  const len = bytes.length;
  let best = null;
  for (let i = 0; i + 3 < len; i++) {
    if (bytes[i] !== 0xff || bytes[i + 1] !== 0xd8 || bytes[i + 2] !== 0xff) continue;
    const end = findJpegEnd(bytes, i);
    if (end <= i) continue;
    const size = end - i;
    if (size < 1024) continue;
    if (!best || size > best.size) best = { start: i, end, size };
  }
  return best;
}

async function extractRawPreview(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const found = findLargestJpeg(bytes);
  if (!found) throw new Error('No embedded JPEG preview found in ' + (file.name || 'RAW file'));
  return new Blob([bytes.subarray(found.start, found.end)], { type: 'image/jpeg' });
}

function isImageFile(file) {
  if (isRawFile(file)) return true;
  return (file.type && file.type.startsWith('image/')) ||
    /\.(jpe?g|png|gif|webp|bmp|avif|heic|heif|tiff?)$/i.test(file.name || '');
}

function readDirectory(reader) {
  return new Promise((resolve, reject) => {
    const all = [];
    const step = () => reader.readEntries(batch => {
      if (!batch.length) {
        resolve(all);
        return;
      }
      all.push(...batch);
      step();
    }, reject);
    step();
  });
}

async function filesFromDataTransfer(dt) {
  const fallback = dt.files ? [...dt.files] : [];
  const entries = [];
  if (dt.items && dt.items.length) {
    for (const item of [...dt.items]) {
      if (item.kind === 'file' && typeof item.webkitGetAsEntry === 'function') {
        const entry = item.webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
    }
  }
  if (entries.length) {
    const files = [];
    const scan = async entry => {
      if (entry.isFile) {
        try {
          files.push(await new Promise((res, rej) => entry.file(res, rej)));
        } catch (err) {
          console.warn('Could not read a dropped file.', err);
        }
      } else if (entry.isDirectory) {
        try {
          const children = await readDirectory(entry.createReader());
          for (const child of children) await scan(child);
        } catch (err) {
          console.warn('Could not read a dropped folder.', err);
        }
      }
    };
    for (const entry of entries) await scan(entry);
    if (files.length) return files;
  }
  return fallback;
}

function currentBatchItem() {
  return batchItems.length ? batchItems[0] : null;
}

function updateBatchProgress() {
  const item = currentBatchItem();
  if (!item) {
    els.batchProgress.textContent = '';
    els.batchFormSub.textContent = '';
    return;
  }
  const position = Math.min(batchDone + 1, batchTotal || 1);
  els.batchProgress.textContent = 'Photo ' + position + ' of ' + batchTotal;
  els.batchFormSub.textContent = batchItems.length + ' left';
}

async function addBatchFiles(fileList) {
  const files = [...fileList].filter(isImageFile);
  if (!files.length) {
    alert('No image files were found.');
    return;
  }
  files.sort((a, b) =>
    (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, undefined, { numeric: true })
  );
  const hadItems = batchItems.length > 0;
  const bulkSpecies = els.batchSpeciesAll.value.trim();
  const bulkLocation = els.batchLocationAll.value.trim();
  const items = [];
  let failed = 0;
  for (const file of files) {
    let source = file;
    let previewBlob = null;
    if (isRawFile(file)) {
      try {
        previewBlob = await extractRawPreview(file);
        source = previewBlob;
      } catch (err) {
        console.warn('Could not read a RAW preview.', file.name, err);
        failed++;
        continue;
      }
    }
    items.push({
      key: 'b' + (++batchKey),
      file,
      previewBlob,
      url: URL.createObjectURL(source),
      species: bulkSpecies,
      date: fileDate(file),
      dateTouched: false,
      location: bulkLocation,
      notes: '',
      favourite: false,
    });
  }
  if (failed) {
    alert(failed + ' RAW file' + (failed === 1 ? '' : 's') + ' had no readable preview and were skipped.');
  }
  if (!items.length) return;
  batchItems.push(...items);
  batchTotal += items.length;
  if (!hadItems) {
    renderBatchCurrent();
    setTimeout(() => els.batchSpeciesInput.focus(), 50);
  } else {
    updateBatchCount();
    updateBatchProgress();
    updateSpeciesChips();
    updateSpeciesDatalist();
  }
  for (const item of items) {
    const exif = await readExifDate(item.file);
    if (exif && !item.dateTouched && batchItems.includes(item)) {
      item.date = exif;
      if (currentBatchItem() === item) els.batchDateInput.value = exif;
    }
  }
}

function renderBatchCurrent() {
  const item = currentBatchItem();
  if (!item) {
    els.batchPicker.classList.remove('hidden');
    els.batchEditor.classList.add('hidden');
    els.batchPreviewImg.removeAttribute('src');
    els.batchFileName.textContent = '';
    els.batchProgress.textContent = '';
    els.batchFormSub.textContent = '';
    updateBatchCount();
    updateSpeciesChips();
    return;
  }
  els.batchPicker.classList.add('hidden');
  els.batchEditor.classList.remove('hidden');
  if (batchZoom) batchZoom.reset();
  els.batchPreviewImg.src = item.url;
  els.batchPreviewImg.alt = item.file.name || 'Photo';
  els.batchFileName.textContent = item.file.name || '';
  els.batchSpeciesInput.value = item.species || '';
  els.batchSpeciesInput.classList.remove('invalid');
  els.batchError.classList.add('hidden');
  els.batchDateInput.value = item.date || '';
  els.batchLocationInput.value = item.location || '';
  els.batchNotesInput.value = item.notes || '';
  els.batchFavInput.checked = !!item.favourite;
  updateBatchProgress();
  updateBatchCount();
  updateSpeciesChips();
  updateSpeciesDatalist();
}

function updateBatchCount() {
  const n = batchItems.length;
  els.batchCount.textContent = n ? n + ' remaining' : '';
}

function updateSpeciesChips() {
  const names = [...new Set([
    ...state.birds.map(b => b.species),
    ...batchItems.map(i => (i.species || '').trim()).filter(Boolean),
  ])].sort((a, b) => a.localeCompare(b));
  els.batchChips.innerHTML = '';
  names.forEach(name => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = name;
    chip.title = 'Use "' + name + '" for this photo';
    chip.addEventListener('click', () => setCurrentSpecies(name));
    els.batchChips.appendChild(chip);
  });
  els.batchChips.classList.toggle('hidden', names.length === 0);
}

function setCurrentSpecies(name) {
  const item = currentBatchItem();
  if (!item) return;
  const value = (name || '').trim();
  item.species = value;
  els.batchSpeciesInput.value = value;
  els.batchSpeciesInput.classList.remove('invalid');
  els.batchError.classList.add('hidden');
  updateSpeciesDatalist();
  updateSpeciesChips();
}

function applySpeciesToAll(name) {
  let value = (name || '').trim();
  if (!value) value = els.batchSpeciesInput.value.trim();
  if (!value) {
    els.batchSpeciesAll.focus();
    return;
  }
  batchItems.forEach(item => { item.species = value; });
  if (currentBatchItem()) {
    els.batchSpeciesInput.value = value;
    els.batchSpeciesInput.classList.remove('invalid');
    els.batchError.classList.add('hidden');
  }
  els.batchSpeciesAll.value = value;
  updateSpeciesDatalist();
  updateSpeciesChips();
}

function applyLocationToAll(value) {
  let location = (value || '').trim();
  if (!location) location = els.batchLocationInput.value.trim();
  if (!location) {
    els.batchLocationAll.focus();
    return;
  }
  batchItems.forEach(item => { item.location = location; });
  if (currentBatchItem()) els.batchLocationInput.value = location;
  els.batchLocationAll.value = location;
}

function setBatchBusy(busy) {
  batchBusy = busy;
  [els.batchSaveNextBtn, els.batchSkipBtn, els.closeBatch, els.batchAddFilesBtn, els.batchAddFolderBtn, els.applyAllBtn].forEach(btn => {
    if (btn) btn.disabled = busy;
  });
}

async function saveCurrentAndNext() {
  if (batchBusy) return;
  const item = currentBatchItem();
  if (!item) return;
  const species = els.batchSpeciesInput.value.trim();
  if (!species) {
    els.batchSpeciesInput.classList.add('invalid');
    els.batchError.classList.remove('hidden');
    els.batchSpeciesInput.focus();
    return;
  }
  item.species = species;
  item.date = els.batchDateInput.value;
  item.dateTouched = true;
  item.location = els.batchLocationInput.value.trim();
  item.notes = els.batchNotesInput.value.trim();
  item.favourite = els.batchFavInput.checked;

  setBatchBusy(true);
  els.batchSaveNextBtn.textContent = 'Saving...';
  try {
    const thumb = await compressImage(item.previewBlob || item.file);
    const id = uid();
    await storePutOriginal(id, item.file);
    const bird = {
      id,
      species,
      photo: thumb,
      fileName: item.file.name || '',
      fileType: item.file.type || '',
      fileSize: item.file.size || 0,
      date: item.date || '',
      location: item.location,
      notes: item.notes,
      favourite: item.favourite,
      createdAt: Date.now(),
    };
    if (bird.favourite) {
      const key = speciesKey(species);
      state.birds.forEach(b => {
        if (speciesKey(b.species) === key) b.favourite = false;
      });
    }
    state.birds.push(bird);
    await save();
    batchItems.shift();
    batchDone++;
    try {
      URL.revokeObjectURL(item.url);
    } catch (err) {
      console.warn(err);
    }
    render();
  } catch (err) {
    console.error('Could not save this photo.', err);
    alert('Could not save this photo. Try again, or skip it.');
    setBatchBusy(false);
    els.batchSaveNextBtn.textContent = 'Save & next';
    return;
  }
  setBatchBusy(false);
  els.batchSaveNextBtn.textContent = 'Save & next';
  if (!batchItems.length) {
    closeBatch(true);
    return;
  }
  renderBatchCurrent();
  els.batchSpeciesInput.focus();
  els.batchSpeciesInput.select();
}

function skipCurrent() {
  if (batchBusy) return;
  const item = currentBatchItem();
  if (!item) return;
  batchItems.shift();
  batchDone++;
  try {
    URL.revokeObjectURL(item.url);
  } catch (err) {
    console.warn(err);
  }
  if (!batchItems.length) {
    closeBatch(true);
    return;
  }
  renderBatchCurrent();
  els.batchSpeciesInput.focus();
}

function openBatch() {
  els.batchModal.classList.remove('hidden');
  document.body.classList.add('modal-open');
  renderBatchCurrent();
  updateSpeciesChips();
  setTimeout(() => {
    if (batchItems.length) els.batchSpeciesInput.focus();
    else els.pickFilesBtn.focus();
  }, 50);
}

function closeBatch(force) {
  if (batchBusy) return;
  if (!force && batchItems.length) {
    const count = batchItems.length;
    if (!confirm('Close batch import? ' + count + ' unsaved photo' + (count === 1 ? '' : 's') + ' will be discarded.')) return;
  }
  clearBatch();
  els.batchModal.classList.add('hidden');
  if (els.modal.classList.contains('hidden') && els.viewer.classList.contains('hidden')) {
    document.body.classList.remove('modal-open');
  }
}

function clearBatch() {
  batchItems.forEach(item => {
    try {
      URL.revokeObjectURL(item.url);
    } catch (err) {
      console.warn(err);
    }
  });
  batchItems = [];
  batchTotal = 0;
  batchDone = 0;
  if (batchZoom) batchZoom.reset();
  els.batchSpeciesAll.value = '';
  els.batchLocationAll.value = '';
  els.batchSpeciesInput.value = '';
  els.batchSpeciesInput.classList.remove('invalid');
  els.batchError.classList.add('hidden');
  els.batchDateInput.value = '';
  els.batchLocationInput.value = '';
  els.batchNotesInput.value = '';
  els.batchFavInput.checked = false;
  els.batchPreviewImg.removeAttribute('src');
  els.batchFileName.textContent = '';
  els.batchProgress.textContent = '';
  els.batchFormSub.textContent = '';
  els.batchPicker.classList.remove('hidden');
  els.batchEditor.classList.add('hidden');
  els.batchSub.textContent = 'Select photos or a folder, then confirm details for each.';
  updateBatchCount();
  updateSpeciesChips();
  updateSpeciesDatalist();
}

async function handleSubmit(e) {
  e.preventDefault();
  const species = els.speciesInput.value.trim();
  if (!species) {
    els.speciesInput.focus();
    return;
  }
  const existing = editingId ? state.birds.find(b => b.id === editingId) : null;
  if (!existing && !pendingPhoto) {
    alert('Please choose a photo for this bird.');
    return;
  }

  const targetId = existing ? existing.id : uid();

  if (pendingOriginalFile) {
    try {
      await storePutOriginal(targetId, pendingOriginalFile);
    } catch (err) {
      console.error(err);
      alert('The original photo could not be saved. Your device may be out of storage space.');
      return;
    }
  }

  let bird;
  if (existing) {
    bird = existing;
    bird.species = species;
    bird.date = els.dateInput.value;
    bird.location = els.locationInput.value.trim();
    bird.notes = els.notesInput.value.trim();
    bird.favourite = els.favInput.checked;
    if (pendingPhoto) bird.photo = pendingPhoto;
    if (pendingOriginalFile) {
      bird.fileName = pendingOriginalFile.name || '';
      bird.fileType = pendingOriginalFile.type || '';
      bird.fileSize = pendingOriginalFile.size || 0;
    }
  } else {
    bird = {
      id: targetId,
      species,
      photo: pendingPhoto,
      fileName: pendingOriginalFile ? pendingOriginalFile.name || '' : '',
      fileType: pendingOriginalFile ? pendingOriginalFile.type || '' : '',
      fileSize: pendingOriginalFile ? pendingOriginalFile.size || 0 : 0,
      date: els.dateInput.value,
      location: els.locationInput.value.trim(),
      notes: els.notesInput.value.trim(),
      favourite: els.favInput.checked,
      createdAt: Date.now(),
    };
    state.birds.push(bird);
  }

  if (bird.favourite) {
    const key = speciesKey(species);
    state.birds.forEach(b => {
      if (b.id !== bird.id && speciesKey(b.species) === key) b.favourite = false;
    });
  }

  await save();
  closeModal();
  render();
}

async function exportData() {
  const label = els.exportBtn.textContent;
  els.exportBtn.disabled = true;
  els.exportBtn.textContent = 'Exporting...';
  try {
    const birds = [];
    for (const b of state.birds) {
      let original = null;
      try {
        const blob = await storeGetOriginal(b.id);
        if (blob) original = await blobToDataURL(blob);
      } catch (err) {
        console.warn('Could not include an original in the export.', err);
      }
      birds.push(Object.assign({}, b, { original }));
    }
    const payload = JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), birds }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bird-collection-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    els.exportBtn.disabled = false;
    els.exportBtn.textContent = label;
  }
}

async function importData(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || !Array.isArray(parsed.birds)) throw new Error('Invalid file');
    if (state.birds.length && !confirm('This will replace your current collection. Continue?')) return;

    const birds = [];
    const originals = [];
    for (const raw of parsed.birds) {
      if (!raw || typeof raw.species !== 'string') continue;
      const bird = normalizeBird(raw);
      if (!bird.photo) continue;
      let blob = null;
      if (typeof raw.original === 'string' && raw.original) blob = dataURLToBlob(raw.original);
      if (!blob) blob = dataURLToBlob(bird.photo);
      if (blob) {
        originals.push({ id: bird.id, blob });
        if (!bird.fileSize) bird.fileSize = blob.size;
      }
      birds.push(bird);
    }

    await storeReplaceOriginals(originals);
    state.birds = birds;
    enforceFavourites();
    await save();
    render();
  } catch (err) {
    console.error(err);
    alert('That file could not be imported. Please choose a valid Bird Collection export.');
  }
}

async function boot() {
  render();
  try {
    const data = await storeGetState();
    if (data && Array.isArray(data.birds)) {
      state = { birds: data.birds.map(normalizeBird) };
      enforceFavourites();
      render();
    }
  } catch (err) {
    console.warn('Could not read saved data.', err);
  }
}

document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
els.addBtn.addEventListener('click', openAdd);
els.searchInput.addEventListener('input', e => {
  searchTerm = e.target.value;
  renderCollection();
});

els.photoDrop.addEventListener('click', () => els.photoInput.click());
els.photoDrop.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    els.photoInput.click();
  }
});
els.photoInput.addEventListener('change', e => {
  const file = e.target.files && e.target.files[0];
  if (file) handlePhoto(file);
  e.target.value = '';
});
els.photoDrop.addEventListener('dragover', e => e.preventDefault());
els.photoDrop.addEventListener('drop', e => {
  e.preventDefault();
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (file && isImageFile(file)) handlePhoto(file);
});

els.birdForm.addEventListener('submit', handleSubmit);
els.closeModal.addEventListener('click', closeModal);
els.cancelBtn.addEventListener('click', closeModal);
els.modal.addEventListener('mousedown', e => {
  if (e.target === els.modal) closeModal();
});

els.closeViewer.addEventListener('click', closeViewer);
els.viewer.addEventListener('mousedown', e => {
  if (e.target === els.viewer) closeViewer();
});

els.batchBtn.addEventListener('click', openBatch);
els.pickFilesBtn.addEventListener('click', () => els.batchFilesInput.click());
els.pickFolderBtn.addEventListener('click', () => els.batchFolderInput.click());
els.batchAddFilesBtn.addEventListener('click', () => els.batchFilesInput.click());
els.batchAddFolderBtn.addEventListener('click', () => els.batchFolderInput.click());
els.batchFilesInput.addEventListener('change', e => {
  const files = e.target.files ? [...e.target.files] : [];
  e.target.value = '';
  if (files.length) addBatchFiles(files);
});
els.batchFolderInput.addEventListener('change', e => {
  const files = e.target.files ? [...e.target.files] : [];
  e.target.value = '';
  if (files.length) addBatchFiles(files);
});
els.applyAllBtn.addEventListener('click', () => applySpeciesToAll(els.batchSpeciesAll.value));
els.batchSpeciesAll.addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    applySpeciesToAll(els.batchSpeciesAll.value);
  }
});
els.applyLocationAllBtn.addEventListener('click', () => applyLocationToAll(els.batchLocationAll.value));
els.batchLocationAll.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    applyLocationToAll(els.batchLocationAll.value);
  }
});
els.batchSaveNextBtn.addEventListener('click', saveCurrentAndNext);
els.batchSkipBtn.addEventListener('click', skipCurrent);
els.closeBatch.addEventListener('click', () => closeBatch());
els.batchModal.addEventListener('mousedown', e => {
  if (e.target === els.batchModal) closeBatch();
});
els.batchSpeciesInput.addEventListener('input', e => {
  const item = currentBatchItem();
  if (item) item.species = e.target.value;
  e.target.classList.remove('invalid');
  els.batchError.classList.add('hidden');
});
els.batchSpeciesInput.addEventListener('change', () => {
  updateSpeciesDatalist();
  updateSpeciesChips();
});
els.batchDateInput.addEventListener('input', e => {
  const item = currentBatchItem();
  if (item) {
    item.date = e.target.value;
    item.dateTouched = true;
  }
});
els.batchLocationInput.addEventListener('input', e => {
  const item = currentBatchItem();
  if (item) item.location = e.target.value;
});
els.batchNotesInput.addEventListener('input', e => {
  const item = currentBatchItem();
  if (item) item.notes = e.target.value;
});
els.batchFavInput.addEventListener('change', e => {
  const item = currentBatchItem();
  if (item) item.favourite = e.target.checked;
});
els.batchForm.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault();
    saveCurrentAndNext();
    return;
  }
  if (e.target === els.batchSpeciesInput || e.target.tagName === 'TEXTAREA') return;
  e.preventDefault();
  saveCurrentAndNext();
});
['dragenter', 'dragover'].forEach(type => {
  els.batchDrop.addEventListener(type, e => {
    e.preventDefault();
    els.batchDrop.classList.add('dragging');
  });
});
['dragleave', 'dragend'].forEach(type => {
  els.batchDrop.addEventListener(type, () => els.batchDrop.classList.remove('dragging'));
});
els.batchDrop.addEventListener('drop', async e => {
  e.preventDefault();
  els.batchDrop.classList.remove('dragging');
  const files = await filesFromDataTransfer(e.dataTransfer);
  if (files.length) addBatchFiles(files);
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!els.batchModal.classList.contains('hidden')) closeBatch();
  else if (!els.viewer.classList.contains('hidden')) closeViewer();
  else if (!els.modal.classList.contains('hidden')) closeModal();
});

els.exportBtn.addEventListener('click', exportData);
els.importBtn.addEventListener('click', () => els.importInput.click());
els.importInput.addEventListener('change', importData);

if (nativeStore && els.openFolderBtn) {
  els.openFolderBtn.classList.remove('hidden');
  els.openFolderBtn.addEventListener('click', () => nativeStore.openLibrary());
}

viewerZoom = createZoom(document.querySelector('.viewer-media'), els.viewerImg, {
  root: document.getElementById('viewerZoom'),
  inBtn: document.getElementById('viewerZoomIn'),
  outBtn: document.getElementById('viewerZoomOut'),
  fitBtn: document.getElementById('viewerZoomFit'),
  resetBtn: document.getElementById('viewerZoomReset'),
  label: document.getElementById('viewerZoomReset'),
}, { initial: 'actual' });

batchZoom = createZoom(document.querySelector('.batch-photo'), els.batchPreviewImg, {
  root: document.getElementById('batchZoom'),
  inBtn: document.getElementById('batchZoomIn'),
  outBtn: document.getElementById('batchZoomOut'),
  fitBtn: document.getElementById('batchZoomFit'),
  resetBtn: document.getElementById('batchZoomReset'),
  label: document.getElementById('batchZoomReset'),
}, { initial: 'fit' });

document.addEventListener('keydown', e => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  let zoom = null;
  if (!els.viewer.classList.contains('hidden')) zoom = viewerZoom;
  else if (!els.batchModal.classList.contains('hidden')) zoom = batchZoom;
  if (!zoom) return;
  if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    zoom.zoomIn();
  } else if (e.key === '-' || e.key === '_') {
    e.preventDefault();
    zoom.zoomOut();
  } else if (e.key === '0') {
    e.preventDefault();
    zoom.fit();
  } else if (e.key === '1') {
    e.preventDefault();
    zoom.actual();
  }
});

boot();
