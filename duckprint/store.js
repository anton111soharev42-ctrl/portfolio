/* Duck Print — общий слой данных для сайта, страницы фото и админки.
   ДЕМО: всё хранится в браузере (localStorage + IndexedDB).
   Для работы с реальными клиентами эти функции заменяются запросами к серверу (api.php) — интерфейс DP останется тем же. */
window.DP = (() => {
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch (e) { return false } }
  };

  /* ---------- фото по умолчанию (с Яндекс Карт) ---------- */
  const DEF = [
    ['p08', 'Фамилия + номер', 'works'], ['p04', 'Игровой номер', 'works'], ['p05', 'Шеврон', 'works'],
    ['p09', 'Комплект формы', 'works'], ['p06', 'DTF-печать', 'works'], ['p07', 'Тираж шевронов', 'works'],
    ['p01', 'Принт на футболке', 'works'], ['p10', 'Тираж для команды', 'works'], ['p02', 'Материалы', 'works'],
    ['p03', 'Шеврон клуба', 'works'],
    ['p11', 'Ориентир: шинный центр', 'route'], ['p12', 'Ориентир: Sportcourt', 'route'], ['p13', 'Ориентир: продуктовый магазин', 'route'],
    ['p14', 'Ориентир: пункт Ozon', 'route'], ['p15', 'Ориентир: ветклиника', 'route'], ['p16', 'Ориентир: «Додо Пицца»', 'route'],
    ['p17', 'Вход', 'route']
  ].map(([id, cap, cat], i) => ({ id, src: `img/${id}.jpg`, cap, cat, ts: -i, custom: false }));
  const CATS = { works: 'Работы', route: 'Как нас найти' };

  /* ---------- IndexedDB для загруженных фото ---------- */
  let dbp;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('IndexedDB недоступен'));
    const r = indexedDB.open('dakprint', 3);
    r.onupgradeneeded = () => { const d = r.result;
      if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('hero')) d.createObjectStore('hero', { keyPath: 'id' }) };
    r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); dbp = null }; res(d) };
    r.onerror = () => { dbp = null; rej(r.error) };
    /* базу держит открытой другая вкладка со старой версией сайта — не ждём вечно */
    r.onblocked = () => setTimeout(() => { dbp = null; rej(new Error('База занята другой вкладкой — закройте другие вкладки сайта и обновите страницу')) }, 2500);
  }));
  const txs = async (store, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store), q = fn(s); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error) }) };
  const tx = (mode, fn) => txs('photos', mode, fn);
  const urls = new Map();
  const blobUrl = (id, blob) => { if (!urls.has(id)) urls.set(id, URL.createObjectURL(blob)); return urls.get(id) };

  async function photos({ all = false } = {}) {
    const over = LS.get('dp_over', {});
    let up = [];
    try { up = await tx('readonly', s => s.getAll()) || [] } catch (e) { }
    const list = [
      ...up.map(p => ({ id: p.id, src: blobUrl(p.id, p.blob), cap: p.cap, cat: p.cat, ts: p.ts, custom: true, hidden: !!p.hidden })),
      ...DEF.map(p => ({ ...p, ...(over[p.id] || {}) }))
    ].sort((a, b) => b.ts - a.ts);
    return all ? list : list.filter(p => !p.hidden);
  }

  async function compress(file, max = 1600) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(r => c.toBlob(r, 'image/jpeg', .85));
  }
  async function addPhoto(file, cap, cat) {
    if (!/^image\//.test(file.type)) throw new Error('Это не изображение');
    const blob = await compress(file);
    const p = { id: 'u' + Date.now() + Math.random().toString(36).slice(2, 6), blob, cap: cap || '', cat: cat || 'works', ts: Date.now(), hidden: false };
    await tx('readwrite', s => s.put(p)); return p.id;
  }
  async function updatePhoto(id, patch) {
    if (id.startsWith('u')) { const p = await tx('readonly', s => s.get(id)); if (p) await tx('readwrite', s => s.put({ ...p, ...patch })) }
    else { const o = LS.get('dp_over', {}); o[id] = { ...(o[id] || {}), ...patch }; LS.set('dp_over', o) }
  }
  async function deletePhoto(id) { if (id.startsWith('u')) { await tx('readwrite', s => s.delete(id)); if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id) } } else await updatePhoto(id, { hidden: true }) }

  /* ---------- заявки ---------- */
  const requests = () => LS.get('dp_req', []);
  function addRequest(r) { const l = requests(); const o = { id: 'r' + Date.now(), ts: Date.now(), status: 'new', ...r }; l.unshift(o); if (!LS.set('dp_req', l)) throw new Error('Не удалось сохранить'); return o }
  function updateRequest(id, patch) { LS.set('dp_req', requests().map(r => r.id === id ? { ...r, ...patch } : r)) }
  function deleteRequest(id) {
    const r = requests().find(x => x.id === id);
    (r && r.files || []).forEach(f => txs('files', 'readwrite', s => s.delete(f.id)).catch(() => { }));
    LS.set('dp_req', requests().filter(r => r.id !== id))
  }

  /* ---------- карусель на первом экране: 6 слайдов, фото + подпись ---------- */
  const HERO_N = 6;
  const HERO_DEF = ['Фамилии и номера на игровую форму', 'Эмблемы клуба — DTF и шевроны', 'Спонсоры на груди и спине', 'Тиражи для целой команды', 'Вышивка и термотрансфер', 'Рюкзаки, сумки и не только'];
  async function hero() {
    const caps = LS.get('dp_hero', {});
    let imgs = [];
    try { imgs = await txs('hero', 'readonly', s => s.getAll()) || [] } catch (e) { }
    return Array.from({ length: HERO_N }, (_, i) => {
      const im = imgs.find(x => x.id === 'h' + i);
      return { i, cap: caps[i] != null ? caps[i] : HERO_DEF[i], src: im ? blobUrl('h' + i + ':' + im.ts, im.blob) : '' };
    });
  }
  async function setHeroImage(i, file) {
    if (!/^image\//.test(file.type)) throw new Error('Это не изображение');
    const blob = await compress(file, 1400);
    await txs('hero', 'readwrite', s => s.put({ id: 'h' + i, blob, ts: Date.now() }));
  }
  async function clearHeroImage(i) { await txs('hero', 'readwrite', s => s.delete('h' + i)) }
  function setHeroCap(i, cap) { const c = LS.get('dp_hero', {}); c[i] = String(cap).slice(0, 80); LS.set('dp_hero', c) }

  /* ---------- файлы клиента к заявке (макеты, логотипы, списки фамилий) ---------- */
  const FILE_MAX = 25 * 1024 * 1024, FILES_MAX = 10;
  async function saveFiles(list) {
    const out = [];
    for (const f of [...list].slice(0, FILES_MAX)) {
      if (f.size > FILE_MAX) throw new Error(`Файл «${f.name}» больше 25 МБ`);
      const meta = { id: 'f' + Date.now() + Math.random().toString(36).slice(2, 7), name: f.name, type: f.type || '', size: f.size };
      await txs('files', 'readwrite', s => s.put({ ...meta, blob: f }));
      out.push(meta);
    }
    return out;
  }
  async function getFile(id) { try { const f = await txs('files', 'readonly', s => s.get(id)); return f ? f.blob : null } catch (e) { return null } }

  /* ---------- пароль админки ---------- */
  async function hash(s) {
    const salt = 'dakprint:';
    if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') }
    let h = 5381; for (const ch of salt + s) h = (h * 33 ^ ch.charCodeAt(0)) >>> 0; return 'f' + h.toString(16);
  }
  async function checkPassword(pw) { const stored = LS.get('dp_pw', null); return (stored || await hash('admin')) === await hash(pw) }
  async function setPassword(pw) { LS.set('dp_pw', await hash(pw)) }
  const session = {
    get: () => { try { return sessionStorage.getItem('dp_auth') === '1' } catch (e) { return false } },
    set: v => { try { v ? sessionStorage.setItem('dp_auth', '1') : sessionStorage.removeItem('dp_auth') } catch (e) { } }
  };

  return { CATS, photos, addPhoto, updatePhoto, deletePhoto, requests, addRequest, updateRequest, deleteRequest, saveFiles, getFile, FILE_MAX, FILES_MAX, hero, setHeroImage, clearHeroImage, setHeroCap, HERO_DEF, checkPassword, setPassword, session };
})();
