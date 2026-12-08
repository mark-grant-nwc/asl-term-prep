// User acceptance tests for the live class page (live.html).
// Needs: the site served on 127.0.0.1:8765 and a local PeerJS server on 127.0.0.1:9000
// (node -e "require('peer').PeerServer({port:9000,path:'/',host:'127.0.0.1'})").
// Speech recognition is replaced by a fake that the test drives, because a test browser has no speech service.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://127.0.0.1:8765/';
const PEER = '?peer=127.0.0.1:9000';
const results = []; let errors = [];
const check = (name, ok, info = '') => { results.push({ name, ok, info }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? ' :: ' + info : '')); };
fs.mkdirSync('/tmp/uat/shots', { recursive: true });

// Fake browser speech recognition. window.__say(text,{final}) sends a result to the newest instance.
const FAKE = `(() => {
  const all = []; window.__recs = all; window.__recStarts = 0;
  class FakeRec { constructor(){ this.results=[]; all.push(this); }
    start(){ window.__recStarts++; this.on=true; setTimeout(()=>this.onstart&&this.onstart(),10); }
    stop(){ this.abort(); } abort(){ if(!this.on) return; this.on=false; setTimeout(()=>this.onend&&this.onend(),5); } }
  window.SpeechRecognition = FakeRec; window.webkitSpeechRecognition = FakeRec;
  const cur = () => [...all].reverse().find(r=>r.on);
  window.__say = (text, final=true) => { const r=cur(); if(!r) return false;
    let last=r.results[r.results.length-1]; if(!last||last.isFinal){ last={isFinal:false,0:{transcript:''},length:1}; r.results.push(last); }
    last[0]={transcript:text}; last.isFinal=final; const idx=r.results.length-1;
    r.onresult({resultIndex:idx, results:r.results}); return true; };
  window.__recEnd = () => { const r=cur(); if(r){ r.on=false; r.onend&&r.onend(); } };
  window.__recErr = (e) => { const r=cur(); if(r){ r.onerror&&r.onerror({error:e}); r.on=false; r.onend&&r.onend(); } };
})();`;
const NOSR = `delete window.SpeechRecognition; delete window.webkitSpeechRecognition; Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined});`;

async function overflow(p) { return p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); }
async function smallTargets(p, scope) { return p.evaluate(sc => [...document.querySelectorAll(sc + ' button:not(.kt), ' + sc + ' select, ' + sc + ' input:not([type=checkbox]):not([type=range]), nav a')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.id || e.textContent.trim().slice(0, 20)), scope); }
async function figInk(p) { return p.evaluate(() => { const c = document.getElementById('figCv') || document.getElementById('figImg'); if (!c) return -1; const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, t.width, t.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 0) n++; return n; }); }
// WCAG contrast of an element's text against its own (or nearest) background
async function contrast(p, sel) { return p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return 0; const rgb = c => (c.match(/[\d.]+/g) || []).map(Number); const bgOf = el => { while (el) { const c = rgb(getComputedStyle(el).backgroundColor); if (c.length === 3 || c[3] > 0) return c; el = el.parentElement; } return [255, 255, 255]; };
  const L = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const a = L(rgb(getComputedStyle(e).color)), b = L(bgOf(e)); return +((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(2); }, sel); }
