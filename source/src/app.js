// ─── Things you may want to change ─────────────────────────────────────────
const CONFIG = {
  captions: [
    '',                                       // page 1 has its own words, below
    'every language leads back to your eyes',
    'us, in numbers',
    'until it became us',
  ],
  hints: ['Scroll to turn the page', 'Tap a word. Double-tap to zoom.', '', 'Tap a word. Double-tap to zoom.'],
  goldWords: ['you are the one', 'Unnaale vaazhgiren'],      // page 1: written across the golden flower
  roseWords: [                               // page 1: scattered over the red roses
    'Nee chandhirano sooriyano', 'En nenjam thindaadum', 'Andha aadhiyanin kattalaiyum', 'Un icchai vendraadu',
    'Rathinamo muthinamo', 'Un kanne mundhi varum', 'Mandhiramo sangeethamo', 'Un solle paadi varum',
    'Unnaale vaazhgiren', 'Thannaale aadinen', 'Un kannaale saagiren', 'Uyire uyire Vaanam thoorum poo mazhai',
    'Adhil aadava en thaenirai', 'Paavai paarkkum paarvaiyil', 'Irandhen pirandhen',
  ],
  herColours: ['#ff5f8f', '#ffb347', '#ff7a5c', '#ffd98a'],   // page 2: her, in warm tones
  hisColours: ['#4fb3ff', '#8f7bff', '#3fd6c8', '#b9a4ff'],   // page 2: him, in cool tones
  digitsAcross: 140,        // page 3: digits in one row of the video. Fewer = bigger digits
  startWithDots: false,     // page 3: true opens with dots instead of digits
  turnSpeed: .72,           // pages per second while a page turns
};

// ─── The four pages ────────────────────────────────────────────────────────
// Units: a picture is 1 wide and h high. em = word size. path = camera stops: [second, x, y, width in view]; no x = whole picture
const PAGES = [
  { pic: 'flowers', h: 900 / 1600, em: .0037, dots: true, cover: true, margin: .02, edge: [.5, .6], beat: .10,
    bloom: { rect: [560 / 1600, 270 / 900, 500 / 1600, 400 / 900], grid: [5, 5], frames: 25, from: .5, to: 4.6, at: [.5, .262] }, goldLines: [[.492, .268, .0205], [.492, .318, .0165]],
    wind: [-.35, .95], curl: .30, path: [[0], [1], [5, .5, .27, .33], [7.5, .5, .27, .33], [11]] },
  { pic: 'behind', eleven: true, h: 1920 / 1080, em: .0058, beat: .38, wind: [-1.0, -.1], curl: .55, path: [[0], [2.2], [7.5, .292, .853, .56], [9.6, .292, .853, .56], [12.4]] },
  { pic: 'video', video: { cell: [200, 356], cols: 18, frames: 177, fps: 15 }, h: 356 / 200, path: [[0]] },
  { pic: 'kiss', h: 1127 / 636, em: .0045, beat: .38, margin: .42, edge: [.03, .40], warm: 1, wind: [0, 0], curl: 0, pullOut: [.487, .692, 22], path: [[0]] },
];

// ─── Setup ─────────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const canvas = $('sky'), sections = [...document.querySelectorAll('section')], LAST = PAGES.length - 1;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let seed = 214;
const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ─── Lay the phrases out in rows, leaving black areas empty ─────────────────
// Page 2: where her side of the photo ends and his begins (his shoulder, then his neck)
const EDGE = [[0, 1185], [60, 1130], [150, 1105], [270, 1045], [400, 985], [530, 940], [620, 880], [700, 850]];
function isHer(x, y) {
  const px = x * 1080, py = y * 1080; if (px > 700 || px > 600 && py < 650) return false;   // his neck, his ear
  let i = 0; while (i < EDGE.length - 2 && px > EDGE[i + 1][0]) i++;
  const [ax, ay] = EDGE[i], [bx, by] = EDGE[i + 1]; return py < ay + (by - ay) * clamp((px - ax) / (bx - ax), 0, 1);
}
function layOut(pg, photo) {
  const A = pg.atlas = pg.eleven ? ELEVEN : ATLAS, inkEm = A.words.map(w => (w[4] - 2 * A.pad) / A.em);
  const W = 480, H = Math.round(480 * pg.h), M = pg.margin ?? .1, EM = pg.em, all = (pg.margin || 0) > .2 || pg.bloom;
  const g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  g.drawImage(photo, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H).data;
  const lit = (x, y) => all || px[4 * (clamp(Math.floor(y / pg.h * H), 0, H - 1) * W + clamp(Math.floor(x * W), 0, W - 1))] > 6;
  pg.pitch = EM * .93; pg.words = []; pg.rows = []; pg.firstRow = -Math.ceil(M / pg.pitch);
  const recent = [];
  if (pg.dots) return layDots(pg, M);
  for (let r = pg.firstRow; r <= Math.ceil((pg.h + M) / pg.pitch); r++) {
    const row = []; let x = -M - rand() * EM * 12;
    while (x < 1 + M) {
      let k; for (let n = 0; n < 12; n++) { k = pg.eleven && rand() < .45 ? 0 : Math.floor(rand() * A.words.length); if (pg.eleven ? k !== recent[recent.length - 1] || !k : !recent.includes(k)) break; }
      const w = inkEm[k] * EM, y = r * pg.pitch + (rand() - .5) * EM * .12;
      if (all || [0, .25, .5, .75, 1].some(f => lit(x + w * f, y))) { const o = { x: x + w / 2, y, w, k, i: pg.words.length, c: pg.eleven ? 1 + Math.floor(rand() * 4) + (isHer(x + w / 2, y) ? 0 : 4) : 0 }; row.push(o); pg.words.push(o); recent.push(k); if (recent.length > 24) recent.shift(); }
      x += w + EM * (.2 + rand() * .12);
    }
    pg.rows.push(row);
  }
}

// Page 1: an even grid of round dots, with the words from CONFIG written over them
function layDots(pg, M) {
  const c = pg.pitch = pg.em; pg.firstRow = -Math.ceil(M / c);
  for (let r = pg.firstRow; r <= Math.ceil((pg.h + M) / c); r++) {
    const row = []; for (let x = .5 - Math.ceil((.5 + M) / c) * c; x < 1 + M; x += c) { const o = { x, y: r * c, w: c, k: 0, i: pg.words.length, c: 0 }; row.push(o); pg.words.push(o); }
    pg.rows.push(row);
  }
}

