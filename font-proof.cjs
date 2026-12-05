// CI receives an encrypted review HTML. Return encrypted screenshots and CDP measurements.
const fs=require('node:fs'),crypto=require('node:crypto'),os=require('node:os');
const {chromium}=require('playwright-core');
const key=Buffer.from(process.env.REVIEW_KEY,'base64url');
function decrypt(blob){
 const d=crypto.createDecipheriv('aes-256-gcm',key,blob.subarray(0,12));
 d.setAuthTag(blob.subarray(-16));
 return Buffer.concat([d.update(blob.subarray(12,-16)),d.final()]);
}
function seal(name,buf){
 const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv);
 fs.writeFileSync('out/'+name+'.bin',Buffer.concat([iv,c.update(buf),c.final(),c.getAuthTag()]));
}
(async()=>{
 fs.mkdirSync('out',{recursive:true});
 const html=decrypt(fs.readFileSync('review/scene.bin')).toString('utf8');
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const result={os:os.release(),arch:os.arch(),chrome:browser.version(),variants:{}};
 for(const [id,font] of Object.entries({helvetica:'"Helvetica Neue",Helvetica,Arial',sf:'system-ui,-apple-system',inter:'"Inter Review"'})){
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,reducedMotion:'reduce'});
 await page.addInitScript(()=>{window.DEMO_QUERY='tab=ai'});
 await page.goto('about:blank');
 await page.setContent(html.replace('<head>','<head><script>window.DEMO_QUERY="tab=ai"</script>'));
 await page.addStyleTag({content:':root{--font:'+font+'!important}'});
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
 const c=await page.context().newCDPSession(page);await c.send('DOM.enable');await c.send('CSS.enable');
 const root=(await c.send('DOM.getDocument')).root.nodeId;const detail={};
 for(const sel of ['.ai-header .title','.ai-hero h1','.ai-prompt .grow','#chat-input']){
 const {nodeId}=await c.send('DOM.querySelector',{nodeId:root,selector:sel});
 detail[sel]={fonts:(await c.send('CSS.getPlatformFontsForNode',{nodeId})).fonts,css:await page.locator(sel).first().evaluate(el=>{const s=getComputedStyle(el);return [s.fontSize,s.fontWeight,s.lineHeight,s.letterSpacing]})};
 }
 const geometry={};for(const sel of ['.orb.hero','.ai-prompt','.composer','.nav'])geometry[sel]=await page.locator(sel).first().boundingBox();
 result.variants[id]={detail,geometry};seal(id+'.png',await page.screenshot());await page.close();
 }
 for(const v of Object.values(result.variants)){if(JSON.stringify(v.geometry)!==JSON.stringify(result.variants.inter.geometry))throw Error('Layout mismatch between font variants')}
 seal('fonts.json',Buffer.from(JSON.stringify(result,null,2)));await browser.close();
})().catch(err=>{console.error(err.message);process.exit(1)});
