export function sanitizeUserId(uid: string): string {
  if (typeof uid !== 'string' || uid.length > 128 || !/^[A-Za-z0-9._-]+$/.test(uid) || uid === '.' || uid === '..') throw new Error('invalid user id');
  return uid;
}
export function sanitizeRelativePath(input: string): string {
  if (typeof input !== 'string' || !input || input.length > 512) throw new Error('invalid path');
  const parts = input.split('/');
  if (parts.length > 12 || parts.some(part => !part || part.length > 120 || /^\.+$/.test(part) || /[\\\x00-\x1f\x7f%]/.test(part))) throw new Error('invalid path');
  return parts.join('/');
}
export function sanitizeOptionalPrefix(input: string): string { return input === '' ? '' : sanitizeRelativePath(input.replace(/\/$/, '')) + '/'; }
export function buildUserBackupKey(uid: string, folderName: string, targetRelativePath: string, ext: 'webp' | 'jpg' | 'png'): string {
  const user = sanitizeUserId(uid), folder = sanitizeRelativePath(folderName), target = sanitizeRelativePath(targetRelativePath);
  if (folder.includes('/') || !['webp', 'jpg', 'png'].includes(ext)) throw new Error('invalid folder or extension');
  const clean = target.replace(/\.(?:webp|jpe?g|png|gif|heic|heif|bmp|tiff?|avif|mp4|mov|m4v|avi|webm|mkv)$/i, '');
  sanitizeRelativePath(clean);
  const key = `users/${user}/${folder}/${clean}.${ext}`;
  assertOwnedBackupKey(user, key);
  return key;
}
export function assertOwnedBackupKey(uid: string, key: string): void {
  const user = sanitizeUserId(uid);
  if (typeof key !== 'string' || !key.startsWith(`users/${user}/`) || key.length <= `users/${user}/`.length || key.length > 600 || /\.\.|\\|[\x00-\x1f\x7f]|\/\//.test(key)) throw new Error('invalid key');
}
export function assertValidAdminR2Key(key: string): void {
  if (typeof key !== 'string' || key.length > 600 || /\.\.|\\|[\x00-\x1f\x7f]|\/\//.test(key)) throw new Error('invalid key');
  const parts = key.split('/');
  if (parts.length < 3 || parts[0] !== 'users' || parts.slice(2).some(part => !part)) throw new Error('invalid key');
  sanitizeUserId(parts[1]);
}
export function detectImageMagic(bytes: Uint8Array): 'image/webp' | 'image/jpeg' | 'image/png' | null {
  if (bytes.length >= 12 && [82,73,70,70].every((v, i) => bytes[i] === v) && [87,69,66,80].every((v, i) => bytes[i + 8] === v)) return 'image/webp';
  if (bytes.length >= 3 && [255,216,255].every((v, i) => bytes[i] === v)) return 'image/jpeg';
  if (bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v)) return 'image/png';
  return null;
}
export function analyzeFolderSuggestions(prefix: string, folders: { name: string; count?: number }[], items: { name: string; size: number }[]): string[] {
  const suggestions: string[] = [];
  if (items.length >= 30) suggestions.push(`目前資料夾共有 ${items.length} 張照片，建議依子主題或年月再細分資料夾`);
  if (prefix === '' && items.length > 0) suggestions.push(`根目錄有 ${items.length} 張未歸類照片，建議移入分類或人物資料夾`);
  if (folders.length >= 25) suggestions.push(`此層子資料夾較多（${folders.length} 個），建議合併相似分類`);
  return suggestions;
}
