export const MAX_IMAGE_DATA_LENGTH = 600000;
export function isValidImageData(value: unknown): value is string {
 return typeof value === 'string' && value.startsWith('data:image/') && value.length <= MAX_IMAGE_DATA_LENGTH;
}
export function loadImage(src: string): Promise<HTMLImageElement> {
 return new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Gambar belum dapat dimuat.'));
  img.src = src;
 });
}
export async function processImageFile(file: File): Promise<string> {
 if (!file.type.startsWith('image/')) throw new Error('File harus berupa gambar (PNG, JPG, atau WebP).');
 if (file.size > 5 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 5 MB. Gunakan gambar yang lebih kecil, ya.');
 const url = URL.createObjectURL(file);
 try {
  const img = await loadImage(url);
  const maxSide = 320;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia di perangkat ini.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
  if (!isValidImageData(dataUrl)) throw new Error('Gambar hasil olahan terlalu besar. Coba gambar lain, ya.');
  return dataUrl;
 } finally {
  URL.revokeObjectURL(url);
 }
}
