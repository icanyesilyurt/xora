(() => {
  "use strict";
  const byId = id => document.getElementById("wrapped-" + id);
  const copy = (tr, en) => getLang() === "tr" ? tr : en;
  const art = window.WrappedArt;
  const get = value => value?.[result.locale] || "";
  let result, position = 0, offer = null, returnFocus;
  const labels = {
    collection:["Koleksiyon","Collection"],agencies:["Ajanslar","Agencies"],agencyFooter:["Ajanslar için Wrapped","Wrapped for agencies"],
    intro:["X’teki yılın. Sekiz özgün kart, bir film ve sana özel bir koleksiyon.","Your year on X. Eight original cards, a film and a collection of your own."],
    buy:["Koleksiyonunu al · $10","Get your collection · $10"],demo:["Örneği izle","Explore the sample"],
    sample:["Örnek koleksiyon","Sample collection"],storyCards:["HİKÂYE KARTI","STORY CARDS"],personalFilm:["KİŞİSEL FİLM","PERSONAL FILM"],explore:["Koleksiyonu keşfet ↓","Explore the collection ↓"],
    chapters:["Sekiz kart. Bir yıl.","Eight cards. One year."],filmTitle:["Yılın kısa filmi.","Your year on film."],filmText:["Koleksiyonunun hareketli özeti. Dikey formatta, paylaşmaya hazır.","An animated edit of your collection. Vertical and ready to share."],
    exports:["Her kartın dikey ve kare sürümü","Every card in portrait and square"],videoExport:["Kişiselleştirilmiş dikey video","Personalized vertical video"],
    report:["Rapor","Report"],reportText:["Ayrıntılı analiz ve örneklem bilgisi","Detailed analysis and sample notes"],
    purchaseTitle:["Sıra senin yılında.","Now tell your year."],purchaseText:["X kullanıcı adını gir ve koleksiyonunu oluştur.","Enter your X username to create your collection."],
    handle:["X kullanıcı adı","X username"],language:["Analiz dili","Analysis language"],submit:["Satın almaya devam et","Continue to purchase"],
    openX:["X’te aç","Open on X"],png:["Kartı indir","Download card"],square:["Kare PNG","Square PNG"],share:["Paylaş","Share"],
    downloadAll:["Koleksiyonu indir","Download collection"],shareNote:["Bu kartı ve X kullanıcı adımı bağlantıya sahip herkes görebilir.","Anyone with the link can view this card and my X username."],
    shareLink:["Paylaşım bağlantısı oluştur","Create a share link"],privacy:["Gizlilik","Privacy"],
    quote:["Teklif al","Get a quote"],agencyHeadline:["Her hesabın kendi yıl sonu hikâyesi.","A year-end story for every account."],
    agencyIntro:["İçerik üreticileri ve markalar için yüzlerce kişiselleştirilmiş Wrapped koleksiyonunu tek siparişte planlayın.","Plan hundreds of personalized Wrapped collections for creators and brands in one order."],
    agencyFormat:["Paylaşmaya hazır teslimat","Ready-to-share delivery"],agencyFormatText:["Her uygun hesap için 16 PNG, dikey MP4, banner ve ayrıntılı rapor. Toplu teslimatın biçimi, kapsamı ve takvimi teklifte belirtilir.","16 PNGs, a vertical MP4, a banner and a detailed report for each eligible account. The quote specifies delivery format, scope and timeline."],
    agencyBrand:["Marka renkleri ve dil","Brand colors and language"],agencyBrandText:["Teklifte renk paletini ve hedef dilleri belirtin. Marka uyarlaması ve white-label kapsamı gerekli onaylara bağlıdır.","Specify your palette and target languages in the brief. Brand customization and white-label delivery are subject to the required approvals."],
    agencyVolume:["Adet üzerinden teklif","Volume-based quotes"],agencyVolumeText:["50–1.000 benzersiz hesap için CSV yükleyin. Ön tahmin profil adedi ve güncel birim ücret üzerinden hesaplanır.","Upload a CSV for 50–1,000 unique accounts. The initial estimate uses your profile count and the current unit price."],
    agencyConsent:["İzinle başlayan üretim","Production starts with consent"],agencyConsentText:["Önce hesapları ve izinleri doğrularız. Ardından üretim kapsamı, tahmini teslim süresi ve teslim biçimi belirlenir.","We verify accounts and consent first, then confirm production scope, estimated lead time and delivery format."],
    proposal:["Koleksiyonunuz için teklif alın.","Get a quote for your collection."],csv:["CSV · handle sütunu · 50–1.000 hesap","CSV · handle column · 50–1,000 accounts"],requestQuote:["Teklif talep et","Request a quote"]
  };
  function localize() {
    document.querySelectorAll("[data-wr]").forEach(el => {
      const entry = labels[el.dataset.wr];
      if (entry) el.textContent = copy(...entry);
    });
    for (const [id,tr,en] of [["prev","Önceki kart","Previous card"],["next","Sonraki kart","Next card"],["close","Hikâyeyi kapat","Close story"]]) {
      byId(id)?.setAttribute("aria-label",copy(tr,en));
    }
    if (result) {
      if (result.demo) result = art.sample(getLang());
      render();
    }
    renderSamples();
  }

  function scopeLabel() {
    const {scope} = result;
    const fmt = new Intl.DateTimeFormat(getLang(), {dateStyle:"medium",timeZone:"UTC"});
    return fmt.format(new Date(scope.start)) + " – " + fmt.format(new Date(Date.parse(scope.end) - 1)) +
      " · UTC · " + scope.sample + " " + copy("örneklenen gönderi","sampled posts");
  }

  function renderCanvas(index,width,height,data=result) {
    return art.draw(document.createElement("canvas"),data,index,width,height,getLang());
  }

  function render(direction=1) {
    const item = art.describe(result,position,getLang());
    const canvas = byId("card");
    art.draw(canvas,result,position,540,960,getLang());
    canvas.style.setProperty("--slide", direction < 0 ? "-24px" : "24px");
    canvas.classList.remove("wr-enter");
    void canvas.offsetWidth;
    canvas.classList.add("wr-enter");
    canvas.setAttribute("aria-label",item.label);
    byId("card-description").textContent = art.describeText(item);
    byId("position").textContent = (position+1)+" / 8 · "+item.label;
    byId("scope").textContent = (result.demo ? copy("Örnek veri · ","Sample data · ") : "") + scopeLabel();
    byId("result").style.setProperty("--chapter-glow",art.themes[position][1]);
    byId("final").hidden = position !== 7;
    byId("prev").disabled = position === 0;
    byId("next").disabled = position === 7;
    byId("post-link").hidden = !item.link;
    if (item.link) byId("post-link").href = item.link;
    [...byId("progress").children].forEach((button,index) => {
      button.setAttribute("aria-label",art.describe(result,index,getLang()).label);
      if(index===position) button.setAttribute("aria-current","step");
      else button.removeAttribute("aria-current");
    });
    byId("share-panel").hidden = true;
    byId("share-consent").checked = false;
    byId("share-status").replaceChildren();
  }

  function openStory(data,index) {
    returnFocus = document.activeElement;
    result = data; position = index;
    if(!byId("result").open) byId("result").showModal();
    render();
    byId("close").focus();
    art.ready.then(() => {
      if (byId("result").open) art.draw(byId("card"),result,position,540,960,getLang());
    });
  }

  function selectChapter(index) {
    if(index===position || index<0 || index>7) return;
    const direction=index-position;
    position=index; render(direction);
  }

  function renderSamples() {
    const data=art.sample(getLang());
    const gallery=byId("gallery");
    if(gallery && !gallery.children.length){
      for(let i=0;i<8;i++){
        const button=document.createElement("button");
        const canvas=document.createElement("canvas");
        canvas.dataset.sample=i;
        button.append(canvas,document.createElement("span"));
        button.onclick=()=>openStory(art.sample(getLang()),i);
        gallery.append(button);
      }
    }
    document.querySelectorAll("canvas[data-sample]").forEach(canvas=>{
      const index=Number(canvas.dataset.sample);
      art.draw(canvas,data,index,270,480,getLang());
      const caption=canvas.nextElementSibling;
      if(caption?.tagName==="SPAN" && canvas.parentNode.tagName==="BUTTON"){
        caption.textContent=art.describe(data,index,getLang()).label;
      }
    });
    const preview=byId("film-canvas");
    if(preview && filmRequest===null) art.draw(preview,data,7,270,480,getLang());
  }

  let filmRequest=null;
  function toggleFilm() {
    const button=byId("film-play");
    const preview=byId("film-canvas");
    if(filmRequest!==null){
      cancelAnimationFrame(filmRequest);
      filmRequest=null;
      button.textContent="▶";
      button.setAttribute("aria-label",copy("Örnek filmi oynat","Play sample film"));
      return;
    }
    const data=art.sample(getLang());
    const frames=Array.from({length:8},(_,i)=>renderCanvas(i,270,480,data));
    const start=performance.now();
    button.textContent="Ⅱ";
    button.setAttribute("aria-label",copy("Örnek filmi durdur","Stop sample film"));
    function paint(now){
      if(now-start>=20000){toggleFilm();return;}
      art.frame(preview,frames,Math.max(0,now-start));
      filmRequest=requestAnimationFrame(paint);
    }
    filmRequest=requestAnimationFrame(paint);
  }

  function textDownload(data,filename) {
    const url = URL.createObjectURL(data);
    const anchor = Object.assign(document.createElement("a"),{href:url,download:filename});
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  function zipFiles(files) {
    // ZIP storage mode. PNG is already compressed.
    const encoder = new TextEncoder();
    const local = [], directory = [];
    let offset = 0, directorySize = 0;
    for (const [name,bytes] of files) {
      const filename = encoder.encode(name);
      let crc = 0xffffffff;
      for (const byte of bytes) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
      }
      crc = (crc ^ 0xffffffff) >>> 0;
      const entry = new Uint8Array(30 + filename.length);
      const header = new DataView(entry.buffer);
      header.setUint32(0,0x04034b50,true);
      header.setUint16(4,20,true);
      header.setUint16(12,0x5c21,true);
      header.setUint32(14,crc,true);
      header.setUint32(18,bytes.length,true);
      header.setUint32(22,bytes.length,true);
      header.setUint16(26,filename.length,true);
      entry.set(filename,30);
      const record = new Uint8Array(46 + filename.length);
      const index = new DataView(record.buffer);
      index.setUint32(0,0x02014b50,true);
      index.setUint16(4,20,true);
      record.set(entry.subarray(4,30),6);
      index.setUint32(42,offset,true);
      record.set(filename,46);
      local.push(entry,bytes);
      directory.push(record);
      offset += entry.length + bytes.length;
      directorySize += record.length;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);
    end.setUint16(8,files.length,true); end.setUint16(10,files.length,true);
    end.setUint32(12,directorySize,true); end.setUint32(16,offset,true);
    return new Blob([...local,...directory,end.buffer],{type:"application/zip"});
  }

  const png = canvas => new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("png")),"image/png"));
  function reportText() {
    const chapters=Array.from({length:8},(_,index)=>{
      const item=art.describe(result,index,getLang());
      return [art.describeText(item),item.link].filter(Boolean).join("\n");
    });
    return [scopeLabel(),get(result.comment),...chapters].filter(Boolean).join("\n\n");
  }
  async function exportFile(button,task) {
    const status = byId("export-status");
    button.disabled = true;
    status.textContent = copy("Dosya hazırlanıyor…","Preparing the download…");
    try { await task(); status.textContent = ""; }
    catch { status.textContent = copy("Dosya oluşturulamadı.","The file could not be created."); }
    finally { button.disabled = false; }
  }

  async function sessionClient() {
    await initSession();
    if (!isLoggedIn()) { location.href = "auth.html"; return null; }
    return getSupabaseClient();
  }

  if (byId("agency")) {
    byId("agency").addEventListener("submit",async event => {
      event.preventDefault();
      const file = byId("csv").files[0];
      const status = byId("agency-status");
      const button = byId("quote");
      button.disabled = true;
      try {
        if (!file || file.size > 65536) throw new Error("csv");
        const [header,...rows] = (await file.text()).trim().split(/\r?\n/);
        const handles = [...new Set(rows.map(row => row.trim().replace(/^"|"$/g,"").replace(/^@/,"").toLowerCase()))];
        if (header.replace(/^\uFEFF/,"").trim().toLowerCase() !== "handle" ||
            handles.length < 50 || handles.length > 1000 || handles.some(h => !/^[a-z0-9_]{1,15}$/.test(h))) throw new Error("csv");
        const client = await sessionClient();
        if (!client) return;
        const {data,error} = await client.rpc("xora_wrapped_request_quote",{p_handles:handles}).single();
        if (error) throw error;
        const estimate = new Intl.NumberFormat(getLang(),{style:"currency",currency:"USD"}).format(data.estimate_cents/100);
        status.textContent = copy("İzin doğrulaması bekleniyor. Tahmini teklif ", "Awaiting consent verification. Estimated quote ") + estimate;
      } catch(error) {
        status.textContent = error.message === "csv" ? copy("CSV’de handle başlığı ve 50–1.000 geçerli, benzersiz hesap olmalı.","Use a handle header and 50–1,000 valid, unique accounts.")
          : copy("Teklif talebi kaydedilemedi.","Could not save the quote request.");
      } finally { button.disabled = false; }
    });
    new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
    localize();
    art.ready.then(renderSamples);
    return;
  }

  byId("form").addEventListener("submit",async event => {
    event.preventDefault();
    const button = byId("submit");
    button.disabled = true;
    byId("pay").hidden = true;
    offer = null;
    byId("share-consent").checked = false;
    byId("share-status").replaceChildren();
    byId("status").textContent = copy("Wrapped işleniyor…","Preparing your Wrapped…");
    try {
      const client = await sessionClient();
      if (!client) return;
      const handle = byId("handle").value;
      const response = await client.functions.invoke("analyze-real",{
        body:{mode:"wrapped",handle,locale:byId("analysis-lang").value}
      });
      if (!response.error && response.data?.status === "payment_required" && Number.isSafeInteger(response.data.price_cents)) {
        offer = {handle,amount:response.data.price_cents};
        const price = new Intl.NumberFormat(getLang(),{style:"currency",currency:"USD"}).format(offer.amount/100);
        byId("pay").textContent = copy("iyzico ile öde · ","Pay with iyzico · ") + price + " · @" + handle.replace(/^@/,"");
        byId("pay").hidden = false;
        byId("status").textContent = "";
        return;
      }
      if (response.error || response.data?.status !== "ok") {
        const body = await response.error?.context?.json?.().catch(() => null);
        const messages = {
          wrapped_invitation_required:["Bu hesap için Wrapped erişimi henüz açılmadı.","Wrapped access is pending for this account."],
          wrapped_insufficient_posts:["Analiz için yeterli gönderi yok.","There are too few posts to produce an analysis."],
          wrapped_budget_exceeded:["Profilin üretim bütçesi doldu.","This profile has reached its production budget."]
        };
        byId("status").textContent = copy(...(messages[body?.code] || ["Wrapped şu anda kullanılamıyor.","Wrapped is currently unavailable."]));
        return;
      }
      openStory(response.data.result,0);
      byId("status").textContent = "";
    } catch {
      byId("status").textContent = copy("Wrapped açılamadı.","Wrapped could not be opened.");
    } finally { button.disabled = false; }
  });
  byId("pay").onclick = async event => {
    if (!offer) return;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const client = await sessionClient();
      if (!client) return;
      const {data,error} = await client.functions.invoke(PAYMENT_FUNCTION,{body:{
        action:"create",package_id:"wrapped_2026",handle:offer.handle,locale:getLang(),expected_price_cents:offer.amount
      }});
      if (error || data?.status !== "ok") throw new Error("checkout");
      sessionStorage.setItem("xora_wrapped_paid_handle",offer.handle);
      if (/^https:\/\/([a-z0-9-]+\.)*iyzipay\.com(?:[/?#]|$)/.test(data.payment_page_url || "")) {
        location.assign(data.payment_page_url);
      } else if (!mountIyzicoCheckout(data.checkout_form_content)) throw new Error("checkout");
    } catch {
      byId("status").textContent = copy("Ödeme açılamadı. Güncel fiyat için tekrar kontrol et.","Could not open checkout. Check again for the current price.");
    } finally { button.disabled = false; }
  };

  async function paymentReturn() {
    const params = new URLSearchParams(location.search);
    if (!params.has("payment")) return;
    const purchase = params.get("purchase") || "";
    const status = byId("status");
    if (!/^[0-9a-f-]{36}$/i.test(purchase)) {
      status.textContent = copy("Ödeme doğrulanamadı.","Payment could not be verified.");
      return;
    }
    try {
      const client = await sessionClient();
      if (!client) return;
      const {data,error} = await client.functions.invoke(PAYMENT_FUNCTION,{body:{
        action:"verify",package_id:"wrapped_2026",purchase_id:purchase
      }});
      if (error || data?.status !== "ok") throw new Error("verify");
      if (data.payment_status === "completed") {
        const handle = sessionStorage.getItem("xora_wrapped_paid_handle");
        if (handle) byId("handle").value = handle;
        status.textContent = copy("Ödeme doğrulandı. Wrapped’ı açabilirsin.","Payment verified. You can open your Wrapped.");
        history.replaceState(null,"",location.pathname);
      } else {
        status.textContent = data.payment_status === "pending" ? copy("Ödeme doğrulaması bekleniyor.","Payment verification is pending.")
          : copy("Ödeme tamamlanmadı.","Payment did not complete.");
      }
    } catch { status.textContent = copy("Ödeme doğrulanamadı.","Payment could not be verified."); }
  }
  byId("share-button").onclick = async event => {
    const status = byId("share-status");
    if (!byId("share-consent").checked) {
      status.textContent = copy("Bağlantı için paylaşım onayını işaretle.","Confirm sharing to create a link.");
      return;
    }
    if(result.demo){
      status.textContent = copy("Örnek kartı PNG olarak indirebilirsin.","You can download the sample card as a PNG.");
      return;
    }
    const chapter = position;
    const sharedResult = result;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const client = await sessionClient();
      if (!client) return;
      const preview = renderSharePreview(renderCanvas(chapter,1080,1080,sharedResult),art.describe(sharedResult,chapter,getLang()).label,"XORA Wrapped 2026");
      const response = await client.functions.invoke("share-card",{body:{
        image:preview.toDataURL("image/jpeg",.78),mode:"wrapped",handle:sharedResult.handle,consent:true
      }});
      if (response.error || !/^[A-Za-z0-9]{10}$/.test(response.data?.id ?? "")) throw new Error("share");
      if(position !== chapter || result !== sharedResult) return;
      status.replaceChildren(Object.assign(document.createElement("a"),{
        href:publicSiteOrigin()+"/k/"+response.data.id,textContent:copy("Paylaşım sayfasını aç","Open the share page"),
        target:"_blank",rel:"noopener noreferrer"
      }));
    } catch { status.textContent = copy("Bağlantı oluşturulamadı.","Could not create a share link."); }
    finally { button.disabled = false; }
  };
  for(let i=0;i<8;i++){
    const button=document.createElement("button");
    button.type="button";
    button.onclick=()=>selectChapter(i);
    byId("progress").append(button);
  }
  byId("prev").onclick=()=>selectChapter(position-1);
  byId("next").onclick=()=>selectChapter(position+1);
  byId("close").onclick=()=>byId("result").close();
  byId("result").addEventListener("close",()=>returnFocus?.focus());
  byId("result").addEventListener("keydown",event=>{
    if(event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if(event.target.matches("input")) return;
    event.preventDefault();
    const sign=document.documentElement.dir==="rtl"?-1:1;
    selectChapter(position+(event.key==="ArrowRight"?sign:-sign));
  });
  let swipeStart;
  byId("card").addEventListener("pointerdown",event=>{if(event.pointerType==="touch") swipeStart=event.clientX;});
  byId("card").addEventListener("pointerup",event=>{
    if(swipeStart===undefined)return;
    const delta=event.clientX-swipeStart; swipeStart=undefined;
    if(Math.abs(delta)>55) selectChapter(position+(delta<0?1:-1));
  });
  byId("share-toggle").onclick=async()=>{
    if(result.demo){
      const file=new File([await png(renderCanvas(position,1080,1920))],"xora-wrapped-ornek-kart.png",{type:"image/png"});
      try {
        if(navigator.canShare?.({files:[file]})) return await navigator.share({files:[file]});
      } catch(error) { if(error.name==="AbortError")return; }
      textDownload(file,file.name);
      return;
    }
    byId("share-panel").hidden=!byId("share-panel").hidden;
    if(!byId("share-panel").hidden) byId("share-consent").focus();
  };
  byId("demo").onclick=()=>openStory(art.sample(getLang()),0);
  byId("film-play").onclick=toggleFilm;
  for (const [id,w,h] of [["portrait",1080,1920],["square",1080,1080],["banner",1500,500]]) {
    byId(id).onclick = () => downloadCanvas(renderCanvas(id === "banner" ? 7 : position,w,h),"xora-wrapped-" + id + ".png");
  }
  byId("report").onclick = () => textDownload(new Blob([reportText()],{type:"text/plain;charset=utf-8"}),"xora-wrapped-report.txt");
  byId("zip").onclick = event => exportFile(event.currentTarget,async () => {
    const files = [];
    for (let i = 0; i < 8; i++) {
      for (const [name,height] of [["portrait",1920],["square",1080]]) {
        const blob = await png(renderCanvas(i,1080,height));
        files.push([(i+1)+"-"+name+".png",new Uint8Array(await blob.arrayBuffer())]);
      }
    }
    const banner = await png(renderCanvas(7,1500,500));
    files.push(["banner.png",new Uint8Array(await banner.arrayBuffer())],["report.txt",new TextEncoder().encode(reportText())]);
    textDownload(zipFiles(files),"xora-wrapped-2026.zip");
  });
  const mp4 = ["video/mp4;codecs=avc1.42001f","video/mp4"].find(type => window.MediaRecorder?.isTypeSupported(type));
  if (mp4 && HTMLCanvasElement.prototype.captureStream) {
    const video = byId("video");
    video.hidden = false;
    video.onclick = event => exportFile(event.currentTarget,async () => {
      const canvas = Object.assign(document.createElement("canvas"),{width:540,height:960});
      const frames = Array.from({length:8},(_,i) => renderCanvas(i,1080,1920));
      const stream = canvas.captureStream(20);
      try {
        const recorder = new MediaRecorder(stream,{mimeType:mp4,videoBitsPerSecond:2500000});
        const chunks = [];
        const done = new Promise((resolve,reject) => {
          recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
          recorder.onstop = () => resolve(new Blob(chunks,{type:"video/mp4"}));
          recorder.onerror = reject;
        });
        recorder.start(1000);
        const started = performance.now();
        art.frame(canvas,frames,0);
        const interval = setInterval(() => art.frame(canvas,frames,performance.now()-started),50);
        const end = setTimeout(() => { if (recorder.state === "recording") recorder.stop(); },20000);
        try {
          const blob = await done;
          if (!blob.size) throw new Error("video");
          textDownload(blob,"xora-wrapped-2026.mp4");
        } finally { clearTimeout(end); clearInterval(interval); }
      } finally { stream.getTracks().forEach(track => track.stop()); }
    });
  }
  const languages = ["tr","en","es","pt","ar","fr","de","it","ja","ko","zh","ru","id","th"];
  for (const code of languages) {
    const label = new Intl.DisplayNames([code],{type:"language"}).of(code);
    byId("analysis-lang").add(new Option(label,code));
  }
  byId("analysis-lang").value = getLang();
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  localize();
  art.ready.then(renderSamples);
  paymentReturn();
})();