const blocks = p => p.evaluate(() => [...document.querySelectorAll('#log .blk:not(.int)')].map(b => ({ name: b.querySelector('.nm').textContent, text: b.querySelector('.tx').textContent })));

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [label, vp, scheme, mobile] of [['desktop', { width: 1280, height: 900 }, 'light', false], ['phone', { width: 390, height: 844 }, 'light', true], ['phone-dark', { width: 390, height: 844 }, 'dark', true], ['tablet', { width: 820, height: 1100 }, 'dark', true]]) {
    const T = s => label + ': ' + s;
    const ctx = await b.newContext({ viewport: vp, colorScheme: scheme, hasTouch: mobile, isMobile: mobile, acceptDownloads: true });
    await ctx.addInitScript(FAKE);
    const p = await ctx.newPage(); errors = [];
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g|favicon/.test(m.text())) errors.push(m.text()); });
    // visit the study tool first so the sample course terms exist, like a student who prepped
    await p.goto(BASE + 'index.html'); await p.waitForTimeout(300);
    check(T('study tool links to Live class'), await p.isVisible('nav a[href="live.html"]'));
    await p.click('nav a[href="live.html"]'); await p.waitForLoadState(); await p.waitForTimeout(300);
    check(T('setup screen shows three ways to start'), await p.evaluate(() => document.querySelectorAll('.choice').length === 3));
    check(T('course terms from study list are counted'), /15 course terms/.test(await p.textContent('#termNote')), await p.textContent('#termNote'));
    check(T('no horizontal overflow (setup)'), await overflow(p) <= 0, String(await overflow(p)));
    check(T('touch targets >=44px (setup)'), (await smallTargets(p, '#setup')).length === 0, JSON.stringify(await smallTargets(p, '#setup')));
    await p.screenshot({ path: `/tmp/uat/shots/live-${label}-setup.png`, fullPage: true });

    // speaker editor
    await p.fill('#sn0', 'Dr. Lee'); await p.click('#addSpk'); await p.fill('#sn2', 'Jordan');
    const sp = await p.evaluate(() => JSON.parse(localStorage.getItem('aslTermPrep.live.v1')).speakers);
    check(T('speakers can be renamed and added, and are saved'), sp.length === 3 && sp[0].name === 'Dr. Lee' && sp[2].name === 'Jordan' && new Set(sp.map(s => s.c)).size === 3, JSON.stringify(sp.map(s => s.name + ':' + s.c)));

    // ---- listen on this device ----
    await p.click('#goLocal');
    await p.waitForFunction(() => /Listening/.test(document.getElementById('statusTx').textContent), null, { timeout: 5000 });
    check(T('status shows Listening'), true);
    check(T('who-is-talking chips show every person'), await p.evaluate(() => document.querySelectorAll('#who .chip').length) === 3);
    await p.waitForFunction(() => window.__live.FIG.api, null, { timeout: 60000 });
    const kind = await p.evaluate(() => window.__live.FIG.kind);
    check(T('3D figure loads'), kind === '3d', kind);
    await p.evaluate(() => window.__say('today we will talk about glycolysis', false));
    await p.waitForTimeout(150);
    check(T('unfinished speech shows as "speaking…"'), await p.isVisible('#log .blk.int') && /glycolysis/.test(await p.textContent('#log .blk.int')));
    const early = await p.evaluate(() => window.__live.FIG.busy && document.getElementById('wlabel').textContent);
    check(T('figure starts signing a course term before the sentence ends'), early === 'glycolysis', String(early));
    check(T('name tag on figure shows the speaker'), /Dr\. Lee \(instructor\)/.test(await p.textContent('#ntag')));
    await p.evaluate(() => window.__say('today we will talk about glycolysis and ATP', true));
    await p.waitForTimeout(150);
    let bl = await blocks(p);
    check(T('finished sentence is labelled with the speaker'), bl.length === 1 && bl[0].name === 'Dr. Lee' && /glycolysis and ATP/.test(bl[0].text), JSON.stringify(bl));
    check(T('course terms highlighted in captions'), await p.evaluate(() => [...document.querySelectorAll('#log .kt')].map(e => e.textContent).join('|')) === 'glycolysis|ATP');
    for (const sel of ['#log .kt', '#log .blk .nm', '#who .chip', '#ntag', '#log .blk:not(.int) .tx']) { const cr = await contrast(p, sel); check(T('readable contrast: ' + sel), cr >= 4.5, String(cr)); }
    const q1 = await p.evaluate(() => window.__live.Q.map(x => x.w));
    check(T('term heard early is not queued twice; new term queued'), q1.join() === 'ATP', q1.join());
    // switch speaker with keyboard (desktop) or tap (phone)
    if (mobile) await p.tap('#who .chip:nth-of-type(2)'); else { await p.locator('#log').focus(); await p.keyboard.press('2'); }
    check(T('picking a speaker marks their chip'), await p.evaluate(() => document.querySelector('#who .chip[aria-pressed=true]').textContent.includes('Classmate')));
    await p.evaluate(() => window.__say('is the mitochondria where the Krebs cycle happens', true));
    await p.waitForTimeout(100);
    bl = await blocks(p);
    check(T('next speaker gets their own caption block and colour'), bl.length === 2 && bl[1].name === 'Classmate' && await p.evaluate(() => { const b = [...document.querySelectorAll('#log .blk')]; return getComputedStyle(b[0]).borderLeftColor !== getComputedStyle(b[1]).borderLeftColor; }), JSON.stringify(bl));
    // instructor first when queued together
    const next = await p.evaluate(() => { const L = window.__live; const was = L.FIG.busy; L.FIG.busy = true; L.Q.splice(0); L.enqueue([{ w: 'cell', sp: 'l1', p: 1 }, { w: 'atom', sp: 'l0', p: 0 }]); const w = L.takeNext().w; L.Q.splice(0); L.FIG.busy = was; return w; });
    const order = ['cell', 'atom'];
    check(T('instructor is signed first when people overlap'), next === 'atom', order.join() + ' -> ' + next);
    // stall: unfinished text with no final result is committed after a pause
    await p.evaluate(() => window.__say('and what about fermentation', false));
    await p.waitForTimeout(3000);
    bl = await blocks(p);
    check(T('speech without a final result is still saved after a pause'), /fermentation/.test(bl[bl.length - 1].text) && !(await p.$('#log .blk.int')), JSON.stringify(bl.slice(-1)));
    // recognition ends on its own (browsers stop after silence): it must restart
    const s0 = await p.evaluate(() => window.__recStarts);
    await p.evaluate(() => window.__recEnd()); await p.waitForTimeout(400);
    check(T('listening restarts by itself after the browser stops it'), await p.evaluate(() => window.__recStarts) === s0 + 1);
    // final result arriving after a forced commit is not duplicated
    await p.evaluate(() => window.__say('the electron transport chain', false)); await p.waitForTimeout(2900);
    await p.evaluate(() => window.__say('the electron transport chain makes most ATP', true)); await p.waitForTimeout(100);
    const lastTx = (await blocks(p)).slice(-1)[0].text;
    check(T('late final result adds only the new words'), (lastTx.match(/electron transport chain/gi) || []).length === 1 && /makes most ATP/i.test(lastTx), lastTx);
    // scroll-back
    await p.evaluate(() => { for (let i = 0; i < 40; i++) window.__live.addFinal(i % 2 ? 'l0' : 'l1', 'Line number ' + i + ' of a long discussion about cells.', Date.now() + i * 20000); });
    await p.evaluate(() => { document.getElementById('log').scrollTop = 0; document.getElementById('log').dispatchEvent(new Event('scroll')); });
    await p.evaluate(() => window.__live.addFinal('l0', 'A brand new line arrives.', Date.now() + 999999));
    await p.waitForTimeout(100);
    const sc = await p.evaluate(() => ({ top: document.getElementById('log').scrollTop, jump: !document.getElementById('jump').classList.contains('hidden') }));
    check(T('scrolling back holds your place and shows "Back to live"'), sc.top < 50 && sc.jump, JSON.stringify(sc));
    await p.click('#jump'); await p.waitForTimeout(100);
    check(T('"Back to live" returns to the newest caption'), await p.evaluate(() => { const l = document.getElementById('log'); return l.scrollHeight - l.scrollTop - l.clientHeight < 5; }));
    // tap a highlighted term
    await p.evaluate(() => { document.getElementById('log').scrollTop = 0; });
    await p.click('#log .kt >> nth=0');
    await p.waitForTimeout(200);
    check(T('tapping a term shows how it is signed'), /glycolysis/i.test(await p.textContent('#tinfo')) && /(Recommended sign|Fingerspell|Class sign)/.test(await p.textContent('#tinfo')), (await p.textContent('#tinfo')).slice(0, 120));
    check(T('no horizontal overflow (live)'), await overflow(p) <= 0, String(await overflow(p)));
    check(T('touch targets >=44px (live)'), (await smallTargets(p, '#liveView')).length === 0, JSON.stringify(await smallTargets(p, '#liveView')));
    await p.evaluate(() => window.scrollTo(0, 0));
    const lay = await p.evaluate(() => { const st = document.getElementById('stage').getBoundingClientRect(), lg = document.getElementById('log').getBoundingClientRect(); return { stTop: Math.round(st.top), logTop: Math.round(lg.top), logBottom: Math.round(lg.bottom), vh: innerHeight }; });
    check(T('figure and captions are on screen together'), lay.stTop >= 0 && lay.logTop < lay.vh - 200 && (label === 'desktop' || lay.logBottom <= lay.vh + 4), JSON.stringify(lay));
    const ink = await figInk(p);
    check(T('figure is drawn (not blank)'), ink > 1500, String(ink));
    await p.screenshot({ path: `/tmp/uat/shots/live-${label}-local.png`, fullPage: false });
    // settings
    await p.click('#settings summary');
    await p.click('#capSize button[data-v="36"]');
    check(T('caption size can be made extra large'), await p.evaluate(() => getComputedStyle(document.getElementById('log')).fontSize) === '36px');
    await p.click('#figMode button[data-v="all"]');
    await p.evaluate(() => { window.__live.addFinal('l0', 'so here is a very long sentence that nobody could ever fingerspell in real time because people talk much faster than fingerspelling can go and the figure needs to skip', Date.now() + 2e6); });
    await p.waitForTimeout(200);
    const beh = await p.textContent('#behind');
    const qs = await p.evaluate(() => window.__live.Q.reduce((a, x) => a + x.w.length, 0));
    check(T('"every word" mode skips ahead instead of falling far behind'), /Skipped \d+ word/.test(beh) && qs < 40, beh + ' queued letters ' + qs);
    await p.click('#figMode button[data-v="terms"]'); await p.click('#capSize button[data-v="22"]');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#dlBtn')]);
    const txt = fs.readFileSync(await dl.path(), 'utf8');
    check(T('transcript downloads with speaker names'), /Dr\. Lee: Today we will talk about glycolysis/.test(txt) && /Classmate: Is the mitochondria/.test(txt));
    // microphone blocked
    await p.evaluate(() => window.__recErr('not-allowed')); await p.waitForTimeout(200);
    check(T('blocked microphone explains how to fix it'), /Allow the microphone/.test(await p.textContent('#statusTx')) && (await p.textContent('#pauseBtn')) === 'Resume');
    await p.click('#pauseBtn'); await p.waitForTimeout(200);
    check(T('Resume starts listening again'), /Listening/.test(await p.textContent('#statusTx')));
    // captions survive a reload
    await p.reload(); await p.waitForTimeout(300); await p.click('#goLocal'); await p.waitForTimeout(300);
    check(T('captions are kept after reloading the page'), (await blocks(p)).length >= 40);
    await p.click('#settings summary'); await p.click('#clrBtn'); await p.click('#clrBtn'); await p.waitForTimeout(500);
    check(T('clear captions (asks twice)'), (await blocks(p)).length === 0);
    await p.click('#endBtn');
    check(T('End returns to setup'), await p.isVisible('#setup'));

    // ---- demo ----
    await p.click('#goDemo');
    let sawOverlap = false, sawSam = false;
    for (let i = 0; i < 120; i++) { await p.waitForTimeout(250); const st = await p.evaluate(() => ({ ints: document.querySelectorAll('#log .blk.int').length, tag: document.getElementById('ntag').textContent, done: /finished/.test(document.getElementById('statusTx').textContent) })); if (st.ints >= 2) sawOverlap = true; if (/Sam/.test(st.tag)) sawSam = true; if (st.done) break; }
    if (label === 'desktop') await p.screenshot({ path: `/tmp/uat/shots/live-${label}-demo.png` });
    bl = await blocks(p);
    check(T('demo shows three named speakers'), new Set(bl.map(x => x.name)).size === 3, [...new Set(bl.map(x => x.name))].join());
    check(T('demo shows two people talking at once'), sawOverlap);
    check(T('figure name tag switches to a student when they ask'), sawSam);
    check(T('demo finishes'), /finished/.test(await p.textContent('#statusTx')));
    await p.screenshot({ path: `/tmp/uat/shots/live-${label}-demo-end.png`, fullPage: false });
    await p.click('#endBtn');
    check(T('no page errors'), errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ---- room: speakers join from their phones ----
  {
    const T = s => 'room: ' + s; errors = [];
    const hc = await b.newContext({ viewport: { width: 1280, height: 900 } }); await hc.addInitScript(FAKE);
    const host = await hc.newPage(); host.on('pageerror', e => errors.push('host ' + e.message));
    await host.goto(BASE + 'live.html' + PEER); await host.click('#goRoom');
    await host.waitForFunction(() => /^[A-Z0-9]{6}$/.test(document.getElementById('roomCode').textContent), null, { timeout: 15000 });
    const link = await host.getAttribute('#joinLink', 'href');
    check(T('room opens with a code and join link'), /live\.html\?peer=.*#join=[A-Z0-9]{6}$/.test(link), link);
    check(T('QR code shown for phones to scan'), await host.evaluate(() => !!document.querySelector('#qr svg')));
    const guest = async (name, instr) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await c.addInitScript(FAKE); const g = await c.newPage(); g.on('pageerror', e => errors.push(name + ' ' + e.message)); await g.goto(link); await g.fill('#gName', name); if (instr) await g.check('#gInstr'); await g.click('#gStart'); await g.waitForFunction(() => /Connected/.test(document.getElementById('gStatusTx').textContent), null, { timeout: 15000 }); return { c, g }; };
    const A = await guest('Dr. Rivera', true), B = await guest('Sam', false);
    check(T('speakers join and see "Connected"'), true);
    await host.waitForTimeout(300);
    check(T('Deaf student sees who joined'), /Dr\. Rivera \(instructor\)/.test(await host.textContent('#guests')) && /Sam/.test(await host.textContent('#guests')));
    await A.g.screenshot({ path: '/tmp/uat/shots/live-room-guest.png' });
    await A.g.evaluate(() => window.__say('please open your notes on the', false));
    await B.g.evaluate(() => window.__say('can I ask a question', false));
    await host.waitForTimeout(600);
    check(T('two speakers talking at once both appear live'), await host.evaluate(() => document.querySelectorAll('#log .blk.int').length) === 2);
    await A.g.evaluate(() => window.__say('please open your notes on the mitochondria', true));
    await B.g.evaluate(() => window.__say('can I ask a question about ATP', true));
    await host.waitForTimeout(600);
    const hb = await blocks(host);
    check(T('captions are labelled with each phone owner\'s name'), hb.some(x => x.name === 'Dr. Rivera' && /mitochondria/.test(x.text)) && hb.some(x => x.name === 'Sam' && /ATP/.test(x.text)), JSON.stringify(hb));
    check(T('speaker sees their own captions'), /mitochondria/.test(await A.g.textContent('#gMine')));
    await host.screenshot({ path: '/tmp/uat/shots/live-room-host.png' });
    // reconnect: guest phone drops and comes back with the same name and colour
    const col1 = await host.evaluate(() => [...window.__live.SP.values()].find(s => s.name === 'Sam').c);
    await B.c.close(); await host.waitForTimeout(17000);
    check(T('a speaker who leaves shows as reconnecting'), /Sam \(reconnecting\)/.test(await host.textContent('#guests')));
    const B2 = await guest('Sam', false); await host.waitForTimeout(500);
    const sams = await host.evaluate(() => [...window.__live.SP.values()].filter(s => s.name === 'Sam').map(s => s.c));
    check(T('a speaker who rejoins (new browser, same name) keeps the same colour'), sams.length === 1 && sams[0] === col1, JSON.stringify(sams) + ' was ' + col1);
    await B2.g.evaluate(() => window.__say('thanks, got it', true)); await host.waitForTimeout(500);
    check(T('rejoined speaker\'s captions arrive under their name'), (await blocks(host)).some(x => x.name === 'Sam' && /got it/.test(x.text)));
    check(T('no page errors in room test'), errors.length === 0, errors.join(' | '));
    await A.c.close(); await B2.c.close(); await hc.close();
  }

  // ---- fallbacks ----
  {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript(FAKE); const p = await c.newPage(); errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE + 'live.html?no3d#demo');
    await p.waitForFunction(() => window.__live.FIG.kind, null, { timeout: 20000 });
    await p.waitForTimeout(4000);
    check('fallback: pre-drawn figure used without 3D', await p.evaluate(() => window.__live.FIG.kind) === 'sprites' && await figInk(p) > 1500, String(await figInk(p)));
    check('fallback: no page errors', errors.length === 0, errors.join(' | '));
    await c.close();
    const c2 = await b.newContext(); await c2.addInitScript(NOSR); const p2 = await c2.newPage();
    await p2.goto(BASE + 'live.html');
    check('unsupported browser: explains and disables Start captions', await p2.isVisible('#noSpeech') && await p2.isDisabled('#goLocal') && await p2.isEnabled('#goDemo'));
    await p2.goto(BASE + 'live.html#join=ABC234'); await p2.reload();
    check('unsupported browser: speaker link explains to use Chrome or Safari', await p2.isVisible('#gNoSpeech'));
    await c2.close();
  }
  await b.close();
  const f = results.filter(r => !r.ok);
  console.log(`\n${results.length - f.length}/${results.length} passed`);
  fs.writeFileSync('/tmp/uat/live-results.json', JSON.stringify(results, null, 1));
  process.exit(f.length ? 1 : 0);
})();
