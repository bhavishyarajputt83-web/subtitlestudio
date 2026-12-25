// SubtitleStudio core library — SRT/VTT parsing, serialization and cue editing.
// Pure functions, no dependencies. Works in browsers (ES module) and Node.

export function parseTimestamp(value) {
  if (typeof value !== 'string') throw new TypeError('timestamp must be a string');
  const m = value.trim().match(/^(?:(\d+):)?([0-5]?\d):([0-5]?\d)[.,](\d{1,3})$/);
  if (!m) throw new Error(`Invalid timestamp: ${value}`);
  const [, h = '0', min, sec, ms] = m;
  return ((+h * 60 + +min) * 60 + +sec) * 1000 + +ms.padEnd(3, '0');
}

export function formatTimestamp(ms, separator = ',') {
  if (!Number.isFinite(ms)) throw new TypeError('ms must be a finite number');
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3600000);
  const min = Math.floor((total % 3600000) / 60000);
  const sec = Math.floor((total % 60000) / 1000);
  const milli = total % 1000;
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${p(h)}:${p(min)}:${p(sec)}${separator}${p(milli, 3)}`;
}

function normalize(text) {
  return String(text ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

export function parseSRT(text) {
  const blocks = normalize(text).trim().split(/\n{2,}/).filter(Boolean);
  const cues = [];
  for (const block of blocks) {
    const lines = block.split('\n');
    let i = 0;
    if (/^\d+$/.test(lines[0].trim())) i = 1;
    if (!lines[i] || !lines[i].includes('-->')) continue;
    const [startRaw, endRaw] = lines[i].split('-->').map(s => s.trim().split(/\s+/)[0]);
    cues.push({
      start: parseTimestamp(startRaw),
      end: parseTimestamp(endRaw),
      text: lines.slice(i + 1).join('\n').trim(),
    });
  }
  return sortCues(cues);
}

export function parseVTT(text) {
  const src = normalize(text);
  if (!/^\s*WEBVTT/.test(src)) throw new Error('Not a WebVTT file: missing WEBVTT header');
  const body = src.replace(/^\s*WEBVTT[^\n]*\n?/, '');
  const blocks = body.trim().split(/\n{2,}/).filter(Boolean);
  const cues = [];
  for (const block of blocks) {
    const lines = block.split('\n');
    if (/^(NOTE|STYLE|REGION)\b/.test(lines[0].trim())) continue;
    let i = lines.findIndex(l => l.includes('-->'));
    if (i === -1) continue;
    const [startRaw, endRaw] = lines[i].split('-->').map(s => s.trim().split(/\s+/)[0]);
    cues.push({
      start: parseTimestamp(startRaw),
      end: parseTimestamp(endRaw),
      text: lines.slice(i + 1).join('\n').trim(),
    });
  }
  return sortCues(cues);
}

export function parseSubtitles(text) {
  return /^\s*WEBVTT/.test(normalize(text)) ? parseVTT(text) : parseSRT(text);
}

export function sortCues(cues) {
  return [...cues].sort((a, b) => a.start - b.start || a.end - b.end);
}

export function serializeSRT(cues) {
  return sortCues(cues)
    .map((c, i) => `${i + 1}\n${formatTimestamp(c.start, ',')} --> ${formatTimestamp(c.end, ',')}\n${c.text.trim()}`)
    .join('\n\n') + (cues.length ? '\n' : '');
}

export function serializeVTT(cues) {
  const body = sortCues(cues)
    .map(c => `${formatTimestamp(c.start, '.')} --> ${formatTimestamp(c.end, '.')}\n${c.text.trim()}`)
    .join('\n\n');
  return `WEBVTT\n\n${body}${body ? '\n' : ''}`;
}

export function toTranscript(cues) {
  return sortCues(cues).map(c => c.text.replace(/\n/g, ' ').trim()).filter(Boolean).join('\n') + (cues.length ? '\n' : '');
}

export function shiftCues(cues, deltaMs) {
  if (!Number.isFinite(deltaMs)) throw new TypeError('deltaMs must be a finite number');
  return cues.map(c => {
    const start = Math.max(0, c.start + deltaMs);
    const end = Math.max(start, c.end + deltaMs);
    return { ...c, start, end };
  });
}

export function splitCue(cues, index, atMs) {
  const cue = cues[index];
  if (!cue) throw new RangeError(`No cue at index ${index}`);
  const at = atMs ?? Math.round((cue.start + cue.end) / 2);
  if (at <= cue.start || at >= cue.end) throw new RangeError('Split point must be inside the cue');
  const words = cue.text.split(/\s+/).filter(Boolean);
  let first = cue.text, second = '';
  if (words.length > 1) {
    const ratio = (at - cue.start) / (cue.end - cue.start);
    const cut = Math.min(words.length - 1, Math.max(1, Math.round(words.length * ratio)));
    first = words.slice(0, cut).join(' ');
    second = words.slice(cut).join(' ');
  }
  const out = [...cues];
  out.splice(index, 1,
    { ...cue, end: at, text: first },
    { ...cue, start: at, text: second });
  return out;
}

export function mergeCues(cues, index) {
  const a = cues[index], b = cues[index + 1];
  if (!a || !b) throw new RangeError('Merge needs a cue and a following cue');
  const out = [...cues];
  out.splice(index, 2, {
    start: Math.min(a.start, b.start),
    end: Math.max(a.end, b.end),
    text: [a.text.trim(), b.text.trim()].filter(Boolean).join('\n'),
  });
  return out;
}

export function findReplace(cues, find, replace, { caseSensitive = false } = {}) {
  if (!find) return cues.map(c => ({ ...c }));
  const needle = caseSensitive ? find : find.toLowerCase();
  let count = 0;
  const out = cues.map(c => {
    let text = c.text;
    if (caseSensitive) {
      count += text.split(find).length - 1;
      text = text.split(find).join(replace);
    } else {
      const lower = text.toLowerCase();
      let result = '', pos = 0, hit;
      while ((hit = lower.indexOf(needle, pos)) !== -1) {
        result += text.slice(pos, hit) + replace;
        pos = hit + needle.length;
        count++;
      }
      text = result + text.slice(pos);
    }
    return { ...c, text };
  });
  return { cues: out, count };
}

export function charsPerSecond(cue) {
  const seconds = (cue.end - cue.start) / 1000;
  const chars = cue.text.replace(/\s/g, '').length;
  if (seconds <= 0) return chars > 0 ? Infinity : 0;
  return chars / seconds;
}

// Reading-speed guidance for vertical short video. Heuristics, not guarantees:
// <=17 cps comfortable, 17-21 fast, >21 likely too fast for most viewers.
export function cpsLevel(cue) {
  const cps = charsPerSecond(cue);
  if (cps <= 17) return 'ok';
  if (cps <= 21) return 'fast';
  return 'too-fast';
}

export function validateCues(cues) {
  const issues = [];
  const sorted = sortCues(cues);
  sorted.forEach((c, i) => {
    if (c.end <= c.start) issues.push({ index: i, type: 'invalid-duration', message: `Cue ${i + 1}: end is not after start` });
    if (!c.text.trim()) issues.push({ index: i, type: 'empty-text', message: `Cue ${i + 1}: empty text` });
    if (i > 0 && c.start < sorted[i - 1].end) issues.push({ index: i, type: 'overlap', message: `Cue ${i + 1} overlaps cue ${i}` });
    if (cpsLevel(c) === 'too-fast') issues.push({ index: i, type: 'reading-speed', message: `Cue ${i + 1}: ${charsPerSecond(c).toFixed(1)} chars/sec is very fast` });
  });
  return issues;
}
