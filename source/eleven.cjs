// Draws the page 2 words in the same lettering as the phrases -> eleven.png + eleven.json (needs @fontsource/playfair-display)
const {chromium}=require('/opt/node-tools/node_modules/playwright'),fs=require('fs');
(async()=>{const font=fs.readFileSync('/tmp/w/node_modules/@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2').toString('base64');
const b=await chromium.launch(),p=await b.newPage({viewport:{width:800,height:300}});
const T=['11.11','my forever','manifestation','my everything'];
await p.setContent(`<style>@font-face{font-family:P;src:url(data:font/woff2;base64,${font})}body{margin:0;background:#000}div{position:absolute;left:0;height:144px;padding:0 28px;font:84px/144px P;font-variant-numeric:lining-nums;color:#fff;white-space:nowrap}</style>${T.map((t,i)=>`<div style="top:${i*144}px">${t}</div>`).join('')}`);
await p.setViewportSize({width:1000,height:T.length*144});await p.evaluate(()=>document.fonts.ready);
const ws=await p.$$eval('div',d=>d.map(e=>Math.ceil(e.getBoundingClientRect().width))),w=Math.max(...ws),h=T.length*144;
await p.screenshot({path:__dirname+'/eleven.png',clip:{x:0,y:0,width:w,height:h}});
fs.writeFileSync(__dirname+'/eleven.json',JSON.stringify({w,h,cell:144,em:80,pad:28,words:T.map((t,i)=>[t,t,0,i*144,ws[i]])}));console.log(w);await b.close()})();
