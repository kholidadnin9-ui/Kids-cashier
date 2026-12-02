import { useCallback, useEffect, useRef, useState } from 'react';
import { cartItems, cartTotal, decodeProduct, emptyPlayer, initialGame, MISSIONS, missionProgress, rupiah, uid, type Game, type Mode, type Player, type Product, type Settings, type Transaction } from './game';
import { configureAudio, playSound } from './sound';
import { isValidImageData } from './image';
export type Notify = (message: string, tone?: 'success' | 'info' | 'hint', action?: { label: string; run: () => void }) => void;
const STORAGE_KEY = 'kids-smart-cashier-v3';
function loadGame(): Game {
 try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
   const data = JSON.parse(raw) as Game;
   if (data.version === 3 && Array.isArray(data.products) && Array.isArray(data.players) && data.players.length && Array.isArray(data.transactions) && data.settings && Array.isArray(data.cart)) {
    if (!data.settings.teacherPin) data.settings.teacherPin = '1234';
    return data;
   }
  }
 } catch { /* Start safely if local data is unavailable. */ }
 return initialGame();
}
export function parseBackup(text: string): Game {
 const data = JSON.parse(text) as Partial<Game>;
 const natural = (value: unknown, fallback = 0) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
 const fail = () => { throw new Error('File ini bukan cadangan KIDS SMART CASHIER yang valid. Pilih file JSON dari tombol Cadangkan data.'); };
 if (data.version !== 3 || !Array.isArray(data.products) || !Array.isArray(data.players) || !Array.isArray(data.transactions) || !data.products.length || !data.players.length || data.products.length > 2000 || data.players.length > 500 || data.transactions.length > 10000) return fail();
 const ids = new Set<string>(), skus = new Set<string>();
 const products: Product[] = data.products.map(p => {
  if (!p || typeof p.id !== 'string' || !p.id || typeof p.name !== 'string' || !p.name.trim() || typeof p.sku !== 'string' || !p.sku.trim() || !Number.isSafeInteger(p.price) || p.price < 0 || p.price > 100000000 || ids.has(p.id) || skus.has(p.sku.toUpperCase()) || !['Makanan','Minuman','Sayur & Buah','Mainan','Alat Sekolah','Kebutuhan Pokok'].includes(p.category)) return fail();
  ids.add(p.id); skus.add(p.sku.toUpperCase());
  return { id: p.id, name: p.name.slice(0,50), sku: p.sku.slice(0,24), category: p.category, price: p.price, art: typeof p.art === 'string' ? p.art : 'bread', color: typeof p.color === 'string' && /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#e6f3ec', stock: p.stock === null ? null : natural(p.stock), image: isValidImageData(p.image) ? p.image : undefined };
 });
 const playerIds = new Set<string>();
 const players = data.players.map(p => {
  if (!p || typeof p.id !== 'string' || playerIds.has(p.id) || typeof p.name !== 'string' || !p.name.trim()) return fail(); playerIds.add(p.id);
  return { ...emptyPlayer(p.name.slice(0,30), p.id), points: natural(p.points), stars: natural(p.stars), scans: natural(p.scans), transactions: natural(p.transactions), totalCorrect: natural(p.totalCorrect), changeCorrect: natural(p.changeCorrect), totalAttempts: natural(p.totalAttempts), changeAttempts: natural(p.changeAttempts), buyerLists: natural(p.buyerLists), completedLevels: Array.isArray(p.completedLevels) ? [...new Set(p.completedLevels.filter(l => Number.isInteger(l) && l >= 1 && l <= 5))] : [] };
 });
 const transactions: Transaction[] = data.transactions.map(t => {
  if (!t || typeof t.id !== 'string' || typeof t.player !== 'string' || typeof t.number !== 'string' || !Array.isArray(t.items) || !t.items.length || typeof t.date !== 'string' || !Number.isFinite(Date.parse(t.date))) return fail();
  const items = t.items.map(i => { if (!i || typeof i.productId !== 'string' || typeof i.name !== 'string' || !Number.isSafeInteger(i.price) || i.price < 0 || !Number.isSafeInteger(i.qty) || i.qty < 1) return fail(); return { productId: i.productId, name: i.name, price: i.price, qty: i.qty, art: typeof i.art === 'string' ? i.art : 'bread' }; });
  const total = cartTotal(items.map(i => ({ ...i, category: 'Makanan', color: '#e6f3ec', stock: null }))), received = natural(t.received);
  if (received < total) return fail();
  return { id: t.id, number: t.number, date: t.date, playerId: typeof t.playerId === 'string' ? t.playerId : 'contoh', player: t.player, mode: ['free','challenge','roleplay'].includes(t.mode) ? t.mode : 'free', level: Math.min(5, Math.max(1, natural(t.level,1))), items, total, received, change: received-total, totalCorrect: Boolean(t.totalCorrect), changeCorrect: Boolean(t.changeCorrect), totalAttempted: Boolean(t.totalAttempted), changeAttempted: Boolean(t.changeAttempted), points: natural(t.points), isExample: Boolean(t.isExample) };
 });
 const cleanLines = (lines: unknown) => { if (!Array.isArray(lines)) return []; const seen = new Set<string>(); return lines.flatMap(line => { if (!line || typeof line.productId !== 'string' || seen.has(line.productId)) return []; const p = products.find(p => p.id === line.productId); if (!p || p.stock === 0) return []; seen.add(p.id); return [{ productId: p.id, qty: Math.max(1, Math.min(natural(line.qty,1), p.stock ?? 99, 99)) }]; }); };
 const cart = cleanLines(data.cart), shoppingList = cleanLines(data.shoppingList), defaults = initialGame();
 const activePlayer = typeof data.activePlayer === 'string' && playerIds.has(data.activePlayer) ? data.activePlayer : players[0].id;
 const order = data.activeOrder && typeof data.activeOrder.name === 'string' && playerIds.has(data.activeOrder.buyerId) ? { buyerId: data.activeOrder.buyerId, name: data.activeOrder.name, items: cleanLines(data.activeOrder.items) } : null;
 const s = data.settings ?? defaults.settings;
 return { version: 3, products, players, transactions, activePlayer, cart, shoppingList, rewarded: Array.isArray(data.rewarded) ? [...new Set(data.rewarded.filter(id => cart.some(i => i.productId === id)))] : [], activeOrder: order?.items.length ? order : null, mode: ['free','challenge','roleplay'].includes(data.mode ?? '') ? data.mode! : 'free', level: Math.min(5,Math.max(1,natural(data.level,1))), missionIndex: data.missionIndex === 1 ? 1 : 0, settings: { sound: typeof s.sound === 'boolean' ? s.sound : true, animations: typeof s.animations === 'boolean' ? s.animations : true, quiz: typeof s.quiz === 'boolean' ? s.quiz : true, volume: typeof s.volume === 'number' && Number.isFinite(s.volume) ? Math.min(1,Math.max(0,s.volume)) : .35, difficulty: Math.min(5,Math.max(1,natural(s.difficulty,1))), receiptWidth: ['58','80','A4'].includes(s.receiptWidth) ? s.receiptWidth : '80', storeName: typeof s.storeName === 'string' && s.storeName.trim() ? s.storeName.slice(0,30) : 'Toko Ceria', teacherPin: typeof s.teacherPin === 'string' && s.teacherPin.trim() ? s.teacherPin.trim() : '1234' } };
}
export function useGame(notify: Notify) {
 const [game, setGame] = useState<Game>(loadGame);
 const ref = useRef(game);
 const [storageOk, setStorageOk] = useState(true);
 const [lastScan, setLastScan] = useState<{ product: Product; time: number } | null>(null);
 const notifyRef = useRef(notify); notifyRef.current = notify;
 const checkoutLock = useRef(false);
 const update = useCallback((fn: (current: Game) => Game) => { const next = fn(ref.current); ref.current = next; setGame(next); }, []);
 useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(game)); setStorageOk(true); } catch { setStorageOk(false); } }, [game]);
 useEffect(() => { configureAudio(game.settings.sound, game.settings.volume); }, [game.settings.sound, game.settings.volume]);
 const player = game.players.find(p => p.id === game.activePlayer) ?? game.players[0];
 const items = cartItems(game.cart, game.products);
 const total = cartTotal(items);
 const mission = MISSIONS.filter(m => m.level === game.level)[game.missionIndex % 2] ?? MISSIONS[0];
 const choosePlayer = (name: string) => {
  const clean = name.trim().slice(0, 30); if (!clean) return null;
  let chosen = ref.current.players.find(p => p.name.toLocaleLowerCase('id-ID') === clean.toLocaleLowerCase('id-ID'));
  if (!chosen) { chosen = emptyPlayer(clean); const p = chosen; update(g => ({ ...g, players: [...g.players, p] })); }
  const id = chosen.id; update(g => ({ ...g, activePlayer: id, ...(g.activePlayer !== id ? { cart: [], rewarded: [] } : {}) })); return chosen;
 };
 const setSettings = (patch: Partial<Settings>) => update(g => ({ ...g, settings: { ...g.settings, ...patch } }));
 const addProduct = (idOrCode: string) => {
  const current = ref.current, product = decodeProduct(idOrCode, current.products);
  if (!product) { notifyRef.current('QR ini belum terdaftar di tokomu. Coba pilih barang dari katalog, ya!', 'hint'); return false; }
  const old = current.cart.find(i => i.productId === product.id), quantity = old?.qty ?? 0;
  if (product.stock !== null && quantity >= product.stock) { notifyRef.current(`${product.name} sedang habis. Yuk, pilih barang lain!`, 'hint'); return false; }
  if (quantity >= 99) { notifyRef.current('Wah, sudah 99 barang! Selesaikan transaksi ini dulu, ya.', 'hint'); return false; }
  const rewarded = current.rewarded.includes(product.id), bonus = rewarded ? 0 : 10;
  update(g => ({ ...g, cart: old ? g.cart.map(i => i.productId === product.id ? { ...i, qty: i.qty + 1 } : i) : [...g.cart, { productId: product.id, qty: 1 }], rewarded: rewarded ? g.rewarded : [...g.rewarded, product.id], players: g.players.map(p => p.id === g.activePlayer ? { ...p, points: p.points + bonus, scans: p.scans + 1 } : p) }));
  setLastScan({ product, time: Date.now() }); playSound('scan');
  notifyRef.current(`${product.name} masuk keranjang!${bonus ? ' +10 poin' : ''}`); return true;
 };
 const setQuantity = (id: string, qty: number) => {
  const p = ref.current.products.find(p => p.id === id); if (!p) return;
  const amount = Math.max(0, Math.min(p.stock ?? 99, 99, Math.round(qty)));
  if (p.stock !== null && qty > p.stock) notifyRef.current(`Stok ${p.name} tinggal ${p.stock}. Jumlah sudah disesuaikan, ya.`, 'info');
  update(g => ({ ...g, cart: amount ? g.cart.some(i => i.productId === id) ? g.cart.map(i => i.productId === id ? { ...i, qty: amount } : i) : [...g.cart, { productId: id, qty: amount }] : g.cart.filter(i => i.productId !== id) }));
 };
 const removeProduct = (id: string) => { const old = ref.current.cart.find(i => i.productId === id); update(g => ({ ...g, cart: g.cart.filter(i => i.productId !== id) })); if (old) notifyRef.current('Barang dikeluarkan dari keranjang.', 'info', { label: 'Urungkan', run: () => update(g => ({ ...g, cart: g.cart.some(i => i.productId === id) ? g.cart.map(i => i.productId === id ? { ...i, qty: Math.max(i.qty, old.qty) } : i) : [...g.cart, old] })) }); };
 const clearCart = () => { const old = ref.current.cart; update(g => ({ ...g, cart: [] })); notifyRef.current('Keranjang siap diisi kembali.', 'info', { label: 'Urungkan', run: () => update(g => ({ ...g, cart: old.filter(i => ref.current.products.some(p => p.id === i.productId)) })) }); };
 const setMode = (mode: Mode) => update(g => ({ ...g, mode }));
 const startMission = (level: number, next = false) => { const choices = MISSIONS.filter(m => m.level === level); const currentIndex = choices.findIndex(m => m.id === mission.id); const index = next ? (currentIndex + 1) % choices.length : Math.max(0, currentIndex); update(g => ({ ...g, mode: 'challenge', level, missionIndex: index, cart: [], rewarded: [], settings: { ...g.settings, difficulty: level } })); };
 const saveProduct = (product: Product): string | null => {
  if (!product.name.trim() || !product.sku.trim()) return 'Nama dan kode barang perlu diisi, ya.';
  if (!Number.isSafeInteger(product.price) || product.price < 0 || product.price > 100000000) return 'Gunakan harga Rupiah tanpa angka desimal.';
  if (ref.current.products.some(p => p.id !== product.id && p.sku.toLowerCase() === product.sku.trim().toLowerCase())) return 'Kode SKU ini sudah dipakai barang lain. Gunakan kode yang unik.';
  if (product.stock !== null && (!Number.isSafeInteger(product.stock) || product.stock < 0)) return 'Stok harus berupa angka bulat nol atau lebih.';
  if (product.image !== undefined && !isValidImageData(product.image)) return 'Gambar tidak didukung atau terlalu besar. Gunakan gambar maksimal 5 MB.';
  const exists = ref.current.products.some(p => p.id === product.id);
  const clean = { ...product, name: product.name.trim(), sku: product.sku.trim().toUpperCase(), image: product.image || undefined };
  const limit = (lines: Game['cart']) => lines.map(i => i.productId === clean.id && clean.stock !== null ? { ...i, qty: Math.min(i.qty, clean.stock) } : i).filter(i => i.qty > 0);
  const adjusted = [...ref.current.cart, ...ref.current.shoppingList].some(i => i.productId === clean.id && clean.stock !== null && i.qty > clean.stock);
  update(g => ({ ...g, products: exists ? g.products.map(p => p.id === clean.id ? clean : p) : [...g.products, clean], cart: limit(g.cart), shoppingList: limit(g.shoppingList) }));
  notifyRef.current(`${clean.name} tersimpan. QR dan harga ikut diperbarui!${adjusted ? ' Jumlah di keranjang disesuaikan dengan stok.' : ''}`); return null;
 };
 const deleteProducts = (ids: string[]) => {
  const removed = ref.current.products.filter(p => ids.includes(p.id)), oldCart = ref.current.cart.filter(i => ids.includes(i.productId)), oldList = ref.current.shoppingList.filter(i => ids.includes(i.productId));
  update(g => ({ ...g, products: g.products.filter(p => !ids.includes(p.id)), cart: g.cart.filter(i => !ids.includes(i.productId)), shoppingList: g.shoppingList.filter(i => !ids.includes(i.productId)) }));
  notifyRef.current(`${removed.length} barang dihapus.`, 'info', { label: 'Urungkan', run: () => update(g => ({ ...g, products: [...g.products, ...removed.filter(p => !g.products.some(x => x.id === p.id))], cart: [...g.cart, ...oldCart.filter(i => !g.cart.some(x => x.productId === i.productId))], shoppingList: [...g.shoppingList, ...oldList.filter(i => !g.shoppingList.some(x => x.productId === i.productId))] })) });
 };
 const setShoppingQuantity = (id: string, qty: number) => { const p = ref.current.products.find(p => p.id === id); if (!p) return; const amount = Math.max(0, Math.min(qty, p.stock ?? 99, 99)); update(g => ({ ...g, shoppingList: amount ? g.shoppingList.some(i => i.productId === id) ? g.shoppingList.map(i => i.productId === id ? { ...i, qty: amount } : i) : [...g.shoppingList, { productId: id, qty: amount }] : g.shoppingList.filter(i => i.productId !== id) })); };
 const handoverOrder = () => { const g = ref.current; if (!g.shoppingList.length) return false; const buyer = g.players.find(p => p.id === g.activePlayer)!; update(s => ({ ...s, activeOrder: { buyerId: buyer.id, name: buyer.name, items: s.shoppingList.map(i => ({ ...i })) }, shoppingList: [], cart: [], rewarded: [], mode: 'roleplay' })); playSound('coin'); notifyRef.current(`Pesanan ${buyer.name} siap! Sekarang giliran kasir memindai barang.`); return true; };
 const checkout = (received: number, totalCorrect: boolean, changeCorrect: boolean, totalAttempted: boolean, changeAttempted: boolean): Transaction | null => {
  const g = ref.current, lines = cartItems(g.cart, g.products), amount = cartTotal(lines);
  if (checkoutLock.current || !lines.length) return null;
  if (!Number.isSafeInteger(received) || received < amount) { notifyRef.current('Uangnya belum cukup. Coba pilih nominal lain atau hitung kekurangannya, ya.', 'hint'); return null; }
  const progress = missionProgress(mission, lines, changeCorrect);
  if (g.mode === 'challenge' && !progress.complete) { notifyRef.current('Misi belum selesai. Lihat petunjuk hijau di atas keranjang, ya!', 'hint'); return null; }
  if (mission.fixedPayment && g.mode === 'challenge' && received !== mission.fixedPayment) { notifyRef.current(`Untuk misi ini, gunakan uang ${rupiah(mission.fixedPayment)}.`, 'hint'); return null; }
  checkoutLock.current = true;
  const currentPlayer = g.players.find(p => p.id === g.activePlayer)!;
  const bonus = 20 + (totalCorrect ? 20 : 0) + (changeCorrect ? 30 : 0) + (g.mode === 'challenge' ? 50 : 0);
  const orderDone = g.activeOrder && g.activeOrder.items.every(i => lines.some(l => l.productId === i.productId && l.qty >= i.qty));
  const tx: Transaction = { id: uid(), number: `KSC-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${uid().slice(0, 5).toUpperCase()}`, date: new Date().toISOString(), playerId: currentPlayer.id, player: currentPlayer.name, mode: g.mode, level: g.level, items: lines.map(({ productId, name, price, qty, art }) => ({ productId, name, price, qty, art })), total: amount, received, change: received - amount, totalCorrect, changeCorrect, totalAttempted, changeAttempted, points: g.rewarded.length * 10 + bonus };
  update(s => ({ ...s, transactions: [tx, ...s.transactions], cart: [], rewarded: [], activeOrder: orderDone ? null : s.activeOrder, products: s.products.map(p => { const line = lines.find(i => i.productId === p.id); return line && p.stock !== null ? { ...p, stock: Math.max(0, p.stock - line.qty) } : p; }), players: s.players.map(p => {
   if (p.id === s.activePlayer) return { ...p, points: p.points + bonus, transactions: p.transactions + 1, stars: p.stars + (s.mode === 'challenge' ? 3 : 1), totalCorrect: p.totalCorrect + Number(totalCorrect), changeCorrect: p.changeCorrect + Number(changeCorrect), totalAttempts: p.totalAttempts + Number(totalAttempted), changeAttempts: p.changeAttempts + Number(changeAttempted), completedLevels: s.mode === 'challenge' ? [...new Set([...p.completedLevels, s.level])] : p.completedLevels };
   if (orderDone && p.id === s.activeOrder?.buyerId) return { ...p, buyerLists: p.buyerLists + 1 }; return p;
  }) }));
  playSound('success'); setTimeout(() => { checkoutLock.current = false; }, 350); return tx;
 };
 const resetData = (scope: 'all' | 'progress' | 'examples') => { if (scope === 'examples') update(g => ({ ...g, transactions: g.transactions.filter(t => !t.isExample) })); else if (scope === 'all') update(() => initialGame()); else update(g => ({ ...g, transactions: [], players: [emptyPlayer('Bima', 'player-bima')], activePlayer: 'player-bima', cart: [], rewarded: [], shoppingList: [], activeOrder: null })); notifyRef.current(scope === 'examples' ? 'Data contoh sudah dibersihkan. Siap bermain sungguhan!' : 'Data berhasil direset. Petualangan baru menanti!'); };
  const clearOrder = () => update(g => ({ ...g, activeOrder: null }));
  const addStudent = (name: string): Player | null => {
   const clean = name.trim().slice(0, 30);
   if (!clean) { notifyRef.current('Nama siswa belum diisi.', 'hint'); return null; }
   if (ref.current.players.some(p => p.name.toLocaleLowerCase('id-ID') === clean.toLocaleLowerCase('id-ID'))) { notifyRef.current(`Nama siswa "${clean}" sudah ada. Gunakan nama yang berbeda atau tambahkan inisial.`, 'hint'); return null; }
   const newPlayer = emptyPlayer(clean);
   update(g => ({ ...g, players: [...g.players, newPlayer] }));
   notifyRef.current(`Siswa ${clean} berhasil ditambahkan!`);
   return newPlayer;
  };
  const renameStudent = (id: string, newName: string): boolean => {
   const clean = newName.trim().slice(0, 30);
   if (!clean) { notifyRef.current('Nama siswa tidak boleh kosong.', 'hint'); return false; }
   if (ref.current.players.some(p => p.id !== id && p.name.toLocaleLowerCase('id-ID') === clean.toLocaleLowerCase('id-ID'))) { notifyRef.current(`Nama "${clean}" sudah digunakan siswa lain.`, 'hint'); return false; }
   update(g => ({
    ...g,
    players: g.players.map(p => p.id === id ? { ...p, name: clean } : p),
    transactions: g.transactions.map(t => t.playerId === id ? { ...t, player: clean } : t),
    activeOrder: g.activeOrder?.buyerId === id ? { ...g.activeOrder, name: clean } : g.activeOrder
   }));
   notifyRef.current(`Nama siswa berhasil diubah menjadi ${clean}.`);
   return true;
  };
  const deleteStudent = (id: string): boolean => {
   const g = ref.current;
   const target = g.players.find(p => p.id === id);
   if (!target) return false;
   if (g.players.length <= 1) { notifyRef.current('Minimal harus ada 1 siswa di toko.', 'hint'); return false; }
   const remaining = g.players.filter(p => p.id !== id);
   const nextActive = g.activePlayer === id ? remaining[0].id : g.activePlayer;
   const cartReset = g.activePlayer === id ? { cart: [], rewarded: [] } : {};
   update(current => ({
    ...current,
    players: current.players.filter(p => p.id !== id),
    activePlayer: nextActive,
    ...cartReset,
    activeOrder: current.activeOrder?.buyerId === id ? null : current.activeOrder
   }));
   notifyRef.current(`Siswa ${target.name} berhasil dihapus.`);
   return true;
  };
  const deleteTransaction = (id: string): boolean => {
   const old = ref.current.transactions.find(t => t.id === id);
   if (!old) return false;
   update(g => ({ ...g, transactions: g.transactions.filter(t => t.id !== id) }));
   notifyRef.current(`Transaksi ${old.number} dihapus dari riwayat.`, 'info', { label: 'Urungkan', run: () => update(g => ({ ...g, transactions: g.transactions.some(t => t.id === id) ? g.transactions : [old, ...g.transactions] })) });
   return true;
  };
  const clearTransactions = (): boolean => {
   const old = ref.current.transactions;
   if (!old.length) return false;
   update(g => ({ ...g, transactions: [] }));
   notifyRef.current(`${old.length} transaksi dihapus dari riwayat.`, 'info', { label: 'Urungkan', run: () => update(g => ({ ...g, transactions: g.transactions.length ? g.transactions : old })) });
   return true;
  };
  return { game, update, player, items, total, mission, storageOk, lastScan, choosePlayer, setSettings, addProduct, setQuantity, removeProduct, clearCart, setMode, startMission, saveProduct, deleteProducts, setShoppingQuantity, handoverOrder, checkout, resetData, clearOrder, addStudent, renameStudent, deleteStudent, deleteTransaction, clearTransactions };
}
export type GameAPI = ReturnType<typeof useGame>;
export function downloadBackup(game: Game) { const blob = new Blob([JSON.stringify(game, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'kids-smart-cashier-backup.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); }
