import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTimestamp, formatTimestamp, parseSRT, parseVTT, parseSubtitles,
  serializeSRT, serializeVTT, toTranscript, shiftCues, splitCue, mergeCues,
  findReplace, charsPerSecond, cpsLevel, validateCues,
} from '../src/subtitle.js';
import { suggestHinglish, unknownHindiWords } from '../src/hinglish.js';

const SAMPLE = `1
00:00:01,000 --> 00:00:03,500
भाई, ये कहानी सच है।

2
00:00:04,000 --> 00:00:06,000
Mehnat ka phal meetha hota hai.
`;

test('parseTimestamp handles hours, no-hours, dot and comma', () => {
  assert.equal(parseTimestamp('01:02:03,456'), 3723456);
  assert.equal(parseTimestamp('02:03.5'), 123500);
  assert.equal(parseTimestamp('00:00:00,001'), 1);
  assert.throws(() => parseTimestamp('abc'));
  assert.throws(() => parseTimestamp(42));
});

test('formatTimestamp pads and clamps negatives', () => {
  assert.equal(formatTimestamp(3723456, ','), '01:02:03,456');
  assert.equal(formatTimestamp(3723456, '.'), '01:02:03.456');
  assert.equal(formatTimestamp(-500), '00:00:00,000');
  assert.equal(formatTimestamp(59999.6), '00:01:00,000');
});

test('parseSRT parses cues with Hindi text', () => {
  const cues = parseSRT(SAMPLE);
  assert.equal(cues.length, 2);
  assert.deepEqual(cues[0], { start: 1000, end: 3500, text: 'भाई, ये कहानी सच है।' });
});

test('SRT round-trip is stable', () => {
  const once = serializeSRT(parseSRT(SAMPLE));
  assert.equal(serializeSRT(parseSRT(once)), once);
  assert.match(once, /^1\n00:00:01,000 --> 00:00:03,500/);
});

test('VTT round-trip and SRT->VTT->SRT preserves timings/text', () => {
  const cues = parseSRT(SAMPLE);
  const vtt = serializeVTT(cues);
  assert.ok(vtt.startsWith('WEBVTT'));
  assert.deepEqual(parseVTT(vtt), cues);
  assert.deepEqual(parseSRT(serializeSRT(parseVTT(vtt))), cues);
});

test('parseVTT skips NOTE/STYLE and cue identifiers', () => {
  const vtt = `WEBVTT - title\n\nNOTE a comment\nmore\n\nSTYLE\n::cue { color: red }\n\ncue-1\n00:01.000 --> 00:02.000 align:center\nHello\n`;
  const cues = parseVTT(vtt);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].text, 'Hello');
  assert.throws(() => parseVTT('not vtt'));
});

test('parseSubtitles auto-detects format; CRLF and BOM tolerated', () => {
  assert.equal(parseSubtitles('\uFEFF' + SAMPLE.replace(/\n/g, '\r\n')).length, 2);
  assert.equal(parseSubtitles(serializeVTT(parseSRT(SAMPLE))).length, 2);
  assert.deepEqual(parseSRT(''), []);
  assert.equal(serializeSRT([]), '');
  assert.equal(serializeVTT([]), 'WEBVTT\n\n');
});

test('multi-line cue text survives round-trip', () => {
  const cues = [{ start: 0, end: 2000, text: 'line one\nline two' }];
  assert.deepEqual(parseSRT(serializeSRT(cues)), cues);
});

test('shiftCues shifts and clamps at zero', () => {
  const cues = parseSRT(SAMPLE);
  assert.equal(shiftCues(cues, 500)[0].start, 1500);
  const back = shiftCues(cues, -5000);
  assert.equal(back[0].start, 0);
  assert.ok(back[0].end >= back[0].start);
});

test('splitCue splits time and words; rejects bad points', () => {
  const cues = [{ start: 0, end: 4000, text: 'ek do teen chaar' }];
  const out = splitCue(cues, 0);
  assert.equal(out.length, 2);
  assert.equal(out[0].end, 2000);
  assert.equal(out[1].start, 2000);
  assert.equal(out[0].text + ' ' + out[1].text, 'ek do teen chaar');
  assert.throws(() => splitCue(cues, 0, 0));
  assert.throws(() => splitCue(cues, 5));
});

test('mergeCues joins neighbours; rejects last cue', () => {
  const out = mergeCues(parseSRT(SAMPLE), 0);
  assert.equal(out.length, 1);
  assert.equal(out[0].start, 1000);
  assert.equal(out[0].end, 6000);
  assert.match(out[0].text, /भाई/);
  assert.throws(() => mergeCues(parseSRT(SAMPLE), 1));
});

test('findReplace counts, case-insensitive by default', () => {
  const cues = [{ start: 0, end: 1, text: 'Shera bhai, SHERA bhai' }];
  const r = findReplace(cues, 'shera', 'Shera Bhai');
  assert.equal(r.count, 2);
  assert.equal(r.cues[0].text, 'Shera Bhai bhai, Shera Bhai bhai');
  assert.equal(findReplace(cues, 'shera', 'x', { caseSensitive: true }).count, 0);
  assert.equal(findReplace(cues, '', 'x').length, 1);
});

test('charsPerSecond and levels', () => {
  assert.equal(charsPerSecond({ start: 0, end: 2000, text: 'abcd efgh' }), 4);
  assert.equal(cpsLevel({ start: 0, end: 1000, text: 'x'.repeat(17) }), 'ok');
  assert.equal(cpsLevel({ start: 0, end: 1000, text: 'x'.repeat(20) }), 'fast');
  assert.equal(cpsLevel({ start: 0, end: 1000, text: 'x'.repeat(30) }), 'too-fast');
  assert.equal(charsPerSecond({ start: 1000, end: 1000, text: 'x' }), Infinity);
});

test('validateCues flags overlap, empty, bad duration, speed', () => {
  const issues = validateCues([
    { start: 0, end: 2000, text: 'ok' },
    { start: 1000, end: 3000, text: '' },
    { start: 4000, end: 4000, text: 'x'.repeat(50) },
  ]);
  const types = issues.map(i => i.type);
  assert.ok(types.includes('overlap'));
  assert.ok(types.includes('empty-text'));
  assert.ok(types.includes('invalid-duration'));
  assert.ok(types.includes('reading-speed'));
  assert.deepEqual(validateCues(parseSRT(SAMPLE)), []);
});

test('toTranscript strips timings', () => {
  const t = toTranscript(parseSRT(SAMPLE));
  assert.match(t, /भाई/);
  assert.doesNotMatch(t, /-->/);
});

test('Hinglish suggestions and unknown words', () => {
  assert.equal(suggestHinglish('भाई, ये कहानी सच है।'), 'bhai, ये kahani sach hai।');
  assert.deepEqual(unknownHindiWords('भाई अनजानशब्द'), ['अनजानशब्द']);
  assert.equal(suggestHinglish('hello world'), 'hello world');
});
