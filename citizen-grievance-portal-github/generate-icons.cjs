const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Create an uncompressed/deflated raw RGBA PNG
function createPng(width, height, r, g, b, a = 255) {
  // Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8); // 8 bits per channel
  ihdrData.writeUInt8(6, 9); // RGBA color type
  ihdrData.writeUInt8(0, 10); // compression
  ihdrData.writeUInt8(0, 11); // filter
  ihdrData.writeUInt8(0, 12); // interlace

  const ihdr = makeChunk('IHDR', ihdrData);

  // Raw image data with filter byte (0) per scanline
  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      
      // Calculate distance from center for a round municipal badge
      const cx = width / 2;
      const cy = height / 2;
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      const radius = width * 0.44;

      if (dist <= radius) {
        // Civic deep blue: #0369A1 (3, 105, 161)
        rawData[pixelOffset] = 3;
        rawData[pixelOffset + 1] = 105;
        rawData[pixelOffset + 2] = 161;
        rawData[pixelOffset + 3] = 255;

        // Inner circle
        if (dist <= radius * 0.6) {
          rawData[pixelOffset] = 191; // #BFE6F8
          rawData[pixelOffset + 1] = 230;
          rawData[pixelOffset + 2] = 248;
          rawData[pixelOffset + 3] = 255;
        }

        // Tricolor center dot: saffron
        if (dist <= radius * 0.25) {
          rawData[pixelOffset] = 255; // Saffron #FF9933
          rawData[pixelOffset + 1] = 153;
          rawData[pixelOffset + 2] = 51;
          rawData[pixelOffset + 3] = 255;
        }
      } else {
        // Transparent outside badge
        rawData[pixelOffset] = 0;
        rawData[pixelOffset + 1] = 0;
        rawData[pixelOffset + 2] = 0;
        rawData[pixelOffset + 3] = 0;
      }
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idat = makeChunk('IDAT', compressed);
  const iend = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function makeChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(12 + len);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);

  const crc = crc32(chunk.subarray(4, 8 + len));
  chunk.writeUInt32BE(crc, 8 + len);
  return chunk;
}

// CRC32 implementation
function crc32(buf) {
  let crc = 0 ^ -1;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

const table = new Int32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  table[i] = c;
}

const outDir = path.join(__dirname, 'public', 'icons');
fs.writeFileSync(path.join(outDir, 'icon-192.png'), createPng(192, 192, 3, 105, 161));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), createPng(512, 512, 3, 105, 161));
console.log('Icons generated successfully.');
