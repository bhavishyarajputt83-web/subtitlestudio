# Contributing

Dhanyavaad! Contributions welcome hain — code, Hinglish dictionary words, docs, bug reports.

## Setup
```bash
git clone https://github.com/bhavishyarajputt83-web/subtitlestudio.git
cd subtitlestudio
npm test          # library tests
npm run serve     # web app at http://localhost:8000
```
No dependencies to install.

## Guidelines
- Library changes (`src/`) ke saath tests jodo ya update karo.
- Hinglish dictionary (`src/hinglish.js`): sirf common, saaf spellings. Ek shabd ki kai spellings ho sakti hain — sabse aam wali rakho.
- UI text Hindi/Hinglish + English dono samajh aaye, aisa rakho.
- Koi external CDN, tracker ya analytics mat jodo — tool offline-friendly aur private rehna chahiye.
- Chhote, focused pull requests bhejo; kya aur kyun badla, PR me likho.