const TYPE = 72, TALL = 108, PAD = 14;       // size of the lettering in its texture
function writeLines(pg, photo, bloom) {
  const texts = [...CONFIG.goldWords, ...CONFIG.roseWords], G = CONFIG.goldWords.length, sheet = document.createElement('canvas'), b = pg.bloom, m = sheet.getContext('2d');
  const font = TYPE + 'px "Playfair Display",Georgia,serif'; m.font = '700 ' + font;
  const wide = texts.map(t => Math.ceil(m.measureText(t).width)); sheet.width = Math.max(...wide) + 2 * PAD; sheet.height = texts.length * TALL;
  m.fillStyle = '#000'; m.fillRect(0, 0, sheet.width, sheet.height); m.fillStyle = '#fff'; m.font = '700 ' + font; m.textBaseline = 'middle';
  texts.forEach((t, k) => m.fillText(t, PAD, k * TALL + TALL * .5));
  // what is under a point once the flower is open: 2 gold, 1 red, 0 dark
  const W = 800, H = 450, g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  g.drawImage(photo, 0, 0, W, H); const cw = bloom.width / b.grid[0], ch = bloom.height / b.grid[1], f = b.frames - 1;
  g.drawImage(bloom, f % b.grid[0] * cw, Math.floor(f / b.grid[0]) * ch, cw, ch, b.rect[0] * W, b.rect[1] * H, b.rect[2] * W, b.rect[3] * H);
  const px = g.getImageData(0, 0, W, H).data;
  pg.under = (x, y) => { const i = 4 * (clamp(Math.floor(y * W), 0, H - 1) * W + clamp(Math.floor(x * W), 0, W - 1)), R = px[i], Gr = px[i + 1]; return Math.max(R, Gr) < 24 ? 0 : Gr > R * .42 ? 2 : 1; };
  const lines = pg.lines = [], add = (k, x, y, em, a) => lines.push({ k, x, y, em, a, w: wide[k] / TYPE * em, h: em, gold: k < G, text: texts[k], i: lines.length, r: rand() });
  pg.goldLines.forEach(([x, y, em], k) => { if (k < G) add(k, x, y, em, 0); });
  const half = (w, h, a) => [(w * Math.cos(a) + h * Math.abs(Math.sin(a))) / 2, (h * Math.cos(a) + w * Math.abs(Math.sin(a))) / 2];
  const place = (k, em, x0, x1, tries, need, gap) => {
    const w = wide[k] / TYPE * em;
    for (let n = 0; n < tries; n++) {
      const a = (rand() - .5) * .22, [hx, hy] = half(w, em, a); if (x1 - x0 < 2 * hx) return false;
      const x = x0 + hx + rand() * (x1 - x0 - 2 * hx), y = .012 + hy + rand() * (pg.h - .024 - 2 * hy);
      if (y - hy < .056 && x - hx < .475 && x + hx > .33) continue;                        // the music button sits here on phones
      if (lines.some(l => { const [lx, ly] = half(l.w, l.em, l.a); return Math.abs(l.x - x) < lx + hx + gap && Math.abs(l.y - y) < ly + hy + gap * .4; })) continue;
      if (lines.some(l => l.k === k && Math.hypot(l.x - x, l.y - y) < .2)) continue;
      let red = 0, gold = 0; for (let i = 0; i <= 12; i++) for (const o of [-.6, 0, .6]) { const d = (i / 12 - .5) * w * 1.05, u = pg.under(x + d * Math.cos(a) - o * em * Math.sin(a), y + d * Math.sin(a) + o * em * Math.cos(a)); red += u === 1; gold += u === 2; }
      if (gold > 1 || red < 39 * need) continue;
      add(k, x, y, em, a); return true;
    }
    return false;
  };
  // every line once in the middle, where a phone can see it; then again across the whole field
  const order = CONFIG.roseWords.map((_, i) => i + G).sort((p, q) => wide[q] - wide[p]);
  const golden = lines.length, middle = order.filter(k => !CONFIG.goldWords.includes(texts[k])); let best = [];   // not what the flower already says
  for (let n = 0; n < 80 && best.length < golden + middle.length; n++) {                           // shuffle until every line has found a spot
    lines.length = golden; for (const k of middle) [.0118, .0108, .0098, .0092].some(em => place(k, em, .372, .628, 160, .45, .002));
    if (lines.length > best.length) best = lines.slice();
  }
  lines.splice(0, lines.length, ...best);
  for (let n = 0; n < 4; n++) for (const k of order) { const em = .0115 + rand() * .008; place(k, em, .052, .948, 60, .72, .012); }
  pg.lineBoxes = lines.map(l => [l.k * TALL, wide[l.k] + 2 * PAD]); pg.lineSheet = sheet;
  // a soft shadow behind the words, where the dots grow dim
  const S = 1024, shade = Object.assign(document.createElement('canvas'), { width: S, height: Math.round(S * pg.h) }), q = shade.getContext('2d');
  q.fillStyle = '#000'; q.fillRect(0, 0, S, S); q.lineCap = 'round'; q.strokeStyle = '#fff';
  for (const l of lines) for (const [k, al] of [[1.7, .25], [1.35, .5], [1.05, 1]]) { q.globalAlpha = al; q.lineWidth = l.em * S * k; const d = Math.max(0, l.w / 2 - l.em * .3) * S; q.beginPath(); q.moveTo(l.x * S - d * Math.cos(l.a), l.y * S - d * Math.sin(l.a)); q.lineTo(l.x * S + d * Math.cos(l.a), l.y * S + d * Math.sin(l.a)); q.stroke(); }
  pg.shade = shade;
}

