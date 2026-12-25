import {
  parseSubtitles, serializeSRT, serializeVTT, toTranscript, shiftCues,
  splitCue, mergeCues, findReplace, charsPerSecond, cpsLevel, validateCues,
  formatTimestamp, parseTimestamp,
} from './src/subtitle.js';
import { HINGLISH_DICTIONARY, suggestHinglish } from './src/hinglish.js';

const $ = id => document.getElementById(id);
const SAMPLE = `1
00:00:00,500 --> 00:00:02,500
भाई, ये कहानी सच है।

2
00:00:02,700 --> 00:00:05,200
मेहनत का फल मीठा होता है।

3
00:00:05,400 --> 00:00:08,000
Lekin raja ne haar nahi maani.
`;

let cues = [];
let dictionary = { ...HINGLISH_DICTIONARY, ...JSON.parse(localStorage.getItem('ss-dict') || '{}') };

function save() {
  localStorage.setItem('ss-cues', JSON.stringify(cues));
  localStorage.setItem('ss-dict', JSON.stringify(dictionary));
}
function status(msg) { $('status').textContent = msg; }

function render() {
  const box = $('cues');
  box.innerHTML = '';
  cues.forEach((cue, i) => {
    const level = cpsLevel(cue);
    const div = document.createElement('div');
    div.className = 'cue';
    div.innerHTML = `
      <div class="times">
        <strong>#${i + 1}</strong>
        <input data-f="start" value="${formatTimestamp(cue.start)}" size="12" aria-label="start">
        <span>→</span>
        <input data-f="end" value="${formatTimestamp(cue.end)}" size="12" aria-label="end">
        <span class="cps ${level}">${charsPerSecond(cue).toFixed(1)} chars/sec${level === 'too-fast' ? ' — bahut tez!' : level === 'fast' ? ' — tez' : ''}</span>
      </div>
      <textarea rows="2"></textarea>
      <div class="row">
        <button data-a="split">Split / तोड़ो</button>
        <button data-a="merge">Agले se Merge</button>
        <button data-a="hinglish">Hinglish sujhaav</button>
        <button data-a="del" class="danger">Delete</button>
      </div>`;
    const ta = div.querySelector('textarea');
    ta.value = cue.text;
    ta.addEventListener('input', () => { cues[i].text = ta.value; save(); renderIssues(); updateCps(div, i); });
    div.querySelectorAll('input[data-f]').forEach(inp => {
      inp.addEventListener('change', () => {
        try { cues[i][inp.dataset.f] = parseTimestamp(inp.value); save(); render(); }
        catch { status(`Galat time format: ${inp.value} (HH:MM:SS,mmm use karo)`); inp.value = formatTimestamp(cues[i][inp.dataset.f]); }
      });
    });
    div.querySelectorAll('button[data-a]').forEach(btn => {
      btn.addEventListener('click', () => {
        try {
          if (btn.dataset.a === 'split') cues = splitCue(cues, i);
          if (btn.dataset.a === 'merge') cues = mergeCues(cues, i);
          if (btn.dataset.a === 'del') cues.splice(i, 1);
          if (btn.dataset.a === 'hinglish') cues[i].text = suggestHinglish(cues[i].text, dictionary);
          save(); render();
        } catch (e) { status(e.message); }
      });
    });
    box.appendChild(div);
  });
  renderIssues();
  preview(cues[0]?.text || 'Preview yahan dikhega');
}

function updateCps(div, i) {
  const el = div.querySelector('.cps');
  const level = cpsLevel(cues[i]);
  el.className = `cps ${level}`;
  el.textContent = `${charsPerSecond(cues[i]).toFixed(1)} chars/sec`;
}
function renderIssues() {
  const issues = validateCues(cues);
  $('issues').textContent = issues.length ? '⚠ ' + issues.map(x => x.message).join(' · ') : '';
}

function load(text, label) {
  try {
    cues = parseSubtitles(text);
    save(); render();
    status(`${label}: ${cues.length} cues load hue.`);
  } catch (e) { status(`Load nahi hua: ${e.message}`); }
}

$('file').addEventListener('change', async e => {
  const f = e.target.files[0];
  if (f) load(await f.text(), f.name);
});
$('loadPaste').onclick = () => load($('paste').value, 'Paste');
$('sample').onclick = () => load(SAMPLE, 'Sample');
$('addCue').onclick = () => {
  const last = cues[cues.length - 1];
  const start = last ? last.end + 200 : 0;
  cues.push({ start, end: start + 2000, text: '' });
  save(); render();
};
$('shiftFwd').onclick = () => { cues = shiftCues(cues, +$('shiftMs').value || 0); save(); render(); };
$('shiftBack').onclick = () => { cues = shiftCues(cues, -(+$('shiftMs').value || 0)); save(); render(); };
$('doReplace').onclick = () => {
  const r = findReplace(cues, $('find').value, $('replace').value);
  cues = r.cues; save(); render();
  status(`${r.count} jagah badla gaya.`);
};
$('dictAdd').onclick = () => {
  const w = $('dictWord').value.trim(), r = $('dictRoman').value.trim();
  if (w && r) { dictionary[w] = r; save(); status(`Dictionary: ${w} → ${r} jud gaya.`); }
};

function preview(text) {
  const el = $('previewText');
  const preset = $('preset').value;
  el.className = preset === 'clean' ? 'box' : preset === 'top' ? 'top box' : '';
  el.style.fontSize = $('fontSize').value + 'px';
  if (preset === 'karaoke') {
    const words = text.split(/\s+/);
    el.innerHTML = words.map((w, i) => i === 0 ? `<span class="hl">${w}</span>` : w).join(' ');
  } else el.textContent = text;
}
$('preset').onchange = () => preview(cues[0]?.text || 'Preview');
$('fontSize').oninput = () => preview(cues[0]?.text || 'Preview');
$('playPreview').onclick = () => {
  if (!cues.length) return status('Pehle subtitles load karo.');
  const t0 = performance.now();
  const offset = cues[0].start;
  const tick = () => {
    const now = performance.now() - t0 + offset;
    const cue = cues.find(c => now >= c.start && now <= c.end);
    if (cue) {
      if ($('preset').value === 'karaoke') {
        const words = cue.text.split(/\s+/);
        const idx = Math.min(words.length - 1, Math.floor((now - cue.start) / (cue.end - cue.start) * words.length));
        $('previewText').innerHTML = words.map((w, i) => i === idx ? `<span class="hl">${w}</span>` : w).join(' ');
        $('previewText').style.fontSize = $('fontSize').value + 'px';
      } else preview(cue.text);
    }
    if (now <= cues[cues.length - 1].end) requestAnimationFrame(tick);
  };
  tick();
};

function download(name, content, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
$('expSrt').onclick = () => download('subtitles.srt', serializeSRT(cues));
$('expVtt').onclick = () => download('subtitles.vtt', serializeVTT(cues));
$('expTxt').onclick = () => download('transcript.txt', toTranscript(cues));
$('clearAll').onclick = () => { cues = []; save(); render(); status('Sab saaf ho gaya.'); };

try { cues = JSON.parse(localStorage.getItem('ss-cues') || '[]'); } catch { cues = []; }
render();
if (cues.length) status(`Auto-save se ${cues.length} cues wapas mile.`);
