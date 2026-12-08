// 3D fingerspelling avatar. Hand shapes for the ASL manual alphabet are authored as
// finger flex angles and thumb directions in the hand's own frame, so they work on any
// Mixamo-rigged character. Rendering: three.js (MIT). Character: Michelle (Mixamo).
import * as THREE from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FINGERS = ['Index', 'Middle', 'Ring', 'Pinky'];
const FIST = [88, 100, 65], CURL = [80, 95, 75], OPEN = [0, 0, 0];
// thumb presets: directions of the three thumb segments, as [f, s, n] weights in the hand frame
// f = toward fingertips, s = toward thumb side, n = out of the palm (palm side)
const TH = {
  side: [[0.45, 0.85, 0.25], [0.9, 0.35, 0.15], [1, 0.15, 0.05]],          // A: along side of index
  acrossLow: [[0.35, -0.1, 0.75], [0.1, -0.85, 0.5], [-0.1, -1, 0.25]],   // B, I: folded across palm
  acrossFist: [[0.35, 0.05, 0.8], [0.2, -0.75, 0.65], [0.05, -1, 0.35]],  // S, U, V, X: across fingers
  out: [[0.15, 1, 0.1], [0.05, 1, 0.05], [0, 1, 0]],                      // L, Y: straight out
  oval: [[0.35, 0.45, 0.8], [0.55, 0.0, 0.85], [0.45, -0.45, 0.8]],
  curve: [[0.35, 0.55, 0.75], [0.6, 0.1, 0.8], [0.7, -0.35, 0.6]],        // C, O
  pinch: [[0.35, 0.5, 0.8], [0.6, -0.05, 0.8], [0.55, -0.45, 0.7]],       // D, F
  under: [[0.6, 0.05, 0.7], [0.15, -0.85, 0.4], [0.0, -1, 0.1]],         // E
  between: [[0.45, 0.3, 0.8], [0.75, 0.0, 0.65], [0.85, -0.15, 0.45]],    // K, P, T
  tuck3: [[0.3, 0.05, 0.6], [0.2, -0.75, 0.35], [0.1, -1, 0.1]],          // M
  tuck2: [[0.32, 0.1, 0.6], [0.3, -0.6, 0.45], [0.25, -0.9, 0.25]],       // N
  parallel: [[0.55, 0.65, 0.35], [0.95, 0.25, 0.1], [1, 0.1, 0]],          // G, Q
  onPinky: [[0.3, -0.1, 0.75], [0.05, -0.85, 0.5], [-0.2, -0.95, 0.3]]    // W
};
// hand orientation presets in world space: fingers direction and palm direction
const UP = { f: [0, 1, 0.12], n: [0, 0.05, 1] };          // fingers up, palm to viewer
const SIDE = { f: [0.05, 1, 0.1], n: [0.85, 0, 0.5] };    // palm toward signer's left (C, O)
const POINT = { f: [1, 0.05, 0.3], n: [0.1, 0.1, -1], arm: { upper: [-0.4, -0.72, 0.56], fore: [0.5, 0.55, 0.67] } }; // G, H: point across, palm in
const DOWN = { f: [0.2, -0.8, 0.55], n: [0.1, 0.5, -0.85], arm: { upper: [-0.4, -0.78, 0.48], fore: [-0.12, 0.62, 0.78] } }; // P, Q: point down
const L = (fingers, thumb, orient = UP, extra = {}) => ({ fingers, thumb, orient, ...extra });
export const LETTERS = {
  A: L([FIST, FIST, FIST, FIST], 'side', UP, { thumbTo: { at: ['Index2'], off: [0.012, 0.01, 0.004] } }),
  B: L([OPEN, OPEN, OPEN, OPEN], 'acrossLow', UP, { spread: [0, 0, 0, 0] }),
  C: L([[35, 55, 35], [35, 55, 35], [35, 55, 35], [35, 55, 35]], 'curve', SIDE, { spread: [0, 0, 0, 0] }),
  D: L([OPEN, [55, 75, 45], [55, 75, 45], [55, 75, 45]], 'pinch'),
  E: L([[25, 105, 85], [25, 105, 85], [25, 105, 85], [25, 105, 85]], 'under', UP, { spread: [0, 0, 0, 0], thumbTo: { at: ['Middle4', 'Ring4'], off: [-0.018, 0, -0.004] } }),
  F: L([[50, 70, 35], OPEN, OPEN, OPEN], 'pinch', UP, { spread: [0, 4, 10, 18] }),
  G: L([OPEN, FIST, FIST, FIST], 'parallel', POINT),
  H: L([OPEN, OPEN, FIST, FIST], 'tuck2', POINT, { spread: [0, 0, 0, 0] }),
  I: L([FIST, FIST, FIST, OPEN], 'acrossFist'),
  J: L([FIST, FIST, FIST, OPEN], 'acrossFist', UP, { path: 'J' }),
  K: L([OPEN, [35, 0, 0], FIST, FIST], 'between', UP, { spread: [-6, 10, 0, 0] }),
  L: L([OPEN, FIST, FIST, FIST], 'out'),
  M: L([[70, 85, 40], [70, 85, 40], [70, 85, 40], FIST], 'tuck3', UP, { spread: [0, 0, 0, 0], thumbTo: { at: ['Ring3', 'Pinky3'], off: [-0.006, -0.004, -0.004] } }),
  N: L([[70, 85, 40], [70, 85, 40], FIST, FIST], 'tuck2', UP, { spread: [0, 0, 0, 0], thumbTo: { at: ['Middle2', 'Ring2'], off: [-0.012, 0, -0.008] } }),
  O: L([[55, 75, 50], [55, 72, 48], [55, 70, 45], [55, 68, 42]], 'oval', { f: [0.05, 1, 0.1], n: [1, 0, 0.12] }, { spread: [0, 0, 0, 0], thumbTo: { at: ['Index4', 'Middle4'], off: [0, 0, 0.004] } }),
  P: L([OPEN, [35, 0, 0], FIST, FIST], 'between', DOWN, { spread: [-6, 10, 0, 0] }),
  Q: L([OPEN, FIST, FIST, FIST], 'parallel', DOWN),
  R: L([OPEN, OPEN, FIST, FIST], 'acrossFist', UP, { spread: [10, -12, 0, 0] }),
  S: L([FIST, FIST, FIST, FIST], 'acrossFist'),
  T: L([[75, 95, 55], FIST, FIST, FIST], 'between', UP, { thumbTo: { at: ['Index3', 'Middle3'], off: [0.0, 0.002, -0.006] } }),
  U: L([OPEN, OPEN, FIST, FIST], 'acrossFist', UP, { spread: [2, -2, 0, 0] }),
  V: L([OPEN, OPEN, FIST, FIST], 'acrossFist', UP, { spread: [-12, 12, 0, 0] }),
  W: L([OPEN, OPEN, OPEN, FIST], 'onPinky', UP, { spread: [-12, 0, 12, 0] }),
  X: L([[15, 95, 70], FIST, FIST, FIST], 'acrossFist'),
  Y: L([FIST, FIST, FIST, OPEN], 'out', UP, { spread: [0, 0, 0, 25] }),
  Z: L([OPEN, FIST, FIST, FIST], 'acrossFist', { f: [0.1, 0.85, 0.6], n: [0, -0.4, 1] }, { path: 'Z' })
};

