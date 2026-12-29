// Renders the rose field and the golden flower opening. usage: node flowers.cjs OUT_DIR N  (needs three + playwright)
const http=require('http'),fs=require('fs');const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const srv=http.createServer((q,a)=>{const js=q.url.includes('three');a.setHeader('content-type',js?'text/javascript':'text/html');a.end(fs.readFileSync(js?'/tmp/w/node_modules/three/build/three.module.js':__dirname+'/flowers.html'))}).listen(8123);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1600,height:900}});p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log(e.message));
await p.goto('http://localhost:8123/');await p.waitForFunction('window.ready');const N=+process.argv[3];
for(let i=0;i<N;i++){const d=await p.evaluate(x=>shot(x),N>1?i/(N-1):1);fs.writeFileSync(`${process.argv[2]}/${String(i).padStart(2,'0')}.png`,Buffer.from(d.split(',')[1],'base64'))}
await b.close();srv.close()})();