// ─── WebGL: one quad per phrase, coloured by the picture underneath it ──────
const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 word;   // centre x,y  phrase  random
layout(location=2) in vec2 index;  // number, colour
uniform vec2 cam, view, wind, atlas; uniform float scale, em, cell, gone, curl, ph, still;
uniform vec4 boxes[${ATLAS.words.length}];
out vec2 uv, world; flat out float rnd, id, land, born; flat out vec3 tint; uniform vec3 palette[9];
// Path of one word: carried on a curling wind, easing onto its place
vec2 path(float k, vec2 home, float r1, float r2){
  vec2 V=view/scale; float q=1.-k, e=1.-q*q*q;
  vec2 from=home+wind*max(V.x,V.y)*(.55+.75*r1)+(vec2(fract(r1*7.3),r2)-.5)*V*.5;
  vec2 p=mix(from,home,e);
  float a=home.y/ph*5.5+home.x*2.3+r1*1.6, u=min(V.x,V.y);
  p+=q*k*curl*u*vec2(.8*sin(a+k*5.),sin(a*.8+k*4.2)+.4*(r2-.5));
  p+=q*q*.05*u*vec2(sin(r2*40.+k*9.),cos(r1*40.+k*8.));
  return p;
}
void main(){
  vec4 b=boxes[int(word.z)];
  vec2 local=(corner-.5)*vec2(b.z,cell)*em, at=word.xy;
  float r1=word.w, r2=fract(word.w*91.7);
  world=word.xy+local;                                   // colour always comes from its final place
  land=1.; born=1.; uv=(b.xy+corner*vec2(b.z,cell))/atlas; rnd=word.w; id=index.x; tint=palette[int(index.y)];
  if(still>0.) born=1.-gone;
  else if(gone>0.){
    // the side facing the wind leaves first and lands last
    vec2 d=normalize(wind+1e-5); float order=clamp(.5-.5*dot(vec2(word.x-.5,word.y/ph-.5)*2.,d),0.,1.);
    float k=clamp((1.-gone)*2.-order*.55-r1*.45,0.,1.);
    at=path(k,word.xy,r1,r2);
    vec2 v=path(min(k+.02,1.),word.xy,r1,r2)-path(max(k-.02,0.),word.xy,r1,r2);
    float turn=atan(v.y,v.x+1e-5)*(1.-smoothstep(.5,.95,k))*min(1.,curl*9.);
    local*=1.+1.1*(1.-smoothstep(.2,.9,k))*min(1.,curl*9.);
    local=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*local;
    land=smoothstep(.6,1.,k); born=smoothstep(0.,.12,k);
  }
  vec2 p=(at+local-cam)*scale;
  gl_Position=vec4(p.x*2./view.x,-p.y*2./view.y,0,1);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 uv, world; flat in float rnd, id, land, born; flat in vec3 tint;
uniform sampler2D glyphs, photo;
uniform float ph, time, emPx, picked, pickA, glowR, glowA, beat, warm, coloured;
uniform vec2 touch, edges;
out vec4 o;
void main(){
  if(born<=0.) discard;
  float a=texture(glyphs,uv,-.5+.5*(1.-smoothstep(3.,15.,emPx))).r;
  a=clamp((a-.5)*max(1.,emPx/80.*1.4)+.5,0.,1.);         // keep edges crisp when magnified
  float halo=textureLod(glyphs,uv,4.2).r;
  float far=1.-smoothstep(3.,15.,emPx);
  a=1.-pow(1.-a,1.+far*3.);                              // denser ink when words are tiny

  // colour from the picture, fading into the dark outside its frame
  vec2 q=vec2(world.x,world.y/ph), out2=max(max(-world,world-vec2(1.,ph)),0.);
  float edge=length(out2);
  vec3 c=textureLod(photo,clamp(q,.002,.998),min(7.,edge*110.)).rgb;
  if(edge<=0.) c=texture(photo,q).rgb;
  float inn=min(min(world.x,1.-world.x),min(world.y,ph-world.y)), sd=edge>0.?edge:-inn;
  c=mix(c,mix(c,vec3(.17,.10,.065),smoothstep(0.,.10,edge))*(1.-.62*smoothstep(-.09,.05,sd)),warm);
  float fade=1.-smoothstep(edges.x,edges.y,sd+(fract(rnd*37.)-.5)*.05);
  float pink=smoothstep(.18,.34,c.r-c.g)*(1.-smoothstep(.0,.07,c.g-c.b));
  if(coloured>0.){                                       // each number keeps its own colour and takes only its light from the photo
    float light=dot(c,vec3(.35,.5,.15)), high=smoothstep(.45,1.,light);
    c=mix(mix(tint*(light*1.55+.012),vec3(1.)*light*1.15,high*.35),c,pink);
  }
  c*=1.+pink*(.12+beat*pow(.5+.5*sin(time*2.4+world.x*9.),3.));
  c*=1.14+far*.1+.12*sin(time*(.5+rnd*.9)+rnd*40.);      // slow shimmer
  c+=(1.-far)*vec3(.12,.088,.07)*(1.-smoothstep(.0,.5,c.r))*(1.-smoothstep(0.,.3,edge));

  // in flight a word glows warm; it takes the picture's tone as it lands
  vec3 g=mix(vec3(.62,.46,.36),vec3(1.,.87,.76),fract(rnd*17.3))*(.42+.58*fract(rnd*7.7));
  c=mix(mix(g,c*1.5+.1,.55),c,land);

  float t=exp(-pow(distance(world,touch)/glowR,2.)*2.)*glowA;
  c=c*(1.+t*1.1)+vec3(.30,.13,.06)*t;
  float isPick=id==picked?pickA:0.;
  c=mix(c,vec3(1.,.95,.82),isPick);
  vec3 bloom=vec3(1.,.62,.40)*halo*(isPick*.8+t*.15*(1.-far));
  o=vec4(c*a+bloom,a)*born*mix(1.,fade,land);
}`;
// Page 3: a grid of digits (or dots); each takes its brightness from the video frame behind it
const VERT4 = `#version 300 es
layout(location=0) in vec2 corner; void main(){ gl_Position=vec4(corner*2.-1.,0,1); }`;
const FRAG4 = `#version 300 es
precision highp float;
uniform sampler2D digits, sheet; uniform vec2 cam, view, grid; uniform float scale, dpr, ph, cols, frame, frames, time, come, leave, dots;
out vec4 o;
float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec3 cellAt(vec2 q,float f){ return texture(sheet,(vec2(mod(f,grid.x),floor(f/grid.x))+clamp(q,.006,.994))/grid).rgb; }
void main(){
  vec2 px=vec2(gl_FragCoord.x,view.y*dpr-gl_FragCoord.y)/dpr;
  vec2 world=cam+(px-view*.5)/scale, size=vec2(1.,1.5)/cols, id=floor(world/size), f=fract(world/size), mid=(id+.5)*size;
  vec2 q=vec2(mid.x,mid.y/ph);
  float in4=min(min(q.x,1.-q.x),min(q.y,1.-q.y)*ph);
  float cellPx=scale*dpr/cols; vec2 qp=mix(vec2(world.x,world.y/ph),q,dots>.5?1.:smoothstep(10.,30.,cellPx));   // tiny digits keep the finer picture
  vec3 c=in4>0.?mix(cellAt(qp,floor(frame)),cellAt(qp,mod(floor(frame)+1.,frames)),fract(frame)):vec3(0);
  c*=smoothstep(0.,.05,in4);
  float r=h(id+7.), col=h(vec2(id.x,3.)), top=cam.y-view.y/scale*.5, sy=(mid.y-top)/(view.y/scale);
  // rain: streaks fall in every column, faint behind the picture and bright while the page turns
  float s=fract(sy*.55-time*(.05+.09*col)-col*7.), streak=pow(s,7.);
  vec3 rain=vec3(1.,.72,.50)*(.035+.20*streak);
  c=max(c,rain*(1.-.75*smoothstep(-.02,.04,in4)));
  float front=come*1.75-col*.7-sy, shown=smoothstep(0.,.05,front), head=exp(-abs(front)*16.);
  float back=leave*1.9-r*.5-(1.-sy)*.35, kept=1.-smoothstep(0.,.35,back);
  c=c*shown*kept+vec3(1.,.80,.62)*head*step(.001,come)*step(come,.999)*.9+vec3(1.,.55,.5)*smoothstep(-.12,.0,back)*(1.-smoothstep(0.,.3,back))*.6*step(.001,leave);
  float lum=dot(c,vec3(.35,.5,.15)), ink;
  if(dots>.5){
    vec2 d=(f-.5)*vec2(1.,1.5); float rad=.56*sqrt(clamp(lum*1.15,0.,1.));
    ink=1.-smoothstep(rad-.7/cellPx,rad+.7/cellPx,length(d));
    c=c/max(max(c.r,max(c.g,c.b)),.12)*min(1.,.45+lum);
  } else {
    float n=clamp(floor(lum*9.+(h(id+floor(time*2.+r*9.))-.5)*3.6),0.,9.);
    ink=textureGrad(digits,vec2((n+f.x)/10.,f.y),dFdx(world)/size*vec2(.1,1.),dFdy(world)/size*vec2(.1,1.)).r;
    float small=1.-smoothstep(6.,22.,cellPx);
    c*=1.25+small*.45; ink=mix(ink,1.,.10+.24*small);
  }
  float a=(1.-smoothstep(.7,1.,leave));
  o=vec4(c*ink,1.)*a*smoothstep(0.,.12,come);
}`;

// Page 1: a dot matrix. Each round dot takes one colour from the picture and is bigger the brighter it is
const VERT1 = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 word; layout(location=2) in vec2 index;
uniform sampler2D photo, sheet, shade; uniform float words;
uniform vec2 cam, view, wind, flower, touch, grid; uniform vec4 rect;
uniform float scale, size, gone, curl, ph, time, spark, still, frame, beat, picked, pickA, since;
out vec2 at2; flat out vec3 tone; flat out float born, radius;
const float WIDE=1.7;                                    // each dot is drawn on a square this many cells wide, to leave room for its glow
vec3 cellAt(vec2 q,float f){ return textureLod(sheet,(vec2(mod(f,grid.x),floor(f/grid.x))+clamp(q,.01,.99))/grid,0.).rgb; }
vec3 bloomAt(vec2 s){ return mix(cellAt(s,floor(frame)),cellAt(s,min(floor(frame)+1.,grid.x*grid.y-1.)),fract(frame)); }
vec2 path(float k, vec2 home, float r1, float r2){
  vec2 V=view/scale; float q=1.-k, e=1.-q*q*q, u=min(V.x,V.y), a=home.y/ph*5.5+home.x*2.3+r1*1.6;
  vec2 p=mix(home+wind*max(V.x,V.y)*(.55+.75*r1)+(vec2(fract(r1*7.3),r2)-.5)*V*.5,home,e);
  return p+q*k*curl*u*vec2(.8*sin(a+k*5.),sin(a*.8+k*4.2)+.4*(r2-.5));
}
void main(){
  float r1=word.w, r2=fract(word.w*91.7), far=distance(word.xy,touch)/size; vec2 home=word.xy, at=home, q=clamp(vec2(home.x,home.y/ph),.002,.998);
  vec3 c=textureLod(photo,q,1.6).rgb;
  vec2 s=(q-rect.xy)/rect.zw; float in2=min(min(s.x,1.-s.x),min(s.y,1.-s.y));
  if(in2>0.){ vec2 d=vec2(size*.22)/vec2(rect.z,rect.w*ph); c=mix(c,(bloomAt(s+d)+bloomAt(s-d)+bloomAt(s+vec2(d.x,-d.y))+bloomAt(s+vec2(-d.x,d.y)))*.25,smoothstep(0.,.07,in2)); }
  float lum=min(1.,1.08*pow(max(c.r,max(c.g,c.b)),.78)); born=1.;
  radius=.08+.42*pow(lum,.8);
  c=max(vec3(0),mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.22)); c=c/max(max(c.r,max(c.g,c.b)),.05)*(.05+1.02*lum)*smoothstep(0.,.04,lum);              // light shows as size and brightness together
  c*=1.+beat*pow(.5+.5*sin(time*1.6+home.x*9.+home.y*6.),3.)+.08*sin(time*(.5+r1*.9)+r1*40.);
  // a tap sends a ring of light outward
  float ring=exp(-pow(far-since*22.,2.)*.05)*exp(-since*1.3)*step(0.,since), on=index.x==picked?pickA:0.;
  radius+=ring*.14+on*.25; c=c*(1.+ring*.8)+vec3(1.,.55,.25)*ring*.18; c=mix(c,vec3(1.,.95,.82),on);
  if(spark>0.){                                          // golden dots rising from the open flower
    float life=fract(time*(.045+.05*r1)+r2), a=r1*6.283;
    at=flower+vec2(cos(a)*(.02+.16*life)+.025*sin(life*9.+r2*20.),-.02-.25*life*(.5+r2)+.02*sin(a));
    radius=.18+.34*r2; c=vec3(1.,.82,.40); born=spark*smoothstep(0.,.12,life)*(1.-smoothstep(.55,1.,life));
  } else if(still>0.) born=1.-gone;
  else if(gone>0.){
    vec2 d=normalize(wind+1e-5); float order=clamp(.5-.5*dot(vec2(home.x-.5,home.y/ph-.5)*2.,d),0.,1.);
    float k=clamp((1.-gone)*2.-order*.55-r1*.45,0.,1.), loose=1.-smoothstep(.55,1.,k);
    at=path(k,home,r1,r2); radius*=1.+.35*loose*r2; born=smoothstep(0.,.12,k);
  }
  if(spark<=0.){ float dim=words*textureLod(shade,q,0.).r; c*=1.-.80*dim; radius*=1.-.25*dim; }
  tone=c; at2=(corner-.5)*WIDE;
  vec2 xy=(at+at2*size-cam)*scale; gl_Position=vec4(xy.x*2./view.x,-xy.y*2./view.y,0.,1.);
}`;
const FRAG1 = `#version 300 es
precision highp float;
in vec2 at2; flat in vec3 tone; flat in float born, radius; out vec4 o;
void main(){
  float d=length(at2), soft=fwidth(at2.x)*.8, ink=1.-smoothstep(radius-soft,radius+soft,d);
  float glow=exp(-pow(max(0.,d-radius)*5.,2.))*(1.-smoothstep(.55,.85,d))*.16;
  vec3 c=tone*(1.12-.28*smoothstep(0.,radius,d));        // a touch brighter in the middle, like a small lamp
  o=vec4(c*ink+tone*glow*(1.-ink),ink)*born;
}`;

// Page 1: the words over the dots
const VERT5 = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner; layout(location=1) in vec4 spot; layout(location=2) in vec4 box;   // x y size angle; top width gold random
uniform vec2 cam, view, sheetSize; uniform float scale, picked, pickA, shown, gone, time;
out vec2 uv; flat out vec4 tone;
void main(){
  vec2 full=vec2(box.y,${TALL}.), l=(corner-.5)*full/${TYPE}.*spot.z; float c=cos(spot.w), s=sin(spot.w), on=float(gl_InstanceID)==picked?pickA:0.;
  float a=smoothstep(0.,.9,shown-.8-box.w*2.6)*(1.-smoothstep(0.,.25,gone));
  vec2 p=(spot.xy+mat2(c,s,-s,c)*l*(1.+on*.08)-cam)*scale; uv=(vec2(0.,box.x)+corner*full)/sheetSize;
  vec3 col=box.z>.5?vec3(1.,.95,.72):mix(vec3(1.,.80,.76),vec3(1.,.93,.88),fract(box.w*7.));
  col*=.96+.04*sin(time*(.6+box.w)+box.w*40.); tone=vec4(mix(col,vec3(1.),on),a);
  gl_Position=vec4(p.x*2./view.x,-p.y*2./view.y,0.,1.);
}`;
const FRAG5 = `#version 300 es
precision highp float;
in vec2 uv; flat in vec4 tone; uniform sampler2D glyphs; out vec4 o;
void main(){ float a=texture(glyphs,uv,-.6).r, w=max(fwidth(a),.02); a=mix(a,smoothstep(.5-w,.5+w,a),.35); float halo=textureLod(glyphs,uv,3.5).r*.18; o=vec4(tone.rgb*a+vec3(1.,.35,.2)*halo*(1.-a),a)*tone.a; }`;

let gl, lines5, linesTex, shadeTex, dots1, words4, text1, atlasImg, elevenImg;
function program(vs, fs) {
  const p = gl.createProgram(), u = {};
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}
function texture(img, mips = true, internal = gl.RGB8, format = gl.RGB) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, gl.UNSIGNED_BYTE, img);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
const use = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
let glyphTex, elevenTex, digitTex, bloomTex;
function digitStrip() {                      // ten digits, thin to dense, so brighter means heavier
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 192 }), g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1280, 192); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '176px "JetBrains Mono",Menlo,monospace'; g.lineWidth = 7; g.strokeStyle = '#fff';
  [...'1723549608'].forEach((d, i) => { g.fillText(d, i * 128 + 64, 104); if (i > 3) { g.lineWidth = (i - 3) * 1.6; g.strokeText(d, i * 128 + 64, 104); } });
  return c;
}
function startGL(pics) {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  try { text1 = program(VERT, FRAG); words4 = program(VERT4, FRAG4); dots1 = program(VERT1, FRAG1); lines5 = program(VERT5, FRAG5); } catch (e) { console.error(e); return false; }
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const attr = (loc, buf, data, size, div) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(loc, div); };
  for (const pg of PAGES) {
    pg.vao = gl.createVertexArray(); gl.bindVertexArray(pg.vao); attr(0, quad, null, 2, 0);
    if (!pg.video) {
      attr(1, gl.createBuffer(), Float32Array.from(pg.words.flatMap(w => [w.x, w.y, w.k, rand()])), 4, 1);
      attr(2, gl.createBuffer(), Float32Array.from(pg.words.flatMap(w => [w.i, w.c])), 2, 1);
    }
    pg.tex = texture(pics[pg.pic], !pg.video);
    if (pg.lines) {
      pg.lineVao = gl.createVertexArray(); gl.bindVertexArray(pg.lineVao); attr(0, quad, null, 2, 0);
      attr(1, gl.createBuffer(), Float32Array.from(pg.lines.flatMap(l => [l.x, l.y, l.em, l.a])), 4, 1);
      attr(2, gl.createBuffer(), Float32Array.from(pg.lines.flatMap((l, i) => [...pg.lineBoxes[i], l.gold ? 1 : 0, l.r])), 4, 1);
      linesTex = texture(pg.lineSheet, true, gl.R8, gl.RED); shadeTex = texture(pg.shade, false, gl.R8, gl.RED);
    }
  }
  glyphTex = texture(atlasImg, true, gl.R8, gl.RED); elevenTex = texture(elevenImg, true, gl.R8, gl.RED); bloomTex = texture(pics.bloom, false); digitTex = texture(digitStrip(), true, gl.R8, gl.RED);
  let U = text1.u; gl.useProgram(text1.p);
  gl.uniform1i(U.glyphs, 0); gl.uniform1i(U.photo, 1);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  gl.uniform3fv(U.palette, [1, 1, 1, ...CONFIG.herColours.flatMap(rgb), ...CONFIG.hisColours.flatMap(rgb)]);
  for (const pg of PAGES) if (!pg.video) pg.boxes = new Float32Array(pg.atlas.words.flatMap(w => [w[2], w[3], w[4], 0]));
  gl.uniform1f(U.still, calm ? 1 : 0);
  U = words4.u; gl.useProgram(words4.p); gl.uniform1i(U.digits, 0); gl.uniform1i(U.sheet, 1); gl.uniform1f(U.cols, CONFIG.digitsAcross);
  U = dots1.u; gl.useProgram(dots1.p); gl.uniform1i(U.photo, 0); gl.uniform1i(U.sheet, 1); gl.uniform1i(U.shade, 2); gl.uniform1f(U.still, calm ? 1 : 0);
  gl.useProgram(lines5.p); gl.uniform1i(lines5.u.glyphs, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 1);
  return true;
}

// ─── Camera ────────────────────────────────────────────────────────────────
let vw = 1, vh = 1, dpr = 1, pageH = 1, dirty = true;
for (const pg of PAGES) Object.assign(pg, { t: 0, cam: { x: .5, y: pg.h / 2, s: 1 }, fresh: true, mode: 'path' });   // mode: path | hold (stay put) | user (zoomed in)
const fit = pg => pg.cover ? Math.max(vw, vh / pg.h) : Math.min(vw, vh / pg.h);
const unit = pg => pg.em || 1 / CONFIG.digitsAcross;
const maxScale = pg => 80 / unit(pg);
const toWorld = (pg, px, py) => [pg.cam.x + (px - vw / 2) / pg.cam.s, pg.cam.y + (py - vh / 2) / pg.cam.s];
function resize() {
  vw = innerWidth; vh = innerHeight; pageH = sections[0].offsetHeight; dpr = Math.min(devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); PAGES.forEach(p => { p.fresh = p.mode !== 'user'; }); dirty = true;
}
function keepInside(pg) {
  const c = pg.cam; c.s = clamp(c.s, fit(pg), maxScale(pg));
  const hx = Math.max(0, .5 - vw / c.s / 2 + .02), hy = Math.max(0, pg.h / 2 - vh / c.s / 2 + .02);
  c.x = clamp(c.x, .5 - hx, .5 + hx); c.y = clamp(c.y, pg.h / 2 - hy, pg.h / 2 + hy);
}
// Glide between two views so the target slides to the middle while the zoom changes evenly
function between(a, b, e) {
  const s = a.s * (b.s / a.s) ** e, m = Math.abs(b.s / a.s - 1) < .02 ? e : (1 - a.s / s) / (1 - a.s / b.s);
  return { s, x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m };
}
function stop(pg, k) {
  const home = fit(pg); if (k.length < 2) return { x: .5, y: pg.h / 2, s: home };
  const s = Math.max(home, Math.min(vw / k[3], vh / k[3] / .9)), hy = Math.max(0, pg.h / 2 - vh / s / 2);
  return { x: k[1], y: s === home ? pg.h / 2 : clamp(k[2], pg.h / 2 - hy - .05, pg.h / 2 + hy + .05), s };
}
function pathCam(pg) {
  const p = pg.path; if (calm || pg.t >= p[p.length - 1][0]) return stop(pg, [0]);
  let i = 0; while (i < p.length - 2 && pg.t >= p[i + 1][0]) i++;
  const k = clamp((pg.t - p[i][0]) / (p[i + 1][0] - p[i][0]), 0, 1);
  return between(stop(pg, p[i]), stop(pg, p[i + 1]), k * k * k * (k * (6 * k - 15) + 10));
}
let flight = null, drift = null;
const active = () => clamp(Math.round(pos), 0, LAST), settled = () => Math.abs(pos - active()) < .04 && !intro;
const page = () => PAGES[active()];
function flyTo(pg, x, y, s, ms, then) {
  drift = null; const from = { ...pg.cam };
  flight = { pg, t0: performance.now(), ms: calm ? 1 : ms, then, step(k) { const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; Object.assign(pg.cam, between(from, { x, y, s }, e)); } };
  setMode(pg, 'user');
}
function goHome() { const pg = page(); unpick(); flyTo(pg, .5, pg.h / 2, fit(pg), 1500, () => { pg.t = 1e3; setMode(pg, 'path'); }); }
function setMode(pg, m) { pg.mode = m; canvas.classList.toggle('zoomed', page().mode === 'user'); dirty = true; drawUI(); }
function zoomAt(px, py, factor) {
  const pg = page(), [wx, wy] = toWorld(pg, px, py); flight = drift = null;
  pg.cam.s = clamp(pg.cam.s * factor, fit(pg), maxScale(pg));
  pg.cam.x = wx - (px - vw / 2) / pg.cam.s; pg.cam.y = wy - (py - vh / 2) / pg.cam.s; keepInside(pg);
  if (pg.cam.s < fit(pg) * 1.04) { pg.t = 1e3; setMode(pg, 'path'); } else setMode(pg, 'user');
}

// ─── Choosing a word ───────────────────────────────────────────────────────
const sel = { pg: null, word: null, x: 0, y: 0, a: 0, on: false, t0: 0 };
function nearest(pg, wx, wy) {
  if (pg.lines) {                                          // page 1: the closest line; a tap on the golden flower always gives a golden one
    const away = l => { const c = Math.cos(l.a), n = Math.sin(l.a), dx = wx - l.x, dy = wy - l.y; return Math.hypot(Math.max(0, Math.abs(dx * c + dy * n) - l.w / 2), Math.max(0, Math.abs(dy * c - dx * n) - l.em / 2)); };
    const close = a => a.reduce((p, l) => away(l) < away(p) ? l : p), any = close(pg.lines); if (away(any) === 0) return any;
    const gold = pg.under(wx, wy) === 2 && Math.abs(wx - pg.bloom.at[0]) < .13 && Math.abs(wy - .29) < .1;
    return close(pg.lines.filter(l => l.gold === gold));
  }
  const s = pg.cam.s, r0 = Math.round(wy / pg.pitch) - pg.firstRow, reach = Math.ceil(24 / s / pg.pitch) + 1;
  let best = null, bd = 1e9;
  for (let r = r0 - reach; r <= r0 + reach; r++) for (const w of pg.rows[r] || []) {
    const d = Math.hypot(Math.max(0, Math.abs(wx - w.x) - w.w / 2), (wy - w.y) * 1.2);
    if (d < bd) { bd = d; best = w; }
  }
  return bd < 30 / s + pg.em ? best : null;
}
const phraseCtx = $('phrase').getContext('2d', { willReadFrequently: true });
function pick(pg, word, x, y) {
  Object.assign(sel, { pg, word, x, y, t0: performance.now(), on: true });
  if (pg.lines || pg.eleven) { $('phrase').hidden = true; $('lang').textContent = $('sr').textContent = pg.lines ? word.text : pg.atlas.words[word.k][1]; }
  else sayPhrase(ATLAS.words[word.k]);
  $('pill').classList.add('show'); $('ring').classList.add('show'); dirty = true; drawUI();
}
function sayPhrase([name, text, ax, ay, aw]) {
  const c = $('phrase'), H = 108; c.hidden = false;
  c.width = aw; c.height = H; phraseCtx.drawImage(atlasImg, ax, ay + (ATLAS.cell - H) / 2, aw, H, 0, 0, aw, H);
  const d = phraseCtx.getImageData(0, 0, aw, H);           // white on black becomes tinted, transparent
  for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; d.data[i] = 255; d.data[i + 1] = 243; d.data[i + 2] = 224; }
  phraseCtx.putImageData(d, 0, 0);
  $('lang').textContent = name; $('sr').textContent = `${name}: ${text}`;
}
function unpick() { sel.on = false; $('pill').classList.remove('show'); $('ring').classList.remove('show'); dirty = true; }
function placePill() {
  if (!sel.on) return;
  const { cam } = sel.pg, x = (sel.x - cam.x) * cam.s + vw / 2, y = (sel.y - cam.y) * cam.s + vh / 2, p = $('pill');
  const w = p.offsetWidth, h = p.offsetHeight, lift = Math.max(26, (sel.word.em || sel.pg.em) * cam.s * .95), above = y - lift - h > 8;
  p.style.transform = `translate(${clamp(x - w / 2, 8, Math.max(8, vw - w - 8))}px,${above ? y - lift - h : y + lift}px)`;
  $('ring').style.transform = `translate(${x}px,${y}px)`;
  p.style.visibility = $('ring').style.visibility = x > -20 && x < vw + 20 && y > -20 && y < vh + 20 ? '' : 'hidden';
}
function tap(px, py) {
  const pg = page(); if (!settled() || pg.video) return;
  if (pg.mode === 'path' && pg.t < pg.path[pg.path.length - 1][0]) pg.mode = 'hold';    // a tap stops the camera where it is
  const [x, y] = toWorld(pg, px, py), w = nearest(pg, x, y);
  if (w && pg.lines) pick(pg, w, x, y); else if (w) pick(pg, w, clamp(x, w.x - w.w / 2, w.x + w.w / 2), w.y); else unpick();
}
function doubleTap(px, py) {
  const pg = page(); if (!settled()) return;
  if (pg.video) {
    if (pg.cam.s > fit(pg) * 6) return goHome();
    const [x, y] = toWorld(pg, px, py); return flyTo(pg, clamp(x, 0, 1), clamp(y, 0, pg.h), pg.cam.s * 3.2, 1300);
  }
  const em = pg.em * pg.cam.s, w = sel.word; if (!w || !sel.on) return;
  if (pg.lines) { const s = Math.min(vw * .8 / w.w, vh * .3 / w.em); if (pg.cam.s > s * .9) return goHome(); sel.x = w.x; sel.y = w.y; return flyTo(pg, w.x, w.y, s, 1600); }
  if (em >= 44) return goHome();
  sel.x = w.x; sel.y = w.y;
  flyTo(pg, w.x, w.y, (em < 15 ? 17 : 48) / pg.em, em < 15 ? 1900 : 1200);
}

// ─── Pointer, wheel and keyboard ───────────────────────────────────────────
// A page scrolls like any website until someone zooms in; then dragging moves the picture until they go back
const fingers = new Map();
let moved = 0, lastTap = { t: 0, x: 0, y: 0 }, pinched = false;
canvas.addEventListener('pointerdown', e => {
  if (intro) return;
  if (page().mode === 'user') try { canvas.setPointerCapture(e.pointerId); } catch {}
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 1) { moved = 0; pinched = false; drift = null; } else pinched = true;
});
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return;
  const pg = page(), dx = e.clientX - f.x, dy = e.clientY - f.y;
  if (fingers.size === 1) {
    moved += Math.hypot(dx, dy);
    if (moved > 8 && pg.mode === 'user' && settled()) {
      flight = null; canvas.classList.add('drag');
      pg.cam.x -= dx / pg.cam.s; pg.cam.y -= dy / pg.cam.s; keepInside(pg); dirty = true;
      f.vx = .7 * dx + .3 * (f.vx || 0); f.vy = .7 * dy + .3 * (f.vy || 0); f.t = performance.now();
    }
    f.x = e.clientX; f.y = e.clientY;
  } else if (fingers.size === 2 && settled()) {
    const o = [...fingers].find(([id]) => id !== e.pointerId)[1];
    const before = Math.hypot(f.x - o.x, f.y - o.y), after = Math.hypot(e.clientX - o.x, e.clientY - o.y);
    f.x = e.clientX; f.y = e.clientY; pg.cam.x -= dx / 2 / pg.cam.s; pg.cam.y -= dy / 2 / pg.cam.s;
    zoomAt((f.x + o.x) / 2, (f.y + o.y) / 2, after / Math.max(before, 1));
  }
});
function release(e) {
  const f = fingers.get(e.pointerId); if (!f) return;
  fingers.delete(e.pointerId); canvas.classList.remove('drag');
  if (fingers.size || pinched || e.type === 'pointercancel') return;
  if (moved > 8) { if (!calm && page().mode === 'user' && performance.now() - f.t < 60) drift = { x: f.vx, y: f.vy }; return; }
  const now = e.timeStamp, again = now - lastTap.t < 340 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30;
  if (again) { lastTap.t = 0; doubleTap(e.clientX, e.clientY); }
  else { lastTap = { t: now, x: e.clientX, y: e.clientY }; if (page().mode === 'user') flight = null; tap(e.clientX, e.clientY); }
}
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', e => {
  const zoomed = page().mode === 'user'; if (!zoomed && !e.ctrlKey) return;            // ordinary scrolling turns the page
  e.preventDefault(); if (settled()) zoomAt(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? .01 : .0028)));
}, { passive: false });
for (const n of ['gesturestart', 'dblclick']) canvas.addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
  if (!$('open').hidden) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('open').click(); } return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key, pg = page(), zoomed = pg.mode === 'user', step = 90 / pg.cam.s;
  if (intro && k === 'Escape') finishIntro();
  else if (k === '+' || k === '=') settled() && zoomAt(vw / 2, vh / 2, 1.5);
  else if (k === '-') settled() && zoomed && zoomAt(vw / 2, vh / 2, 1 / 1.5);
  else if (zoomed && k === 'Escape') goHome();
  else if (zoomed && k.startsWith('Arrow')) { flight = null; pg.cam.x += k === 'ArrowRight' ? step : k === 'ArrowLeft' ? -step : 0; pg.cam.y += k === 'ArrowDown' ? step : k === 'ArrowUp' ? -step : 0; keepInside(pg); dirty = true; }
  else if (k === 'ArrowDown' || k === 'PageDown' || k === ' ' && !e.shiftKey) go(goal() + 1);
  else if (k === 'ArrowUp' || k === 'PageUp' || k === ' ') go(goal() - 1);
  else if (k === 'Home') go(0); else if (k === 'End') go(LAST);
  else if (k === 'Enter') tap(vw / 2, vh / 2);
  else return;
  e.preventDefault();
});

// ─── Turning pages ─────────────────────────────────────────────────────────
// pos follows the scroll position at a limited speed, so even a quick flick shows the whole page turn
let pos = 0;
const goal = () => clamp(Math.round(scrollY / pageH), 0, LAST);
function go(n) {
  n = clamp(n, 0, LAST); want = null; if (intro && n) finishIntro();
  scrollTo({ top: n * pageH, behavior: 'instant' }); dirty = true;
}
// On phones a short swipe is enough; without this the browser wants half a screen
let swipe = null, want = null, still = { y: 0, t: 0 };
addEventListener('touchstart', e => {
  if (want !== null) { scrollTo({ top: want * pageH, behavior: 'instant' }); }
  swipe = e.touches.length === 1 && page().mode !== 'user' ? { page: want ?? goal() } : null; want = null;
}, { passive: true });
const lift = () => { if (!swipe) return; const d = scrollY / pageH - swipe.page; if (Math.abs(d) > .1) want = clamp(swipe.page + Math.sign(d), 0, LAST); swipe = null; dirty = true; };
addEventListener('touchend', lift, { passive: true }); addEventListener('touchcancel', lift, { passive: true });
// Once the browser's own scrolling has stopped, line the scroll position up with the page being shown
function lineUp(now) {
  if (scrollY !== still.y) { still = { y: scrollY, t: now }; return; }
  if (swipe || now - still.t < 180) return;
  const top = (want ?? goal()) * pageH; if (Math.abs(scrollY - top) > 1 && top <= document.documentElement.scrollHeight - vh + 1) scrollTo({ top, behavior: 'instant' }); want = null;
}
function turn(dt) {
  const target = want ?? clamp(scrollY / pageH, 0, LAST), d = target - pos;
  if (Math.abs(d) < .0015) { if (d) { pos = target; dirty = true; } return; }
  const from = page(); if (from.mode === 'user' && Math.abs(d) > .02) { flight = drift = null; from.mode = 'hold'; canvas.classList.remove('zoomed'); }
  if (sel.on && Math.abs(d) > .02) unpick();
  const top = calm ? 4 : CONFIG.turnSpeed + Math.max(0, Math.abs(d) - 1) * 1.3;
  pos += clamp(d * 5, -top, top) * dt; dirty = true;
}

// ─── Words and buttons over the picture ────────────────────────────────────
let playing = !calm, dots = CONFIG.startWithDots, uiKey = '';
$('nav').innerHTML = sections.map((s, i) => `<button aria-label="Page ${i + 1}: ${s.textContent.trim()}"><i></i></button>`).join('');
[...$('nav').children].forEach((b, i) => { b.onclick = () => go(i); });
$('back').onclick = goHome; $('skip').onclick = () => finishIntro();
$('again').onclick = () => { go(0); PAGES[0].replay = true; };
$('style').onclick = () => { dots = !dots; dirty = true; drawUI(); };
$('play').onclick = () => { playing = !playing; drawUI(); };
function drawUI() {
  const i = active(), pg = PAGES[i], here = settled(), zoomed = pg.mode === 'user';
  const say = !!CONFIG.captions[i] && here && !zoomed && !sel.on && pg.t > .7 && pg.t < 6;
  const key = [i, here, zoomed, say, dots, playing, sel.on, !!intro].join(); if (key === uiKey) return; uiKey = key;
  $('caption').classList.toggle('show', say); if (say) $('caption').textContent = CONFIG.captions[i];
  $('bar').classList.toggle('show', here); $('nav').classList.toggle('show', !intro); $('sound').hidden = !song || !!intro;
  if (!here) return;
  $('hint').textContent = CONFIG.hints[i]; $('hint').hidden = zoomed || sel.on && i > 0 || !CONFIG.hints[i] || i === LAST && say;
  $('back').hidden = !zoomed; $('style').hidden = $('play').hidden = !pg.video; $('again').hidden = i !== LAST || zoomed;
  $('style').textContent = dots ? 'Show digits' : 'Show dots'; $('play').textContent = playing ? 'Pause' : 'Play';
  [...$('nav').children].forEach((b, n) => n === i ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}

// ─── Opening: an editor scrolls through this page's own script ──────────────
let intro = null;
const OPEN = { code: 2.6, landed: 6.6 }, code = {};
const LINE = 20, KEYWORDS = /^(const|let|function|return|if|else|for|while|of|in|new|uniform|void|async|await|flat|out|try|catch|true|false|null)$/;
function drawTile() {
  const src = $('app').textContent.split('\n').filter(l => l.trim()).slice(0, 190);
  const lines = ['<!doctype html>', '<html lang="en">', '<body>', '<script type="module">', ...src], ratio = Math.min(dpr, 2), w = Math.min(vw, 1600);
  const c = document.createElement('canvas'); c.width = w * ratio; c.height = lines.length * LINE * ratio;
  const g = c.getContext('2d'); g.scale(ratio, ratio); g.font = '13px "JetBrains Mono",Menlo,monospace'; g.textBaseline = 'middle';
  const cw = g.measureText('m').width;
  lines.forEach((l, i) => {
    const y = i * LINE + LINE / 2; let x = 52;
    g.fillStyle = '#6b625c'; g.textAlign = 'right'; g.fillText(i + 1, 36, y); g.textAlign = 'left';
    for (const [t] of l.matchAll(/\/\/.*|'[^']*'|"[^"]*"|`[^`]*`?|<\/?\w+|[A-Za-z_$][\w$]*|[\d.]+|\s+|./g)) {
      if (x > w) break;
      if (t.trim()) {
        g.fillStyle = t.startsWith('//') ? '#7d9a68' : /^['"`]/.test(t) ? '#dba27e' : t.startsWith('<') && t.length > 1 ? '#9ccf6a' : KEYWORDS.test(t) ? '#c795d6' : /^[\d.]+$/.test(t) ? '#d8c987' : /^[A-Za-z_$]/.test(t) ? '#a5cbe0' : '#cfc7c0';
        g.fillText(t, x, y);
      }
      x += t.length * cw;
    }
  });
  Object.assign(code, { tile: c, w, h: lines.length * LINE });
}
function drawCode(t) {
  const c = $('lines'), ratio = Math.min(dpr, 2), h = c.clientHeight;
  if (c.width !== Math.round(vw * ratio)) c.width = Math.round(vw * ratio);
  if (c.height !== Math.round(h * ratio)) c.height = Math.round(h * ratio);
  const g = c.getContext('2d'); g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, vw, h);
  const at = s => { const k = clamp((s - .45) / (OPEN.code - .45), 0, 1); return k * k * (2.2 - 1.2 * k) * (code.h - h); };
  const y = at(t), v = y - at(t - 1 / 45), n = Math.abs(v) < 2 ? 1 : 7;
  g.globalAlpha = n === 1 ? 1 : .3;
  for (let i = 0; i < n; i++) g.drawImage(code.tile, 0, 8 - y + v * i / n, code.w, code.h);
  g.globalAlpha = 1;
}
function playIntro() {
  PAGES[0].replay = false; if (calm) return finishIntro();
  drawTile(); intro = { t0: performance.now(), gone: 1 }; PAGES[0].t = 0; PAGES[0].mode = 'path'; PAGES[0].fresh = true;
  $('code').classList.remove('off'); $('skip').hidden = false; drawUI();
}
function finishIntro() { intro = null; $('code').classList.add('off'); $('skip').hidden = true; dirty = true; drawUI(); }
function introFrame(now) {
  const t = (now - intro.t0) / 1000;
  if (t < OPEN.code + .4) drawCode(t);
  if (t >= OPEN.code) $('code').classList.add('off');
  intro.gone = 1 - clamp((t - OPEN.code) / (OPEN.landed - OPEN.code), 0, 1);
  if (t > OPEN.landed || scrollY > pageH * .3) finishIntro();
}

