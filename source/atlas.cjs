// Renders every phrase once into one sharp texture, so the site needs no script-specific fonts.
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const fs=require('fs');
(async()=>{
 const L=JSON.parse(fs.readFileSync(__dirname+'/languages.json','utf8'));
 const fam={Tamil:'Tamil',Telugu:'Telugu',Kannada:'Kannada',Malayalam:'Malayalam',Bengali:'Bengali',Assamese:'Bengali',Gujarati:'Gujarati',Punjabi:'Gurmukhi',Sinhala:'Sinhala',Thai:'Thai',Khmer:'Khmer',Lao:'Lao',Armenian:'Armenian',Georgian:'Georgian',Japanese:'JP',Korean:'KR','Mandarin Chinese':'SC',Cantonese:'TC'};
 for(const k of['Hindi','Marathi','Nepali','Sanskrit'])fam[k]='Devanagari';
 const css=['playfair-display/700','noto-serif/700','noto-sans-oriya/700','noto-naskh-arabic/700','noto-nastaliq-urdu/700',...new Set(Object.values(fam))].map(f=>f.includes('/')?f:`noto-serif-${f.toLowerCase()}/700`).map(f=>`<link rel=stylesheet href="fonts/node_modules/@fontsource/${f}.css">`).join('');
 const F=n=>fam[n]?`'Noto Serif ${fam[n]}'`:n=='Odia'?"'Noto Sans Oriya'":n=='Urdu'?"'Noto Nastaliq Urdu'":/Arabic|Persian/.test(n)?"'Noto Naskh Arabic'":"'Playfair Display','Noto Serif'";
 fs.writeFileSync(__dirname+'/atlas.html','<meta charset=utf-8>'+css+'<canvas id=c></canvas>');
 const exe=fs.existsSync('/usr/bin/google-chrome')?{executablePath:'/usr/bin/google-chrome'}:{};
 const b=await chromium.launch(exe),p=await b.newPage();
 await p.goto('file://'+__dirname+'/atlas.html');
 const r=await p.evaluate(async({L,fonts})=>{
  for(let i=0;i<L.length;i++)await document.fonts.load(`700 80px ${fonts[i]}`,L[i][1]);
  await document.fonts.ready;
  const W=4096,S=80,H=144,PAD=28; // em, cell height, side padding
  const c=document.getElementById('c'),x=c.getContext('2d');c.width=W;c.height=4096;
  let X=0,Y=0;const out=[],bad=[];
  L.forEach(([n,t],i)=>{
   x.font=`700 ${S}px ${fonts[i]}`;let m=x.measureText(t);
   // even out scripts: ink height between ~.72 and .98 em
   let ink=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
   let s=S*Math.min(1.15,Math.max(.6,ink>S*.98?S*.98/ink:ink<S*.74?S*.74/ink:1));
   x.font=`700 ${s}px ${fonts[i]}`;m=x.measureText(t);
   const l=m.actualBoundingBoxLeft,w=Math.ceil(l+m.actualBoundingBoxRight);
   if(X+w+2*PAD>W){X=0;Y+=H}
   x.fillStyle='#fff';x.textBaseline='alphabetic';
   const base=/^[\u0000-\u058f]/.test(t)&&!/[\u0530-]/.test(t[0])?Y+H/2+S*.3:Y+H/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
   x.fillText(t,X+PAD+l,base);
   out.push([n,t,X,Y,w+2*PAD]);X+=w+2*PAD;
  });
  const h=2**Math.ceil(Math.log2(Y+H));
  const d=document.createElement('canvas');d.width=W;d.height=h;const g=d.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,W,h);g.drawImage(c,0,0);
  return{h,out,used:Y+H,png:d.toDataURL('image/png')};
 },{L,fonts:L.map(l=>F(l[0]))});
 fs.writeFileSync(__dirname+'/atlas.png',Buffer.from(r.png.split(',')[1],'base64'));
 fs.writeFileSync(__dirname+'/atlas.json',JSON.stringify({w:4096,h:r.h,cell:144,em:80,pad:28,words:r.out}));
 console.log(L.length,r.h,r.used);await b.close();
})();
