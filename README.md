# SubtitleStudio

![SubtitleStudio banner](assets/banner.svg)

**Free, open-source subtitle editor for Hindi / Hinglish / English short videos.**
Hindi/Hinglish Reels aur Shorts ke liye muft subtitle editor — browser me chalta hai, koi file server par upload nahi hoti.

## Features / क्या मिलता है

- **Import** SRT and VTT files, or paste subtitle text directly
- **Cue editor** — start/end time, text, split a cue, merge with the next cue
- **Shift all timings** forward/backward in milliseconds (audio sync fix)
- **Find & Replace** across all cues, with replacement count
- **Hinglish helper** — Devanagari → Roman spelling suggestions from a built-in
  dictionary of common Hindi words; add your own spellings, they are saved locally
- **Reading-speed checker** — chars/sec per cue with warnings tuned for vertical
  short video (≤17 comfortable, 17–21 fast, >21 likely too fast; heuristics,
  not guarantees)
- **Style preview** — phone-shaped preview with presets (Bold Reel, Clean,
  Karaoke highlight simulation, Top banner) and font-size control; play the
  preview to see cues in sequence
- **Export** SRT, VTT, or a plain-text transcript
- **Autosave** in your browser (localStorage) — refresh karne par kaam wapas milta hai
- Sample Hindi subtitle files in [`samples/`](samples/)

## Use it / चलाओ

Open the web app (GitHub Pages) or run locally:

```bash
git clone https://github.com/bhavishyarajputt83-web/subtitlestudio.git
cd subtitlestudio
npm run serve   # then open http://localhost:8000
```

No build step, no dependencies, no tracking, no CDN.

## Library / कोड में इस्तेमाल

The core logic is a dependency-free ES module:

```js
import { parseSRT, serializeVTT, shiftCues, validateCues } from './src/subtitle.js';

const cues = parseSRT(srtText);
const shifted = shiftCues(cues, 500);       // +500 ms
const vtt = serializeVTT(shifted);
console.log(validateCues(cues));            // overlaps, empty cues, fast reading speed
```

Run tests:

```bash
npm test
```

## Why / क्यों बनाया

Main Hindi AI story Reels banata hoon. Har video me subtitle timing, Hinglish
spelling aur "text bahut tez guzar gaya" wali problems aati thi — bade editors
me ye chhote kaam bhaari padte hain. SubtitleStudio wahi chhote kaam ek halke,
muft, open-source tool me karta hai.

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md). Ideas and dictionary additions are
welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Bhavishya Rajput
