(() => {
  "use strict";
  const byId = id => document.getElementById("wrapped-" + id);
  const copy = (tr, en) => getLang() === "tr" ? tr : en;
  const art = window.WrappedArt;
  const purchaseEnabled = window.XORA_CONFIG?.WRAPPED_PURCHASE_ENABLED === true;
  const agencyQuoteEnabled = window.XORA_CONFIG?.WRAPPED_AGENCY_QUOTE_ENABLED === true;
  const profileKeys=["lumen","mozaik","satir"];
  const get = value => value?.[result.locale] || "";
  let result, position = 0, offer = null, returnFocus, filmProfile="lumen";
  const labels = {
    collection:["Koleksiyon","Collection"],agencies:["Ajanslar","Agencies"],agencyFooter:["Ajanslar için Wrapped","Wrapped for agencies"],
    intro:["X’teki yılın. On iki özgün kart, bir film ve sana özel bir koleksiyon.","Your year on X. Twelve original cards, a film and a collection of your own."],
    buy:["Koleksiyonunu al · $10","Get your collection · $10"],demo:["Örneği izle","Explore the sample"],
    pricing:["Fiyat ve teslimat","Pricing and delivery"],salesPending:["Bireysel satış ve gerçek profil analizi henüz açılmadı.","Individual sales and live profile analysis are not yet open."],
    sample:["Örnek koleksiyon","Sample collection"],storyCards:["HİKÂYE KARTI","STORY CARDS"],personalFilm:["KİŞİSEL FİLM","PERSONAL FILM"],explore:["Koleksiyonu keşfet ↓","Explore the collection ↓"],
    chapters:["On iki kart. Bir yıl.","Twelve cards. One year."],filmTitle:["Yılın kısa filmi.","Your year on film."],filmText:["Koleksiyonunun hareketli özeti. Dikey formatta, paylaşmaya hazır.","An animated edit of your collection. Vertical and ready to share."],
    exports:["Her kartın dikey ve kare sürümü","Every card in portrait and square"],videoExport:["Kişiselleştirilmiş dikey video","Personalized vertical video"],
    report:["Rapor","Report"],reportText:["Ayrıntılı analiz ve örneklem bilgisi","Detailed analysis and sample notes"],
    purchaseTitle:["Sıra senin yılında.","Now tell your year."],purchaseText:["X kullanıcı adını gir ve koleksiyonunu oluştur.","Enter your X username to create your collection."],
    handle:["X kullanıcı adı","X username"],language:["Analiz dili","Analysis language"],submit:["Satın almaya devam et","Continue to purchase"],
    orderConsent:["X hesabımın herkese açık 2026 gönderilerinin kişisel Wrapped koleksiyonum için işlenmesine izin veriyorum.","I agree to the use of my public 2026 posts to produce my personal Wrapped collection."],
    linkX:["X hesabımı doğrula","Verify my X account"],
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
    renderComparison();
  }

  function scopeLabel(data=result) {
    const {scope} = data;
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
    if(index===position || index<0 || index>art.final) return;
    const direction=index-position;
    position=index; render(direction);
  }

  function renderSamples() {
    const data=art.sample(getLang());
    const gallery=byId("gallery");
    if(gallery && !gallery.children.length){
      for(let i=0;i<art.count;i++){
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
      art.draw(canvas,canvas.dataset.profile ? art.sample(getLang(),canvas.dataset.profile) : data,index,270,480,getLang());
      const caption=canvas.nextElementSibling;
      if(caption?.tagName==="SPAN" && canvas.parentNode.tagName==="BUTTON"){
        caption.textContent=art.describe(data,index,getLang()).label;
      }
    });
    const preview=byId("film-canvas");
    if(preview && filmRequest===null) art.draw(preview,art.sample(getLang(),filmProfile),art.final,270,480,getLang());
  }

  function renderComparison() {
    const grid=byId("compare-grid");
    if(!grid) return;
    const picker=byId("compare-chapter");
    const current=Number(picker.value)||0;
    const language=getLang();
    const profiles=profileKeys.map(key=>art.sample(language,key));
    picker.replaceChildren(...Array.from({length:art.count},(_,index)=>new Option(
      String(index+1).padStart(2,"0")+" / "+art.describe(profiles[0],index,language).label,index
    )));
    picker.value=String(current);
    picker.onchange=renderComparison;
    if(!grid.children.length){
      for(const key of profileKeys){
        const article=document.createElement("article");
        article.className="wr-compare-profile";
        const canvas=document.createElement("canvas");
        const info=document.createElement("div");
        info.className="wr-compare-meta";
        const actions=document.createElement("div");
        actions.className="wr-actions";
        for(const action of ["story","play","zip","mp4"]){
          const button=document.createElement("button");
          button.type="button";button.className="wr-quiet";
          button.dataset.export=action;button.dataset.profile=key;
          actions.append(button);
        }
        info.append(document.createElement("h3"),document.createElement("p"),actions);
        article.append(canvas,info);grid.append(article);
      }
    }
    profiles.forEach((profile,i)=>{
      const [canvas,info]=grid.children[i].children;
      const [heading,detail,actions]=info.children;
      art.draw(canvas,profile,current,360,640,language);
      canvas.setAttribute("role","img");
      canvas.setAttribute("aria-label",art.describe(profile,current,language).label+" / "+profile.handle);
      heading.textContent=profile.nickname[language];
      detail.textContent=art.familyLabel(profile,language)+" · @"+profile.handle;
      const [story,play,zip,mp4]=actions.children;
      story.textContent=copy("12 kart","12 cards");
      play.textContent=copy("Filmi izle","Watch film");
      zip.textContent="ZIP";
      mp4.textContent=copy("Sessiz MP4","Silent MP4");
      story.onclick=()=>openStory(profile,current);
      play.onclick=()=>{
        if(filmRequest!==null)toggleFilm();
        filmProfile=profile.previewKey;
        byId("film-canvas").closest("section").scrollIntoView({block:"start"});
        toggleFilm();
      };
      zip.onclick=()=>exportFile(zip,()=>exportCollection(profile),byId("compare-status"));
      mp4.hidden=!videoMime&&!deterministicVideo;
      mp4.onclick=()=>exportFile(mp4,()=>exportFilm(profile),byId("compare-status"));
    });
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
    const lang=getLang(),data=art.sample(lang,filmProfile);
    const frames=Array.from({length:art.count},(_,i)=>renderCanvas(i,270,480,data));
    const start=performance.now();
    button.textContent="Ⅱ";
    button.setAttribute("aria-label",copy("Örnek filmi durdur","Stop sample film"));
    function paint(now){
      if(now-start>=art.duration){toggleFilm();return;}
      art.frame(preview,frames,Math.max(0,now-start),data,lang);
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
  function reportText(data=result) {
    const chapters=Array.from({length:art.count},(_,index)=>art.describeText(art.describe(data,index,getLang())));
    return [scopeLabel(data),art.familyLabel(data,getLang()),data.comment?.[data.locale],...chapters].filter(Boolean).join("\n\n");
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
    const lang=getLang();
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
    const lang=getLang();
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
    art.ready.then(()=>{renderSamples();renderComparison();});
    return;
  }

  if (purchaseEnabled) {
    byId("form").hidden = false;
    byId("purchase-intro").dataset.wr = "purchaseText";
    document.querySelector('[data-wr="pricing"]').dataset.wr = "buy";
  }
  byId("form").addEventListener("submit",async event => {
    event.preventDefault();
    if (!purchaseEnabled) return;
    const button = byId("submit");
    button.disabled = true;
    byId("pay").hidden = true;
    byId("link-x").hidden = true;
    offer = null;
    byId("share-consent").checked = false;
    byId("share-status").replaceChildren();
    byId("status").textContent = copy("Wrapped işleniyor…","Preparing your Wrapped…");
    try {
      const client = await sessionClient(true);
      if (!client) return;
      const handle = byId("handle").value;
      const response = await client.functions.invoke("analyze-real",{
        body:{mode:"wrapped",handle,locale:byId("analysis-lang").value,consent:byId("order-consent").checked}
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
          wrapped_x_identity_required:["Devam etmek için yazdığın X hesabını doğrula.","Verify the X account you entered to continue."],
          wrapped_order_conflict:["Bu X profili için zaten bir sipariş bulunuyor.","An order already exists for this X profile."],
          wrapped_insufficient_posts:["Analiz için yeterli gönderi yok.","There are too few posts to produce an analysis."],
          wrapped_budget_exceeded:["Profilin üretim bütçesi doldu.","This profile has reached its production budget."]
        };
        byId("status").textContent = copy(...(messages[body?.code] || ["Wrapped şu anda kullanılamıyor.","Wrapped is currently unavailable."]));
        if (body?.code === "wrapped_x_identity_required") byId("link-x").hidden = false;
        if (["wrapped_failed","wrapped_insufficient_posts","wrapped_budget_exceeded","wrapped_rate_limited","wrapped_profile_unavailable","wrapped_analysis_failed"].includes(body?.code)) {
          const refund = await client.functions.invoke(PAYMENT_FUNCTION,{body:{action:"refund_wrapped",handle,locale:getLang()}});
          if (refund.data?.refund_state === "refunded") {
            byId("status").textContent += " " + copy("Ücret iade edildi.","The payment was refunded.");
          } else if (refund.error || refund.data?.refund_state) {
            byId("status").textContent += " " + copy("İade durumu inceleniyor.","The refund status is being reviewed.");
          }
        }
        return;
      }
      openStory(response.data.result,0);
      byId("status").textContent = "";
    } catch {
      byId("status").textContent = copy("Wrapped açılamadı.","Wrapped could not be opened.");
    } finally { button.disabled = false; }
  });
  byId("link-x").onclick = async event => {
    if (!purchaseEnabled) return;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const client = await sessionClient(true);
      if (!client) return;
      const {data:{user}} = await client.auth.getUser();
      if (!user) throw new Error("auth");
      sessionStorage.setItem("xora_wrapped_link",JSON.stringify({
        owner:user.id,handle:byId("handle").value,locale:byId("analysis-lang").value
      }));
      const returnUrl = new URL("/wrapped?link=x",location.origin).href;
      const {error} = await client.auth.linkIdentity({provider:"x",options:{redirectTo:returnUrl}});
      if (error) throw error;
    } catch {
      sessionStorage.removeItem("xora_wrapped_link");
      byId("status").textContent = copy("X hesabı doğrulaması başlatılamadı.","Could not start X account verification.");
    } finally { button.disabled = false; }
  };

  async function identityReturn() {
    const params = new URLSearchParams(location.search);
    if (params.get("link") !== "x") return;
    history.replaceState(null,"",location.pathname+"#purchase");
    const pending = sessionStorage.getItem("xora_wrapped_link");
    sessionStorage.removeItem("xora_wrapped_link");
    try {
      const saved = pending && JSON.parse(pending);
      const code = params.get("code");
      if (!saved || !code) throw new Error("oauth");
      const client = await sessionClient(true);
      if (!client) return;
      const before = await client.auth.getUser();
      if (before.data.user?.id !== saved.owner) throw new Error("oauth");
      const after = await client.auth.exchangeCodeForSession(code);
      if (after.error || after.data.user?.id !== saved.owner) throw new Error("oauth");
      byId("handle").value = saved.handle;
      byId("analysis-lang").value = saved.locale;
      byId("status").textContent = copy("X hesabı bağlandı. İznini onaylayıp devam et.","X account linked. Confirm consent to continue.");
    } catch {
      byId("status").textContent = copy("X hesabı doğrulanamadı.","Could not verify your X account.");
    }
  }
  byId("pay").onclick = async event => {
    if (!purchaseEnabled || !offer) return;
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const client = await sessionClient(true);
      if (!client) return;
      const {data,error} = await client.functions.invoke(PAYMENT_FUNCTION,{body:{
        action:"create",package_id:"wrapped_2026",handle:offer.handle,locale:getLang(),expected_price_cents:offer.amount
      }});
      if (error || data?.status !== "ok") throw new Error("checkout");
      if (data.payment_status === "completed" && /^[0-9a-f-]{36}$/i.test(data.purchase_id || "")) {
        location.assign("wrapped.html?payment=completed&purchase="+data.purchase_id);
      } else if (/^https:\/\/([a-z0-9-]+\.)*iyzipay\.com(?:[/?#]|$)/.test(data.payment_page_url || "")) {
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
      const client = await sessionClient(true);
      if (!client) return;
      const {data,error} = await client.functions.invoke(PAYMENT_FUNCTION,{body:{
        action:"verify",package_id:"wrapped_2026",purchase_id:purchase
      }});
      if (error || data?.status !== "ok") throw new Error("verify");
      if (data.payment_status === "completed") {
        if (!/^[a-z0-9_]{1,15}$/.test(data.handle || "")) throw new Error("verify");
        byId("handle").value = data.handle;
        if (languages.includes(data.analysis_locale)) {
          byId("analysis-lang").value = data.analysis_locale;
        }
        status.textContent = copy("Ödeme doğrulandı. Wrapped’ı açabilirsin.","Payment verified. You can open your Wrapped.");
        const form = byId("form");
        if (data.refund_state) {
          status.textContent = data.refund_state === "refunded" ? copy("Ücret iade edildi.","The payment was refunded.")
            : copy("İade durumu inceleniyor.","The refund status is being reviewed.");
        } else {
          form.dispatchEvent(new Event("submit",{cancelable:true}));
        }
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
  byId("film-play").onclick=toggleFilm;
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
    renderComparison();
  });
  const languages = ["tr","en","es","pt","ar","fr","de","it","ja","ko","zh","ru","id","th"];
  for (const code of languages) {
    const label = new Intl.DisplayNames([code],{type:"language"}).of(code);
    byId("analysis-lang").add(new Option(label,code));
  }
  byId("analysis-lang").value = getLang();
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  localize();
  art.ready.then(()=>{renderSamples();renderComparison();});
  if (purchaseEnabled) {
    identityReturn();
    paymentReturn();
  }
})();
