"""Put the song beside this file as song.mp3 to add it.  Packs src/, the pictures and the phrase texture into one self-contained index.html."""
import base64,json,pathlib
R=pathlib.Path(__file__).parent
b=lambda p,m:f"data:{m};base64,"+base64.b64encode((R/p).read_bytes()).decode()
ff=lambda fam,st,f,r,wt=400:f"@font-face{{font-family:'{fam}';font-style:{st};font-weight:{wt};src:url({b('uifonts/'+f,'font/woff2')}) format('woff2');unicode-range:{r}}}"
L="U+0-FF,U+2000-206F";X="U+100-2BA"
fonts=ff('Instrument Serif','italic','instrument-serif-latin-400-italic.woff2',L)+ff('Instrument Serif','italic','instrument-serif-latin-ext-400-italic.woff2',X)+ff('JetBrains Mono','normal','jetbrains-mono-latin-400-normal.woff2',L)+ff('Playfair Display','normal','playfair-display-latin-700-normal.woff2',L,700)
pics=',\n'.join(f'{k}:"{b(v,"image/jpeg")}"' for k,v in dict(flowers='flowers.jpg',bloom='bloom.jpg',behind='behind.jpg',video='video.jpg',kiss='kiss.jpg').items())
a=json.loads((R/'atlas.json').read_text()); h=(R/'src/index.html').read_text()
for k,v in {'/*FONTS*/':fonts,'/*ATLAS*/':json.dumps(a,ensure_ascii=False,separators=(',',':')),'/*ATLASIMG*/':b('atlas.png','image/png'),'/*ELEVEN*/':(R/'eleven.json').read_text(),'/*ELEVENIMG*/':b('eleven.png','image/png'),'/*SONG*/':b('song.mp3','audio/mpeg') if (R/'song.mp3').exists() else '','/*PICTURES*/':pics,'/*APP*/':(R/'src/app.js').read_text()}.items(): h=h.replace(k,v,1)
(R/'index.html').write_text(h); print(len(h)//1024,'KB')
