/**
 * 与 packages/pipeline/export_shards.py 完全一致的 FNV-1a 32-bit 分片哈希。
 * 返回 '00'..'ff' 共 256 个静态分片编号。
 */
export function fnv1aShard(username: string): string {
  const bytes = new TextEncoder().encode(username.trim().toLowerCase());
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h & 0xff).toString(16).padStart(2, '0');
}
