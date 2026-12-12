

function matchColumns(columns, widths) {
  const n = columns.length;
  const score = new Int32Array(n + 1);
  const tokens = new Array(n);
  for (let x = n - 1; x >= 0; x--) {
    score[x] = score[x + 1] - (columns[x] ? 100 : 0);
    let hash = 2166136261;
    for (let w = 1; w <= 12 && x + w <= n; w++) {
      hash = Math.imul(hash ^ columns[x + w - 1], 16777619) >>> 0;
      const ch = widths[w]?.[hash];
      if (!ch) continue;
      const next = score[x + w] + w - 1;
      if (next > score[x]) {
        score[x] = next;
        tokens[x] = { ch, w };
      }
    }
  }
  let text = '', gap = 0;
  for (let x = 0; x < n;) {
    const token = tokens[x];
    if (token) {
      if (gap >= 3) text += ' ';
      text += token.ch;
      gap = 0;
      x += token.w;
    } else {
      if (columns[x++]) {
        if (!text.endsWith('�')) text += '�';
        gap = 0;
      } else gap++;
    }
  }
  return { text: text.trim(), score: score[0] };
}

function decodeBand(pixels, stride, box, first, last, widths) {
  if (last - first >= 12) return { score: -Infinity, text: '�' };
  const w = box.right - box.left;
  let peak = 0;
  const values = new Uint8Array((last - first + 1) * w);
  for (let y = first; y <= last; y++) {
    let p = (y * stride + box.left) * 4;
    for (let x = 0; x < w; x++, p += 4) {
      const v = Math.max(pixels[p], pixels[p + 1], pixels[p + 2]);
      values[(y - first) * w + x] = v;
      peak = Math.max(peak, v);
    }
  }
  let best = { score: -Infinity, text: '�' };
  if (!peak) return best;
  
  let firstInk = -1, secondPeak = 0;
  for (let x = 0; x < w; x++) {
    let colPeak = 0;
    for (let p = x; p < values.length; p += w) colPeak = Math.max(colPeak, values[p]);
    if (colPeak && firstInk < 0) firstInk = x;
    if (firstInk >= 0 && x >= firstInk + 9) secondPeak = Math.max(secondPeak, colPeak);
  }

  for (const blended of [false, true]) {
    const cols = new Uint16Array(w + 2);
    for (let y = 0; y <= last - first; y++) {
      let bit = false;
      for (let x = 0; x < w; x++) {
        const scale = secondPeak && secondPeak < peak * 0.45 && x >= firstInk + 9 ? secondPeak : peak;
        const v = values[y * w + x] / scale;
        bit = blended && v > 0.24 && v < 0.77 ? !bit : v >= 0.5;
        if (bit) cols[x + 1] |= 1 << y;
      }
    }
    for (let offset = 0; offset + last - first < 12; offset++) {
      const result = matchColumns(cols, widths);
      if (result.score > best.score) best = result;
      for (let x = 0; x < cols.length; x++) cols[x] <<= 1;
    }
  }
  return best;
}

export function readEquipmentTooltip({ data, width, height }, widths) {
  const black = p => data[p] <= 5 && data[p + 1] <= 5 && data[p + 2] <= 5;
  const cyan = p => data[p] < 12 && data[p + 1] > 65 && data[p + 2] > 65;
  const boxes = [];
  
  for (let y = 1; y + 11 < height; y++) {
    let left = 0;
    for (let x = 0; x <= width; x++) {
      const p = ((y - 1) * width + x) * 4;
      if (x < width && black(p)) continue;
      if (x - left >= 65) {
        let found = false;
        for (let i = left; i < left + 28; i++) {
          if (cyan((y * width + i) * 4)) { found = true; break; }
        }
        if (found) {
          const head = { left, right: Math.min(x, left + 85) };
          const result = decodeBand(data, width, head, y, y + 10, widths);
          if (result.text.replace(/\s/g, '') === '<基本情報>') boxes.push({ left, right: x, y });
        }
      }
      left = x + 1;
    }
  }
  if (boxes.length !== 1) throw Error(boxes.length
    ? '装備詳細が複数あります。1件だけ切り抜いてください。'
    : '装備詳細を読み取れません。等倍のBMPまたはPNGを選んでください。');
  const box = boxes[0];
  const hasInk = y => {
    for (let x = box.left; x < box.right; x++) {
      if (!black((y * width + x) * 4)) return true;
    }
    return false;
  };
  let y = box.y - 1;
  while (y >= 0 && !hasInk(y)) y--;
  const endTitle = y;
  while (y >= 0 && hasInk(y)) y--;
  if (endTitle <= y || endTitle - y > 12) throw Error('装備名が見える画像を選んでください。');
  let title = decodeBand(data, width, box, y + 1, endTitle, widths).text;

  let previousEnd = endTitle;
  for (let row = 1; row < 4 && y >= 0; row++) {
    while (y >= 0 && !hasInk(y)) y--;
    const end = y;
    if (Math.abs(previousEnd - end - 14) > 2) break;
    while (y >= 0 && hasInk(y)) y--;
    if (end - y < 7 || end - y > 12) break;
    const part = decodeBand(data, width, box, y + 1, end, widths).text;
    if (!part || part.includes('――')) break;
    title = part + title;
    previousEnd = end;
  }
  const lines = [];
  for (y = box.y; y < height && lines.length < 140;) {
    const first = y;
    while (y < height && hasInk(y)) y++;
    if (y > first) {
      const line = decodeBand(data, width, box, first, y - 1, widths).text;
      if (line.replace(/\s/g, '') === '<説明>') return { title, lines };
      lines.push(line);
    }
    while (y < height && !hasInk(y)) y++;
  }
  throw Error('装備詳細の下部まで写った画像を選んでください。');
}

let fingerprints;
export async function readEquipmentFile(file) {
  if (file.size > 40 * 1024 * 1024) throw Error('40 MB以下の画像を選んでください。');
  const bitmap = await createImageBitmap(file).catch(() => { throw Error('BMPまたはPNG画像を選んでください。'); });
  try {
    if (bitmap.width * bitmap.height > 16_000_000) throw Error('画像が大きすぎます。装備詳細を切り抜いてください。');
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    fingerprints ??= fetch(new URL('./tooltip-fingerprints.json', import.meta.url)).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).catch(() => {
      fingerprints = null;
      throw Error('文字データを読み込めません。再度選択してください。');
    });
    return readEquipmentTooltip(ctx.getImageData(0, 0, canvas.width, canvas.height), await fingerprints);
  } finally {
    bitmap.close();
  }
}
