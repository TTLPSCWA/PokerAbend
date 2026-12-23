// Bildköpfe ohne Abhängigkeiten lesen: null = kein lesbares Bild dieser Art. Liegt hier, weil die 3D-Stufe des Dockerfile nur diesen Ordner und
// zwei einzelne Skripte kopiert (test/image-build.test.js).

/** WebP: Abmessungen, Transparenz, Animation und ob die Datei so lang ist, wie ihr Kopf sagt */
export function webpInfo(b) {
  if (b.length < 30 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const complete = b.readUInt32LE(4) + 8 === b.length;
  switch (b.toString('latin1', 12, 16)) {
    case 'VP8X': return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3), alpha: !!(b[20] & 0x10), animated: !!(b[20] & 0x02), complete };
    case 'VP8 ':
      if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return null;
      return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff, alpha: false, animated: false, complete };
    case 'VP8L': {
      if (b[20] !== 0x2f) return null;
      const bits = b.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1, alpha: !!((bits >>> 28) & 1), animated: false, complete };
    }
    default: return null;
  }
}
const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');
/** PNG: Abmessungen und ob Transparenz möglich ist */
export function pngInfo(b) {
  if (b.length < 33 || !b.subarray(0, 8).equals(PNG_SIGNATURE) || b.readUInt32BE(8) !== 13 || b.toString('latin1', 12, 16) !== 'IHDR') return null;
  const type = b[25];
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), alpha: type === 4 || type === 6 || b.includes(Buffer.from('tRNS')) };
}
