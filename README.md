# Khalid Mohammed Aljohani · The Audit Experience

An immersive portfolio: a foggy 3D valley that starts in black and white and regains its colour as you scroll, from "risk" to "control".

- Built with React, TypeScript, Three.js and GSAP (source in `source/`).
- The site that GitHub Pages serves is the built output in this folder (`index.html`, `assets/`).

## Update the content
All text lives in `source/src/content.ts`. To turn on the contact buttons, fill in `CONTACT` (LinkedIn, email, CV file).

## Rebuild
```
cd source
npm install
npm run build
cp -r dist/. ..
```
