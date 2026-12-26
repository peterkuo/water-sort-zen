// Original minimalist glass-tubes icon for Water Sort (water-sort-zen).
// Zero external dependencies; renders anti-aliased PNGs with Node zlib.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function hex(c) {
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
}

function mix(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k
  ];
}

function sdfRoundedRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// Capsule-bottom test tube SDF (flat rim at top, semicircular bottom)
function sdfTube(px, py, cx, topY, bottomY, halfW) {
  if (py < topY) {
    return sdfRoundedRect(px, py, cx, (topY + bottomY) * 0.5, halfW, (bottomY - topY) * 0.5, 0);
  }
  const cyBottom = bottomY - halfW;
  if (py >= cyBottom) {
    return Math.hypot(px - cx, py - cyBottom) - halfW;
  }
  return Math.abs(px - cx) - halfW;
}

const BG = hex(0x345747);       // calm pine green backdrop
const BG_TOP = hex(0x3e6553);   // subtle top warmth
const GLASS = hex(0xf5f3ec);    // warm paper-white glass rim/reflection
const GLASS_IN = hex(0x284337); // deep translucent glass interior
const COL_BLUE = hex(0x5b8fc2);
const COL_AMBER = hex(0xd9923b);
const COL_ROSE = hex(0xc96d76);
const COL_JADE = hex(0x63a684);
const COL_GOLD = hex(0xd8bd56);

function samplePixel(u, v) {
  // Subtle vertical gradient on backdrop
  let col = mix(BG_TOP, BG, v * 0.85);

  // Two clean upright test tubes
  const tubes = [
    {
      cx: 0.365, top: 0.24, bot: 0.78, w: 0.112,
      layers: [COL_BLUE, COL_AMBER, COL_ROSE]
    },
    {
      cx: 0.635, top: 0.24, bot: 0.78, w: 0.112,
      layers: [COL_JADE, COL_GOLD, null]
    }
  ];

  const pxSize = 0.004;
  for (const t of tubes) {
    const outerD = sdfTube(u, v, t.cx, t.top, t.bot, t.w);
    const rimD = sdfRoundedRect(u, v, t.cx, t.top, t.w + 0.022, 0.020, 0.015);
    const innerW = t.w - 0.021;
    const innerTop = t.top + 0.024;
    const innerBot = t.bot - 0.021;
    const innerD = sdfTube(u, v, t.cx, innerTop, innerBot, innerW);

    // Tube outer silhouette (soft glass body)
    if (outerD < pxSize) {
      const a = Math.max(0, Math.min(1, (pxSize - outerD) / (pxSize * 2)));
      col = mix(col, GLASS_IN, a * 0.72);
    }

    // Inner liquid layers
    if (innerD < pxSize) {
      const a = Math.max(0, Math.min(1, (pxSize - innerD) / (pxSize * 2)));
      const h = innerBot - innerTop;
      const fracFromBot = (innerBot - v) / h;
      const layerH = 0.285;
      const idx = Math.floor(fracFromBot / layerH);
      const fill = idx >= 0 && idx < t.layers.length ? t.layers[idx] : null;
      if (fill) {
        let liq = fill;
        // Subtle meniscus brightness at top edge of each layer
        const local = fracFromBot - idx * layerH;
        if (local > layerH - 0.022) liq = mix(liq, GLASS, 0.22);
        col = mix(col, liq, a);
      }
    }

    // Glass wall crisp stroke
    const wallEdge = Math.abs(outerD + 0.010) - 0.010;
    if (wallEdge < pxSize && v > t.top + 0.01) {
      const a = Math.max(0, Math.min(1, (pxSize - wallEdge) / (pxSize * 2)));
      col = mix(col, GLASS, a * 0.88);
    }

    // Left glass highlight streak
    const hiD = sdfRoundedRect(u, v, t.cx - t.w + 0.044, (t.top + t.bot - 0.08) * 0.5, 0.0085, 0.16, 0.0085);
    if (hiD < pxSize) {
      const a = Math.max(0, Math.min(1, (pxSize - hiD) / (pxSize * 2)));
      col = mix(col, GLASS, a * 0.45);
    }

    // Flat rounded rim lip at top
    if (rimD < pxSize) {
      const a = Math.max(0, Math.min(1, (pxSize - rimD) / (pxSize * 2)));
      col = mix(col, GLASS, a * 0.96);
    }
  }

  return [
    Math.round(Math.max(0, Math.min(255, col[0]))),
    Math.round(Math.max(0, Math.min(255, col[1]))),
    Math.round(Math.max(0, Math.min(255, col[2])))
  ];
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const raw = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    raw[y * (n * 3 + 1)] = 0;
    for (let x = 0; x < n; x++) {
      // 2x2 supersampling for crisp edges
      let r = 0, g = 0, b = 0;
      for (const oy of [0.25, 0.75]) {
        for (const ox of [0.25, 0.75]) {
          const [sr, sg, sb] = samplePixel((x + ox) / n, (y + oy) / n);
          r += sr; g += sg; b += sb;
        }
      }
      const off = y * (n * 3 + 1) + 1 + x * 3;
      raw[off] = Math.round(r / 4);
      raw[off + 1] = Math.round(g / 4);
      raw[off + 2] = Math.round(b / 4);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
