/* The story, landing previews and downloadable assets share this renderer. */
window.WrappedArt = (() => {
  "use strict";
  const count = 12;
  const final = count - 1;
  const duration = 40800;
  const titles = [
    ["2026 XORA Kimliğin","Your 2026 XORA Identity"],["Baskın Konular","Dominant Topics"],["X Üslubun","Your Writing Style"],
    ["Ocak–Mart","January–March"],["Nisan–Haziran","April–June"],["Temmuz–Eylül","July–September"],
    ["Ekim–Aralık","October–December"],["Unutulmaz Tweetler","Standout Posts"],["Film ve Dizi Karakterin","Your Film & TV Match"],
    ["Çizgi Film Karakterin","Your Cartoon Match"],["Yıl İçindeki Değişim","How the Year Changed"],["Büyük Final","The Finale"]
  ];
  const families = {
    pulse:{labels:["Dinamik ve renkli","Dynamic color"],paper:"#171344",edge:"#25166a",text:"#fff9ff",accents:["#fd79bf","#79f9f1","#f7ff7c","#ff8998"],pattern:"orbit",font:"Arial Black"},
    holo:{labels:["Fütüristik ve holografik","Holographic"],paper:"#071626",edge:"#18244f",text:"#eefaff",accents:["#80fff0","#bcccff","#eea4ff","#85ddff"],pattern:"grid",font:"Trebuchet MS"},
    cinema:{labels:["Sinematik","Cinematic"],paper:"#24161e",edge:"#501d29",text:"#fff3e5",accents:["#f7a480","#f2bc9f","#eab2aa","#ffcf9f"],pattern:"film",font:"Georgia"},
    pop:{labels:["Çizgi roman ve pop art","Comic pop art"],paper:"#ffda57",edge:"#ffaf6f",text:"#20122b",accents:["#7d2251","#602baf","#0a626b","#9a2620"],pattern:"dots",font:"Arial Black"},
    editorial:{labels:["Minimalist ve editoryal","Minimal editorial"],paper:"#f4efde",edge:"#e9e1ca",text:"#25231f",accents:["#9b442d","#3d6758","#6a497d","#274d6a"],pattern:"rules",font:"Georgia"},
    prestige:{labels:["Siyah, altın ve prestij","Black and gold"],paper:"#140e0a",edge:"#291d12",text:"#fff0d1",accents:["#ffdd90","#efc078","#edca9a","#fff0bd"],pattern:"foil",font:"Georgia"}
  };
  const family = data => families[data.editorial?.family] || families.editorial;
  const familyLabel = (data,lang) => family(data).labels[lang==="tr"?0:1];
  const accentFor = (data,index) => family(data).accents[(index+hash(data.handle)%4)%4];
  const mono = 'Consolas,monospace';
  const artwork = new Image();
  artwork.src = "wrapped-eclipse.png";
  const copy = (lang,tr,en) => lang === "tr" ? tr : en;
  const local = (obj,lang) => obj?.[lang] || "";
  const color = (hex,alpha) => hex + Math.round(alpha*255).toString(16).padStart(2,"0");
  function hash(s) { return Array.from(s).reduce((n,c) => (Math.imul(n,31)+c.codePointAt(0))>>>0,5381); }
  const filled = (...lines) => lines.filter(Boolean);

  const pickLabels = {
    funniest:["EN KOMİK","FUNNIEST"],creative:["EN YARATICI","MOST CREATIVE"],thoughtful:["EN DÜŞÜNDÜRÜCÜ","MOST THOUGHTFUL"],
    memorable:["EN UNUTULMAZ","MOST MEMORABLE"],signature:["SENİ EN İYİ ANLATAN","MOST REPRESENTATIVE"]
  };

  function describe(data,index,lang) {
    const l=(tr,en)=>copy(lang,tr,en), label=titles[index][lang==="tr"?0:1];
    const c=data.copy, name=local(data.nickname,data.locale);
    const scores=data.scores.map(s=>({key:local(s.label,data.locale),value:s.value}));
    const pct=n=>new Intl.NumberFormat(lang,{style:"percent",maximumFractionDigits:0}).format(n/Math.max(1,data.scope.sample));
    const peak=data.stats.hours.indexOf(Math.max(...data.stats.hours));
    const time=String(peak).padStart(2,"0")+":00 UTC";
    const fmt={original:l("Özgün","Original"),reply:l("Yanıt","Reply"),quote:l("Alıntı","Quote")};
    const sourceNote=data.demo?l("Sentetik örnek tweetler","Synthetic sample posts"):l("Yalnızca analiz edilen gönderilerden","From the analyzed posts only");
    const here=post=>post&&({...post,link:!data.demo&&/^\d+$/.test(post.id)?"https://x.com/"+encodeURIComponent(data.handle)+"/status/"+post.id:""});
    if(index>=3&&index<=6){
      const q=index-3, period=data.editorial?.periods?.[q], stats=data.stats.quarters?.[q];
      const covered=data.demo ? Date.parse(data.scope.end)>Date.UTC(2026,q*3,1) : Date.now()>=Date.UTC(2026,q*3,1);
      const formats=stats?.formats||{}, dominant=Object.entries(formats).sort((a,b)=>b[1]-a[1])[0];
      const missing=!covered ? l("Dönem başlamadı","Period not started")
        : stats?.count>=4&&!data.editorial ? l("Bu arşivde dönem yorumu yok","Period commentary missing from this archive")
        : l("Analiz için veri yetersiz","Not enough data for analysis");
      const line=filled(stats?.count>0&&l(stats.count+" örnek",stats.count+" sampled"),dominant?.[1]>0&&fmt[dominant[0]],
        stats?.avgLength>0&&l("Ort. "+stats.avgLength+" karakter","Avg. "+stats.avgLength+" characters")).join(" · ");
      return {label,title:period?.title||label,lines:period?filled(line,period.style,period.review):[missing],
        topics:period?.topics||[],quote:here(period?.post),period:q,sourceNote,empty:!period};
    }
    switch(index) {
      case 0:return {label,title:name,lines:filled(local(data.tagline,data.locale)),scores,rarity:data.rarity.name};
      case 1:return {label,title:l("En çok ne konuştun?","What did you talk about?"),bars:data.topics.slice(0,5).map(t=>({label:t.label,value:pct(t.count),ratio:t.count/data.scope.sample})),lines:[data.words.slice(0,6).map(w=>w.word).join("  /  ")]};
      case 2:return {label,title:l("Sesinin ritmi","The rhythm of your voice"),lines:filled(c.style),time,hours:data.stats.hours,formats:Object.entries(data.stats.formats).map(([key,value])=>({label:fmt[key],value:pct(value)}))};
      case 7:return {label,title:l("Bunlar kaldı.","These stayed."),picks:(data.editorial?.picks||[]).map(post=>({...here(post),label:pickLabels[post.category]?.[lang==="tr"?0:1]||""})),
        sourceNote,lines:filled(data.editorial?.picks?.length?sourceNote:l("Bu arşivde doğrulanmış seçim yok.","No verified picks in this archive."))};
      case 8:return {label,title:c.character,lines:filled(c.work,c.character_reason)};
      case 9:return {label,title:c.cartoon,lines:filled(c.cartoon_reason)};
      case 10:return {label,title:l("Yılın yön değiştirdiği anlar","Where the year turned"),
        periods:titles.slice(3,7).map((title,q)=>({label:title[lang==="tr"?0:1],text:data.editorial?.periods?.[q]?.topics?.[0]?.label||"—",count:data.stats.quarters?.[q]?.count||0})),
        lines:[data.editorial?.change||l("Değişimi değerlendirmek için yeterli karşılaştırılabilir veri yok.","There is not enough comparable data to assess change.")]};
      default:return {label,title:name,lines:filled(c.slogan,data.topics[0]?.label&&c.character?data.topics[0].label+" / "+c.character:c.character),
        rarity:data.rarity.name,scores:[...scores].sort((a,b)=>b.value-a.value).slice(0,3)};
    }
  }

  function describeText(item) {
    return filled(item.label,item.title,...item.lines,item.rarity,item.time,
      ...(item.scores||[]).map(s=>s.key+" "+s.value),...(item.bars||[]).map(t=>t.label+" "+t.value),
      ...(item.periods||[]).map(p=>[p.label,p.text,p.count].join(" · ")),
      ...(item.formats||[]).map(m=>m.label+" "+m.value),...(item.topics||[]).map(t=>t.label+" · "+t.count),
      item.quote&&[item.sourceNote,item.quote.date,item.quote.text,item.quote.link].filter(Boolean).join("\n"),
      ...(item.picks||[]).map(p=>[p.label,p.date,p.text,p.link].filter(Boolean).join("\n"))).join("\n");
  }

  function draw(canvas,data,index,width,height,lang) {
    if (canvas.width !== width) canvas.width=width;
    if (canvas.height !== height) canvas.height=height;
    const ctx=canvas.getContext("2d");
    const theme=family(data);
    const {paper:base,text:ink}=theme;
    const defaultAccent=accentFor(data,index);
    const font=JSON.stringify(theme.font)+", system-ui, sans-serif";
    const item=describe(data,index,lang);
    const seed=hash(data.handle+local(data.nickname,data.locale));
    const delta=data.demo ? 0 : seed%24-12;
    const rarity=data.rarity.name.toLowerCase();
    const rarityTone={common:defaultAccent,rare:theme.accents[1],epic:defaultAccent,legendary:theme.accents[3]};
    const accent=[0,final].includes(index)?rarityTone[rarity] || defaultAccent:defaultAccent;
    const strong=rarity === "legendary" || rarity === "epic";
    ctx.save();
    if (width>height) {
      ctx.scale(width/900,height/300);
      ctx.fillStyle=base;ctx.fillRect(0,0,900,300);
      if(theme.pattern==="foil"&&artwork.naturalWidth){ctx.globalAlpha=.78;ctx.drawImage(artwork,410,-61,500,405);ctx.globalAlpha=1;}
      ctx.fillStyle=accent;ctx.font="800 18px "+mono;ctx.fillText("XORA  /  WRAPPED 2026",36,50);
      ctx.fillStyle=ink;ctx.font="900 66px "+font;ctx.fillText(item.title,36,156,490);
      ctx.font="500 24px "+font;ctx.fillText("@"+data.handle,38,204,420);
      ctx.restore();return canvas;
    }
    const H=height/width*600;
    const y=f => H*f;
    ctx.scale(width/600,width/600);
    const rnd = i => ((Math.imul((seed+i*13517)>>>0,2654435761)>>>0)%1001)/1000;
    const rect=(x,yy,w,h,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x,yy,w,h);};
    function label(str,x,yy,size=18,fill=accent,align="left") {
      ctx.fillStyle=fill;ctx.textAlign=align;ctx.font="700 "+size+"px "+mono;ctx.fillText(String(str||""),x,yy,490);
    }
    function text(str,x,yy,size,max=500,fill=ink,weight=800,align="left") {
      ctx.fillStyle=fill;ctx.textAlign=align;ctx.font=weight+" "+size+"px "+font;ctx.fillText(String(str||""),x,yy,max);
    }
    function paragraph(str,x,yy,width,fontsize,maxLines=3,fill=ink,align="left") {
      if(!str)return;
      ctx.font="500 "+fontsize+"px "+font;
      const tokens=String(str).split(/\s+/);
      const lines=[];
      let line="";
      for(const word of tokens){
        const candidate=line?line+" "+word:word;
        if(line&&ctx.measureText(candidate).width>width){lines.push(line);line=word;}else line=candidate;
      }
      if(line)lines.push(line);
      lines.slice(0,maxLines).forEach((value,i)=>text(i===maxLines-1&&lines.length>maxLines?value+"…":value,x,yy+i*(fontsize*1.28),fontsize,width,fill,500,align));
    }
    function exactParagraph(value,x,yy,width,size,maxHeight) {
      let lines=[];
      for(;size>=7;size--){
        ctx.font="650 "+size+"px "+font;
        lines=[];
        for(const line of value.split(/\r?\n/)){
          let current="";
          for(const glyph of Array.from(line)){
            if(current&&ctx.measureText(current+glyph).width>width){lines.push(current);current=glyph;}
            else current+=glyph;
          }
          lines.push(current);
        }
        if(lines.length*size*1.14<=maxHeight) break;
      }
      const point=Math.min(Math.max(1,size),maxHeight/Math.max(1,lines.length)/1.14);
      lines.forEach((line,index)=>text(line,x,yy+index*point*1.14,point,width,ink,650));
    }
    function ring(cx,cy,rx,ry,rotation,fill,line=1) {
      ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,rotation,0,Math.PI*2);ctx.lineWidth=line;ctx.strokeStyle=fill;ctx.stroke();
    }
    function arcShape(cx,cy,r) {
      const sides={grid:6,film:5,dots:4,rules:4,foil:10,orbit:8}[theme.pattern]+seed%3;
      ctx.beginPath();
      for(let i=0;i<=sides*2;i++){
        const angle=i*Math.PI/sides-Math.PI/2;
        const rr=i%2 ? r*.37 : r*(.86+rnd(i)*.14);
        ctx.lineTo(cx+Math.cos(angle)*rr,cy+Math.sin(angle)*rr);
      }
      ctx.closePath();const gradient=ctx.createLinearGradient(cx-r,cy+r,cx+r,cy-r);
      gradient.addColorStop(0,theme.accents[2]);gradient.addColorStop(.5,accent);gradient.addColorStop(1,theme.accents[1]);
      ctx.fillStyle=gradient;ctx.fill();
    }
    function avatar(cx,cy,r) {
      ctx.save();ctx.translate(cx,cy);
      const tone=theme.accents[1], highlight=theme.accents[2];
      if(theme.pattern==="dots"){
        ctx.rotate(-.17);
        ctx.beginPath();
        [[-.28,-.98],[.68,-.98],[.13,-.22],[.80,-.22],[-.49,1],[-.20,.10],[-.83,.10]]
          .forEach(([a,b],i)=>i?ctx.lineTo(a*r,b*r):ctx.moveTo(a*r,b*r));
        ctx.closePath();ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.stroke();
        ctx.fillStyle=accent;ctx.fill();
      }else if(theme.pattern==="rules"){
        ctx.rotate(Math.PI/4);
        ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.strokeRect(-r*.80,-r*.80,r*1.60,r*1.60);
        ctx.rotate(-Math.PI/4);
        const monogram=item.title.split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join("").toLocaleUpperCase(lang);
        text(monogram,0,r*.25,r*.83,r*1.8,accent,800,"center");
      }else if(theme.pattern==="grid"){
        for(let k=0;k<3;k++){
          ctx.beginPath();
          for(let i=0;i<6;i++){
            const a=i*Math.PI/3+Math.PI/6, span=r*(1-k*.24);
            const x=Math.cos(a)*span,yy=Math.sin(a)*span;
            if(i)ctx.lineTo(x,yy);else ctx.moveTo(x,yy);
          }
          ctx.closePath();ctx.strokeStyle=k?accent:tone;ctx.lineWidth=k?2:5;ctx.stroke();
        }
        rect(-r*.15,-r*.15,r*.30,r*.30,highlight);
      }else if(theme.pattern==="film"){
        for(let i=0;i<5;i++)ring(0,0,r,r*.43,i*Math.PI/5,theme.accents[i%4],3);
      }else if(theme.pattern==="orbit"){
        for(let i=0;i<4;i++)ring(0,0,r,r*(.3+i*.11),.48+i*.34,theme.accents[i],6);
      }else{arcShape(0,0,r);}
      ctx.restore();
    }
    function scores(items,x,yy,w) {
      const sw=w/Math.max(1,items.length);
      items.forEach((s,i)=>{
        const left=x+i*sw;
        rect(left,yy-31,sw-12,1,color(accent,.55));
        text(s.value,left,yy+3,28,sw-12,ink,850);
        ctx.font="700 13px "+mono;ctx.fillStyle=accent;ctx.textAlign="left";ctx.fillText(s.key,left,yy+24,sw-12);
      });
    }
    const bg=ctx.createLinearGradient(0,H,600,0);
    bg.addColorStop(0,base);bg.addColorStop(1,theme.edge);
    ctx.fillStyle=bg;ctx.fillRect(0,0,600,H);
    if(theme.pattern==="grid"){
      for(let i=0;i<18;i++){
        ring(490,y(.34),25+i*14,13+i*7,.6,color(accent,.15));
        rect(26+i*33,0,1,H,color(accent,.10));rect(0,y(i/18),600,1,color(accent,.10));
      }
    }else if(theme.pattern==="dots"){
      for(let a=0;a<25;a++) for(let b=0;b<36;b++){
        const x=a*26, yy=b*29, distance=Math.hypot((x-570)/590,(yy-y(.2))/H);
        if(distance>.63)continue;
        ctx.beginPath();ctx.arc(x,yy,3.8*(1-distance),0,Math.PI*2);ctx.fillStyle=color(accent,.31);ctx.fill();
      }
    }else if(theme.pattern==="rules"){
      rect(31,0,1,H,color(accent,.30));rect(566,0,1,H,color(accent,.22));
      for(let i=1;i<10;i++)rect(31,y(i/10),535,1,color(accent,.085));
      text("26",539,y(.265),142,235,color(accent,.16),700,"right");
    }else if(theme.pattern==="film"){
      for(let i=1;i<13;i++)rect(13,y(i/14),11,13,color(accent,.29));
      const light=ctx.createRadialGradient(440,y(.29),10,440,y(.29),340);
      light.addColorStop(0,color(accent,.24));light.addColorStop(1,color(accent,0));rect(0,0,600,H,light);
    }else if(theme.pattern==="orbit"){
      for(let i=0;i<7;i++)ring(500,y(.27),72+i*24,45+i*22,-.38,color(theme.accents[i%4],.42),3);
      const halo=ctx.createRadialGradient(490,y(.28),10,490,y(.28),355);
      halo.addColorStop(0,color(accent,.36));halo.addColorStop(1,color(accent,0));rect(0,0,600,H,halo);
    }else{
      for(let i=0;i<142;i++)rect(rnd(i*3)*600,rnd(i*3+1)*H,rnd(i*3+2)*2+1,.75,color(accent,.21));
    }

    if(index===0 || index===final){
      const cx=300, cy=y(index===0?.32:.43);
      if(theme.pattern==="foil"&&artwork.naturalWidth){
        const size=H*.77;
        ctx.globalAlpha=strong?.82:.56;ctx.globalCompositeOperation="screen";
        ctx.drawImage(artwork,cx-size*.74,cy-size*.5,size*1.48,size);
        ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
      }
      if(theme.pattern==="foil"){
        const shade=ctx.createLinearGradient(0,0,0,y(.16));
        shade.addColorStop(0,color(base,.85));shade.addColorStop(1,color(base,0));rect(0,0,600,y(.16),shade);
      }
      const scale=index===final?.84:1;
      const tracks={common:3,rare:6,epic:9,legendary:12};
      for(let i=0;i<(tracks[rarity] || 5);i++)ring(cx,cy,(67+i*12)*scale,(57+i*11)*scale,delta/18+i*.19,color(accent,.23+i*.025));
      ctx.shadowColor=accent;ctx.shadowBlur=strong?28:5;avatar(cx,cy,(index===final?57:69)*Math.min(1,H/800));ctx.shadowBlur=0;
      if(index===0){
        label(String(item.rarity).toUpperCase()+"  /  XORA REAL",300,y(.56),17,accent,"center");
        text(item.title,300,y(.68),H>800?69:57,508,ink,900,"center");
        paragraph(item.lines[0],300,y(.74),470,22,H>800?2:1,ink,"center");
        scores(item.scores.slice(0,6),46,y(.87),516);
      }else{
        label(String(item.rarity).toUpperCase(),300,y(.22),20,accent,"center");
        text(item.title,300,y(.70),H>800?73:64,515,ink,900,"center");
        paragraph(item.lines[0],300,y(.76),495,24,H>800?2:1,accent,"center");
        if(H>800) paragraph(item.lines[1],300,y(.831),490,18,1,ink,"center");
        scores(item.scores,65,y(.89),480);
      }
    }else if(index===1){
      for(let i=0;i<18;i++)ring(531,y(.30),38+i*13,17+i*7,.76,color(accent,.33-i*.011));
      text(item.title,42,y(.24),63,510);
      item.bars.forEach((bar,i)=>{
        const yy=y(.36+i*.093);
        text(bar.label,46,yy,26,390);label(bar.value,550,yy,19,accent,"right");
        rect(46,yy+10,504,5,color(accent,.18));rect(46,yy+10,504*bar.ratio,5,accent);
      });
      paragraph(item.lines[0],46,y(.87),510,18,1,accent);
    }else if(index===8){
      const cy=y(.36);
      for(let i=0;i<12;i++){
        ctx.strokeStyle=color(accent,.12+i*.045);ctx.lineWidth=2;
        ctx.strokeRect(300-150+i*7,cy-105+i*5,300-i*14,210-i*10);
      }
      ctx.globalAlpha=.64;arcShape(300,cy,59);ctx.globalAlpha=1;
      label("XORA  /  CASTING",42,y(.59));
      text(item.title,42,y(.69),76,516);
      label(item.lines[0],46,y(.745),20);
      paragraph(item.lines[1],46,y(.816),508,23,3);
    }else if(index===9){
      const cy=y(.37), unit=Math.min(1,H/850);
      ctx.save();ctx.translate(300,cy);ctx.scale(unit,unit);ctx.rotate(-.16);
      function polygon(points,fill,stroke) {
        ctx.beginPath();
        points.forEach(([x,yy],i)=>i?ctx.lineTo(x,yy):ctx.moveTo(x,yy));
        ctx.closePath();ctx.fillStyle=fill;ctx.fill();
        if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=5;ctx.stroke();}
      }
      for(let i=-7;i<=7;i++){
        for(let j=-5;j<=5;j++){
          const x=i*31, yy=j*31;
          if(Math.hypot(x,yy)<250){
            ctx.beginPath();ctx.arc(x,yy,2+Math.abs(i)*.53,0,Math.PI*2);
            ctx.fillStyle=color(accent,.25);ctx.fill();
          }
        }
      }
      polygon([[-226,38],[-128,-74],[-104,-151],[-34,-99],[61,-128],[119,-66],[206,-78],[170,65],[66,122],[-96,103]],color(accent,.42));
      polygon([[-177,28],[-103,-80],[-89,-131],[-21,-91],[62,-120],[114,-58],[171,-54],[132,50],[50,100],[-67,77]],ink,accent);
      polygon([[-52,84],[132,50],[51,102],[-30,96]],"#ed8b4d");
      polygon([[-145,-5],[-115,-48],[-29,-56],[-11,-30],[20,-28],[42,-56],[124,-51],[142,-17],[102,34],[50,39],[17,13],[-15,9],[-47,30],[-96,35]],accent);
      polygon([[-116,-5],[-96,-30],[-42,-34],[-31,-20],[-58,10],[-90,14]],"#eaa2e0");
      polygon([[42,-21],[60,-35],[114,-31],[120,-13],[97,12],[64,17]],"#f3b474");
      rect(-89,-24,25,4,"#fff6db");rect(76,-25,22,4,"#fff6db");
      ctx.restore();
      ctx.beginPath();ctx.moveTo(0,y(.66));ctx.lineTo(600,y(.55));ctx.lineTo(600,y(.925));ctx.lineTo(0,y(.925));ctx.closePath();ctx.fillStyle=accent;ctx.fill();
      text(item.title,52,y(.736),78,488,ink,900);
      paragraph(item.lines[0],56,y(.811),482,22,2,ink);
    }else if(index>=3&&index<=6){
      const roman=["I","II","III","IV"][item.period];
      text(roman,550,y(.31),H>800?188:120,245,color(accent,.24),900,"right");
      for(let i=0;i<=item.period;i++)rect(42+i*25,y(.158),19,4,accent);
      label(item.label.toUpperCase(),44,y(.204),19);
      paragraph(item.title,44,y(.30),512,H>800?51:38,2,ink);
      const topics=item.topics.map(t=>t.label).join("  /  ");
      paragraph(topics,45,y(.45),510,19,1,accent);
      paragraph(item.lines[0],45,y(.505),510,17,1,ink);
      paragraph(item.lines[1],45,y(.565),510,20,2,ink);
      paragraph(item.lines[2],45,y(.68),510,H>800?21:15,3,ink);
      if(item.quote){
        const yy=y(.78);
        rect(44,yy-15,3,y(.13),accent);
        exactParagraph(item.quote.text,55,yy,490,H>800?20:15,y(.91)-yy);
        label(item.sourceNote,55,y(.919),11,accent);
      }
    }else if(index===7){
      text(item.title,44,y(.21),H>800?67:48,515);
      paragraph(item.lines[0],46,y(.27),511,18,1,accent);
      const row=y(.119);
      item.picks.forEach((post,i)=>{
        const yy=y(.332)+i*row;
        rect(46,yy-17,504,1,color(accent,.55));
        label(post.label,46,yy,13);
        exactParagraph(post.text,46,yy+(H>800?28:18),504,H>800?20:13,row-(H>800?22:17));
      });
    }else if(index===10){
      paragraph(item.title,44,y(.21),512,H>800?54:37,2,ink);
      const max=Math.max(1,...item.periods.map(p=>p.count));
      item.periods.forEach((p,i)=>{
        const yy=y(.39+i*.103);
        label(p.label.toUpperCase(),45,yy,17);
        text(p.text,551,yy,24,315,ink,800,"right");
        rect(45,yy+12,505,3,color(accent,.2));rect(45,yy+12,505*p.count/max,3,accent);
      });
      paragraph(item.lines[0],45,y(.824),513,H>800?20:15,3,ink);
    }else if(index===2){
      for(let i=0;i<8;i++)rect(42,y(.43+i*.038),516,1,color(accent,.16));
      text(item.title,42,y(.25),66,510,ink,900);
      label(item.time,47,y(.37),30);
      const max=Math.max(1,...item.hours);
      item.hours.forEach((n,i)=>rect(45+i*21.35,y(.69)-Math.max(3,n/max*y(.26)),13,Math.max(3,n/max*y(.26)),i===Math.floor(item.hours.indexOf(max))?"#f0fffa":color(accent,.65)));
      ["00:00","12:00","23:00"].forEach((tick,i)=>label(tick,45+i*228,y(.735),14));
      label(item.formats.map(m=>m.value+" "+m.label).join("  /  "),45,y(.808),17);
      paragraph(item.lines[0],45,y(.86),514,19,2);
    }
    rect(34,y(.078),532,1,color(accent,.43));rect(34,y(.93),532,1,color(accent,.43));
    label("XORA / WRAPPED 2026",36,y(.053),16,accent);
    label(String(index+1).padStart(2,"0")+" / "+count,564,y(.053),16,accent,"right");
    label("@"+data.handle,36,y(.963),16,ink);
    label(data.demo?copy(lang,"ÖRNEK","SAMPLE"):item.label.toUpperCase(),564,y(.963),14,accent,"right");
    ctx.restore();
    return canvas;
  }

  const beats = [0,3300,6300,9300,12200,15100,18000,21000,26100,28700,31300,35400,duration];
  function frame(canvas,frames,elapsed,data,lang) {
    const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
    const current=Math.max(0,Math.min(duration-1,elapsed));
    const index=beats.findIndex(beat=>beat>current)-1;
    const seconds=current-beats[index], phase=seconds/(beats[index+1]-beats[index]);
    const easing=phase*phase*(3-2*phase);
    const zoom=1+.029*easing;
    const accent=accentFor(data,index), style=family(data);
    ctx.fillStyle=style.paper;ctx.fillRect(0,0,w,h);
    ctx.drawImage(frames[index],(1-zoom)*w/2,(1-zoom)*h/2,w*zoom,h*zoom);
    if(index>0&&seconds<460){
      const f=seconds/460;
      ctx.save();ctx.globalAlpha=(1-f)*.92;ctx.drawImage(frames[index-1],-f*w*.13,0,w,h);ctx.restore();
      ctx.fillStyle=color(accent,.66*(1-f));ctx.fillRect(0,0,w*(1-f)*.11,h);
    }
    const scene=describe(data,index,lang);
    if(index===7&&scene.picks.length&&seconds>430){
      const slot=Math.min(scene.picks.length-1,Math.floor((seconds-430)/(beats[8]-beats[7]-430)*scene.picks.length));
      const quote=scene.picks[slot];
      const panelTop=h*.25;
      ctx.fillStyle=style.paper;ctx.fillRect(w*.055,panelTop,w*.89,h*.56);
      ctx.fillStyle=accent;ctx.fillRect(w*.08,panelTop+14,w*.84,3);
      ctx.font="700 "+(w*.046)+"px Consolas";ctx.fillText(quote.label,w*.09,panelTop+h*.095,w*.82);
      let fontSize=w*.051;
      let lines=[];
      for(;fontSize>w*.022;fontSize--){
        ctx.font="700 "+fontSize+"px system-ui";
        lines=[];
        for(const line of quote.text.split(/\r?\n/)){
          let row="";
          for(const glyph of line){if(ctx.measureText(row+glyph).width>w*.78&&row){lines.push(row);row="";}row+=glyph;}
          lines.push(row);
        }
        if(lines.length*fontSize*1.22<h*.29)break;
      }
      const fitted=Math.min(fontSize,h*.29/Math.max(1,lines.length)/1.22);
      ctx.font="700 "+fitted+"px system-ui";ctx.fillStyle=style.text;
      lines.forEach((line,i)=>ctx.fillText(line,w*.09,panelTop+h*.17+i*fitted*1.22,w*.79));
      ctx.font="600 "+(w*.028)+"px Consolas";ctx.fillStyle=accent;
      ctx.fillText(scene.sourceNote,w*.09,panelTop+h*.51,w*.81);
    }
    if([1,2,10].includes(index)&&seconds<1100){
      const reveal=Math.max(0,Math.min(1,(seconds-170)/930));
      const chartStart=index===2?.42:.34, chartEnd=index===2?.70:.74;
      const x=w*(.07+.86*reveal);
      ctx.fillStyle=color(style.paper,.94);ctx.fillRect(x,h*chartStart,Math.max(0,w*.93-x),h*(chartEnd-chartStart));
      if(reveal>0&&reveal<1){ctx.fillStyle=color(accent,.80);ctx.fillRect(x,h*chartStart,2,h*(chartEnd-chartStart));}
    }
    if(index===0||index===final){
      const rise=Math.max(0,1-seconds/800)*h*.025;
      ctx.fillStyle=color(style.paper,.9);ctx.fillRect(w*.065,h*.12+rise,w*.87,h*.073);
      ctx.font="900 "+(w*.035)+"px Consolas";ctx.fillStyle=accent;
      ctx.fillText(index===0?"2026  /  @"+data.handle:"XORA  /  "+familyLabel(data,lang).toUpperCase(),w*.09,h*.165+rise,w*.82);
    }
    ctx.fillStyle=color(accent,.38);ctx.fillRect(0,h-4,w,4);
    ctx.fillStyle=accent;ctx.fillRect(0,h-4,w*current/duration,4);
  }
  const ready=artwork.decode().catch(()=>{});
  function sample(lang,key="lumen") {
    const l=(a,b)=>copy(lang,a,b);
    const profiles={
      lumen:{
        handle:"lumen_atolye",name:l("Devre Mimarı","Circuit Architect"),family:"holo",tone:l("Teknik, düzenli ve açıklayıcı","Technical, structured and explanatory"),
        line:l("Fikirlerini küçük deneylerle test ediyor.","Tests ideas through small experiments."),
        topics:[l("Yapay zekâ","AI"),l("Tasarım sistemleri","Design systems"),l("Açık kaynak","Open source"),l("Prototipler","Prototypes")],
        period:[l("Sistem Çizgileri","System lines"),l("Açık Atölye","Open workshop"),l("Devreyi Kur","Build the circuit"),l("Son Derleme","Final build")],
        posts:["Bir tasarım sistemi, herkes aynı düğmeyi çizdiğinde değil; kimse düğmeyi düşünmek zorunda kalmadığında çalışır.","İlk prototipin amacı doğru cevabı vermek değil, yanlış soruyu ucuza bulmaktır.","Bugünün açık kaynak kuralı: Yorum yazmak için önce sorunu yeniden üretebilmelisin.","Bir üründe otomatik olan her şeyi listeledim. En zor satır hâlâ ‘insana ne zaman soracağız’.","Klavye kısayolları, ürünün hafızasında açılmış küçük ev kapıları."],
        review:l("İlk aylardaki teknik notlar yıl sonunda açık deney kayıtlarına dönüştü.","Technical notes in early months evolved into open experiment logs."),
        detail:l("Notlar teknik denemeleri anlatırken kısa örnekler ve somut tasarım kararları etrafında toplandı.","Notes focused on practical examples and concrete design decisions during technical experiments."),
        work:"The Matrix",character:"Neo",cartoon:"Velma",rarity:"Epic",scores:[94,81,91,72],peak:22,original:.66,reply:.21,slogan:l("Her iyi fikir, sınanabilir bir devre.","Every good idea is a testable circuit.")
      },
      mozaik:{
        handle:"mozaik_sokak",name:l("Sokak Komiği","Street Comic"),family:"pop",tone:l("Diyaloglu, hızlı ve gözleme dayalı","Conversational, fast and observant"),
        line:l("Gündelik sahneleri küçük skeçlere dönüştürüyor.","Turns everyday scenes into tiny sketches."),
        topics:[l("Mahalle","Neighborhood"),l("Toplu taşıma","Transit"),l("Yemek","Food"),l("Sokak müziği","Street music")],
        period:[l("Mahalle Açılışı","Neighborhood opening"),l("Aktarma Komedisi","Transfer comedy"),l("Mutfak Kulisi","Kitchen backstage"),l("Gece Korosu","Night chorus")],
        posts:["Vapurda martıya simit atmadım. Şimdi bana bakıyor, kira sözleşmesini okumuş komşu gibi.","Metrobüste kulaklığım bağlanmadı. Üç durak boyunca kabloya kişisel gelişim anlattım.","Komşu keki şekersiz yapmış. Mahalle grubu ilk kez gerçek bir kriz yaşadı.","Sokak müzisyeni şarkıyı unuttu, kaldırım nakaratı hatırladı. Beste bir anda kamulaştı.","Dün kedim toplantıya girdi. Yalnızca o, gerçekten kapanışta aksiyon aldı."],
        review:l("Mahalle gözlemleri ulaşıma, mutfağa ve sokağın ortak sesine yayıldı.","Neighborhood observations branched into transit, food and street music."),
        detail:l("Kısa diyaloglar ve beklenmedik benzetmeler gündelik sahneleri birer skeç gibi kurdu.","Short dialogues and unexpected comparisons made everyday scenes read like sketches."),
        work:"Brooklyn Nine-Nine",character:"Jake Peralta",cartoon:"Daria",rarity:"Rare",scores:[76,95,85,90],peak:19,original:.39,reply:.47,slogan:l("Şehrin esprisi hiçbir zaman tek kişilik değil.","A city joke never belongs to just one person.")
      },
      satir:{
        handle:"satir_defteri",name:l("Sessiz Editör","Quiet Editor"),family:"editorial",tone:l("Sakin, düşünsel ve kısa","Quiet, reflective and concise"),
        line:l("Az kelimeyle ayrıntılara yer açıyor.","Makes room for details with fewer words."),
        topics:[l("Okuma","Reading"),l("Mekân","Place"),l("Hafıza","Memory"),l("Sessizlik","Silence")],
        period:[l("Kenar Notu","Margin note"),l("Boş Sandalye","Empty chair"),l("Hatıra Kâğıdı","Memory paper"),""],
        posts:["Bazı kitapları bitirmiyorsun. Onlar sende bir yerde kaldığı için okumaya devam ediyor.","Bir şehri yürüyerek tanımak, cümlesini noktalamadan önce dinlemek gibi.","Çocukluğumu hatırladığımda önce renkler değil, açık pencerenin sesi geliyor.","Bir masanın boş kalmasıyla beklemesi arasında, sandalyenin baktığı yön kadar fark var.","Bazen en iyi düzenleme, cümleyi olduğu yerde bırakıp geri kalan sayfayı silmek."],
        review:l("Okuma notları önce mekâna, sonra hafızaya dönüştü. Son dönem yorumlamak için yetersiz.","Reading notes turned toward place and memory. The last quarter has too little evidence."),
        detail:l("Az sözcükle kurulan imgeler, okura düşünceyi kendi deneyimiyle tamamlama alanı bıraktı.","Short images leave space for readers to complete the thought with their own experience."),
        work:"Before Sunrise",character:"Céline",cartoon:"Hilda",rarity:"Common",scores:[81,89,77,64],peak:8,original:.75,reply:.10,slogan:l("Kalan iz, bazen boşluğun şeklidir.","What stays is sometimes the shape of the space.")
      }
    };
    const p=profiles[key]||profiles.lumen;
    const dates=["2026-02-18","2026-05-15","2026-08-20","2026-11-12","2026-09-26"];
    const posts=p.posts.map((text,index)=>({id:String(index+1),date:dates[index]+"T12:00:00Z",text}));
    const topics=p.topics.map((label,index)=>({label,count:[44,35,28,21][index]}));
    const quarters=p.period.map((title,index)=>{
      const count=title?[28,30,38,32][index]:2;
      const original=Math.round(count*p.original),reply=Math.round(count*p.reply);
      return {count,avgLength:title?[102,84,96,69][index]:48,formats:{original,reply,quote:count-original-reply}};
    });
    const sampleCount=quarters.reduce((n,q)=>n+q.count,0);
    return {
      demo:true,previewKey:key,handle:p.handle,locale:lang,nickname:{[lang]:p.name},tagline:{[lang]:p.line},comment:{[lang]:p.detail},
      rarity:{name:p.rarity},scores:[l("Merak","Curiosity"),l("Üslup","Voice"),l("Özgünlük","Originality"),l("Ritim","Rhythm")].map((label,i)=>({label:{[lang]:label},value:p.scores[i]})),
      scope:{start:"2026-01-01T00:00:00Z",end:"2026-11-27T14:00:00Z",sample:sampleCount},
      topics,words:p.topics.slice(0,3).map(word=>({word})),
      copy:{character:p.character,work:p.work,character_reason:p.line,cartoon:p.cartoon,cartoon_reason:p.detail,style:p.tone,slogan:p.slogan},
      stats:{hours:Array.from({length:24},(_,i)=>Math.max(0,14-3*Math.abs(i-p.peak))+(i*3+hash(p.handle))%5),
        formats:Object.fromEntries(["original","reply","quote"].map(type=>[type,quarters.reduce((sum,q)=>sum+q.formats[type],0)])),quarters},
      editorial:{family:p.family,change:p.review,periods:p.period.map((title,i)=>title?{
        title,topics:[topics[i],topics[(i+1)%4]],style:p.tone,review:p.detail,post:posts[i]
      }:null),picks:Object.keys(pickLabels).map((category,i)=>({category,...posts[key==="satir"&&i===3?4:i]})).filter((post,i)=>key!=="satir"||i!==4)}
    };
  }
  return {count,final,duration,describe,describeText,draw,frame,ready,sample,familyLabel,accentFor};
})();
