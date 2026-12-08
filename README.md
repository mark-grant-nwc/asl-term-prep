# ASL Term Prep

A free study tool that helps Deaf and hard-of-hearing students learn a course's new vocabulary in ASL before it comes up in class.

**Live site:** https://mark-grant-nwc.github.io/asl-term-prep/

## What it does

- **Add class material.** Paste a syllabus, slides or notes, and the tool picks out the key terms.
- **Recommended starting sign.** Each term is checked against a built-in index of free sign dictionaries, and gets a link to the sign video when one is found. Otherwise it is marked "fingerspell for now."
- **Class signs by approval.** Anyone can suggest a different sign. It becomes the class sign only after the interpreter or instructor approves it with a PIN. Every change is kept in the term's history.
- **Study cards** with a 3D character that fingerspells each term, plus a hand close-up. A simple figure built from recordings of real signers is also available.

- **Live class** (`live.html`). Live captions labelled with each speaker's name and colour, with scroll-back and a transcript download. Course terms from the study list are highlighted, and the 3D character fingerspells them as they are said, with the speaker's name tag. When people talk at once, the instructor's words are signed first. Speakers can either be picked by tapping their name, or join a "room" with their own phones so every caption is labelled automatically. There is also a demo that needs no microphone.

The study tool keeps its data in the browser on each device (localStorage). Live captions use the browser's built-in speech recognition, which in Chrome and Edge sends audio to Google or Microsoft (Safari may use Apple). Rooms send caption text directly between phones (WebRTC); the free PeerJS service only introduces them.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The study tool |
| `live.html` | Live class captions and signing |
| `avatar.js`, `lib/`, `michelle.gltf.json` | Live 3D fingerspelling character (three.js) |
| `sprites/` | Pre-rendered 3D handshapes, used when a device cannot run 3D graphics |
| `letters.json` | Real-signer letter poses for the simple figure |
| `signs.json` | Sign dictionary index, built by `sign-index-src/build.py` |
| `tests/uat.js` | User acceptance tests for the study tool (Playwright) |
| `tests/uat-live.js` | User acceptance tests for the live page (fake speech input, local PeerJS server) |
| `lib/peerjs.min.js`, `lib/qrcode.js` | Rooms (PeerJS, MIT) and join QR codes (qrcode-generator, MIT) |
| `tests/render-sprites.js` | Regenerates `sprites/` from `avatar.js` |

## Testing

Serve the folder (`python3 -m http.server 8765`), then run `node tests/uat.js`. For the live page, also start a local PeerJS server on port 9000 (`npm i peer`, then `node -e "require('peer').PeerServer({port:9000,path:'/',host:'127.0.0.1'})"`) and run `node tests/uat-live.js`. The tests cover desktop and phone widths in light and dark mode.

## Credits and licenses

- Rooms: [PeerJS](https://peerjs.com) (MIT) and its free public connection server. QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).
- 3D rendering: [three.js](https://threejs.org) (MIT).
- Character: "Michelle" from the three.js examples (originally from Adobe Mixamo).
- Simple-figure letter poses: [sign-language-processing/spoken-to-signed-translation](https://github.com/sign-language-processing/spoken-to-signed-translation) (MIT).
- Sign links: [ASLCore](https://aslcore.org) and [ASL-LEX 2.0](https://asl-lex.org) (CC BY-NC 4.0). The tool only links to their videos and does not copy them.
- Font: Atkinson Hyperlegible (SIL Open Font License).

The 3D handshapes were hand-built and have not yet been reviewed by a fluent ASL signer.