const ARM_HOME = { upper: [-0.32, -0.88, 0.38], fore: [-0.18, 0.86, 0.48] };
const ARM_LOW = { upper: [-0.3, -0.95, 0.15], fore: [-0.25, 0.4, 0.88] };
const ARM_REST = { upper: [-0.12, -1, 0.06], fore: [-0.05, -1, 0.15] };

export async function createAvatar(canvas, url = 'michelle.gltf.json') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a93a8, 2.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(1.2, 2.2, 3); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8); fill.position.set(-2, 1, 2); scene.add(fill);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  const handCam = new THREE.PerspectiveCamera(22, 1, 0.02, 20);
  const gltf = await new GLTFLoader().loadAsync(url);
  const model = gltf.scene; scene.add(model);
  model.traverse(o => { if (o.isMesh) { o.frustumCulled = false; } });
  const B = {};
  model.traverse(o => { if (o.isBone) B[o.name.replace(/^mixamorig:?/, '')] = o; });
  const all = Object.values(B);
  const rest = new Map(all.map(b => [b, b.quaternion.clone()]));
  model.updateMatrixWorld(true);
  const wpos = b => b.getWorldPosition(new THREE.Vector3());
  const wq = b => b.getWorldQuaternion(new THREE.Quaternion());
  // rest palm frame of the right hand, stored in hand-local coordinates
  const H = B.RightHand;
  const restF = wpos(B.RightHandMiddle1).sub(wpos(H)).normalize();
  const restS0 = wpos(B.RightHandIndex1).sub(wpos(B.RightHandPinky1)).normalize();
  let restN = new THREE.Vector3().crossVectors(restS0, restF).normalize();
  // palm normal should point away from the back of the hand: at rest (T-pose, palm down) that is -y
  if (restN.y > 0) restN.negate();
  const restS = new THREE.Vector3().crossVectors(restF, restN).normalize();
  if (restS.dot(restS0) < 0) restS.negate();
  const inv = wq(H).invert();
  const fL = restF.clone().applyQuaternion(inv), nL = restN.clone().applyQuaternion(inv), sL = restS.clone().applyQuaternion(inv);
  const frame = () => { const q = wq(H); return { f: fL.clone().applyQuaternion(q), n: nL.clone().applyQuaternion(q), s: sL.clone().applyQuaternion(q) }; };

  function rotateWorld(b, qw) { // apply world-space rotation qw to bone b
    const parentQ = b.parent ? wq(b.parent) : new THREE.Quaternion();
    const cur = wq(b);
    const target = qw.clone().multiply(cur);
    b.quaternion.copy(parentQ.invert().multiply(target));
    b.updateMatrixWorld(true);
  }
  function aim(b, child, dir) {
    const cur = wpos(child).sub(wpos(b)).normalize();
    rotateWorld(b, new THREE.Quaternion().setFromUnitVectors(cur, dir.clone().normalize()));
  }
  function orientHand(fDir, nDir) {
    const fr = frame();
    rotateWorld(H, new THREE.Quaternion().setFromUnitVectors(fr.f, fDir.clone().normalize()));
    const f2 = frame(); const want = nDir.clone().normalize();
    const nP = f2.n.clone().projectOnPlane(f2.f).normalize(), wP = want.projectOnPlane(f2.f).normalize();
    let ang = nP.angleTo(wP); if (new THREE.Vector3().crossVectors(nP, wP).dot(f2.f) < 0) ang = -ang;
    rotateWorld(H, new THREE.Quaternion().setFromAxisAngle(f2.f, ang));
  }
  function setArm(side, a) {
    const s = side === 'R' ? 'Right' : 'Left', mx = side === 'R' ? 1 : -1;
    aim(B[s + 'Arm'], B[s + 'ForeArm'], V(a.upper[0] * mx, a.upper[1], a.upper[2]));
    aim(B[s + 'ForeArm'], B[s + 'Hand'], V(a.fore[0] * mx, a.fore[1], a.fore[2]));
  }
  function poseLetter(spec, arm = ARM_HOME, handOverride) {
    all.forEach(b => b.quaternion.copy(rest.get(b)));
    model.updateMatrixWorld(true);
    setArm('L', ARM_REST);
    setArm('R', arm);
    const o = handOverride || spec.orient;
    orientHand(V(...o.f), V(...o.n));
    const sp = spec.spread || [-4, 0, 4, 9];
    FINGERS.forEach((fn, i) => {
      const fr = frame();
      const b1 = B[`RightHand${fn}1`];
      if (sp[i]) rotateWorld(b1, new THREE.Quaternion().setFromAxisAngle(fr.n, THREE.MathUtils.degToRad(sp[i])));
      const d0 = wpos(B[`RightHand${fn}2`]).sub(wpos(b1)).normalize();
      const axis = new THREE.Vector3().crossVectors(d0, frame().n).normalize();
      spec.fingers[i].forEach((deg, j) => {
        const b = B[`RightHand${fn}${j + 1}`];
        if (deg) rotateWorld(b, new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(deg)));
      });
    });
    const t = TH[spec.thumb], fr = frame();
    t.forEach((w, j) => {
      const dir = fr.f.clone().multiplyScalar(w[0]).add(fr.s.clone().multiplyScalar(w[1])).add(fr.n.clone().multiplyScalar(w[2]));
      aim(B[`RightHandThumb${j + 1}`], B[`RightHandThumb${j + 2}`], dir);
    });
    if (spec.thumbTo) reachThumb(spec.thumbTo);
    return new Map(all.map(b => [b, b.quaternion.clone()]));
  }
  // thumb inverse kinematics: move the thumb tip onto a point defined by finger bones plus an
  // offset in the hand frame, so contacts (O, F, D) and tucks (A, E, M, N, T) are exact
  function reachThumb(tt) {
    const fr = frame();
    const tgt = new THREE.Vector3();
    tt.at.forEach(n => tgt.add(wpos(B['RightHand' + n]))); tgt.multiplyScalar(1 / tt.at.length);
    const o = tt.off || [0, 0, 0];
    tgt.add(fr.f.clone().multiplyScalar(o[0])).add(fr.s.clone().multiplyScalar(o[1])).add(fr.n.clone().multiplyScalar(o[2]));
    const tip = B.RightHandThumb4;
    for (let it = 0; it < 24; it++) {
      for (const j of [3, 2, 1]) {
        const b = B['RightHandThumb' + j], bp = wpos(b);
        const a = wpos(tip).sub(bp), c = tgt.clone().sub(bp);
        if (a.lengthSq() < 1e-10 || c.lengthSq() < 1e-10) continue;
        const q = new THREE.Quaternion().setFromUnitVectors(a.normalize(), c.normalize());
        // damp so the chain bends smoothly instead of the tip joint doing all the work
        rotateWorld(b, new THREE.Quaternion().slerp(q, j === 1 ? 0.6 : 0.35));
      }
      if (wpos(tip).distanceTo(tgt) < 0.002) break;
    }
  }
  const cache = new Map();
  const keyFor = (ch, variant = 0) => {
    const k = ch + variant; if (cache.has(k)) return cache.get(k);
    const spec = LETTERS[ch]; let p;
    if (variant === 'J1') p = poseLetter(spec, { upper: [-0.3, -0.9, 0.3], fore: [-0.05, 0.55, 0.83] }, { f: [0.3, 0.6, 0.75], n: [-0.6, 0, 0.3] });
    else if (variant === 'J2') p = poseLetter(spec, { upper: [-0.3, -0.92, 0.28], fore: [0.1, 0.45, 0.88] }, { f: [0.2, 0.75, 0.6], n: [-0.9, 0, -0.3] });
    else if (String(variant).startsWith('Z')) {
      const pts = { Z1: [-0.35, 0.9, 0.3], Z2: [0.05, 0.9, 0.42], Z3: [-0.35, 0.72, 0.6], Z4: [0.05, 0.72, 0.68] }[variant];
      p = poseLetter(spec, { upper: ARM_HOME.upper, fore: pts });
    } else if (variant === 'R2') p = poseLetter(spec, { upper: [-0.38, -0.86, 0.36], fore: [-0.32, 0.84, 0.45] });
    else p = poseLetter(spec, spec.orient.arm || ARM_HOME);
    cache.set(k, p); return p;
  }
  // timeline of keyframes: {pose, hold, move, li}
  function plan(word) {
    const ls = [...word.toUpperCase()].filter(c => c >= 'A' && c <= 'Z');
    const ws = new Set(); { let i = 0, gap = false; for (const c of word.toUpperCase()) { if (c >= 'A' && c <= 'Z') { if (gap && i) ws.add(i); i++; gap = false; } else gap = true; } }
    const ks = [];
    ls.forEach((c, i) => {
      if (ws.has(i) && ks.length) ks[ks.length - 1].hold += 0.35;
      const dbl = i > 0 && ls[i - 1] === c;
      if (c === 'J') { ks.push({ pose: keyFor('J'), move: 0.22, hold: 0.08, li: i }, { pose: keyFor('J', 'J1'), move: 0.18, hold: 0, li: i }, { pose: keyFor('J', 'J2'), move: 0.18, hold: 0.25, li: i }); }
      else if (c === 'Z') { ['Z1', 'Z2', 'Z3', 'Z4'].forEach((v, j) => ks.push({ pose: keyFor('Z', v), move: j ? 0.16 : 0.22, hold: j === 3 ? 0.25 : 0.02, li: i })); }
      else ks.push({ pose: keyFor(c, dbl ? 'R2' : 0), move: 0.22, hold: 0.32, li: i });
    });
    return { ls, ks };
  }
  const restPose = new Map(all.map(b => [b, b.quaternion.clone()]));
  const idle = (() => { all.forEach(b => b.quaternion.copy(rest.get(b))); model.updateMatrixWorld(true); setArm('L', ARM_REST); setArm('R', ARM_REST); return new Map(all.map(b => [b, b.quaternion.clone()])); })();
  function apply(a, b, k) { all.forEach(bn => bn.quaternion.copy(a.get(bn)).slerp(b.get(bn), k)); model.updateMatrixWorld(true); }

  let W = 1, Hh = 1;
  function resize() {
    const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); Hh = Math.max(1, r.height);
    renderer.setSize(W, Hh, false);
  }
  const head = wpos(B.Head);
  function render() {
    resize();
    renderer.setScissorTest(true);
    const split = W > 380 ? 0.6 : 0.55, wMain = Math.round(W * split);
    // main view: upper body
    cam.aspect = wMain / Hh; cam.position.set(0.12, head.y - 0.05, 2.25); cam.lookAt(-0.12, head.y - 0.22, 0); cam.updateProjectionMatrix();
    renderer.setViewport(0, 0, wMain, Hh); renderer.setScissor(0, 0, wMain, Hh); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    // close-up of the hand
    const hp = wpos(B.RightHandMiddle1).lerp(wpos(H), 0.3);
    handCam.aspect = (W - wMain - 8) / Hh; handCam.position.set(hp.x + 0.05, hp.y + 0.02, hp.z + 0.72); handCam.lookAt(hp); handCam.updateProjectionMatrix();
    renderer.setViewport(wMain + 8, 0, W - wMain - 8, Hh); renderer.setScissor(wMain + 8, 0, W - wMain - 8, Hh); renderer.clear();
    renderer.render(scene, handCam);
    renderer.setScissorTest(false);
  }
  apply(idle, idle, 0); render();
  let raf = 0, state = null;
  function spell(word, speed = 0.8, onLetter = () => { }, onDone = () => { }, opts = {}) {
    cancelAnimationFrame(raf);
    const { ls, ks } = plan(word); if (!ks.length) return;
    // holdLast: finish on the last letter instead of lowering the hand, so the close-up matches the label
    // fromCurrent: start from wherever the hands are now (live captions sign word after word without dropping the hand)
    const start = opts.fromCurrent ? new Map(all.map(b => [b, b.quaternion.clone()])) : idle;
    const seq = [{ pose: start, move: 0, hold: opts.fromCurrent ? 0 : 0.15, li: -1 }, ...ks, opts.holdLast ? { pose: ks[ks.length - 1].pose, move: 0, hold: 0.01, li: ks[ks.length - 1].li } : { pose: idle, move: 0.4, hold: 0, li: ks[ks.length - 1].li }];
    let t = 0, i = 1, last = 0, lastLi = -2;
    state = { playing: true, ls, i: 0, n: seq.length, done: false };
    const step = ts => {
      const dt = last ? Math.min(0.1, (ts - last) / 1000) * speed : 0; last = ts; t += dt;
      while (i < seq.length && t >= seq[i].move + seq[i].hold) { t -= seq[i].move + seq[i].hold; i++; }
      if (i >= seq.length) { const end = seq[seq.length - 1].pose; apply(end, end, 0); render(); state.playing = false; state.done = true; onDone(); return; }
      const cur = seq[i], prev = seq[i - 1];
      let k = cur.move ? Math.min(1, t / cur.move) : 1; k = k * k * (3 - 2 * k);
      apply(prev.pose, cur.pose, k); render();
      const li = k > 0.5 ? cur.li : prev.li; if (li !== lastLi) { lastLi = li; onLetter(li); }
      state.i = i; raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  // still pose for pre-rendering: ch is a letter or 'idle', variant as in keyFor (0, 'J1', 'Z3', 'R2'...)
  function pose(ch, variant = 0) { const p = ch === 'idle' ? idle : keyFor(ch, variant); apply(p, p, 0); render(); }
  function show(ch) { if (LETTERS[ch]) { apply(keyFor(ch), keyFor(ch), 0); render(); } }
  function stop() { cancelAnimationFrame(raf); if (state) state.playing = false; }
  // lower the hand smoothly back to the resting pose
  function relax(dur = 0.4) {
    cancelAnimationFrame(raf); if (state) state.playing = false;
    const from = new Map(all.map(b => [b, b.quaternion.clone()])); let t = 0, last = 0;
    const step = ts => { t += last ? Math.min(0.1, (ts - last) / 1000) : 0; last = ts; let k = Math.min(1, t / dur); k = k * k * (3 - 2 * k); apply(from, idle, k); render(); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  const ro = new ResizeObserver(() => render()); ro.observe(canvas);
  function debug(){const fr=frame(),h=wpos(H);const t=n=>{const v=wpos(B['RightHand'+n]).sub(h);return [v.dot(fr.f),v.dot(fr.s),v.dot(fr.n)].map(x=>+x.toFixed(3))};return {f:fr.f.toArray().map(x=>+x.toFixed(2)),n:fr.n.toArray().map(x=>+x.toFixed(2)),s:fr.s.toArray().map(x=>+x.toFixed(2)),index4:t('Index4'),index3:t('Index3'),index2:t('Index2'),mid4:t('Middle4'),index1:t('Index1'),thumb4:t('Thumb4'),pinky1:t('Pinky1')}}
  return { spell, show, pose, stop, rest: relax, render, debug, get state() { return state; }, dispose() { stop(); ro.disconnect(); renderer.dispose(); } };
}