// ─── Background song ───────────────────────────────────────────────────────
// Plays from start to end, then again. Nothing in the page turns touches it; only the sound button does.
const song = SONG ? new Audio() : null;
async function readySong() {
  if (!song) return true;
  const raw = atob(SONG.split(',')[1]), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  song.src = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })); song.loop = true; song.preload = 'auto';
  song.onplay = song.onpause = () => { $('sound').textContent = song.paused ? 'Play music' : 'Pause music'; };
  song.onpause();
  $('sound').onclick = () => { if (song.paused) song.play().catch(() => {}); else song.pause(); };
  try { await song.play(); return true; } catch { return false; }      // browsers refuse sound before the first tap
}
function waitForTap() {
  $('open').hidden = false; $('code').classList.remove('off'); drawTile(); drawCode(0);
  return new Promise(done => { $('open').onclick = () => { $('open').hidden = true; scrollTo({ top: 0, behavior: 'instant' }); song.play().catch(() => {}); done(); }; });
}

// ─── Draw loop ─────────────────────────────────────────────────────────────
function drawPage(pg, come, leave, now, dt) {
  const gone = Math.max(1 - come, leave), time = calm ? 0 : now / 1000 % 3600, c = pg.cam;
  if (pg.mode === 'path') {
    const to = pathCam(pg);
    if (pg.pullOut && come < 1 && !calm) {                 // the last page opens on one word at the kiss and pulls back
      const [fx, fy, z] = pg.pullOut, e = 1 - (1 - come) ** 2; Object.assign(c, between({ x: fx, y: fy, s: to.s * z }, to, e * e * (3 - 2 * e)));
    } else Object.assign(c, pg.fresh ? to : between(c, to, 1 - Math.exp(-dt * 7)));
    pg.fresh = false;
  }
  const s = c.s * (calm ? 1 : 1 + leave * .12);
  gl.bindVertexArray(pg.vao);
  if (pg.video) {
    const v = pg.video, U = words4.u; gl.useProgram(words4.p); use(0, digitTex); use(1, pg.tex);
    gl.uniform2f(U.cam, c.x, c.y); gl.uniform2f(U.view, vw, vh); gl.uniform2f(U.grid, v.cols, Math.ceil(v.frames / v.cols)); gl.uniform1f(U.scale, s); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.ph, pg.h);
    gl.uniform1f(U.frame, Math.floor((pg.clock || 0) * v.fps) % v.frames); gl.uniform1f(U.frames, v.frames); gl.uniform1f(U.time, time); gl.uniform1f(U.come, come); gl.uniform1f(U.leave, leave); gl.uniform1f(U.dots, dots ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return;
  }
  if (pg.dots) return drawDots(pg, gone, leave, s, time, now);
  const U = text1.u, chosen = sel.pg === pg && sel.word, A = pg.atlas; gl.useProgram(text1.p); use(0, pg.eleven ? elevenTex : glyphTex);
  gl.uniform4fv(U.boxes, pg.boxes); gl.uniform2f(U.atlas, A.w, A.h); gl.uniform1f(U.cell, A.cell); gl.uniform1f(U.coloured, pg.eleven ? 1 : 0);
  use(1, pg.tex);
  gl.uniform2f(U.cam, c.x, c.y); gl.uniform2f(U.view, vw, vh); gl.uniform1f(U.scale, s); gl.uniform1f(U.em, pg.em / A.em); gl.uniform1f(U.ph, pg.h);
  gl.uniform1f(U.time, time); gl.uniform1f(U.emPx, pg.em * s * Math.min(dpr, 2)); gl.uniform1f(U.gone, pg.pullOut && !calm ? 0 : gone);
  const way = leave > 0 ? -1 : 1; gl.uniform2f(U.wind, pg.wind[0] * way, pg.wind[1] * way); gl.uniform1f(U.curl, pg.curl);
  gl.uniform1f(U.beat, pg.beat ?? .38); gl.uniform1f(U.warm, pg.warm || 0); gl.uniform2fv(U.edges, pg.edge || [-.035, .085]);
  gl.uniform1f(U.picked, chosen ? sel.word.i : -1); gl.uniform1f(U.pickA, chosen ? sel.a : 0); gl.uniform2f(U.touch, sel.x, sel.y);
  gl.uniform1f(U.glowR, Math.max(60, pg.em * s * 3) / s); gl.uniform1f(U.glowA, chosen ? sel.a * (.55 + .45 * Math.exp(-(now - sel.t0) / 500)) : 0);
  if (pg.pullOut && !calm) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, smooth(0, .22, come)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pg.words.length);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
