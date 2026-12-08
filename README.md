# ASL Term Prep

A free study tool that helps Deaf and hard-of-hearing students learn a course's new vocabulary in ASL before it comes up in class.

**Live site:** https://mark-grant-nwc.github.io/asl-term-prep/

## What it does

- **Add class material.** Paste a syllabus, slides or notes, and the tool picks out the key terms.
- **Recommended starting sign.** Each term is checked against a built-in index of free sign dictionaries, and gets a link to the sign video when one is found. Otherwise it is marked "fingerspell for now."
- **Class signs by approval.** Anyone can suggest a different sign. It becomes the class sign only after the interpreter or instructor approves it with a PIN. Every change is kept in the term's history.
- **Study cards** with a 3D character that fingerspells each term, plus a hand close-up. A simple figure built from recordings of real signers is also available.

All data stays in the browser on each device (localStorage). Nothing is sent to a server.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole app |
| `avatar.js`, `lib/`, `michelle.gltf.json` | Live 3D fingerspelling character (three.js) |
| `sprites/` | Pre-rendered 3D handshapes, used when a device cannot run 3D graphics |
| `letters.json` | Real-signer letter poses for the simple figure |
| `signs.json` | Sign dictionary index, built by `sign-index-src/build.py` |
| `tests/uat.js` | User acceptance tests (Playwright) |
| `tests/render-sprites.js` | Regenerates `sprites/` from `avatar.js` |

## Testing

Serve the folder (`python3 -m http.server 8765`), then run `node tests/uat.js`. The tests cover desktop and phone widths in light and dark mode.

## Credits and licenses

- 3D rendering: [three.js](https://threejs.org) (MIT).
- Character: "Michelle" from the three.js examples (originally from Adobe Mixamo).
- Simple-figure letter poses: [sign-language-processing/spoken-to-signed-translation](https://github.com/sign-language-processing/spoken-to-signed-translation) (MIT).
- Sign links: [ASLCore](https://aslcore.org) and [ASL-LEX 2.0](https://asl-lex.org) (CC BY-NC 4.0). The tool only links to their videos and does not copy them.
- Font: Atkinson Hyperlegible (SIL Open Font License).

The 3D handshapes were hand-built and have not yet been reviewed by a fluent ASL signer.
