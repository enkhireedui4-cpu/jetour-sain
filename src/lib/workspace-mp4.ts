export function isWorkspaceMp4(bytes: Buffer) {
  if (bytes.length < 24 || bytes.toString("ascii", 4, 8) !== "ftyp") return false;
  if (bytes.readUInt32BE() < 16) return false;
  let metadata = false;
  let media = false;
  let offset = 0;
  while (offset + 8 <= bytes.length) {
    const size = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const header = size === 1 ? 16 : 8;
    if (offset + header > bytes.length) return false;
    const length = size === 1 ? Number(bytes.readBigUInt64BE(offset + 8)) : size || bytes.length - offset;
    if (length < header || length > bytes.length - offset) return false;
    if (type === "moov" && length > header) metadata = true;
    if (type === "mdat" && length > header) media = true;
    offset += length;
  }
  return offset === bytes.length && metadata && media;
}

export function workspaceVideoRange(header: string, size: number): [number, number] | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2]) || size < 1) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return Number.isSafeInteger(start) && start < size && start <= end ? [start, end] : null;
}