function drawDots(pg, gone, leave, s, time, now) {
  const U = dots1.u, c = pg.cam, b = pg.bloom, way = leave > 0 ? -1 : 1, chosen = sel.pg === pg && sel.word, open = calm ? 1 : smooth(b.from, b.to, pg.t);
  gl.useProgram(dots1.p); use(0, pg.tex); use(1, bloomTex); use(2, shadeTex);
  const shown = calm ? 99 : pg.t; gl.uniform1f(U.words, smooth(.8, 3.6, shown) * (1 - smooth(0, .3, gone)));
  gl.uniform2f(U.cam, c.x, c.y); gl.uniform2f(U.view, vw, vh); gl.uniform1f(U.scale, s); gl.uniform1f(U.size, pg.em); gl.uniform1f(U.ph, pg.h); gl.uniform1f(U.time, time);
  gl.uniform1f(U.gone, gone); gl.uniform2f(U.wind, pg.wind[0] * way, pg.wind[1] * way); gl.uniform1f(U.curl, pg.curl); gl.uniform1f(U.beat, pg.beat);
  gl.uniform4fv(U.rect, b.rect); gl.uniform2fv(U.grid, b.grid); gl.uniform1f(U.frame, open * (b.frames - 1.001)); gl.uniform2fv(U.flower, b.at);
  gl.uniform1f(U.picked, -1); gl.uniform1f(U.pickA, 0); gl.uniform2f(U.touch, sel.x, sel.y); gl.uniform1f(U.since, chosen && !calm ? Math.min(9, (now - sel.t0) / 1000) : -1);
  gl.uniform1f(U.spark, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pg.words.length);
  if (open > .3 && !calm) { gl.uniform1f(U.spark, smooth(.3, 1, open) * (1 - smooth(0, .4, gone))); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 90); }
  const L = lines5.u; gl.useProgram(lines5.p); gl.bindVertexArray(pg.lineVao); use(0, linesTex);
  gl.uniform2f(L.cam, c.x, c.y); gl.uniform2f(L.view, vw, vh); gl.uniform1f(L.scale, s); gl.uniform2f(L.sheetSize, pg.lineSheet.width, pg.lineSheet.height); gl.uniform1f(L.time, time);
  gl.uniform1f(L.shown, shown); gl.uniform1f(L.gone, gone); gl.uniform1f(L.picked, chosen ? sel.word.i : -1); gl.uniform1f(L.pickA, chosen ? sel.a : 0);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pg.lines.length);
}
let last = 0;
function frame(now) {
  requestAnimationFrame(frame); lineUp(now);
  const at = page(), onPath = at.mode === 'path' && at.t < at.path[at.path.length - 1][0] + 1;
  const busy = intro || flight || drift || dirty || onPath || Math.abs(scrollY / pageH - pos) > .001 || sel.a > 0 && sel.a < 1 || sel.on && now - sel.t0 < 1500;
  if (!busy && (calm && !(at.video && playing) || now - last < 32)) return;             // idle shimmer runs at a gentler rate
  const dt = Math.min(.05, (now - last) / 1000); last = now; dirty = false;
  if (intro) introFrame(now); else turn(dt);
  if (PAGES[0].replay && pos < .01 && !intro) playIntro();
  if (flight) { const f = flight, k = clamp((now - f.t0) / f.ms, 0, 1); f.step(k); dirty = true; if (k >= 1) { flight = null; f.then?.(); } }
  if (drift) { const p = page(); p.cam.x -= drift.x / p.cam.s; p.cam.y -= drift.y / p.cam.s; drift.x *= .92; drift.y *= .92; keepInside(p); if (Math.hypot(drift.x, drift.y) < .2) drift = null; dirty = true; }
  sel.a = clamp(sel.a + (sel.on ? dt * 5 : -dt * 3), 0, 1);
  gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
  const i = Math.floor(pos), f = pos - i;
  PAGES.forEach((pg, n) => {
    if (n !== i && !(n === i + 1 && f > 0)) { if (Math.abs(n - pos) >= 1) { pg.t = 0; pg.clock = 0; pg.mode = 'path'; pg.fresh = true; } return; }
    const here = Math.abs(n - pos) < .04 && !intro;
    if (here) pg.t += dt;
    if (pg.video && playing && here) pg.clock = (pg.clock || 0) + dt;
    if (n === i) drawPage(pg, intro && n === 0 ? 1 - intro.gone : 1, smooth(0, 1, f / .84), now, dt);
    else drawPage(pg, smooth(0, 1, (f - .1) / .9), 0, now, dt);
  });
  placePill(); drawUI();
}

