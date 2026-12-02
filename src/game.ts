export type Category = 'Makanan' | 'Minuman' | 'Sayur & Buah' | 'Mainan' | 'Alat Sekolah' | 'Kebutuhan Pokok';
export type ArtKind = 'bread' | 'biscuit' | 'chocolate' | 'candy' | 'noodles' | 'eggs' | 'rice' | 'chips' | 'water' | 'milk' | 'juice' | 'tea' | 'carrot' | 'spinach' | 'tomato' | 'potato' | 'apple' | 'banana' | 'orange' | 'car' | 'doll' | 'ball' | 'puzzle' | 'blocks' | 'notebook' | 'pencil' | 'eraser' | 'ruler' | 'sharpener' | 'crayons' | 'marker' | 'backpack' | 'sugar' | 'oil' | 'flour' | 'salt' | 'soap';
export interface Product { id: string; name: string; category: Category; price: number; sku: string; art: ArtKind; color: string; stock: number | null; image?: string; }
export interface CartLine { productId: string; qty: number; }
export interface CartItem extends CartLine { name: string; price: number; art: ArtKind; color: string; category: Category; stock: number | null; image?: string; }
export interface TransactionItem { productId: string; name: string; price: number; qty: number; art: ArtKind; }
export interface Transaction { id: string; number: string; date: string; playerId: string; player: string; mode: Mode; level: number; items: TransactionItem[]; total: number; received: number; change: number; totalCorrect: boolean; changeCorrect: boolean; totalAttempted: boolean; changeAttempted: boolean; points: number; isExample?: boolean; }
export interface Player { id: string; name: string; points: number; stars: number; scans: number; transactions: number; totalCorrect: number; changeCorrect: number; totalAttempts: number; changeAttempts: number; completedLevels: number[]; buyerLists: number; }
export type Mode = 'free' | 'challenge' | 'roleplay';
export type Page = 'home' | 'cashier' | 'buyer' | 'products' | 'qr' | 'history' | 'teacher' | 'settings';
export type LabelSize = 'small' | 'medium' | 'large';
export interface ShoppingOrder { buyerId: string; name: string; items: CartLine[]; }
export interface Settings { sound: boolean; volume: number; animations: boolean; quiz: boolean; difficulty: number; receiptWidth: '58' | '80' | 'A4'; storeName: string; teacherPin: string; }
export interface Game { version: number; products: Product[]; transactions: Transaction[]; players: Player[]; activePlayer: string; cart: CartLine[]; rewarded: string[]; shoppingList: CartLine[]; activeOrder: ShoppingOrder | null; mode: Mode; level: number; missionIndex: number; settings: Settings; }
export const CATEGORIES: Category[] = ['Makanan', 'Minuman', 'Sayur & Buah', 'Mainan', 'Alat Sekolah', 'Kebutuhan Pokok'];
export const CATEGORY_COLORS: Record<Category, string> = { 'Makanan': '#fff0d5', 'Minuman': '#e0f3ff', 'Sayur & Buah': '#e0f5e8', 'Mainan': '#f0e8ff', 'Alat Sekolah': '#e7edff', 'Kebutuhan Pokok': '#ffe9df' };
export const MODE_NAMES: Record<Mode, string> = { free: 'Mode Bebas', challenge: 'Mode Tantangan', roleplay: 'Mode Role Play' };
export const rupiah = (value: number) => 'Rp' + new Intl.NumberFormat('id-ID').format(Math.round(value));
export const plainMoney = (value: number) => new Intl.NumberFormat('id-ID').format(value);
export const dateLabel = (date: string) => new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
export const uid = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const qrValue = (product: Product) => `KSC1:${product.id}`;
export const decodeProduct = (text: string, products: Product[]) => { const value = text.trim(); return products.find(p => value === p.id || value === qrValue(p) || value.toUpperCase() === p.sku.toUpperCase()); };
export const cartItems = (cart: CartLine[], products: Product[]): CartItem[] => cart.flatMap(line => { const p = products.find(item => item.id === line.productId); return p ? [{ ...line, ...p }] : []; });
export const cartTotal = (items: CartItem[]) => items.reduce((sum, item) => sum + item.price * item.qty, 0);
export const emptyPlayer = (name: string, id = uid()): Player => ({ id, name, points: 0, stars: 0, scans: 0, transactions: 0, totalCorrect: 0, changeCorrect: 0, totalAttempts: 0, changeAttempts: 0, completedLevels: [], buyerLists: 0 });
const seed: [string, Category, number, ArtKind, string][] = [
 ['Roti', 'Makanan', 5000, 'bread', '#fff0d9'], ['Biskuit', 'Makanan', 4500, 'biscuit', '#ffeadb'], ['Cokelat', 'Makanan', 7500, 'chocolate', '#f0e5f9'], ['Permen', 'Makanan', 1000, 'candy', '#ffe6ed'], ['Mi Instan', 'Makanan', 3500, 'noodles', '#fff1d7'], ['Telur', 'Makanan', 2000, 'eggs', '#f4eedf'], ['Beras 1 kg', 'Makanan', 12000, 'rice', '#e6f2e7'], ['Makanan Ringan', 'Makanan', 5000, 'chips', '#fff0ce'],
 ['Air Mineral', 'Minuman', 3000, 'water', '#e4f5ff'], ['Susu', 'Minuman', 6000, 'milk', '#e7efff'], ['Jus Jeruk', 'Minuman', 5000, 'juice', '#fff0d6'], ['Teh Kemasan', 'Minuman', 4000, 'tea', '#eaf3dc'],
 ['Wortel', 'Sayur & Buah', 2500, 'carrot', '#fff0df'], ['Bayam', 'Sayur & Buah', 3000, 'spinach', '#e2f5e9'], ['Tomat', 'Sayur & Buah', 2000, 'tomato', '#ffe8e4'], ['Kentang', 'Sayur & Buah', 3000, 'potato', '#f6eedc'], ['Apel', 'Sayur & Buah', 4000, 'apple', '#ffe9e5'], ['Pisang', 'Sayur & Buah', 2500, 'banana', '#fff6d4'], ['Jeruk', 'Sayur & Buah', 3500, 'orange', '#fff0d9'],
 ['Mobil-mobilan', 'Mainan', 15000, 'car', '#e1f3ff'], ['Boneka', 'Mainan', 25000, 'doll', '#ffe7ef'], ['Bola', 'Mainan', 12000, 'ball', '#e3f4ed'], ['Puzzle', 'Mainan', 10000, 'puzzle', '#eee6ff'], ['Balok Susun', 'Mainan', 15000, 'blocks', '#fff0df'],
 ['Buku Tulis', 'Alat Sekolah', 5000, 'notebook', '#e4efff'], ['Pensil', 'Alat Sekolah', 2000, 'pencil', '#fff3ce'], ['Penghapus', 'Alat Sekolah', 1500, 'eraser', '#ffe8ef'], ['Penggaris', 'Alat Sekolah', 3000, 'ruler', '#e8f5df'], ['Pengserut', 'Alat Sekolah', 2500, 'sharpener', '#e8eaff'], ['Krayon', 'Alat Sekolah', 8000, 'crayons', '#fff0df'], ['Spidol', 'Alat Sekolah', 4000, 'marker', '#e6f4f6'], ['Tas Sekolah', 'Alat Sekolah', 45000, 'backpack', '#e9e6ff'],
 ['Beras 5 kg', 'Kebutuhan Pokok', 60000, 'rice', '#e7f0e0'], ['Gula', 'Kebutuhan Pokok', 14000, 'sugar', '#ffeadf'], ['Minyak Goreng', 'Kebutuhan Pokok', 18000, 'oil', '#fff4cf'], ['Tepung', 'Kebutuhan Pokok', 9000, 'flour', '#f0e9de'], ['Garam', 'Kebutuhan Pokok', 2500, 'salt', '#e6f0fa'], ['Sabun', 'Kebutuhan Pokok', 4500, 'soap', '#e8e4ff']
];
export const INITIAL_PRODUCTS: Product[] = seed.map(([name, category, price, art, color], i) => ({ id: `ksc-item-${String(i + 1).padStart(3, '0')}`, name, category, price, art, color, sku: `KSC-${String(i + 1).padStart(3, '0')}`, stock: 50 }));
export interface Mission { id: string; level: number; title: string; description: string; budget?: number; exact?: number; count?: number; minCount?: number; required?: Record<string, number>; fixedPayment?: number; needsChange?: boolean; }
export const MISSIONS: Mission[] = [
 { id: 'l1-a', level: 1, title: 'Jajan hemat, hati senang!', description: 'Pilih 2 barang atau lebih. Total belanja maksimal Rp10.000.', budget: 10000, minCount: 2 },
 { id: 'l1-b', level: 1, title: 'Bekal kecil untukmu', description: 'Beli 1 permen dan 1 pensil. Tidak lebih dari Rp10.000, ya!', budget: 10000, required: { 'ksc-item-004': 1, 'ksc-item-026': 1 } },
 { id: 'l2-a', level: 2, title: 'Siap-siap ke sekolah!', description: 'Belikan 2 buku tulis dan 3 pensil untuk temanmu.', required: { 'ksc-item-025': 2, 'ksc-item-026': 3 } },
 { id: 'l2-b', level: 2, title: 'Bekal sehat pilihanmu', description: 'Beli 1 roti, 1 susu, dan 1 apel. Pilih 2–3 jenis barang.', required: { 'ksc-item-001': 1, 'ksc-item-010': 1, 'ksc-item-017': 1 } },
 { id: 'l3-a', level: 3, title: 'Lima barang, satu misi!', description: 'Pilih tepat 5 barang dengan total kurang dari Rp50.000.', count: 5, budget: 49999 },
 { id: 'l3-b', level: 3, title: 'Keranjang penuh warna', description: 'Belanja tepat 4 barang. Anggaranmu Rp20.000.', count: 4, budget: 20000 },
 { id: 'l4-a', level: 4, title: 'Kembaliannya berapa, ya?', description: 'Beli 1 roti dan 1 susu. Bayar Rp20.000, lalu hitung kembaliannya!', required: { 'ksc-item-001': 1, 'ksc-item-010': 1 }, fixedPayment: 20000, needsChange: true },
 { id: 'l4-b', level: 4, title: 'Hitung uang kembalian', description: 'Beli 1 buku dan 1 pensil. Bayar dengan Rp50.000 dan hitung kembaliannya.', required: { 'ksc-item-025': 1, 'ksc-item-026': 1 }, fixedPayment: 50000, needsChange: true },
 { id: 'l5-a', level: 5, title: 'Pas dua puluh lima ribu!', description: 'Belanjakan tepat Rp25.000. Susun keranjangmu dengan cermat!', exact: 25000, budget: 25000 },
 { id: 'l5-b', level: 5, title: 'Jago atur anggaran', description: 'Pilih 3 barang atau lebih dengan anggaran Rp20.000.', minCount: 3, budget: 20000 }
];
export function missionProgress(mission: Mission, items: CartItem[], changeCorrect = false) {
 const total = cartTotal(items), count = items.reduce((n, i) => n + i.qty, 0), checks: { label: string; done: boolean }[] = [];
 if (mission.required) {
  Object.entries(mission.required).forEach(([id, qty]) => { const item = items.find(i => i.productId === id); checks.push({ label: `${qty} × ${item?.name ?? INITIAL_PRODUCTS.find(p => p.id === id)?.name ?? 'Barang misi'}`, done: item?.qty === qty }); });
  checks.push({ label: 'Hanya barang yang ada di misi', done: items.length > 0 && items.every(i => !!mission.required?.[i.productId]) });
 }
 if (mission.count) checks.push({ label: `Tepat ${mission.count} barang (${count}/${mission.count})`, done: count === mission.count });
 if (mission.minCount) checks.push({ label: `Minimal ${mission.minCount} barang (${count})`, done: count >= mission.minCount });
 if (mission.budget) checks.push({ label: `Total tidak lebih dari ${rupiah(mission.budget)}`, done: count > 0 && total <= mission.budget });
 if (mission.exact) checks.push({ label: `Total tepat ${rupiah(mission.exact)}`, done: total === mission.exact });
 if (mission.needsChange) checks.push({ label: 'Jawaban uang kembalian benar', done: changeCorrect });
 return { checks, complete: checks.length > 0 && checks.every(c => c.done), total, count };
}
export function initialGame(): Game {
 const now = Date.now();
 const makeExample = (n: number, rows: [number, number][], received: number): Transaction => { const items = rows.map(([i, qty]) => { const p = INITIAL_PRODUCTS[i]; return { productId: p.id, name: p.name, qty, price: p.price, art: p.art }; }); const total = items.reduce((s, i) => s + i.qty * i.price, 0); return { id: `contoh-${n}`, number: `DEMO-00${n}`, date: new Date(now - n * 3600000).toISOString(), playerId: 'contoh', player: n % 2 ? 'Siti' : 'Bima', mode: 'free', level: 1, items, total, received, change: received - total, totalCorrect: true, changeCorrect: true, totalAttempted: true, changeAttempted: true, points: 100, isExample: true }; };
 return { version: 3, products: INITIAL_PRODUCTS.map(p => ({ ...p })), players: [emptyPlayer('Bima', 'player-bima'), emptyPlayer('Siti', 'player-siti')], activePlayer: 'player-bima', transactions: [makeExample(1, [[24, 2], [25, 3], [26, 1]], 20000), makeExample(2, [[0, 1], [9, 1]], 15000), makeExample(3, [[16, 2], [17, 1]], 15000)], cart: [], rewarded: [], shoppingList: [], activeOrder: null, mode: 'free', level: 1, missionIndex: 0, settings: { sound: true, volume: 0.35, animations: true, quiz: true, difficulty: 1, receiptWidth: '80', storeName: 'Toko Ceria', teacherPin: '1234' } };
}
