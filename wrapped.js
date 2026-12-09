(() => {
  "use strict";
  const byId = id => document.getElementById("wrapped-" + id);
  const copy = (tr, en) => getLang() === "tr" ? tr : en;
  const art = window.WrappedArt;
  const query = new URLSearchParams(location.search);
  const adminEntry = query.get("admin") === "1";
  const analysisId = query.get("analysis");
  const outputLanguage = data => data.demo ? getLang() : data.locale;
  const purchaseEnabled = window.XORA_CONFIG?.WRAPPED_PURCHASE_ENABLED === true;
  const agencyQuoteEnabled = window.XORA_CONFIG?.WRAPPED_AGENCY_QUOTE_ENABLED === true;
  const get = value => value?.[result.locale] || "";
  let result, position = 0, returnFocus, adminAllowed = false;
  const labels = {
    collection:["Koleksiyon","Collection"],agencies:["Ajanslar","Agencies"],agencyFooter:["Ajanslar için Wrapped","Wrapped for agencies"],
    intro:["X’teki yılını keşfet.","Discover your year on X."],
    buy:["Koleksiyonunu al · $10","Get your collection · $10"],demo:["Örneği izle","Explore the sample"],
    pricing:["Fiyat ve teslimat","Pricing and delivery"],salesPending:["Bireysel satış ve gerçek profil analizi henüz açılmadı.","Individual sales and live profile analysis are not yet open."],
    sample:["Örnek koleksiyon","Sample collection"],storyCards:["HİKÂYE KARTI","STORY CARDS"],personalFilm:["KİŞİSEL FİLM","PERSONAL FILM"],explore:["Koleksiyonu keşfet ↓","Explore the collection ↓"],
    chapters:["On iki kart. Bir yıl.","Twelve cards. One year."],filmTitle:["Yılın kısa filmi.","Your year on film."],filmText:["Koleksiyonunun hareketli özeti. Dikey formatta, paylaşmaya hazır.","An animated edit of your collection. Vertical and ready to share."],
    exports:["Her kartın dikey ve kare sürümü","Every card in portrait and square"],videoExport:["Kişiselleştirilmiş dikey video","Personalized vertical video"],
    report:["Rapor","Report"],reportText:["Ayrıntılı analiz ve örneklem bilgisi","Detailed analysis and sample notes"],
    purchaseTitle:["Sıra senin yılında.","Now tell your year."],purchaseText:["X kullanıcı adını gir ve koleksiyonunu oluştur.","Enter your X username to create your collection."],
    handle:["X kullanıcı adı","X username"],language:["Analiz dili","Analysis language"],submit:["Wrapped oluştur · 30 kredi","Generate Wrapped · 30 credits"],topup:["30 kredi al · 10 USD","Get 30 credits · $10 USD"],included:["12 aşama · 24 kart · Kişisel film","12 stories · 24 cards · Personal film"],working:["Wrapped hazırlanıyor…","Preparing your Wrapped…"],
    orderConsent:["Bu profilin herkese açık 2026 gönderilerini analiz ettirmek için gerekli izne sahibim.","I have permission to analyze this profile’s public 2026 posts."],
    adminLogin:["Yönetici olarak giriş yap","Sign in as administrator"],adminSubmit:["Kredisiz Wrapped oluştur","Generate Wrapped without credits"],
    adminConsent:["Herkese açık 2026 gönderilerinin Wrapped için OpenAI ile işlenmesine hesap sahibinin izni var.","The account owner has authorized OpenAI to process their public 2026 posts for Wrapped."],
    price:["30 kredi · 10 USD","30 credits · $10 USD"],
    openX:["X’te aç","Open on X"],png:["Kartı indir","Download card"],square:["Kare PNG","Square PNG"],share:["Paylaş","Share"],
    downloadAll:["Koleksiyonu indir","Download collection"],shareNote:["Bu kartı ve X kullanıcı adımı bağlantıya sahip herkes görebilir.","Anyone with the link can view this card and my X username."],
    shareLink:["Paylaşım bağlantısı oluştur","Create a share link"],privacy:["Gizlilik","Privacy"],
    compare:["Karşılaştır","Compare"],compareVersion:["12 AŞAMA / TASARIM ÖNİZLEMESİ","12 CHAPTERS / DESIGN PREVIEW"],
    compareTitle:["Üç profil, üç görsel kimlik.","Three profiles. Three visual identities."],
    compareNote:["Sentetik örnekler. Aynı aşamayı üç profilde yan yana incele.","Synthetic samples. Compare the same chapter across three profiles."],
    chapter:["Aşama","Chapter"],silent:["Sessiz MP4","Silent MP4"],
    quote:["Teklif al","Get a quote"],agencyHeadline:["Her hesabın kendi yıl sonu hikâyesi.","A year-end story for every account."],
    agencyIntro:["İçerik üreticileri ve markalar için yüzlerce kişiselleştirilmiş Wrapped koleksiyonunu tek siparişte planlayın.","Plan hundreds of personalized Wrapped collections for creators and brands in one order."],
    agencyFormat:["Paylaşmaya hazır teslimat","Ready-to-share delivery"],agencyFormatText:["Her uygun hesap için 24 PNG, dikey MP4, banner ve ayrıntılı rapor. Toplu teslimatın biçimi, kapsamı ve takvimi teklifte belirtilir.","24 PNGs, a vertical MP4, a banner and a detailed report for each eligible account. The quote specifies delivery format, scope and timeline."],
    agencyBrand:["Marka renkleri ve dil","Brand colors and language"],agencyBrandText:["Teklifte renk paletini ve hedef dilleri belirtin. Marka uyarlaması ve white-label kapsamı gerekli onaylara bağlıdır.","Specify your palette and target languages in the brief. Brand customization and white-label delivery are subject to the required approvals."],
    agencyVolume:["Adet üzerinden teklif","Volume-based quotes"],agencyVolumeText:["50–1.000 hesap için planlama. Ön fiyat profil başına ortalama 8 USD.","Planning for 50–1,000 accounts. Indicative pricing averages USD 8 per profile."],
    agencyContactText:["Tahmini profil adedini, dilleri ve hedef teslim tarihini e-postayla iletin.","Email your estimated account count, languages, and target delivery date."],agencyContact:["E-postayla teklif iste","Request a quote by email"],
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
      if (result.demo) result = art.sample(getLang(),result.previewKey);
      render();
    }
    renderSamples();
  }

  function scopeLabel(data=result) {
    const {scope} = data;
    const fmt = new Intl.DateTimeFormat(outputLanguage(data), {dateStyle:"medium",timeZone:"UTC"});
    return (outputLanguage(data) === "tr" ? "İncelenen gönderiler: " : "Posts analyzed: ") + fmt.format(new Date(scope.start)) + " – " +
      fmt.format(new Date(Date.parse(scope.end) - 1)) + " · UTC · " + scope.sample;
  }

  function renderCanvas(index,width,height,data=result) {
    return art.draw(document.createElement("canvas"),data,index,width,height,outputLanguage(data));
  }

  function render(direction=1) {
    const item = art.describe(result,position,outputLanguage(result));
    const canvas = byId("card");
    art.draw(canvas,result,position,540,960,outputLanguage(result));
    canvas.style.setProperty("--slide", direction < 0 ? "-24px" : "24px");
    canvas.classList.remove("wr-enter");
    void canvas.offsetWidth;
    canvas.classList.add("wr-enter");
    canvas.setAttribute("aria-label",item.label);
    byId("card-description").textContent = art.describeText(item);
    byId("position").textContent = (position+1)+" / "+art.count+" · "+item.label;
    byId("scope").textContent = (result.demo ? copy("Örnek veri · ","Sample data · ") : "") + scopeLabel();
    byId("result").style.setProperty("--chapter-glow",art.accentFor(result,position));
    byId("final").hidden = position !== art.final;
    byId("prev").disabled = position === 0;
    byId("next").disabled = position === art.final;
    byId("post-link").hidden = !item.quote?.link;
    if (item.quote?.link) byId("post-link").href = item.quote.link;
    const links=byId("source-links");
    const posts=item.picks?.filter(post=>post.link)||[];
    links.replaceChildren(...posts.map(post=>Object.assign(document.createElement("a"),{textContent:post.label,href:post.link,target:"_blank",rel:"noopener noreferrer"})));
    links.hidden=!posts.length;
    [...byId("progress").children].forEach((button,index) => {
      button.setAttribute("aria-label",art.describe(result,index,outputLanguage(result)).label);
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
      if (byId("result").open) art.draw(byId("card"),result,position,540,960,outputLanguage(result));
    });
  }

  function selectChapter(index) {
    if(index===position || index<0 || index>art.final) return;
    const direction=index-position;
    position=index; render(direction);
  }

  function renderSamples() {
    document.querySelectorAll("canvas[data-sample]").forEach(canvas=>{
      art.draw(canvas,art.sample(getLang(),canvas.dataset.profile),Number(canvas.dataset.sample),270,480,getLang());
    });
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
  function reportText(data=result) {
    const chapters=Array.from({length:art.count},(_,index)=>art.describeText(art.describe(data,index,outputLanguage(data))));
    return [scopeLabel(data),art.familyLabel(data,outputLanguage(data)),data.comment?.[data.locale],...chapters].filter(Boolean).join("\n\n");
  }
  async function exportFile(button,task,status=byId("export-status")) {
    button.disabled = true;
    status.textContent = copy("Dosya hazırlanıyor…","Preparing the download…");
    try { await task(); status.textContent = copy("İndirme hazır.","Download ready."); }
    catch { status.textContent = copy("Dosya oluşturulamadı.","The file could not be created."); }
    finally { button.disabled = false; }
  }

  async function exportCollection(data) {
    const files=[];
    const lang=outputLanguage(data);
    for(let i=0;i<art.count;i++){
      for(const [name,height] of [["portrait",1920],["square",1080]]){
        const canvas=art.draw(document.createElement("canvas"),data,i,1080,height,lang);
        const blob=await png(canvas);
        files.push([String(i+1).padStart(2,"0")+"-"+name+".png",new Uint8Array(await blob.arrayBuffer())]);
      }
    }
    const banner=await png(art.draw(document.createElement("canvas"),data,art.final,1500,500,lang));
    files.push(["banner.png",new Uint8Array(await banner.arrayBuffer())],["report.txt",new TextEncoder().encode(reportText(data))]);
    textDownload(zipFiles(files),"xora-wrapped-"+data.handle+"-2026.zip");
  }

  const videoMime=HTMLCanvasElement.prototype.captureStream &&
    ["video/mp4;codecs=avc1.42001f","video/mp4"].find(type=>window.MediaRecorder?.isTypeSupported(type));
  let deterministicVideo=false;
  async function exportFilm(data) {
    if(!videoMime&&!deterministicVideo)throw new Error("mp4_unavailable");
    const lang=outputLanguage(data);
    const canvas=Object.assign(document.createElement("canvas"),{width:540,height:960});
    const frames=Array.from({length:art.count},(_,index)=>art.draw(document.createElement("canvas"),data,index,540,960,lang));
    const filename="xora-wrapped-"+data.handle+"-2026-silent.mp4";
    if(deterministicVideo){
      const blob=await window.WrappedMP4.encode(canvas,art.duration,elapsed=>art.frame(canvas,frames,elapsed,data,lang));
      textDownload(blob,filename);
      return;
    }
    art.frame(canvas,frames,0,data,lang);
    const stream=canvas.captureStream(20);
    try {
      const recorder=new MediaRecorder(stream,{mimeType:videoMime,videoBitsPerSecond:2400000});
      const chunks=[];
      const done=new Promise((resolve,reject)=>{
        recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
        recorder.onstop=()=>resolve(new Blob(chunks,{type:"video/mp4"}));
        recorder.onerror=reject;
      });
      recorder.start(1000);
      const start=performance.now();
      const interval=setInterval(()=>art.frame(canvas,frames,performance.now()-start,data,lang),50);
      const deadline=setTimeout(()=>{if(recorder.state==="recording")recorder.stop();},art.duration);
      try {
        const blob=await done;
        if(!blob.size)throw new Error("mp4_empty");
        textDownload(blob,filename);
      }finally{clearInterval(interval);clearTimeout(deadline);}
    }finally{stream.getTracks().forEach(track=>track.stop());}
  }

  async function sessionClient(backToWrapped = false) {
    await initSession();
    if (!isLoggedIn()) {
      const next = new URLSearchParams();
      if (backToWrapped) {
        next.set("next","wrapped");
        if (adminEntry || adminAllowed) next.set("admin","1");
        const purchase = new URLSearchParams(location.search).get("purchase");
        if (purchase) next.set("purchase",purchase);
      }
      if (byId("agency")) next.set("next","wrapped-agency");
      location.href = "auth.html" + (next.size ? "?" + next : "");
      return null;
    }
    return getSupabaseClient();
  }

  if (byId("agency")) {
    byId("agency").hidden = !agencyQuoteEnabled;
    byId("agency").addEventListener("submit",async event => {
      event.preventDefault();
      if (!agencyQuoteEnabled) return;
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
    art.ready.then(()=>{renderSamples();});
    return;
  }

  const form=byId("form"), status=byId("status"), submit=byId("submit"), pay=byId("pay");
  const publicForm = !adminEntry && purchaseEnabled;
  submit.disabled = true;
  if (adminEntry) {
    form.hidden = true;
    byId("price").hidden = true;
  } else if (!publicForm) {
    status.dataset.wr = "salesPending";
  }

  async function enableGeneration() {
    try {
      const client = getSupabaseClient();
      if (!client) throw new Error("supabase_unavailable");
      const {data,error} = await client.auth.getSession();
      if (error) throw error;
      if (!data.session) {
        if (adminEntry) {
          const login = byId("admin-login");
          if (/^\d+$/.test(analysisId || "")) login.href += "&analysis=" + analysisId;
          login.hidden = false;
        }
        return;
      }
      const access = await client.rpc("xora_is_admin");
      if (access.error) throw access.error;
      if (access.data !== true) {
        if (adminEntry) status.textContent = copy("Bu işlem yönetici erişimi gerektirir.","This action requires administrator access.");
        return;
      }
      adminAllowed = true;
      form.hidden = false;
      byId("price").hidden = true;
      submit.dataset.wr = "adminSubmit";
      form.querySelector('[data-wr="orderConsent"]').dataset.wr = "adminConsent";
      delete status.dataset.wr;
      status.textContent = "";
      const languages = byId("analysis-lang");
      for (const option of [...languages.options]) {
        if (option.value !== "tr" && option.value !== "en") option.remove();
      }
      if (!languages.value) languages.value = "en";
      localize();
    } catch {
      if (adminEntry) status.textContent = copy("Yönetici erişimi doğrulanamadı.","Could not verify administrator access.");
    } finally {
      submit.disabled = !(adminAllowed || publicForm);
    }
  }
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    if (!(adminAllowed || publicForm) || !form.reportValidity()) return;
    submit.disabled=true;
    pay.hidden=true;
    status.textContent="";
    try {
      if (!await sessionClient(true)) return;
      byId("thinking").hidden=false;
      const data=await requestRealAnalysis("wrapped",{
        handle:byId("handle").value.trim().replace(/^@/,"").toLowerCase(),
        locale:byId("analysis-lang").value,consent:byId("order-consent").checked,
        ...(adminAllowed ? {admin:true} : {})
      });
      openStory(data,0);
    } catch(error) {
      if (!adminAllowed && error.message==="insufficient_credits") pay.hidden=false;
      const wrappedErrors = {
        wrapped_unavailable: labels.salesPending,
        wrapped_license_pending: ["X veri işleme izni henüz etkin değil.","Permission to process X data is pending."],
        wrapped_config_pending: ["Wrapped maliyet ayarları eksik.","Wrapped cost settings are incomplete."],
        x_api_not_configured: ["X API bağlantısı yapılandırılmamış.","The X API connection is not configured."],
        wrapped_x_credits: ["X API bakiyesi bu isteği karşılamıyor.","The X API balance could not cover this request."],
        wrapped_budget_exceeded: ["Analiz maliyet sınırına ulaştı.","The analysis reached its cost limit."],
        not_admin: ["Bu işlem yönetici erişimi gerektirir.","This action requires administrator access."]
      };
      const message = wrappedErrors[error.message];
      status.textContent = message ? copy(...message) : realErrorMessage(error);
    } finally {
      byId("thinking").hidden=true;
      submit.disabled=false;
    }
  });
  pay.onclick=async()=>{
    pay.disabled=true;
    try {
      sessionStorage.setItem("xora_wrapped_checkout_form",JSON.stringify({
        handle:byId("handle").value,locale:byId("analysis-lang").value
      }));
      await startCreditPurchase("wrapped_credit_usd");
    }
    finally { pay.disabled=false; }
  };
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
      const preview = renderSharePreview(renderCanvas(chapter,1080,1080,sharedResult),art.describe(sharedResult,chapter,outputLanguage(sharedResult)).label,"XORA Wrapped 2026");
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
  for(let i=0;i<art.count;i++){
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
  for (const [id,w,h] of [["portrait",1080,1920],["square",1080,1080],["banner",1500,500]]) {
    byId(id).onclick = () => downloadCanvas(renderCanvas(id === "banner" ? art.final : position,w,h),"xora-wrapped-" + id + ".png");
  }
  byId("report").onclick = () => textDownload(new Blob([reportText()],{type:"text/plain;charset=utf-8"}),"xora-wrapped-report.txt");
  byId("zip").onclick=event=>exportFile(event.currentTarget,()=>exportCollection(result));
  const video=byId("video");
  video.hidden=!videoMime;
  video.onclick=()=>exportFile(video,()=>exportFilm(result));
  window.WrappedMP4?.isSupported().then(supported=>{
    deterministicVideo=supported;
    video.hidden=!supported&&!videoMime;
  });
  const languages = adminEntry ? ["tr","en"] : ["tr","en","es","pt","ar","fr","de","it","ja","ko","zh","ru","id","th"];
  for (const code of languages) {
    const label = new Intl.DisplayNames([code],{type:"language"}).of(code);
    byId("analysis-lang").add(new Option(label,code));
  }
  byId("analysis-lang").value = languages.includes(getLang()) ? getLang() : "en";
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  localize();
  art.ready.then(()=>{renderSamples();});
  enableGeneration().then(() => {
    if (adminAllowed || !publicForm) return null;
    return handlePaymentReturn();
  }).then(payment=>{
    if (!payment) return;
    const draft=JSON.parse(sessionStorage.getItem("xora_wrapped_checkout_form") || "null");
    if (!draft) return;
    byId("handle").value=draft.handle || "";
    if (languages.includes(draft.locale)) byId("analysis-lang").value=draft.locale;
    if (payment.status !== "pending") sessionStorage.removeItem("xora_wrapped_checkout_form");
  }).catch(()=>{});
  if (/^\d+$/.test(analysisId || "")) {
    initSession().then(async()=>{
      const client=getSupabaseClient();
      if (!client || !isLoggedIn()) return;
      const {data}=await client.from("analyses").select("result").eq("id",analysisId)
        .eq("analysis_type","wrapped").maybeSingle();
      if (data?.result?.meta?.tier==="real") openStory(data.result,0);
    }).catch(()=>{});
  }
})();
