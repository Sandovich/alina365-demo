const fs=require('node:fs'),crypto=require('node:crypto'),os=require('node:os');const {chromium}=require('playwright-core');
const k=Buffer.from(process.env.REVIEW_KEY,'base64url');
function seal(v){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',k,iv);return Buffer.concat([iv,c.update(v),c.final(),c.getAuthTag()])}
(async()=>{const v=fs.readFileSync('review/scene.bin'),d=crypto.createDecipheriv('aes-256-gcm',k,v.subarray(0,12));d.setAuthTag(v.subarray(-16));const h=Buffer.concat([d.update(v.subarray(12,-16)),d.final()]);fs.mkdirSync('out',{recursive:true});fs.writeFileSync('scene.html',h);
const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});await p.goto('file://'+process.cwd()+'/scene.html');await p.locator('.trip').waitFor();
const c=await p.context().newCDPSession(p);await c.send('DOM.enable');await c.send('CSS.enable');const log={os:os.release(),arch:os.arch(),chrome:b.version(),variants:{}};
for(const [id,f] of Object.entries({inter:'Inter',helvetica:'Helvetica Neue',system:'Apple System'})){await p.locator('main').evaluate((n,f)=>n.dataset.font=f,f);await p.evaluate(()=>document.fonts.ready);let data={};for(const sel of ['.trip .title','.trip .body p','.trip .price']){const doc=(await c.send('DOM.getDocument')).root.nodeId;const n=(await c.send('DOM.querySelector',{nodeId:doc,selector:sel})).nodeId;data[sel]={fonts:(await c.send('CSS.getPlatformFontsForNode',{nodeId:n})).fonts,rect:await p.locator(sel).boundingBox()}}
log.variants[id]=data;fs.writeFileSync('out/'+id+'.bin',seal(await p.screenshot()))}
fs.writeFileSync('out/fonts.bin',seal(Buffer.from(JSON.stringify(log,null,2))));await b.close()})().catch(e=>{console.error(e.message);process.exit(1)});
