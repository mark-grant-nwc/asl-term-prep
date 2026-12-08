const {chromium}=require('playwright');
const fs=require('fs');
const BASE='http://127.0.0.1:8765/index.html';
const results=[];let errors=[];
const check=(name,ok,info='')=>{results.push({name,ok,info});console.log((ok?'PASS ':'FAIL ')+name+(info?' :: '+info:''))};
const ECON="Week 3: Supply and Demand. Price elasticity of demand measures how quantity demanded responds to price. Inelastic goods like insulin show low elasticity. The equilibrium price is where supply meets demand. A price ceiling below equilibrium creates a shortage; a price floor creates a surplus. Consumer surplus and producer surplus measure welfare. GDP and CPI will be covered next week.";
async function overflow(p){return p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)}
async function smallTargets(p){return p.evaluate(()=>[...document.querySelectorAll('.view.on button, .view.on select, .view.on input:not([type=checkbox]):not([hidden]), nav a, .view.on .btn')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<44).map(e=>e.id||e.textContent.trim().slice(0,20)))}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [label,vp,scheme] of [['desktop',{width:1280,height:900},'light'],['phone',{width:390,height:844},'light'],['phone-dark',{width:390,height:844},'dark'],['pane720',{width:720,height:900},'dark']]){
  const ctx=await b.newContext({viewport:vp,colorScheme:scheme,permissions:['clipboard-read','clipboard-write']});
  const p=await ctx.newPage();errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts\.g/.test(m.text()))errors.push(m.text())});
  await p.goto(BASE);await p.waitForTimeout(400);
  const T=s=>label+': '+s;
  // 1 first load
  check(T('study view shows by default'),await p.isVisible('#v-study'));
  check(T('header text readable (bg not light)'),await p.evaluate(()=>{const c=getComputedStyle(document.querySelector('.top')).backgroundColor.match(/\d+/g).map(Number);return (0.299*c[0]+0.587*c[1]+0.114*c[2])<140}));
  check(T('sample context uses a full sentence'),await p.evaluate(()=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.find(t=>t.term==='cellular respiration').ctx.startsWith('Cellular respiration is')));
  check(T('sample card shows a term'),(await p.textContent('.term')).length>0);
  check(T('next class panel has date'),/Next class: \w+/.test(await p.textContent('#side')));
  check(T('no horizontal overflow (study)'),await overflow(p)<=0,String(await overflow(p)));
  check(T('touch targets >=44px (study)'),(await smallTargets(p)).length===0,JSON.stringify(await smallTargets(p)));
  await p.screenshot({path:`/tmp/uat/shots/${label}-study.png`,fullPage:true});
  // 2 study flow
  let first=await p.textContent('.term');
  await p.click('#show');check(T('reveal shows status'),await p.isVisible('.reveal .pill'));
  // 3D character is the default
  check(T('3D character panel appears on reveal'),await p.isVisible('#sg3d'));
  check(T('loading message shows while the character loads'),!!(await p.$('#sgLd'))||!!(await p.evaluate(()=>window.__av)));
  await p.waitForFunction(()=>window.__av&&!document.getElementById('sgLd'),null,{timeout:60000});
  await p.waitForTimeout(400);
  const ink3=await p.evaluate(()=>{const c=document.getElementById('sgCv');const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const x=t.getContext('2d');x.drawImage(c,0,0);const d=x.getImageData(0,0,t.width,t.height).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]>0)n++;return {n,w:c.width,h:c.height,in:c.parentNode.id}});
  check(T('3D character is drawn inside its panel (not blank)'),ink3.n>2000&&ink3.in==='sg3d',JSON.stringify(ink3));
  const term3=await p.textContent('.term');const n3=await p.evaluate(()=>document.querySelectorAll('#sgLetters span').length);
  await p.waitForFunction(()=>window.__sg.done3d,null,{timeout:(n3*0.6/0.8+8)*1000});
  check(T('3D character spells to the end'),true,term3+' '+n3+' letters');
  check(T('3D: last letter highlighted at end'),await p.evaluate(()=>{const sp=[...document.querySelectorAll('#sgLetters span')];return sp[sp.length-1].classList.contains('on')&&sp.filter(e=>e.classList.contains('on')).length===1}));
  check(T('3D: big letter label matches last letter'),await p.evaluate(()=>{const sp=[...document.querySelectorAll('#sgLetters span')];return document.getElementById('sgTag').textContent===sp[sp.length-1].textContent}));
  check(T('3D: no horizontal overflow'),await overflow(p)<=0,String(await overflow(p)));
  check(T('3D: figure toggle buttons >=44px'),await p.evaluate(()=>['fig3d','fig2d'].every(id=>document.getElementById(id).getBoundingClientRect().height>=44)));
  check(T('3D: toggle button text has >=4.5:1 contrast'),await p.evaluate(()=>{const L=c=>{const v=c.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]};
    const bgOf=e=>{while(e){const b=getComputedStyle(e).backgroundColor;if(!/rgba\(0, 0, 0, 0\)|transparent/.test(b))return b;e=e.parentElement}return 'rgb(255,255,255)'};
    return ['fig3d','fig2d'].every(id=>{const e=document.getElementById(id),a=L(getComputedStyle(e).color),b=L(bgOf(e));return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)>=4.5})}));
  check(T('3D: ends holding the last letter (hand raised, not at rest)'),await p.evaluate(()=>{const d=window.__av.debug();return window.__av.state.done&&d.f[1]>0.5}),JSON.stringify(await p.evaluate(()=>window.__av.debug().f)));
  await p.screenshot({path:`/tmp/uat/shots/${label}-3d.png`,fullPage:true});
  await p.click('#sgPlay');await p.waitForTimeout(250);
  check(T('3D: Replay restarts'),await p.evaluate(()=>window.__av.state.playing&&!window.__sg.done3d));
  // mid-spell, the shown letter label must track highlighted tile
  await p.waitForTimeout(700);
  check(T('3D: label tracks highlighted letter mid-spell'),await p.evaluate(()=>{const on=document.querySelector('#sgLetters span.on');return !!on&&document.getElementById('sgTag').textContent===on.textContent}));
  // switch to simple figure
  await p.click('#fig2d');
  check(T('switching to simple figure saves the choice'),await p.evaluate(()=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).figure==='2d'));
  check(T('3D animation stops when switching'),await p.evaluate(()=>!window.__av.state.playing));
  check(T('focus stays on the toggle after switching'),await p.evaluate(()=>document.activeElement.id==='fig2d'));
  check(T('signing figure appears on reveal'),await p.isVisible('#sgFig')&&await p.isVisible('#sgHand'));
  await p.waitForFunction(()=>window.__sg.tl,null,{timeout:5000});
  await p.waitForTimeout(300);
  const ink=await p.evaluate(()=>['sgFig','sgHand'].map(id=>{const c=document.getElementById(id),x=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<x.length;i+=16)if(x[i]>0)n++;return n}));
  check(T('figure and hand close-up are drawn (not blank)'),ink.every(n=>n>150),JSON.stringify(ink)+' '+await p.textContent('.term'));
  const dur=await p.evaluate(()=>window.__sg.tl.frames.length/window.__sg.tl.fps/0.8);
  await p.waitForFunction(()=>window.__sg.done,null,{timeout:(dur+5)*1000});
  check(T('fingerspelling plays to the end'),true,dur.toFixed(1)+'s');
  const lastOn=await p.evaluate(()=>{const sp=[...document.querySelectorAll('#sgLetters span')];return sp[sp.length-1].classList.contains('on')&&sp.filter(e=>e.classList.contains('on')).length===1});
  check(T('last letter highlighted at end'),lastOn);
  await p.selectOption('#sgSpeed','0.5');
  check(T('speed choice saved'),await p.evaluate(()=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).speed===0.5));
  await p.click('#sgPlay');await p.waitForTimeout(150);
  check(T('Replay restarts from the beginning'),await p.evaluate(()=>window.__sg.playing&&window.__sg.pos<10));
  check(T('no horizontal overflow (signer)'),await overflow(p)<=0,String(await overflow(p)));
  await p.screenshot({path:`/tmp/uat/shots/${label}-signer.png`,fullPage:true});
  await p.screenshot({path:`/tmp/uat/shots/${label}-reveal.png`,fullPage:true});
  await p.click('#fig3d');await p.waitForTimeout(300);
  check(T('switching back to 3D reuses the loaded character'),await p.isVisible('#sg3d')&&!(await p.$('#sgLd'))&&await p.evaluate(()=>document.getElementById('sgCv').parentNode.id==='sg3d'&&window.__av.state.playing));
  await p.reload();await p.waitForTimeout(400);await p.click('#show');
  check(T('3D choice remembered after reload'),await p.isVisible('#sg3d'));
  await p.waitForFunction(()=>window.__av,null,{timeout:60000});first=await p.textContent('.term');
  const lvlBefore=await p.evaluate(t=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.find(x=>x.term===t).box,first);
  await p.click('#got');
  const lvlAfter=await p.evaluate(t=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.find(x=>x.term===t).box,first);
  check(T('"I know this" raises level'),lvlAfter===Math.min(5,lvlBefore+1),`${lvlBefore}->${lvlAfter}`);
  const second=await p.textContent('.term');check(T('next card is different'),second!==first,second);
  await p.click('#show');await p.click('#again');
  const lv2=await p.evaluate(t=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.find(x=>x.term===t).box,second);
  check(T('"Again" resets level to 1'),lv2===1);
  // ATP fingerspell
  await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('aslTermPrep.v1'));S.terms.forEach(t=>t.box=t.term==='ATP'?1:4);localStorage.setItem('aslTermPrep.v1',JSON.stringify(S))});await p.reload();await p.waitForTimeout(300);let found=false;
  for(let i=0;i<40&&!found;i++){if((await p.textContent('.term'))==='ATP'){await p.click('#show');found=(await p.$$eval('.spell span',s=>s.map(x=>x.textContent).join('')))==='ATP'}else await p.click('#skip')}
  check(T('ATP card shows fingerspelling letters A-T-P'),found);
  // deck switch
  await p.selectOption('#deckSel','all');check(T('deck switch to all terms'),await p.inputValue('#deckSel')==='all');
  // 3 terms tab
  await p.click('nav a[data-v=terms]');await p.waitForTimeout(100);
  check(T('terms tab lists 15 sample terms'),(await p.$$('.t')).length===15,String((await p.$$('.t')).length));
  check(T('no horizontal overflow (terms)'),await overflow(p)<=0,String(await overflow(p)));
  check(T('touch targets >=44px (terms)'),(await smallTargets(p)).length===0,JSON.stringify((await smallTargets(p)).slice(0,5)));
  await p.screenshot({path:`/tmp/uat/shots/${label}-terms.png`});
  { const r=await p.evaluate(()=>{const a=[...document.querySelectorAll('.t')].find(e=>e.querySelector('h3').textContent==='cellular respiration');const b=[...document.querySelectorAll('.t')].find(e=>e.querySelector('h3').textContent==='pyruvate');return {a:a&&a.querySelector('.rec')?.textContent,href:a&&a.querySelector('.rec a')?.href,b:b&&b.querySelector('.rec')?.textContent}});
    check(T('recommended sign shown with ASLCore link'),/ASLCore, Biology/.test(r.a||'')&&r.href==='https://aslcore.org/biology/entries/?id=cellular-respiration',JSON.stringify(r));
    check(T('no-match term recommends fingerspelling'),/fingerspell/.test(r.b||''),r.b); }
  await p.fill('#q','acid');await p.waitForTimeout(50);
  check(T('search "acid" filters'),(await p.$$('.t')).length===2,String((await p.$$('.t')).length));
  await p.fill('#q','');await p.selectOption('#fSt','spell');await p.waitForTimeout(50);
  check(T('status filter Fingerspelled = 10 (no dictionary sign)'),(await p.$$('.t')).length===10,String((await p.$$('.t')).length));
  await p.selectOption('#fSt','all');
  const id=await p.getAttribute('.t','data-id');
  await p.selectOption(`#st-${id}`,'sign');await p.fill(`#vd-${id}`,'https://example.com/sign.mp4');await p.fill(`#nt-${id}`,'Flat hands circle');await p.fill(`#df-${id}`,'How cells make energy');await p.press(`#df-${id}`,'Tab');
  await p.reload();await p.waitForTimeout(300);await p.click('nav a[data-v=terms]');
  check(T('edits persist after reload'),await p.inputValue(`#nt-${id}`)==='Flat hands circle'&&await p.inputValue(`#st-${id}`)==='sign'&&await p.inputValue(`#df-${id}`)==='How cells make energy');
  check(T('filters survive re-render (status select still works)'),(await p.$$('.t')).length===15);
  // remove + undo
  await p.click(`.t[data-id="${id}"] [data-del]`);check(T('remove term'),(await p.$$('.t')).length===14);
  await p.click('body',{position:{x:5,y:5}});await p.keyboard.press('Control+z');await p.waitForTimeout(50);
  check(T('Ctrl+Z restores removed term'),(await p.$$('.t')).length===15);
  await p.click(`.t [data-del]`);check(T('undo bar appears after remove'),await p.isVisible('#undoRm'));
  await p.click('#undoRm');check(T('Undo button restores term (phone-friendly)'),(await p.$$('.t')).length===15&&!(await p.$('#undoRm')));
  // 4 direct hash
  await p.goto(BASE+'#add');await p.waitForTimeout(200);check(T('direct link #add opens add view'),await p.isVisible('#v-add'));
  // 5 add material with XSS term
  await p.fill('#mTitle','Econ 2010, Week 3');await p.fill('#mDate','2030-01-15');await p.fill('#mText',ECON);
  await p.click('#addForm button[type=submit]');await p.waitForTimeout(100);
  const cands=await p.$$eval('#cands input',a=>a.map(x=>x.value));
  check(T('candidates found from econ text'),cands.includes('price elasticity')&&cands.includes('consumer surplus'),cands.join(', '));
  check(T('no horizontal overflow (add)'),await overflow(p)<=0);
  await p.screenshot({path:`/tmp/uat/shots/${label}-add.png`,fullPage:true});
  await p.uncheck('#cands input[value="shortage"]');
  await p.fill('#extra','marginal cost, <img src=x onerror="window.__x=1">');
  await p.click('#saveC');await p.waitForTimeout(200);
  check(T('after save, goes to terms tab'),await p.isVisible('#v-terms'));
  const names=await p.$$eval('.t h3',a=>a.map(x=>x.textContent));
  check(T('sample replaced by real material'),!names.includes('glycolysis'),names.length+'');
  check(T('unticked term not saved'),!names.includes('shortage'));
  check(T('extra terms saved'),names.includes('marginal cost'));
  check(T('HTML in a term is shown as text, not run'),names.some(n=>n.includes('<img'))&&!(await p.evaluate(()=>window.__x)));
  check(T('context sentence attached'),/elasticity/.test(await p.textContent('.t')));
  await p.click('nav a[data-v=study]');await p.waitForTimeout(100);
  check(T('study deck now set to new class'),/Econ 2010/.test(await p.textContent('#card .meta')));
  check(T('next class panel shows Jan 15'),/Jan 15/.test(await p.textContent('#side')),await p.textContent('#side h2'));
  await p.screenshot({path:`/tmp/uat/shots/${label}-study2.png`,fullPage:true});
  // 6 file upload
  await p.goto(BASE+'#add');fs.writeFileSync('/tmp/uat/cs.txt','Recursion and the Call Stack. A recursive function calls itself until it reaches a base case. Each call adds a stack frame to the call stack. Without a base case you get a stack overflow.');
  await p.setInputFiles('#mFile','/tmp/uat/cs.txt');await p.waitForTimeout(150);
  check(T('file upload fills text and title'),(await p.inputValue('#mText')).startsWith('Recursion')&&await p.inputValue('#mTitle')==='cs');
  await p.click('#addForm button[type=submit]');await p.click('#saveC');await p.waitForTimeout(150);
  const all=await p.$$eval('.t h3',a=>a.map(x=>x.textContent));
  check(T('second material adds to existing terms'),all.includes('marginal cost')&&all.includes('base case'),all.length+'');
  // 7 backup
  await p.click('#v-terms details summary');await p.click('#copyBk');await p.waitForTimeout(100);
  const bk=await p.inputValue('#bk');check(T('backup produces JSON'),bk.startsWith('{'));
  await p.fill('#bk','not json');await p.click('#loadBk');check(T('bad backup rejected with message'),/could not/.test(await p.textContent('#toast')));
  await p.fill('#bk',bk);await p.click('#loadBk');check(T('good backup loads'),/loaded/.test(await p.textContent('#toast')));
  // 8 clear needs two presses
  await p.click('#resetAll');check(T('clear asks for 2nd press'),(await p.$$('.t')).length>0);
  await p.click('#resetAll');check(T('clear empties all'),(await p.$$('.t')).length===0&&await p.isVisible('.empty'));
  await p.click('nav a[data-v=study]');await p.waitForTimeout(150);check(T('get-started panel when empty'),/Get started/.test(await p.textContent('#side')));check(T('empty study state shown'),/No terms here yet/.test(await p.textContent('#card')));
  check(T('no overflow (empty)'),await overflow(p)<=0);
  await p.screenshot({path:`/tmp/uat/shots/${label}-empty.png`,fullPage:true});
  // 9 perf
  const ms=await p.evaluate(t=>{const big=Array(60).fill(t).join(' ');const s=performance.now();document.querySelector('#mText').value=big;return big.length},ECON);
  await p.goto(BASE+'#add');await p.fill('#mTitle','Big');await p.evaluate(t=>{document.querySelector('#mText').value=Array(400).fill(t).join(' ')},ECON);
  const t0=Date.now();await p.click('#addForm button[type=submit]');await p.waitForSelector('#cands');const dt=Date.now()-t0;
  check(T('20k-word material processed under 2s'),dt<2000,dt+'ms');
  // 10 keyboard focus visible
  await p.goto(BASE+'#study');await p.waitForTimeout(200);await p.keyboard.press('Tab');await p.keyboard.press('Tab');const fo=await p.evaluate(()=>document.activeElement.tagName+':'+getComputedStyle(document.activeElement).outlineStyle);
  check(T('keyboard focus visible'),!/none$/.test(fo)&&!/^BODY/.test(fo),fo);
  check(T('no JS errors'),errors.length===0,errors.join(' | '));
  { const c6=await b.newContext({viewport:vp,colorScheme:scheme});const p6=await c6.newPage();const e6=[];p6.on('pageerror',e=>e6.push(e.message));
    await p6.goto(BASE+'#add');await p6.waitForTimeout(300);await p6.fill('#mTitle','Bio 2');
    await p6.fill('#mText','Photosynthesis happens in the chloroplast. Chlorophyll absorbs light. A neuron sends signals along the axon. Thylakoid membranes stack into grana. The calvin cycle fixes carbon.');
    await p6.click('#addForm button[type=submit]');await p6.waitForSelector('#cands');await p6.fill('#extra','tree, quarks');await p6.click('#saveC');await p6.waitForTimeout(1200);
    const st=await p6.evaluate(()=>Object.fromEntries(JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.map(t=>[t.term.toLowerCase(),[t.status,t.rec&&t.rec.src,t.video]])));
    check(T('new material: ASLCore signs recommended automatically'),['photosynthesis','chloroplast','chlorophyll','neuron','axon'].filter(k=>st[k]).every(k=>st[k][0]==='sign'&&st[k][1]==='c'&&/aslcore\.org/.test(st[k][2]))&&!!st['photosynthesis'],JSON.stringify(st));
    check(T('plural term matches singular entry (quarks)'),!!st['quarks']&&st['quarks'][1]==='c',JSON.stringify(st['quarks']));
    check(T('everyday word matched to ASL-LEX with a caution'),!!st['tree']&&st['tree'][1]==='l'&&/youtube|vimeo/.test(st['tree'][2]),JSON.stringify(st['tree']));
    check(T('toast reports how many have a recommended sign'),/with a recommended sign/.test(await p6.textContent('#toast')),await p6.textContent('#toast'));
    check(T('new material: no JS errors'),e6.length===0,e6.join('|'));
    await c6.close(); }
  { const c8=await b.newContext({viewport:vp,colorScheme:scheme});const p8=await c8.newPage();const e8=[];p8.on('pageerror',e=>e8.push(e.message));p8.on('dialog',d=>{e8.push('dialog '+d.message());d.dismiss()});
    await p8.goto(BASE+'#terms');await p8.waitForTimeout(800);
    const card=()=>p8.locator('.t',{has:p8.locator('h3',{hasText:/^glycolysis$/})});
    await card().locator('[data-sug]').click();
    check(T('suggest form opens with focus in the description'),await p8.evaluate(()=>document.activeElement&&document.activeElement.name==='desc'));
    await card().locator('input[name=link]').fill('not a link');await card().locator('input[name=desc]').fill('G handshapes break apart');await card().locator('button[type=submit]').click();await p8.waitForTimeout(200);
    check(T('bad video link is rejected'),await p8.evaluate(()=>!JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.find(t=>t.term==='glycolysis').sugs));
    await card().locator('input[name=link]').fill('https://example.com/glyco.mp4');await card().locator('input[name=by]').fill('Jordan');await card().locator('button[type=submit]').click();await p8.waitForTimeout(200);
    check(T('suggestion saved as pending, waiting note shown'),/Waiting for the interpreter/.test(await card().textContent())&&await p8.evaluate(()=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.find(t=>t.term==='glycolysis').sugs[0].state==='pending'));
    check(T('student cannot approve without the PIN'),(await card().locator('[data-apv]').count())===0);
    check(T('approver bar shows 1 waiting'),/1 suggested sign waiting/.test(await p8.textContent('#apvBar')));
    await p8.fill('#apvPin','12');await p8.click('#apvForm button[type=submit]');await p8.waitForTimeout(150);
    check(T('PIN under 4 digits refused'),/4 or more/.test(await p8.textContent('#apvMsg'))||await p8.evaluate(()=>!document.getElementById('apvPin').checkValidity()));
    await p8.fill('#apvPin','2468');await p8.click('#apvForm button[type=submit]');await p8.waitForTimeout(300);
    check(T('PIN set turns on approver mode'),/Interpreter or instructor mode/.test(await p8.textContent('#apvBar'))&&(await card().locator('[data-apv]').count())===1);
    await card().locator('[data-apv]').click();await p8.waitForTimeout(200);
    const g=await p8.evaluate(()=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.find(t=>t.term==='glycolysis'));
    check(T('approve makes it the class sign and keeps history'),g.status==='class'&&g.classSign.desc==='G handshapes break apart'&&g.video==='https://example.com/glyco.mp4'&&g.hist.some(h=>/Replaced recommended sign: Glycolysis/.test(h.what)),JSON.stringify(g.hist));
    check(T('class sign shown on the term'),/Class sign:\s*G handshapes break apart/.test(await card().textContent()));
    await p8.click('#apvOff');await p8.reload();await p8.waitForTimeout(600);
    check(T('after reload, approver mode is off'),!/Leave this mode/.test(await p8.textContent('#apvBar')));
    await p8.fill('#apvPin','1111');await p8.click('#apvForm button[type=submit]');await p8.waitForTimeout(300);
    check(T('wrong PIN refused'),/not right/.test(await p8.textContent('#apvMsg')));
    check(T('PIN is not stored in plain text'),await p8.evaluate(()=>{const r=localStorage.getItem('aslTermPrep.v1');return !r.includes('2468')&&/"pinHash":"[0-9a-f]{64}"/.test(r)}));
    check(T('approval flow: no overflow, no errors, no dialogs'),(await overflow(p8))<=0&&e8.length===0,e8.join('|'));
    await p8.screenshot({path:`/tmp/uat/shots/${label}-approve.png`,fullPage:false});
    await c8.close(); }
  { const c9=await b.newContext({viewport:vp,colorScheme:scheme});const p9=await c9.newPage();const e9=[];const vreq=[];p9.on('pageerror',e=>e9.push(e.message));
    await c9.route(/aslcore\.org/,r=>r.fulfill({status:200,contentType:'text/html',body:'<html><body>ASLCore</body></html>'}));await p9.route(/vimeo\.com|youtube/,r=>{vreq.push(r.request().url());r.fulfill({status:200,contentType:'text/html',body:'<html><body style="background:#000;color:#fff">video</body></html>'})});
    await p9.goto(BASE);await p9.waitForTimeout(800);
    let found=false;for(let i=0;i<60&&!found;i++){if((await p9.textContent('.term')).trim()==='mitochondria')found=true;else{await p9.click('#skip');await p9.waitForTimeout(40)}}
    check(T('video: reached the mitochondria card'),found);
    if(found){await p9.click('#show');await p9.waitForTimeout(300);
      check(T('video: ASLCore sign offered before the figure'),await p9.isVisible('#openSign')&&await p9.evaluate(()=>{const a=document.querySelector('.rsv'),b=document.getElementById('signer');return !!a&&!!b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)>0}));
      check(T('video: ASLCore is not embedded (their videos only play on aslcore.org)'),!(await p9.$('#vbox'))&&vreq.length===0);
      const [pop]=await Promise.all([p9.waitForEvent('popup',{timeout:5000}).catch(()=>null),p9.click('#openSign')]);if(pop)await pop.waitForLoadState().catch(()=>{});
      check(T('video: opens the ASLCore mitochondria page beside the tool'),!!pop&&/aslcore\.org\/biology\/entries\/\?id=mitochondria/.test(pop.url()),pop&&pop.url());
      if(pop)await pop.close();
      check(T('video: no horizontal overflow'),(await overflow(p9))<=0);
      await p9.screenshot({path:`/tmp/uat/shots/${label}-video.png`,fullPage:true});}
    let nf=false;for(let i=0;i<60&&!nf;i++){if((await p9.textContent('.term')).trim()==='pyruvate')nf=true;else{const b2=await p9.$('#skip');if(b2)await b2.click();else await p9.click('#again');await p9.waitForTimeout(40)}}
    if(nf){await p9.click('#show');await p9.waitForTimeout(200);check(T('video: term with no sign shows no video box'),!(await p9.$('#rsv')))}
    // everyday ASL-LEX sign embeds from YouTube after pressing play
    await p9.evaluate(()=>{const d=JSON.parse(localStorage.getItem('aslTermPrep.v1'));d.terms.forEach(t=>t.box=5);d.terms.push({id:'tTree',term:'tree',mat:d.materials[0].id,ctx:'A tree.',status:'new',video:'',notes:'',def:'',box:1});localStorage.setItem('aslTermPrep.v1',JSON.stringify(d))});
    await p9.goto(BASE);await p9.waitForTimeout(900);
    check(T('video: everyday term card shown'),(await p9.textContent('.term')).trim()==='tree',await p9.textContent('.term'));
    await p9.click('#show');await p9.waitForTimeout(300);
    check(T('video: everyday sign not loaded before play'),vreq.length===0,vreq.join(' '));
    await p9.click('#playSign');await p9.waitForTimeout(400);
    const ysrc=await p9.getAttribute('#vbox iframe','src');
    check(T('video: everyday sign plays inline from YouTube (no-cookie)'),/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?/.test(ysrc||''),ysrc);
    check(T('video: iframe has an accessible title'),/tree/.test(await p9.getAttribute('#vbox iframe','title')||''));
    await p9.screenshot({path:`/tmp/uat/shots/${label}-video.png`,fullPage:true});
    check(T('video: no JS errors'),e9.length===0,e9.join('|'));
    await c9.close(); }
  { const c7=await b.newContext({viewport:vp,colorScheme:scheme});const p7=await c7.newPage();const e7=[];p7.on('pageerror',e=>e7.push(e.message));
    await p7.route('**/signs.json',r=>r.fulfill({status:404,body:'no'}));
    await p7.goto(BASE+'#terms');await p7.waitForTimeout(800);
    check(T('sign index fails to load: terms stay not checked, no errors'),await p7.evaluate(()=>JSON.parse(localStorage.getItem('aslTermPrep.v1')).terms.filter(t=>t.status==='new').length===14)&&e7.length===0,e7.join('|'));
    await c7.close(); }
  { const c2=await b.newContext({viewport:vp,colorScheme:scheme});const p2=await c2.newPage();
    await p2.route('**/letters.json',r=>r.fulfill({status:404,body:'no'}));
    await p2.goto(BASE);await p2.waitForTimeout(300);await p2.click('#show');await p2.click('#fig2d');await p2.waitForTimeout(600);
    check(T('if figure data fails to load, a clear message shows and letters remain'),/could not load/.test(await p2.textContent('#sgNote'))&&!(await p2.$('.stage'))&&await p2.isVisible('#sgLetters'));
    await c2.close(); }
  const inkOf=async(pp,id)=>pp.evaluate(id=>{const c=document.getElementById(id);if(!c)return -1;const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const x=t.getContext('2d');x.drawImage(c,0,0);const d=x.getImageData(0,0,t.width,t.height).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]>0)n++;return n},id);
  { const c3=await b.newContext({viewport:vp,colorScheme:scheme});const p3=await c3.newPage();const e3=[];p3.on('pageerror',e=>e3.push(e.message));p3.on('console',m=>{if(m.type()==='error'&&!/fonts\.g/.test(m.text()))e3.push(m.text())});
    await p3.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}});
    await p3.goto(BASE);await p3.waitForTimeout(300);await p3.click('#show');
    await p3.waitForFunction(()=>window.__im3d.playing||window.__im3d.done,null,{timeout:15000});
    check(T('no WebGL: 3D character still shows (pre-rendered)'),await p3.isVisible('#sg3d')&&await p3.isVisible('#sgImg')&&!(await p3.$('#sgFig'))&&!(await p3.$('#sgLd')));
    check(T('no WebGL: 3D button stays enabled and pressed'),await p3.evaluate(()=>!document.getElementById('fig3d').disabled&&document.getElementById('fig3d').getAttribute('aria-pressed')==='true'));
    await p3.waitForTimeout(500);
    check(T('no WebGL: character image is drawn'),(await inkOf(p3,'sgImg'))>2000,String(await inkOf(p3,'sgImg')));
    check(T('no WebGL: label tracks highlighted letter mid-spell'),await p3.evaluate(()=>{const on=document.querySelector('#sgLetters span.on');return !!on&&document.getElementById('sgTag').textContent===on.textContent}));
    const nl=await p3.evaluate(()=>document.querySelectorAll('#sgLetters span').length);
    await p3.waitForFunction(()=>window.__im3d.done,null,{timeout:(nl*0.6/0.8+8)*1000});
    check(T('no WebGL: spells to the end, last letter highlighted and labelled'),await p3.evaluate(()=>{const sp=[...document.querySelectorAll('#sgLetters span')];const l=sp[sp.length-1];return l.classList.contains('on')&&sp.filter(e=>e.classList.contains('on')).length===1&&document.getElementById('sgTag').textContent===l.textContent}));
    check(T('no WebGL: final frame is a full image, not a fade'),await p3.evaluate(()=>window.__im3d.t>=window.__im3d.seq[window.__im3d.i].move));
    await p3.screenshot({path:`/tmp/uat/shots/${label}-img3d.png`,fullPage:true});
    await p3.click('#sgPlay');await p3.waitForTimeout(200);
    check(T('no WebGL: Replay restarts'),await p3.evaluate(()=>window.__im3d.playing&&window.__im3d.i<=2));
    await p3.click('#fig2d');await p3.waitForTimeout(300);
    check(T('no WebGL: switch to simple figure stops images and shows figure'),await p3.isVisible('#sgFig')&&await p3.evaluate(()=>!window.__im3d.playing));
    await p3.click('#fig3d');await p3.waitForTimeout(400);
    check(T('no WebGL: switching back shows pre-rendered 3D again'),await p3.isVisible('#sgImg')&&await p3.evaluate(()=>window.__im3d.playing||window.__im3d.done));
    await p3.click('#got');await p3.waitForTimeout(200);
    check(T('no WebGL: next card works'),await p3.isVisible('#show'));
    check(T('no WebGL: no JS errors'),e3.length===0,e3.join('|'));
    await c3.close(); }
  { const c4=await b.newContext({viewport:vp,colorScheme:scheme});const p4=await c4.newPage();
    await p4.route('**/michelle.gltf.json',r=>r.fulfill({status:404,body:'no'}));
    await p4.goto(BASE);await p4.waitForTimeout(300);await p4.click('#show');await p4.waitForTimeout(3000);
    check(T('3D model fails to load: pre-rendered 3D is used'),await p4.isVisible('#sgImg')&&await p4.evaluate(()=>window.__im3d.playing||window.__im3d.done));
    await c4.close(); }
  { const c5=await b.newContext({viewport:vp,colorScheme:scheme});const p5=await c5.newPage();
    await p5.route('**/michelle.gltf.json',r=>r.fulfill({status:404,body:'no'}));await p5.route('**/sprites/**',r=>r.fulfill({status:404,body:'no'}));
    await p5.goto(BASE);await p5.waitForTimeout(300);await p5.click('#show');await p5.waitForTimeout(3000);
    check(T('3D model and images both fail: simple figure with clear note'),await p5.isVisible('#sgFig')&&/3D character could not load/.test(await p5.textContent('#sgNote'))&&await p5.evaluate(()=>document.getElementById('fig3d').disabled));
    await c5.close(); }
  await ctx.close();
 }
 await b.close();
 const f=results.filter(r=>!r.ok);console.log(`\n${results.length-f.length}/${results.length} passed`);
})();
