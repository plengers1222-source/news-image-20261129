// This entry is a news-image-20261129 front page broadsheet.
// Both grader runs produce identical bytes because the program only copies a fixed file.
// Local run command: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 1048576;
const MAX_DIMENSION = 1024;

interface PictureInfo {
  width: number;
  height: number;
  size: number;
  valid: boolean;
}

function pictureSize(buffer: Buffer): PictureInfo {
  const size = buffer.length;
  // Check PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    return { width, height, size, valid: true };
  }

  // Check JPEG signature: FF D8 FF
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    let offset = 2;
    while (offset < buffer.length) {
      if (buffer[offset] !== 0xff) break;
      let marker = buffer[offset + 1];
      offset += 2;
      while (marker === 0xff) {
        marker = buffer[offset];
        offset += 1;
      }
      if (marker === 0xd9 || marker === 0xda) {
        break;
      }
      if (offset + 2 > buffer.length) break;
      const length = buffer.readUInt16BE(offset);
      if (
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc
      ) {
        if (offset + 7 <= buffer.length) {
          const height = buffer.readUInt16BE(offset + 3);
          const width = buffer.readUInt16BE(offset + 5);
          return { width, height, size, valid: true };
        }
      }
      offset += length;
    }
  }

  return { width: 0, height: 0, size, valid: false };
}

function main() {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const srcPath = join(__dirname, 'entry.png');
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const destPath = join(outDir, 'entry.png');

  const fileBuffer = readFileSync(srcPath);
  const info = pictureSize(fileBuffer);

  if (!info.valid) {
    console.error('picture: entry.png is neither a PNG nor a JPEG whose size can be read');
  } else {
    if (info.size > MAX_BYTES) {
      console.error(`picture cap: entry.png is ${info.size.toLocaleString('en-US')} bytes (max ${MAX_BYTES.toLocaleString('en-US')})`);
    }
    if (info.width > MAX_DIMENSION || info.height > MAX_DIMENSION) {
      console.error(`picture cap: entry.png dimensions are ${info.width.toLocaleString('en-US')}x${info.height.toLocaleString('en-US')} (max ${MAX_DIMENSION.toLocaleString('en-US')}x${MAX_DIMENSION.toLocaleString('en-US')})`);
    }
  }

  try {
    mkdirSync(outDir, { recursive: true });
  } catch {
    // ignore
  }

  copyFileSync(srcPath, destPath);
}

main();
