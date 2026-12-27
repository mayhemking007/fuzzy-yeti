// Restrict browser decoding to static PNG/JPEG resources with bounded dimensions.
export function coverPixels(data: Uint8Array<ArrayBuffer>, type: string) {
  const view = new DataView(data.buffer, data.byteOffset, data.length);
  if (
    type === "image/png" &&
    data.length >= 33 &&
    view.getUint32(0) === 0x89504e47 &&
    view.getUint32(4) === 0x0d0a1a0a &&
    view.getUint32(12) === 0x49484452
  ) {
    for (let i = 8; i + 12 <= data.length; i += 12 + view.getUint32(i)) {
      if (view.getUint32(i + 4) === 0x6163544c) return;
      if (view.getUint32(i + 4) === 0x49444154)
        return dimensions(view.getUint32(16), view.getUint32(20));
    }
  }
  if (
    type === "image/jpeg" &&
    data.length >= 12 &&
    view.getUint16(0) === 0xffd8
  ) {
    for (let i = 2; i + 9 < data.length && data[i] === 255;) {
      const marker = data[i + 1];
      if (marker >= 192 && marker <= 195)
        return dimensions(view.getUint16(i + 7), view.getUint16(i + 5));
      const size = view.getUint16(i + 2);
      if (size < 2 || marker === 218) return;
      i += 2 + size;
    }
  }
}
function dimensions(w: number, h: number) {
  if (w && h && w <= 8192 && h <= 8192 && w * h <= 25000000) return w * h;
}
export function raster(data: Uint8Array<ArrayBuffer>, type: string) {
  const pixels = coverPixels(data, type);
  return pixels && pixels <= 8000000 ? pixels : undefined;
}
