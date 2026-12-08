const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:960,height:480},deviceScaleFactor:1});
await p.goto('http://127.0.0.1:8765/tests/render.html');await p.waitForFunction(()=>window.done,null,{timeout:90000});
const err=await p.evaluate(()=>window.err);if(err){console.log(err);process.exit(1)}
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const keys=[['idle',0]];for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){keys.push([c,0]);if(c!=='J'&&c!=='Z')keys.push([c,'R2'])}
keys.push(['J','J1'],['J','J2'],['Z','Z1'],['Z','Z2'],['Z','Z3'],['Z','Z4']);
let tot=0;for(const [c,v] of keys){const d=await p.evaluate(([c,v])=>window.snap(c,v),[c,v]);const buf=Buffer.from(d.split(',')[1],'base64');const n=c==='idle'?'idle':c+(v?'-'+v:'');fs.writeFileSync(`${out}/${n}.webp`,buf);tot+=buf.length}
console.log(keys.length,'images',(tot/1024).toFixed(0)+'KB');await b.close()})();