(async () => {
  const names = [...new Set([...PAGES.map(p => p.pic), 'bloom'])], pics = {};
  const loaded = await Promise.all([loadImage(ATLAS_IMG), loadImage(ELEVEN_IMG), ...names.map(n => loadImage(PICTURES[n]))]);
  [atlasImg, elevenImg] = loaded; names.forEach((n, i) => { pics[n] = loaded[i + 2]; });
  try { await Promise.all([document.fonts.load('20px "JetBrains Mono"'), document.fonts.load('700 72px "Playfair Display"')]); await document.fonts.ready; } catch {}
  for (const pg of PAGES) if (!pg.video) { layOut(pg, pics[pg.pic]); if (pg.dots) writeLines(pg, pics[pg.pic], pics.bloom); }
  if (!startGL(pics)) {                                      // no WebGL: show the pictures as they are
    canvas.remove(); PAGES.forEach((p, i) => { if (!p.video) { pics[p.pic].alt = CONFIG.captions[i]; sections[i].append(pics[p.pic]); } else sections[i].remove(); }); return;
  }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { startGL(pics); dirty = true; });
  addEventListener('resize', resize); resize(); addEventListener('scroll', () => { dirty = true; }, { passive: true });
  if (!await readySong()) await waitForTap();
  pos = goal(); if (pos !== 0) $('code').classList.add('off'); if (pos === 0) playIntro(); else drawUI();
  requestAnimationFrame(frame);
})();
