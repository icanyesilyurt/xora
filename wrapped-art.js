/* The story, landing previews and downloadable assets share this renderer. */
window.WrappedArt = (() => {
  "use strict";
  const titles = [
    ["Yılın XORA Kimliği","Your XORA Identity"],["Yılın Konuları","Topics of the Year"],
    ["Kurgu Karakterin","Your Fictional Match"],["Çizgi Film Karakterin","Your Cartoon Match"],
    ["2026’daki Dört Dönemin","Your Four Eras of 2026"],["Yılın Gönderisi","Post of the Year"],
    ["X Kullanım Alışkanlıkların","Your X Habits"],["Büyük Final","The Finale"]
  ];
  const themes = [
    ["#16100c","#ffdb8d","#fff1ce"],["#16102b","#c6abff","#f6eaff"],
    ["#06191e","#79f3db","#d7fff7"],["#fc643f","#241027","#fff4d3"],
    ["#12151c","#edc77d","#f7eee0"],["#efe5ce","#a33426","#251d19"],
    ["#050d21","#8df4fe","#e2faff"],["#15100d","#ffcc6f","#fff0cc"]
  ];
  const font = '"Segoe UI",system-ui,sans-serif';
  const mono = 'Consolas,monospace';
  const artwork = new Image();
  artwork.src = "wrapped-eclipse.png";
  const copy = (lang,tr,en) => lang === "tr" ? tr : en;
  const num = (lang,n) => new Intl.NumberFormat(lang,{notation:"compact",maximumFractionDigits:1}).format(n || 0);
  const local = (obj,lang) => obj?.[lang] || "";
  const color = (hex,alpha) => hex + Math.round(alpha*255).toString(16).padStart(2,"0");
  function hash(s) { return Array.from(s).reduce((n,c) => (Math.imul(n,31)+c.codePointAt(0))>>>0,5381); }
  const filled = (...lines) => lines.filter(Boolean);

  function describe(data, index, lang) {
    const label = titles[index][lang === "tr" ? 0 : 1];
    const c = data.copy;
    const name = local(data.nickname,data.locale);
    const scores = data.scores.map(s => ({key:local(s.label,data.locale),value:s.value}));
    const best = data.stats.bestPost;
    const pct = n => new Intl.NumberFormat(lang,{style:"percent",maximumFractionDigits:0}).format(n/Math.max(1,data.scope.sample));
    const peak = data.stats.hours.indexOf(Math.max(...data.stats.hours));
    const time = String(peak).padStart(2,"0")+":00";
    const quarters = (data.stats.quarters || []).concat(Array.from({length:4},()=>null)).slice(0,4);
    const quarterStart = data.stats.months || [];
    const periods = quarters.map((quarter,i) => {
      const total = quarter?.count ?? quarterStart.slice(i*3,i*3+3).reduce((a,b)=>a+b,0);
      const formats = quarter?.formats;
      const dominant = formats && Object.entries(formats).sort((a,b)=>b[1]-a[1])[0];
      const forms = {original:copy(lang,"özgün","original"),reply:copy(lang,"yanıt","replies"),quote:copy(lang,"alıntı","quotes")};
      const covered = Date.parse(data.scope.end) > Date.UTC(2026,i*3,1);
      const concise = quarter?.avgLength > 0 ? copy(lang,`Ort. ${quarter.avgLength} karakter`,`Avg. ${quarter.avgLength} characters`) : "";
      return {
        label:copy(lang,["OCA–MAR","NİS–HAZ","TEM–EYL","EKİ–ARA"][i],["JAN–MAR","APR–JUN","JUL–SEP","OCT–DEC"][i]),
        text:total ? quarter?.topic || copy(lang,"Konu verisi yok","No topic data") : (covered ? copy(lang,"Örnek yok","No sample") : copy(lang,"Dönem başlamadı","Period not started")),
        meta:filled(total > 0 && copy(lang,`${total} örnek`,`${total} sampled`),dominant?.[1] > 0 && forms[dominant[0]],concise).join(" · ")
      };
    });
    switch(index) {
      case 0: return {label,title:name,lines:filled(local(data.tagline,data.locale)),scores,rarity:data.rarity.name};
      case 1: return {label,title:copy(lang,"Yılın frekansları","Your top frequencies"),bars:data.topics.slice(0,5).map(t => ({label:t.label,value:pct(t.count),ratio:t.count/data.scope.sample})),lines:[data.words.slice(0,6).map(w=>w.word).join("  /  ")]};
      case 2: return {label,title:c.character,lines:filled(c.work,c.character_reason)};
      case 3: return {label,title:c.cartoon,lines:filled(c.cartoon_reason)};
      case 4: return {label,title:copy(lang,"Dört dönem","Four eras"),periods,lines:filled(c.period_notes)};
      case 5: return {
        label,title:best ? num(lang,Object.values(best.metrics).reduce((a,b)=>a+b,0)) : "—",lines:best ? [
          copy(lang,"Örneklemdeki toplam etkileşim","Total interactions on this sampled post"),
          new Intl.DateTimeFormat(lang,{timeZone:"UTC",dateStyle:"long"}).format(new Date(best.date))
        ] : [],
        metrics:best ? Object.entries(best.metrics).map(([key,value])=>({
          label:{likes:copy(lang,"Beğeni","Likes"),reposts:"Repost",replies:copy(lang,"Yanıt","Replies"),quotes:copy(lang,"Alıntı","Quotes")}[key],value:num(lang,value)
        })) : [],
        link:best && !data.demo && /^\d+$/.test(best.id) ? "https://x.com/"+encodeURIComponent(data.handle)+"/status/"+best.id : ""
      };
      case 6: return {label,title:time,lines:filled(c.style),hours:data.stats.hours,formats:Object.entries(data.stats.formats).map(([key,value])=>({
        label:{original:copy(lang,"Özgün","Original"),reply:copy(lang,"Yanıt","Replies"),quote:copy(lang,"Alıntı","Quotes")}[key],value:pct(value)
      }))};
      default: return {label,title:name,lines:filled(c.slogan,data.topics[0]?.label && c.character ? data.topics[0].label+" / "+c.character : c.character),rarity:data.rarity.name,scores:[...scores].sort((a,b)=>b.value-a.value).slice(0,3)};
    }
  }

  function describeText(item) {
    return filled(item.label,item.title,...item.lines,item.rarity,...(item.scores || []).map(s=>s.key+" "+s.value),
      ...(item.bars || []).map(t=>t.label+" "+t.value),...(item.periods || []).map(p=>filled(p.label,p.text,p.meta).join(" · ")),
      ...(item.metrics || []).map(m=>m.label+" "+m.value),...(item.formats || []).map(m=>m.label+" "+m.value)).join("\n");
  }

  function draw(canvas,data,index,width,height,lang) {
    if (canvas.width !== width) canvas.width=width;
    if (canvas.height !== height) canvas.height=height;
    const ctx=canvas.getContext("2d");
    const [base,defaultAccent,ink]=themes[index];
    const item=describe(data,index,lang);
    const seed=hash(data.handle+local(data.nickname,data.locale));
    const delta=data.demo ? 0 : seed%24-12;
    const rarity=data.rarity.name.toLowerCase();
    const rarityTone={common:"#dad1c2",rare:"#9de4f7",epic:defaultAccent,legendary:"#ffe49b"};
    const accent=[0,7].includes(index)?rarityTone[rarity] || defaultAccent:defaultAccent;
    const strong=rarity === "legendary" || rarity === "epic";
    ctx.save();
    if (width>height) {
      ctx.scale(width/900,height/300);
      ctx.fillStyle=base;ctx.fillRect(0,0,900,300);
      if(artwork.naturalWidth){ctx.globalAlpha=.78;ctx.drawImage(artwork,410,-61,500,405);ctx.globalAlpha=1;}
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
    function ring(cx,cy,rx,ry,rotation,fill,line=1) {
      ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,rotation,0,Math.PI*2);ctx.lineWidth=line;ctx.strokeStyle=fill;ctx.stroke();
    }
    function arcShape(cx,cy,r) {
      const sides=7+seed%5;
      ctx.beginPath();
      for(let i=0;i<=sides*2;i++){
        const angle=i*Math.PI/sides-Math.PI/2;
        const rr=i%2 ? r*.37 : r*(.86+rnd(i)*.14);
        ctx.lineTo(cx+Math.cos(angle)*rr,cy+Math.sin(angle)*rr);
      }
      ctx.closePath();const gradient=ctx.createLinearGradient(cx-r,cy+r,cx+r,cy-r);
      gradient.addColorStop(0,"#a75d24");gradient.addColorStop(.5,accent);gradient.addColorStop(1,"#fff7d4");
      ctx.fillStyle=gradient;ctx.fill();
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
    bg.addColorStop(0,base);
    bg.addColorStop(1,index===3?"#ffb55a":index===5?"#fff3d6":base);
    ctx.fillStyle=bg;ctx.fillRect(0,0,600,H);
    if(delta&&![3,5].includes(index)){ctx.globalCompositeOperation="screen";rect(0,0,600,H,`hsla(${seed%360},55%,38%,.14)`);ctx.globalCompositeOperation="source-over";}
    for(let i=0;i<142;i++)rect(rnd(i*3)*600,rnd(i*3+1)*H,rnd(i*3+2)*2+1,.75,color(accent,.21));

    if(index===0 || index===7){
      const cx=300, cy=y(index===0?.32:.43);
      if(artwork.naturalWidth){
        const size=H*.77;
        ctx.globalAlpha=strong?.82:.56;ctx.globalCompositeOperation="screen";
        ctx.drawImage(artwork,cx-size*.74,cy-size*.5,size*1.48,size);
        ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
      }
      const shade=ctx.createLinearGradient(0,0,0,y(.16));
      shade.addColorStop(0,"#100b08cf");shade.addColorStop(1,"#100b0800");
      rect(0,0,600,y(.16),shade);
      const scale=index===7?.84:1;
      const tracks={common:3,rare:6,epic:9,legendary:12};
      for(let i=0;i<(tracks[rarity] || 5);i++)ring(cx,cy,(67+i*12)*scale,(57+i*11)*scale,delta/18+i*.19,color(accent,.23+i*.025));
      ctx.shadowColor=accent;ctx.shadowBlur=strong?33:12;arcShape(cx,cy,(index===7?57:69)*Math.min(1,H/800));ctx.shadowBlur=0;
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
    }else if(index===2){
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
    }else if(index===3){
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
    }else if(index===4){
      text(item.title,42,y(.21),63,515);
      const periodColors=["#f3cf7d","#9be2cd","#c5abea","#f3a88d"];
      item.periods.forEach((p,i)=>{
        const yy=y(.285+i*.139), mark=periodColors[i];
        rect(44,yy,3,y(.103),mark);
        label(p.label,63,yy+18,17,mark);
        text(p.text,63,yy+49,26,488);
        paragraph(p.meta,63,yy+73,480,16,1,ink);
      });
      if(H>800)paragraph(item.lines[0],44,y(.875),510,17,2);
    }else if(index===5){
      ctx.strokeStyle=color(accent,.48);ctx.lineWidth=2;
      ctx.strokeRect(24,y(.10),552,y(.8));
      for(let i=0;i<12;i++){ctx.beginPath();ctx.arc(24,y(.13)+i*y(.066),7,0,Math.PI*2);ctx.fillStyle=accent;ctx.fill();}
      label(item.lines[1],300,y(.23),20,accent,"center");
      text(item.title,300,y(.48),145,490,accent,950,"center");
      paragraph(item.lines[0],300,y(.56),487,20,2,ink,"center");
      const metrics=item.metrics || [];
      metrics.forEach((m,i)=>{
        const x=67+(i%2)*247, yy=y(.66+Math.floor(i/2)*.103);
        rect(x,yy-22,211,1,color(accent,.39));text(m.value,x,yy+1,28,92);
        label(m.label,x+100,yy,15,accent);
      });
    }else if(index===6){
      for(let i=0;i<8;i++)rect(42,y(.43+i*.038),516,1,color(accent,.16));
      text(item.title,40,y(.33),122,510,ink,900);
      label("UTC",47,y(.395),21);
      const max=Math.max(1,...item.hours);
      item.hours.forEach((n,i)=>rect(45+i*21.35,y(.69)-Math.max(3,n/max*y(.26)),13,Math.max(3,n/max*y(.26)),i===Math.floor(item.hours.indexOf(max))?"#f0fffa":color(accent,.65)));
      ["00:00","12:00","23:00"].forEach((tick,i)=>label(tick,45+i*228,y(.735),14));
      label(item.formats.map(m=>m.value+" "+m.label).join("  /  "),45,y(.808),17);
      paragraph(item.lines[0],45,y(.86),514,19,2);
    }
    rect(34,y(.078),532,1,color(accent,.43));rect(34,y(.93),532,1,color(accent,.43));
    label("XORA / WRAPPED 2026",36,y(.053),16,accent);
    label(String(index+1).padStart(2,"0")+" / 08",564,y(.053),16,accent,"right");
    label("@"+data.handle,36,y(.963),16,ink);
    label(data.demo?copy(lang,"ÖRNEK","SAMPLE"):item.label.toUpperCase(),564,y(.963),14,accent,"right");
    ctx.restore();
    return canvas;
  }

  function frame(canvas,frames,elapsed) {
    const ctx=canvas.getContext("2d"), w=canvas.width,h=canvas.height;
    const index=Math.min(7,Math.floor(elapsed/2500));
    const time=(elapsed-index*2500)/2500;
    const scale=1+.028*Math.max(0,time);
    ctx.fillStyle="#0b0a09";ctx.fillRect(0,0,w,h);
    ctx.drawImage(frames[index],(1-scale)*w/2,(1-scale)*h/2,w*scale,h*scale);
    if(index>0&&time<.16){
      ctx.globalAlpha=1-time/.16;
      ctx.drawImage(frames[index-1],0,0,w,h);ctx.globalAlpha=1;
    }
  }
  const ready=artwork.decode().catch(()=>{});
  function sample(lang) {
    const l=(a,b)=>copy(lang,a,b);
    return {
      demo:true,handle:"gecefrekansi",locale:lang,nickname:{[lang]:l("Gece Frekansı","Night Frequency")},
      tagline:{[lang]:l("Şehir uyurken yeni fikirlerin peşinde.","Chasing ideas while the city sleeps.")},
      comment:{[lang]:l("Teknik konuları gündelik örneklerle anlatıyor. Açık sorularla sohbeti sürdürüyor.","Uses everyday examples to explain technical ideas. Keeps a conversation moving through open questions.")},
      rarity:{name:"Epic"},scores:[["Merak","Curiosity",92],["Mizah","Wit",88],["Özgünlük","Originality",84],["Ritim","Rhythm",79]].map(([a,b,value])=>({label:{[lang]:l(a,b)},value})),
      scope:{start:"2026-01-01T00:00:00Z",end:"2026-11-27T14:00:00Z",sample:128},
      topics:[[l("Teknoloji","Technology"),52],[l("Şehir","The city"),39],[l("Sinema","Cinema"),27]].map(([label,count])=>({label,count})),
      words:[l("tasarım","design"),l("gece","night"),l("ritim","rhythm")].map(word=>({word})),
      copy:{character:"Neo",work:"The Matrix",character_reason:l("Kalıpları sorguluyor ve az sözle güçlü bir ton kuruyor.","Questions familiar patterns and makes a point with few words."),cartoon:"Daria",cartoon_reason:l("Gündelik ayrıntıları kuru mizahla anlatıyor.","Finds dry humor in everyday details."),style:l("Kısa, gözleme dayalı ve geceleri daha aktif.","Observational, concise and more active at night."),period_notes:l("İlkbaharda şehir, yazın teknoloji öne çıktı.","City life led in spring, followed by technology in summer."),slogan:l("Fikirlerin için gece hiç bitmedi.","The night never ended for your ideas.")},
      stats:{
        hours:[7,5,3,0,0,0,1,2,2,3,4,3,5,4,6,7,6,4,7,8,8,9,10,14],
        formats:{original:67,reply:44,quote:17},
        bestPost:{id:"0",date:"2026-09-18T23:00:00Z",metrics:{likes:1242,reposts:106,replies:81,quotes:24}},
        quarters:[[28,l("Sinema","Cinema"),104],[30,l("Şehir","The city"),82],[38,l("Teknoloji","Technology"),95],[32,l("Tasarım","Design"),68]].map(([count,topic,avgLength],i)=>({count,topic,avgLength,formats:i===1?{original:9,reply:16,quote:5}:{original:count-12,reply:9,quote:3}}))
      }
    };
  }
  return {describe,describeText,draw,frame,ready,sample,themes};
})();
