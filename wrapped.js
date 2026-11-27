(() => {
  "use strict";
  const byId = id => document.getElementById("wrapped-" + id);
  const copy = (tr, en) => getLang() === "tr" ? tr : en;
  const palette = ["#7f3975","#9b3e27","#245f78","#553887","#226345","#683960","#394c8b","#983940"];
  const get = value => value?.[result.locale] || "";
  let result, position = 0, offer = null;
  let country = "";
  const countryCodes = ["BR","IS","JP","NZ","PT","TR","AR","KR"];

  function localize() {
    const labels = {
      intro:["X’teki yılın sekiz koleksiyon kartında.","Your year on X in eight collectible cards."],
      "handle-label":["X kullanıcı adı","X username"], "lang-label":["Analiz dili","Analysis language"],
      submit:["Wrapped’ı aç","Open Wrapped"], report:["Rapor","Report"],
      "fun-title":["X Profilin Hangi Ülke?","What Country Is Your X Profile?"],
      "fun-note":["Rastgele seçilir. Milliyet veya kimlik çıkarımı yapılmaz.","Randomly selected for fun. It does not infer nationality or identity."],
      shuffle:["Yeniden karıştır","Shuffle again"], "agency-title":["Ajans teklif talebi","Agency quote request"],
      "csv-label":["CSV · handle sütunu · 50–1.000 benzersiz hesap","CSV · handle column · 50–1,000 unique accounts"],
      quote:["Teklif talep et","Request quote"],
      "share-title":["Final kartını paylaş","Share the finale"],
      "share-note":["Final kartı ve kullanıcı adım bağlantıya sahip herkes tarafından görülebilir.","Anyone with the link can view my finale card and username."],
      "share-button":["Paylaşım bağlantısı oluştur","Create a share link"]
    };
    for (const [id, words] of Object.entries(labels)) byId(id).textContent = copy(...words);
    renderCountry();
    if (result) render();
  }

  function renderCountry() {
    const options = countryCodes.filter(code => code !== country);
    if (!country) country = options[Math.floor(Math.random() * options.length)];
    byId("country").textContent = new Intl.DisplayNames([getLang()],{type:"region"}).of(country);
  }

  function scopeLabel() {
    const {scope} = result;
    const fmt = new Intl.DateTimeFormat(getLang(), {dateStyle:"medium",timeZone:"UTC"});
    return fmt.format(new Date(scope.start)) + " – " + fmt.format(new Date(Date.parse(scope.end) - 1)) +
      " · UTC · " + scope.sample + " " + copy("örneklenen gönderi","sampled posts");
  }

  function cardData() {
    const {stats,scope,rarity,copy:report} = result;
    const score = result.scores.map(s => get(s.label) + " " + s.value);
    const top = stats.bestPost;
    const distribution = stats.formats;
    const pct = n => new Intl.NumberFormat(getLang(),{style:"percent"}).format(n / scope.sample);
    const activeHours = stats.hours.map((count,hour) => ({count,hour})).filter(x => x.count)
      .sort((a,b) => b.count-a.count).slice(0,3).map(x => String(x.hour).padStart(2,"0") + ":00");
    const activeDays = stats.days.map((count,day) => ({count,day})).filter(x => x.count)
      .sort((a,b) => b.count-a.count).slice(0,3).map(x =>
        new Intl.DateTimeFormat(getLang(),{weekday:"long",timeZone:"UTC"}).format(new Date(Date.UTC(2026,0,4+x.day))));
    return [
      {label:copy("2026 XORA Kimliği","2026 XORA Identity"),title:get(result.nickname),lines:[
        get(result.tagline),score.join("  ·  "),get(result.comment),"XORA REAL  ·  " + rarity.name]},
      {label:copy("Yılın Konuları","Topics of the Year"),title:copy("Yılın frekansları","The year’s frequencies"),
        lines:[...result.topics.map(t => t.label + " · " + pct(t.count)),result.words.map(x => x.word).join(" · "),report.period_notes],
        bars:result.topics.map(t => ({label:t.label,ratio:t.count/scope.sample}))},
      {label:copy("Kurgu Karakteri","Fictional Character"),title:report.character,lines:[report.work,report.character_reason,
        copy("Yazım üslubuna dayalı, eğlence amaçlı benzetme.","A playful comparison based on writing style.")]},
      {label:copy("Çizgi Film Karakteri","Cartoon Character"),title:report.cartoon,lines:[report.cartoon_reason,
        copy("Eğlence amaçlı benzetme.","An entertainment-only comparison.")]},
      {label:copy("Ücretsiz FUN","Free FUN"),title:byId("country").textContent,lines:[byId("fun-note").textContent]},
      {label:copy("Yılın Gönderisi","Post of the Year"),title:new Intl.DateTimeFormat(getLang(),{timeZone:"UTC",dateStyle:"long"}).format(new Date(top.date)),
        lines:[copy("İncelenen gönderiler arasında","Among the sampled posts"),"♥ " + top.metrics.likes + "  ↻ " + top.metrics.reposts + "  ◌ " + top.metrics.replies + "  ❞ " + top.metrics.quotes],
        link:"https://x.com/" + result.handle + "/status/" + top.id},
      {label:copy("Kullanım Alışkanlıkları","Posting Habits"),title:activeHours[0] + " UTC",
        lines:[activeHours.join(" · "),activeDays.join(" · "),copy("Özgün","Original") + " " + pct(distribution.original),
          copy("Yanıt","Reply") + " " + pct(distribution.reply),copy("Alıntı","Quote") + " " + pct(distribution.quote),report.style,report.period_notes]},
      {label:copy("Büyük Final","The Finale"),title:get(result.nickname),lines:[result.topics[0]?.label,report.character,
        score.slice(0,3).join("  ·  "),rarity.name,report.slogan]}
    ];
  }

  function render() {
    const card = cardData()[position];
    const panel = byId("card");
    panel.style.setProperty("--wrapped-accent",palette[position]);
    panel.dir = "auto";
    const parts = [["small",card.label + " · @" + result.handle],["h2",card.title],
      ...card.lines.filter(Boolean).map(line => ["p",line])];
    panel.replaceChildren(...parts.map(([tag,text]) => Object.assign(document.createElement(tag),{textContent:text})));
    for (const bar of card.bars || []) {
      const meter = document.createElement("progress");
      meter.max = 1; meter.value = bar.ratio;
      meter.setAttribute("aria-label",bar.label);
      panel.append(meter);
    }
    if (card.link) panel.append(Object.assign(document.createElement("a"),{
      href:card.link,textContent:copy("X’te aç","Open on X"),target:"_blank",rel:"noopener noreferrer"
    }));
    byId("position").textContent = (position + 1) + " / 8";
    byId("scope").textContent = scopeLabel();
  }

  function renderCanvas(index,width,height) {
    const item = cardData()[index];
    const canvas = Object.assign(document.createElement("canvas"),{width,height});
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0,height,width,0);
    gradient.addColorStop(0,"#171224");
    gradient.addColorStop(1,palette[index]);
    ctx.fillStyle = gradient; ctx.fillRect(0,0,width,height);
    const pad = Math.round(Math.min(width,height) * .08);
    ctx.strokeStyle = result.rarity.name.toLowerCase() === "legendary" ? "#ffd17b" : "#ffffff80";
    ctx.lineWidth = 3; ctx.strokeRect(pad/2,pad/2,width-pad,height-pad);
    ctx.fillStyle = "#fff7ee";
    const banner = width > height;
    ctx.font = "700 " + (banner ? 26 : 35) + "px system-ui";
    ctx.fillText("XORA WRAPPED 2026  ·  @" + result.handle,pad,pad+32,width-2*pad);
    ctx.textAlign = "right";
    ctx.font = "700 " + (banner ? 53 : 76) + "px system-ui";
    ctx.fillText(result.icon || "✦",width-pad,pad+95);
    ctx.textAlign = "left";
    ctx.font = "800 " + (banner ? 83 : 102) + "px system-ui";
    ctx.fillText(item.title || item.label,pad,banner ? 200 : 325,width-2*pad);
    ctx.font = "500 " + (banner ? 28 : 36) + "px system-ui";
    const available = banner ? item.lines.slice(-1) : item.lines;
    let y = banner ? 265 : 435;
    const maxY = height - pad - 58;
    for (const line of available.filter(Boolean)) {
      if (y >= maxY) break;
      const text = String(line);
      const source = text.split(/\s+/);
      let row = "";
      for (const word of source) {
        const next = row ? row + " " + word : word;
        if (row && ctx.measureText(next).width > width-2*pad) {
          ctx.fillText(row,pad,y,width-2*pad); y += banner ? 34 : 42; row = word;
          if (y >= maxY) break;
        } else row = next;
      }
      if (y < maxY && row) { ctx.fillText(row,pad,y,width-2*pad); y += banner ? 38 : 53; }
    }
    ctx.font = "500 " + (banner ? 22 : 27) + "px system-ui";
    ctx.fillText(scopeLabel(),pad,height-pad,width-2*pad);
    return canvas;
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
    return [scopeLabel(),...cardData().flatMap(card =>
      [card.label,card.title,...card.lines,card.link || ""])].filter(Boolean).join("\n\n");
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

  byId("form").addEventListener("submit",async event => {
    event.preventDefault();
    const button = byId("submit");
    button.disabled = true;
    byId("result").hidden = true;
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
      result = response.data.result;
      position = 0; render();
      byId("result").hidden = false; byId("status").textContent = "";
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
    const button = event.currentTarget;
    button.disabled = true;
    try {
      const client = await sessionClient();
      if (!client) return;
      const preview = renderSharePreview(renderCanvas(7,1080,1080),get(result.nickname),"XORA Wrapped 2026");
      const response = await client.functions.invoke("share-card",{body:{
        image:preview.toDataURL("image/jpeg",.78),mode:"wrapped",handle:result.handle,consent:true
      }});
      if (response.error || !/^[A-Za-z0-9]{10}$/.test(response.data?.id ?? "")) throw new Error("share");
      status.replaceChildren(Object.assign(document.createElement("a"),{
        href:publicSiteOrigin()+"/k/"+response.data.id,textContent:copy("Paylaşım sayfasını aç","Open the share page"),
        target:"_blank",rel:"noopener noreferrer"
      }));
    } catch { status.textContent = copy("Bağlantı oluşturulamadı.","Could not create a share link."); }
    finally { button.disabled = false; }
  };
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
  for (const [id,step] of [["prev",-1],["next",1]]) byId(id).onclick = () => {
    position = (position + step + 8) % 8; render();
  };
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
      const context = canvas.getContext("2d");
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
        const interval = setInterval(() => context.drawImage(frames[Math.min(7,Math.floor((performance.now()-started)/2500))],0,0,540,960),50);
        const end = setTimeout(() => { if (recorder.state === "recording") recorder.stop(); },20000);
        try {
          const blob = await done;
          if (!blob.size) throw new Error("video");
          textDownload(blob,"xora-wrapped-2026.mp4");
        } finally { clearTimeout(end); clearInterval(interval); }
      } finally { stream.getTracks().forEach(track => track.stop()); }
    });
  }
  byId("shuffle").onclick = () => {
    const next = countryCodes.filter(code => code !== country);
    country = next[Math.floor(Math.random() * next.length)]; renderCountry();
    if (result && position === 4) render();
  };
  const languages = ["tr","en","es","pt","ar","fr","de","it","ja","ko","zh","ru","id","th"];
  for (const code of languages) {
    const label = new Intl.DisplayNames([code],{type:"language"}).of(code);
    byId("analysis-lang").add(new Option(label,code));
  }
  byId("analysis-lang").value = getLang();
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  localize();
  paymentReturn();
})();
