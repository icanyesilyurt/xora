const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const {browser}=require('./helpers.cjs');
test('every FUN persona has distinct localized character copy in generated, saved HTML and PNG results',()=>{
 const c=browser();
 const forbidden=/tamamen eğlencesine|çektin|çekti\b|bilimsel değeri yok|XORA['’]nın kanıtı yok|paylaşmalık değeri var|ücretsiz|\bfree\b|X verilerini analiz etmez|purely for fun|you drew|this account drew|no evidence|scientifically useless|socially shareable|solo por diversión|puramente divertid|sin valor científico|no tiene evidencia|sin evidencia|\bgratis\b|para compartir|esta cuenta sacó|no analiza datos de X|só por diversão|apenas por diversão|por pura diversão|não é científic|sem valor científico|sem evidência|sem provas|grátis|gratuito|para compartilhar|compartilhável|esta conta tirou|você tirou|não analisa dados do X|للتسلية فقط|مجرد تسلية|من باب التسلية|للترفيه فقط|ليس علمي|غير علمي|بلا دليل|لا دليل|دون دليل|قابل للمشاركة|يستحق المشاركة|للمشاركة|مجان|هذا الحساب سحب|سحب هذا الحساب|سحبت بطاقة|لا تحلل بيانات|لا يحلل بيانات|juste pour s'amuser|pour le fun|pour rire|pas scientifique|aucune valeur scientifique|sans preuve|aucune preuve|gratuit|à partager|partageable|ce compte a tiré|tu as tiré|vous avez tiré|n'analyse pas les données|nur zum spaß|nur so zum spaß|nicht wissenschaftlich|unwissenschaftlich|ohne beweis|keine beweise|kostenlos|zum teilen|teilenswert|dieses konto hat gezogen|du hast gezogen|analysiert keine x-daten|solo per divertimento|solo per ridere|per gioco|non è scientific|non scientific|senza prove|nessuna prova|gratis|gratuit|da condividere|condivisibile|questo account ha pescato|hai pescato|non analizza i dati|楽しむためだけ|遊びのためだけ|ただの遊び|科学的根拠|科学的じゃない|科学的ではない|根拠なし|根拠はない|証拠はない|証拠なし|シェア用|無料|このアカウントが引いた|あなたが引いた|データは分析しません|재미로만|재미로 보는|그냥 재미|과학적이지 않|과학적 근거|근거가 없|근거는 없|증거가 없|증거는 없|공유용|무료|이 계정이 뽑|당신이 뽑|데이터를 분석하지 않|데이터는 분석하지|純粹好玩|只是好玩|不科學|沒有科學|沒有根據|沒有證據|值得分享|免費|這個帳號抽|你抽到了|不會分析 X 資料|不分析 X 的資料|просто для развлечения|только ради развлечения|ненаучн|не научн|нет доказательств|без доказательств|бесплатн|стоит поделиться|этот аккаунт вытянул|ты вытянул|не анализирует данные/i;
 const seen=new Map();
 for(let nonce=0;nonce<1000 && seen.size<c.FUN_CARD_POOL.length;nonce++){
  const result=c.analyzeFunHandle('alice','mirror',nonce);seen.set(result.nickname.tr,result);
 }
 assert.equal(seen.size,c.FUN_CARD_POOL.length);
 for(const lang of ['tr','en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th']){
  c.getLang=()=>lang;
  const unique=new Set();
  for(const [name,result] of seen){
   const expected=result.comment.mirror[lang];unique.add(expected);
   assert.doesNotMatch(expected,forbidden,name);
   // Japanese sentences end with 。！？ and carry no trailing space.
   const sentences=expected.match((lang==='ja'||lang==='zh')?/[^。！？]+[。！？]/g:lang==='th'?/[^ ]+(?: |$)/g:/[^.!?]+[.!?]/g)||[];
   assert.ok(sentences.length>=2 && (lang==='th'||sentences.length<=4),name);
   assert.equal(result.archetype.comments[lang][0],expected);
   // Historical cards must resolve their persona rather than redisplay stored boilerplate.
   const saved=structuredClone(result);
   saved.comment.mirror[lang]='Tamamen eğlencesine: bu hesap çekti. XORA’nın kanıtı yok.';
   saved.archetype.comments[lang]=['Scientifically useless, socially shareable.'];
   const html=c.buildIdentityCard(saved);
   const middle=html.match(/<div class="idcard-quote fun-quote">([\s\S]*?)<\/div>/)[1];
   assert.equal(middle,'<p>'+c.esc(expected)+'</p>');
   assert.doesNotMatch(middle,forbidden);assert.doesNotMatch(middle,/XORA FUN|quote-label/);
   assert.ok(html.includes('XORA FUN · FREE'));
   assert.equal(saved.comment.mirror[lang],'Tamamen eğlencesine: bu hesap çekti. XORA’nın kanıtı yok.');
   const text=[];const ctx=new Proxy({measureText:v=>({width:String(v).length*13}),fillText:(v,x,y)=>text.push({v,x,y}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{}});
   let box;const originalRect=c.roundRect;
   c.roundRect=(ctx,x,y,w,h,r)=>{if(x===130)box={y,h};originalRect(ctx,x,y,w,h,r);};
   c.document.createElement=()=>({getContext:()=>ctx});c.renderIdentityPNG(saved);c.roundRect=originalRect;
   assert.ok(text.some(p=>p.v==='XORA FUN · FREE'));assert.ok(!text.some(p=>p.v==='XORA FUN'));
   const copy=text.filter(p=>p.x===500 && p.y>700 && p.y<1090).map(p=>p.v).join((lang==='ja'||lang==='zh')?'':' ');
   assert.ok(copy.includes(expected),name+' PNG contains the full persona comment');
   assert.doesNotMatch(copy,forbidden);
   assert.ok(box.y+box.h<1090,name+' comment box stays above footer');
   assert.ok(text.filter(p=>p.x===500 && p.y>=box.y && p.y<1090).every(p=>p.y<box.y+box.h-15),name+' text fits inside comment box');
  }
  assert.equal(unique.size,c.FUN_CARD_POOL.length,'each nickname has its own '+lang+' comment');
 }
});
test('FUN generators are deterministic, rerollable, free and never access REAL APIs',()=>{
 const c=browser();c.requestRealAnalysis=()=>{throw Error('REAL called from FUN');};c.getSupabaseClient=()=>{throw Error('DB called from FUN');};
 for(const mode of ['mirror','stalk','match'])for(let nonce=0;nonce<12;nonce++) {
  const r=mode==='match'?c.matchFunHandles('alice','bob',nonce):c.analyzeFunHandle('alice',mode,nonce);
  assert.equal(r.meta.tier,'fun');assert.equal(r.rarity,undefined);const html=mode==='match'?c.buildMatchCard(r):c.buildIdentityCard(r);assert.ok(html.includes('XORA FUN · FREE'));assert.doesNotMatch(html,/XORA REAL|COMMON|LEGENDARY/);
 }
 assert.notEqual(c.analyzeFunHandle('alice','mirror',0).hash,c.analyzeFunHandle('alice','mirror',1).hash);
});
test('FUN product button paths execute without auth, credits or REAL network',async()=>{
 for(const name of ['mirror','stalk','match']) {
  const c=browser(),nodes=new Map();c.location.hostname='icanyesilyurt.github.io';
  function node(id){if(!nodes.has(id))nodes.set(id,{value:id==='handleB'?'bob':'alice',hidden:false,textContent:'',innerHTML:'',classList:{toggle(){}},addEventListener(ev,fn){this[ev]=fn;},focus(){}});return nodes.get(id);}
  c.document.getElementById=node;c.initSession=async()=>{};c.isLoggedIn=()=>false;c.getUser=()=>null;c.applyI18n=()=>{};c.playThinking=(_e,_m,done)=>done();
  c.requestRealAnalysis=()=>{throw Error('FUN invoked REAL');};c.saveAnalysisRecord=()=>{throw Error('Anonymous FUN saved');};
  const inline=[...fs.readFileSync(name+'.html','utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).filter(x=>x.trim()).pop();vm.runInContext(inline,c);await new Promise(resolve=>setImmediate(resolve));
  await node('goBtn').click();assert.match(node('cardHolder').innerHTML,/XORA FUN/);assert.equal(node('rerollBtn').hidden,false);
 }
});
test('production REAL links remain active and use the authenticated backend path',async()=>{
 const c=browser();c.location.hostname='xora.roviaqr.com';
 const attrs=new Map([['href','mirror.html?tier=real']]);
 const link={classList:{add(){}},setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k),removeAttribute:k=>attrs.delete(k),addEventListener(){}};
 c.document.querySelectorAll=()=>[link];c.initAuthGuards();
 assert.equal(attrs.get('href'),'mirror.html?tier=real');
 const real=c.analyzeFunHandle('alice','mirror',0);real.meta={tier:'real'};real.rarity={name:'rare'};
 c.getSupabaseClient=()=>({auth:{getSession:async()=>({data:{session:{user:{id:'user-a'}}}})},functions:{invoke:async(name,{body})=>{assert.equal(name,'analyze-real');assert.equal(body.mode,'mirror');return {data:{result:real}};}}});
 c.refreshCreditsFromServer=async()=>{};
 assert.equal((await c.requestRealAnalysis('mirror',{handle:'alice'})).meta.tier,'real');
});
test('home exposes Mirror, Stalk and Match REAL at their verified costs',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/<a href="mirror\.html\?tier=real" class="choice-action choice-action-real" data-auth-required>/);
 assert.match(html,/<a href="stalk\.html\?tier=real" class="choice-action choice-action-real" data-auth-required>/);
 assert.match(html,/<a href="match\.html\?tier=real" class="choice-action choice-action-real" data-auth-required>/);
 assert.equal((html.match(/data-i18n="real_btn_5">Gerçek Analiz · 5 Kredi<\/b>/g)||[]).length,2);
 assert.equal((html.match(/data-i18n="real_btn_10">Gerçek Analiz · 10 Kredi<\/b>/g)||[]).length,1);
 assert.doesNotMatch(html,/class="choice-action choice-action-real real-disabled"/);
 assert.match(html,/<script src="app\.js\?v=mirror-real-production-1"><\/script>/);
});
test('legacy V1/V2/V3 and Match preserve original renderer paths without a fabricated REAL badge',()=>{
 const c=browser();const old=c.analyzeHandle('alice','mirror');
 const v1={handle:'alice',archetype:c.archetypeById('legacy'),ci:0,scores:Object.fromEntries(c.SCORE_KEYS.map(k=>[k,50])),hash:1};
 const v2=structuredClone(old);v2.meta={version:'mirror_v2'};
 for(const [r,expected] of [[v1,c.buildIdentityCardV1(v1)],[v2,c.buildIdentityCardV2(c.cardPresentationCopy(v2))],[old,c.buildIdentityCardV3(c.cardPresentationCopy(old))]]) {assert.equal(c.resultTier(r),'legacy');assert.equal(c.buildIdentityCard(r),expected);assert.doesNotMatch(c.buildIdentityCard(r),/XORA REAL|XORA FUN/);}
 assert.ok(c.buildMatchCard(c.matchHandles('alice','bob')).includes('match-rows'));
});
test('sample-count copy suppressed in HTML, PNG text and share copy; internal meta preserved',()=>{
 const c=browser();const r=c.analyzeFunHandle('alice','mirror',1);r.tagline={tr:'25 posts analyzed. Safe phrase.',en:'20 posts analyzed.'};r.meta.sample_size=25;
 const clean=c.cardPresentationCopy(r);assert.equal(clean.meta.sample_size,25);assert.equal(r.tagline.tr,'25 posts analyzed. Safe phrase.');assert.doesNotMatch(c.buildIdentityCard(r),/25 posts/);
 const text=[];const ctx=new Proxy({measureText:v=>({width:String(v).length*10}),fillText:v=>text.push(v),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{}});c.document.createElement=()=>({getContext:()=>ctx});
 c.renderIdentityPNG(r);assert.doesNotMatch(text.join(' '),/25 posts/);assert.ok(text.some(v=>String(v).includes('XORA FUN')));
});
test('referral capture: only server-confirmed creator codes, kept 30 days across pages, first touch wins; local credits cannot be minted',async()=>{
 const c=browser();const active={'creator-a':'CreatorA','creator-b':'bee'};const calls=[];
 c.getSupabaseClient=()=>({rpc:async(name,args)=>{calls.push([name,{...args}]);if(name==='xora_referral_preview'){const h=active[args.p_code];return {data:h?{code:args.p_code,handle:h}:null,error:null};}throw new Error('unexpected '+name);}});
 c.location.search='?ref=not-a-creator';await c.captureReferral();assert.equal(c.localStorage.getItem(c.LS.referral),null,'unknown code is ignored');
 c.location.search='?ref=%3Cscript%3E';await c.captureReferral();assert.equal(calls.length,1,'malformed codes are never sent');
 c.location.search='?ref=Creator-A';await c.captureReferral();assert.equal(c.getReferralCode(),'creator-a');
 const saved=JSON.parse(c.localStorage.getItem(c.LS.referral));assert.equal(saved.handle,'CreatorA');
 assert.ok(Math.abs(Date.parse(saved.expires_at)-Date.now()-30*86400000)<60000,'kept for 30 days');
 c.location.search='?tier=fun';await c.captureReferral();assert.equal(c.getReferralCode(),'creator-a','survives navigation to pages without ?ref');
 c.location.search='?ref=creator-b';await c.captureReferral();assert.equal(c.getReferralCode(),'creator-a','a later referral does not replace the first');
 assert.equal(c.getPublicSiteUrl(),'https://xora.roviaqr.com/?ref=creator-a');
 c.localStorage.setItem(c.LS.referral,JSON.stringify({code:'creator-a',expires_at:'2000-01-01'}));await c.captureReferral();assert.equal(c.getReferralCode(),'creator-b','an expired, unclaimed capture can be replaced');
 const noServer=browser();noServer.location.search='?ref=creator-a';await noServer.captureReferral();assert.equal(noServer.getReferralCode(),'','without a server answer nothing is stored');
 assert.throws(()=>c.addCredits(100),/server_only/);assert.throws(()=>c.spendCredits(5),/server_only/);
});
test('login claims the saved referral through the server RPC with only the code; an existing server attribution always wins',async()=>{
 const c=browser();const sent=[];let server=null;
 c.getSupabaseClient=()=>({rpc:async(name,args)=>{sent.push([name,{...args}]);
  if(name==='xora_referral_preview') return {data:{code:args.p_code,handle:'h_'+args.p_code},error:null};
  if(name==='xora_capture_referral'){if(!server&&args.p_code) server={user_id:'u1',referral_code:args.p_code,expires_at:new Date(Date.now()+365*86400000).toISOString(),handle:'h_'+args.p_code};return {data:server,error:null};}
  throw new Error('unexpected '+name);}});
 c.getCurrentUser=()=>({id:'u1'});
 c.location.search='?ref=creator-a';await c.captureReferral();await c.syncReferral();
 assert.deepEqual(sent.find(s=>s[0]==='xora_capture_referral')[1],{p_code:'creator-a'},'the browser sends a code, never a user or owner');
 const claimed=JSON.parse(c.localStorage.getItem(c.LS.referral));assert.deepEqual({code:claimed.code,claimed:claimed.claimed,handle:claimed.handle},{code:'creator-a',claimed:true,handle:'h_creator-a'});
 // Another browser arrives through creator-b, then logs into the same account.
 c.localStorage.removeItem(c.LS.referral);c.location.search='?ref=creator-b';await c.captureReferral();assert.equal(c.getReferralCode(),'creator-b');
 await c.syncReferral();assert.equal(c.getReferralCode(),'creator-a','the claimed attribution is not hijacked by a later referral');
});
test('"via @creator" appears near the homepage CTA in all 12 locales, escaped and isolated, and only for a confirmed creator',()=>{
 for(const lang of LOCALES12){
  const c=browser();const el={hidden:true,innerHTML:'',textContent:''};c.document.getElementById=id=>id==='refVia'?el:null;c.getLang=()=>lang;
  c.renderReferralVia();assert.equal(el.hidden,true,lang+' hidden without a referral');
  c.localStorage.setItem(c.LS.referral,JSON.stringify({code:'creator-a',handle:'Creator_A',expires_at:new Date(Date.now()+86400000).toISOString()}));
  c.renderReferralVia();
  const [before,after]=c.I18N[lang].ref_via.split('{handle}');
  assert.equal(el.hidden,false);assert.equal(el.innerHTML,c.esc(before)+'<bdi dir="ltr">@Creator_A</bdi>'+c.esc(after||''),lang);
  assert.ok(c.I18N[lang].ref_via.includes('{handle}')&&c.I18N[lang].ref_via.length<=30,lang+' short line with a handle slot');
  c.localStorage.setItem(c.LS.referral,JSON.stringify({code:'creator-a',handle:'<img src=x onerror=alert(1)>',expires_at:new Date(Date.now()+86400000).toISOString()}));
  c.renderReferralVia();assert.ok(!el.innerHTML.includes('<img'),lang+' handle is escaped');
 }
 const html=fs.readFileSync('index.html','utf8');
 assert.ok(html.indexOf('id="refVia"')>html.indexOf('data-i18n="home_hi"')&&html.indexOf('id="refVia"')<html.indexOf('class="choices"'),'the line sits next to the primary CTAs, not on a separate page');
});
test('the canonical domain replaces github.io in share, referral, canonical and card links',()=>{
 for(const host of ['icanyesilyurt.github.io','xora.roviaqr.com','xora.pages.dev','xora-staging.xora.pages.dev','localhost']){
  const c=browser();c.location.hostname=host;c.location.origin=host==='localhost'?'http://localhost:3000':'https://'+host;c.location.href=c.location.origin+'/xora/mirror.html';
  assert.equal(c.getPublicSiteUrl(),'https://xora.roviaqr.com/');
  assert.equal(c.creatorReferralUrl('Creator-A'),'https://xora.roviaqr.com/?ref=creator-a');
 }
 const c=browser();const fun=c.markAnalysisTier(c.analyzeFunHandle('alice','mirror',0),'fun','mirror');
 const card=c.buildIdentityCard(fun);assert.ok(card.includes('xora.roviaqr.com')&&!card.includes('xora.app'));
 for(const f of ['app.js','card.js','xora.js','index.html','mirror.html','stalk.html','match.html','credits.html','profile.html','auth.html','config.js','config.example.js']){
  const src=fs.readFileSync(f,'utf8');
  const hits=src.split('\n').filter(l=>/github\.io|xora\.app\b/.test(l));
  assert.deepEqual(hits,[],f+' emits no old production URL');
  if(f.endsWith('.html')) assert.ok(src.includes('<link rel="canonical" href="https://xora.roviaqr.com/'+(f==='index.html'?'':f.replace(/\.html$/,''))+'">'),f+' canonical is the extensionless Cloudflare Pages URL');
 }
});
test('REAL HTML/PNG and share output include rarity, and REAL has no reroll',()=>{
 const c=browser();const r=c.analyzeHandle('alice','mirror');r.meta={tier:'real'};r.rarity={name:'epic'};
 assert.match(c.buildIdentityCard(r),/XORA REAL/);assert.match(c.buildIdentityCard(r),/EPIC/);assert.match(c.shareIdentityText(r),/XORA REAL/);
 const text=[];const ctx=new Proxy({measureText:v=>({width:String(v).length*10}),fillText:v=>text.push(v),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{}});c.document.createElement=()=>({getContext:()=>ctx});
 c.renderIdentityPNG(r);assert.ok(text.includes('XORA REAL'));assert.ok(text.some(v=>String(v).endsWith(' EPIC')),'rarity pill on the share card');
 for(const f of ['mirror','stalk','match'])assert.match(fs.readFileSync(f+'.html','utf8'),/getElementById\("rerollBtn"\)\.hidden = tier !== "fun"/);
 assert.throws(()=>c.normalizeRealResult({meta:{tier:'fun'}},'mirror'),/bad_response/);
});
test('ambiguous REAL failure retains request ID and successful retry uses server referral',async()=>{
 const c=browser();const ids=[];let attempt=0;
 const real=c.analyzeFunHandle('alice','mirror',0);real.meta={tier:'real',referral_code:'server-first',referral_expires_at:'2099-01-01'};real.rarity={name:'rare'};
 c.getSupabaseClient=()=>({auth:{getSession:async()=>({data:{session:{user:{id:'user-a'}}}})},functions:{invoke:async(_name,{body})=>{ids.push(body.request_id);attempt++;return attempt===1?{error:{message:'network_error'}}:{data:{result:real}};}}});
 c.refreshCreditsFromServer=async()=>{};
 await assert.rejects(c.requestRealAnalysis('mirror',{handle:'alice'}),/network_error/);const result=await c.requestRealAnalysis('mirror',{handle:'alice'});assert.equal(ids[0],ids[1]);assert.equal(result.meta.referral_code,'server-first');assert.equal(c.getReferralCode(),'server-first');
 await c.requestRealAnalysis('mirror',{handle:'alice'});assert.notEqual(ids[1],ids[2]);
});
test('every I18N locale exposes the complete key set with non-empty strings; missing keys fail',()=>{
 const c=browser();
 assert.deepEqual(Object.keys(c.I18N).sort(),['ar','de','en','es','fr','id','it','ja','ko','pt','ru','th','tr','zh']);
 const keys=Object.keys(c.I18N.tr).sort();
 for(const lang of ['en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th']) assert.deepEqual(Object.keys(c.I18N[lang]).sort(),keys,lang+' must cover every tr key');
 for(const lang of ['tr','en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th'])for(const key of keys){
  const value=c.I18N[lang][key];
  assert.ok(typeof value==='string' && value.trim().length>0,lang+'.'+key+' must be a non-empty string');
 }
 // t() must never fall back to another language for a supported locale.
 for(const lang of ['es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th']){
  c.localStorage.setItem(c.LS.lang,lang);
  for(const key of keys) assert.equal(c.t(key),c.I18N[lang][key]);
 }
 // Japanese copy uses kanji, hiragana and katakana; Latin appears only for product names.
 const jaCopy=JSON.stringify(c.I18N.ja)+JSON.stringify(c.FUN_PERSONAS.map(p=>p.locales.ja));
 for(const [script,re] of [['kanji',/[\u4e00-\u9fff]/],['hiragana',/[\u3040-\u309f]/],['katakana',/[\u30a0-\u30ff]/]]) assert.match(jaCopy,re,'Japanese copy contains '+script);
 for(const key of keys){
  const latin=(c.I18N.ja[key].replace(/\{\w+\}/g,'').match(/[A-Za-z]+/g)||[]).filter(w=>!/^(?:XORA|X|FUN|FREE|REAL|Fun|Real|Mirror|Stalk|Match|API|ID|URL|iyzico|Supabase)$/.test(w));
  assert.deepEqual(latin,[],'ja.'+key+' has no stray Latin words');
 }
 // Korean copy is hangul; Latin appears only for product names.
 const koCopy=JSON.stringify(c.I18N.ko)+JSON.stringify(c.FUN_PERSONAS.map(p=>p.locales.ko));
 assert.match(koCopy,/[\uac00-\ud7af]/,'Korean copy contains hangul');
 assert.doesNotMatch(koCopy,/[\u3040-\u30ff\u4e00-\u9fff]/,'Korean copy has no kana or kanji');
 for(const key of keys){
  const latin=(c.I18N.ko[key].replace(/\{\w+\}/g,'').match(/[A-Za-z]+/g)||[]).filter(w=>!/^(?:XORA|X|FUN|FREE|REAL|Fun|Real|Mirror|Stalk|Match|API|ID|URL|iyzico|Supabase)$/.test(w));
  assert.deepEqual(latin,[],'ko.'+key+' has no stray Latin words');
 }
 // Chinese copy is Traditional Han; Latin appears only for product names.
 const zhCopy=JSON.stringify(c.I18N.zh)+JSON.stringify(c.FUN_PERSONAS.map(p=>p.locales.zh));
 assert.match(zhCopy,/[\u4e00-\u9fff]/,'Chinese copy contains Han');
 assert.doesNotMatch(zhCopy,/[\u3040-\u30ff\uac00-\ud7af]/,'Chinese copy has no kana or hangul');
 assert.doesNotMatch(zhCopy,/[这个们说见会时现样觉认为么过还来对开关点边进问让给东车马书长风话图网爱乐热无与头没当发汉语业产单卖买亲习乡终经级体种]/u,'Chinese copy must be Traditional');
 for(const ch of ['個','會','說','時','點','來','沒','們','麼','過','話','無']) assert.ok(zhCopy.includes(ch),'Traditional form '+ch+' appears');
 for(const key of keys){
  const latin=(c.I18N.zh[key].replace(/\{\w+\}/g,'').match(/[A-Za-z]+/g)||[]).filter(w=>!/^(?:XORA|X|FUN|FREE|REAL|Fun|Real|Mirror|Stalk|Match|API|ID|URL|iyzico|Supabase)$/.test(w));
  assert.deepEqual(latin,[],'zh.'+key+' has no stray Latin words');
 }
 // Russian copy is Cyrillic, exercises ё, and keeps Latin only for product names.
 const ruCopy=JSON.stringify(c.I18N.ru)+JSON.stringify(c.FUN_PERSONAS.map(p=>p.locales.ru));
 assert.match(ruCopy,/[\u0400-\u04ff]/,'Russian copy is Cyrillic');
 assert.match(ruCopy,/[ёЁ]/,'Russian copy contains ё');
 assert.doesNotMatch(ruCopy,/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/,'Russian copy has no CJK');
 for(const key of keys){
  const latin=(c.I18N.ru[key].replace(/\{\w+\}/g,'').match(/[A-Za-z]+/g)||[]).filter(w=>!/^(?:XORA|X|FUN|FREE|REAL|Fun|Real|Mirror|Stalk|Match|API|ID|URL|iyzico|Supabase)$/.test(w));
  assert.deepEqual(latin,[],'ru.'+key+' has no stray Latin words');
 }
 const itCopy=JSON.stringify(c.I18N.it)+JSON.stringify(c.FUN_PERSONAS.map(p=>p.locales.it));
 for(const ch of ['à','è','é','ì','ò','ù']) assert.ok(itCopy.includes(ch),'Italian copy contains '+ch);
 // Italian elision uses a straight apostrophe glued to the next word; only the apocope "po'" is followed by a space.
 assert.doesNotMatch(itCopy,/’/);
 for(const m of itCopy.matchAll(/(\S*)'\s/g)) assert.match(m[1],/(?:^|[^\p{L}])po$/u,'unexpected space after apostrophe: '+m[0]);
 const deCopy=JSON.stringify(c.I18N.de)+JSON.stringify(c.FUN_PERSONAS.map(p=>p.locales.de));
 for(const ch of ['ä','ö','ü','Ä','Ö','Ü','ß']) assert.ok(deCopy.includes(ch),'German copy contains '+ch);
 const frCopy=JSON.stringify(c.I18N.fr)+JSON.stringify(c.FUN_PERSONAS.map(p=>p.locales.fr));
 for(const ch of ['é','è','ê','ë','à','â','ç','î','ï','ô','ù','û','œ']) assert.ok(frCopy.includes(ch),'French copy contains '+ch);
 // Arabic copy is Arabic script; Latin appears only for product names, X, iyzico, API or Supabase.
 for(const key of keys){
  const latin=(c.I18N.ar[key].replace(/\{\w+\}/g,'').match(/[A-Za-z]+/g)||[]).filter(w=>!/^(?:XORA|X|FUN|FREE|REAL|Fun|Real|Mirror|Stalk|Match|iyzico|Supabase)$/.test(w));
  assert.deepEqual(latin,[],'ar.'+key+' has no stray Latin words');
  assert.match(c.I18N.ar[key],/[\u0600-\u06FF]|^(?:X Mirror|X Stalk|X Match|XORA Fun|XORA Real|XORA REAL|XORA FUN · FREE|FREE|REAL)$/,'ar.'+key+' is Arabic');
 }
 // Special characters render in the dictionary (encoding regression guard).
 assert.match(JSON.stringify(c.I18N.es),/[ñáéíóú¿¡]/);
 const ptCopy=JSON.stringify(c.I18N.pt)+JSON.stringify(c.FUN_PERSONAS.map(p=>p.locales.pt));
 for(const ch of ['ã','õ','ç','á','é','í','ó','ú','â','ê']) assert.ok(ptCopy.includes(ch),'Portuguese copy contains '+ch);
});
test('every saved locale persists and localizes; unknown stored values fall through to detection and then English',()=>{
 const c=browser();
 // No saved choice and no browser language: English.
 assert.equal(c.getLang(),'en');
 assert.equal(typeof c.nextLang,'undefined','the sequential cycle helper is gone');
 assert.deepEqual([...c.LANGS],['tr','en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th']);
 assert.equal(c.LANG_NAMES.pt,'Português');assert.equal(c.LANG_NAMES.ar,'العربية');assert.equal(c.LANG_NAMES.fr,'Français');assert.equal(c.LANG_NAMES.de,'Deutsch');assert.equal(c.LANG_NAMES.it,'Italiano');assert.equal(c.LANG_NAMES.ja,'日本語');assert.equal(c.LANG_NAMES.ko,'한국어');assert.equal(c.LANG_NAMES.zh,'繁體中文');assert.equal(c.LANG_NAMES.ru,'Русский');
 c.localStorage.setItem(c.LS.lang,'es');assert.equal(c.getLang(),'es');
 assert.equal(c.t('nav_profile'),'Perfil');
 c.localStorage.setItem(c.LS.lang,'pt');assert.equal(c.getLang(),'pt');
 assert.equal(c.t('nav_login'),'Entrar');
 c.localStorage.setItem(c.LS.lang,'ar');assert.equal(c.getLang(),'ar');
 assert.equal(c.t('nav_login'),'تسجيل الدخول');
 c.localStorage.setItem(c.LS.lang,'fr');assert.equal(c.getLang(),'fr');
 assert.equal(c.t('nav_login'),'Se connecter');
 c.localStorage.setItem(c.LS.lang,'de');assert.equal(c.getLang(),'de');
 assert.equal(c.t('nav_login'),'Anmelden');
 c.localStorage.setItem(c.LS.lang,'it');assert.equal(c.getLang(),'it');
 assert.equal(c.t('nav_login'),'Accedi');
 c.localStorage.setItem(c.LS.lang,'ja');assert.equal(c.getLang(),'ja');
 assert.equal(c.t('nav_login'),'ログイン');
 c.localStorage.setItem(c.LS.lang,'ko');assert.equal(c.getLang(),'ko');
 assert.equal(c.t('nav_login'),'로그인');
 c.localStorage.setItem(c.LS.lang,'zh');assert.equal(c.getLang(),'zh');
 assert.equal(c.t('nav_login'),'登入');
 c.localStorage.setItem(c.LS.lang,'ru');assert.equal(c.getLang(),'ru');
 assert.equal(c.t('nav_login'),'Войти');
 c.localStorage.setItem(c.LS.lang,'tr');assert.equal(c.getLang(),'tr');
 assert.equal(c.t('nav_login'),'Giriş Yap');
 c.localStorage.setItem(c.LS.lang,'xx');assert.equal(c.getLang(),'en');
 c.navigator={languages:['de-DE']};assert.equal(c.getLang(),'de','an unknown stored value does not block detection');
});
for(const [lang,shareFun,overall,shareMatch] of [['es',/Mi tarjeta XORA FUN/,/COMPATIBILIDAD XORA FUN/,/compatibilidad/],['pt',/Meu cartão XORA FUN/,/COMPATIBILIDADE XORA FUN/,/compatibilidade/],['ar',/بطاقتي في XORA FUN/,/توافق XORA FUN/,/توافق/],['fr',/Ma carte XORA FUN/,/COMPATIBILITÉ XORA FUN/,/compatibilité/],['de',/Meine XORA FUN-Karte/,/XORA FUN ÜBEREINSTIMMUNG/,/Übereinstimmung/],['it',/La mia carta XORA FUN/,/AFFINITÀ XORA FUN/,/affinità/],['ja',/XORA FUNのカード/,/XORA FUN相性/,/相性/],['ko',/내 XORA FUN 카드/,/XORA FUN 궁합/,/궁합/],['zh',/我的 XORA FUN 卡片/,/XORA FUN 速配/,/速配/],['ru',/Моя карточка XORA FUN/,/СОВМЕСТИМОСТЬ XORA FUN/,/совместимость/]]) test(lang.toUpperCase()+' FUN cards, PNG, share and match render natively without fallback to other locales',()=>{
 const c=browser();c.localStorage.setItem(c.LS.lang,lang);
 const others=['tr','en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th'].filter(l=>l!==lang);
 for(let nonce=0;nonce<24;nonce++){
  const r=c.analyzeFunHandle('alice','mirror',nonce);
  const persona=c.FUN_PERSONAS.find(p=>p.id===r.persona_id);
  const copy=persona.locales[lang];
  assert.ok(copy.nickname && copy.tagline && copy.comment);
  const html=c.buildIdentityCard(r);
  assert.ok(html.includes(c.esc(copy.nickname)),r.persona_id+' nickname in '+lang+' card');
  assert.ok(html.includes(c.esc(copy.tagline)),r.persona_id+' tagline in '+lang+' card');
  assert.ok(html.includes(c.esc(copy.comment)),r.persona_id+' comment in '+lang+' card');
  for(const other of others) assert.ok(!html.includes(c.esc(persona.locales[other].comment)),'no '+other+' fallback in '+lang+' card');
  assert.match(c.shareIdentityText(r),shareFun);
  assert.ok(c.shareIdentityText(r).includes(copy.nickname));
 }
 // Distinct identity copy per persona; accents survive HTML escaping.
 assert.equal(new Set(c.FUN_PERSONAS.map(p=>p.locales[lang].nickname)).size,12);
 assert.equal(new Set(c.FUN_PERSONAS.map(p=>p.locales[lang].comment)).size,12);
 const m=c.matchFunHandles('alice','bob',0);
 assert.equal(c.matchComment(m,lang),m.fun_comment[lang]);
 assert.match(c.buildMatchCard(m),overall);
 assert.match(c.shareMatchText(m),shareMatch);
 // Legacy match results without fun_comment still localize.
 assert.match(c.matchComment({a:'alice',b:'bob',ci:0},lang),/@alice/);
 for(const mode of ['mirror','stalk','match']) assert.ok(c.THINKING[mode][lang].length===6);
});
for(const lang of ['pt','ar','fr','de','it','ja','ko','zh','ru','id','th']) test('every '+lang.toUpperCase()+' persona renders nickname, tagline and comment intact in HTML and PNG without overflow',()=>{
 const c=browser();c.localStorage.setItem(c.LS.lang,lang);
 const seen=new Map();
 for(let nonce=0;nonce<1000 && seen.size<12;nonce++){const r=c.analyzeFunHandle('alice','mirror',nonce);seen.set(r.persona_id,r);}
 assert.equal(seen.size,12);
 for(const [id,r] of seen){
  const copy=c.FUN_PERSONAS.find(p=>p.id===id).locales[lang];
  const text=[];let box;
  const cjk=/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
  const target={direction:'inherit',measureText:v=>({width:[...String(v)].reduce((w,ch)=>w+(cjk.test(ch)?26:13),0)}),fillText:(v,x,y)=>text.push({v:String(v),x,y,dir:target.direction}),createLinearGradient:()=>({addColorStop(){}})};
  const ctx=new Proxy(target,{get:(o,k)=>k in o?o[k]:()=>{}});
  const originalRect=c.roundRect;c.roundRect=(ctx,x,y,w,h,rr)=>{if(x===130)box={y,h};originalRect(ctx,x,y,w,h,rr);};
  c.document.createElement=()=>({getContext:()=>ctx});c.renderIdentityPNG(r);c.roundRect=originalRect;
  const drawn=text.filter(p=>p.x===500 && p.y>500 && p.y<1090).map(p=>p.v).join((lang==='ja'||lang==='zh')?'':' ');
  for(const field of ['nickname','tagline','comment']) assert.ok(drawn.includes(copy[field]),id+' PNG '+field+' intact: '+copy[field]);
  // Localized copy follows the language direction; handle and footer brand text stay LTR.
  const copyDir=lang==='ar'?'rtl':'ltr';
  for(const p of text.filter(p=>p.x===500 && p.y>560 && p.y<1090)) assert.equal(p.dir,copyDir,id+' copy direction: '+p.v);
  assert.equal(text.find(p=>p.v==='@alice').dir,'ltr','handle stays LTR');
  // Line wrapping only breaks at spaces, so elided words (l', un', dell', all') never split or leave a dangling apostrophe.
  for(const p of text.filter(p=>p.x===500 && p.y>560 && p.y<1090)) assert.doesNotMatch(p.v,/^['’]|(?:^|\s)(?:l|un|dell|all|d|c|s|n|com|tutt)['’]$/i,id+' broken elision: '+p.v);
  for(const v of ['XORA','xora.roviaqr.com','XORA FUN · FREE']) assert.equal(text.find(p=>p.v===v).dir,'ltr',v+' stays LTR');
  // Japanese wraps between characters, so check the basic kinsoku rules on the drawn lines.
  if(lang==='ja'||lang==='zh') for(const p of text.filter(p=>p.x===500 && p.y>560 && p.y<1090)){
   assert.doesNotMatch(p.v,/^[、。，．・：；？！）」』】〕…]/,id+' line starts with closing punctuation: '+p.v);
   assert.doesNotMatch(p.v,/[（「『【〔]$/,id+' line ends with an opening bracket: '+p.v);
  }
  assert.ok(box.y+box.h<1090,id+' comment box stays above footer');
  assert.ok(text.filter(p=>p.x===500 && p.y>=box.y && p.y<1090).every(p=>p.y<box.y+box.h-15),id+' text fits inside comment box');
 }
});
for(const [lang,funBtn,funNote] of [['es','Saca tu Tarjeta Gratis','Esta tarjeta es de entretenimiento; no analiza datos de X.'],['pt','Tirar Cartão Grátis','Este cartão é de entretenimento; não analisa dados do X.'],['ar','اسحب بطاقة مجانية','هذه بطاقة ترفيهية؛ ولا تحلل بيانات X.'],['fr','Tirer une carte gratuite',"Cette carte est un divertissement\u00a0; elle n'analyse pas les données X."],['de','Kostenlose Karte ziehen','Diese Karte dient der Unterhaltung; sie analysiert keine X-Daten.'],['it','Pesca una carta gratis','Questa carta è solo intrattenimento; non analizza i dati di X.'],['ja','無料カードを引く','このカードはエンタメ用です。Xのデータは分析しません。'],['ko','무료 카드 뽑기','이 카드는 재미로 보는 카드예요. X 데이터는 분석하지 않습니다.'],['zh','抽免費卡片','這張卡片只是好玩用的，不會分析 X 資料。'],['ru','Вытянуть бесплатную карточку','Эта карточка сделана для настроения и не анализирует данные X.']]) test('Mirror/Stalk/Match screens are '+lang.toUpperCase()+' from first paint, before any session call',async()=>{
 for(const name of ['mirror','stalk','match']) {
  const c=browser(),nodes=new Map();c.localStorage.setItem(c.LS.lang,lang);
  let sessionResolved=false;
  function node(id){if(!nodes.has(id))nodes.set(id,{value:id==='handleB'?'bob':'alice',hidden:false,textContent:'',innerHTML:'',title:'',attrs:new Map(),classList:{toggle(){}},addEventListener(ev,fn){this[ev]=fn;},setAttribute(k,v){this.attrs.set(k,v);},getAttribute(k){return this.attrs.get(k);},focus(){}});return nodes.get(id);}
  c.document.getElementById=node;c.document.documentElement={};c.isLoggedIn=()=>false;c.getUser=()=>null;c.playThinking=(_e,_m,done)=>done();
  c.initSession=async()=>{
   // The button must already be localized while the session request is still in flight.
   assert.equal(node('goBtn').textContent,c.t('fun_btn'),name+' goBtn localized before session');
   assert.equal(node('tierNote').textContent,c.t('fun_explainer'),name+' tier note localized before session');
   sessionResolved=true;
  };
  const inline=[...fs.readFileSync(name+'.html','utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).filter(x=>x.trim()).pop();
  vm.runInContext(inline,c);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sessionResolved,true);
  assert.equal(node('goBtn').textContent,funBtn);
  assert.equal(node('tierNote').textContent,funNote);
  await node('goBtn').click();
  assert.equal(c.document.documentElement.lang,lang);
  assert.equal(c.document.documentElement.dir,lang==='ar'?'rtl':'ltr');
  assert.equal(node('langBtn').textContent,lang.toUpperCase());
  assert.equal(node('langBtn').title,c.LANG_NAMES[lang]);
  const card=node('cardHolder').innerHTML;
  assert.match(card,/XORA FUN/);
  assert.doesNotMatch(card,/Ücretsiz|Eğlence|Draw Free Card|Fun Card|Tarjeta Fun|Cartão Fun|بطاقة Fun|Carte Fun|Fun-Karte|Carta Fun|Funカード/);
  if(name==='match'){assert.ok(card.includes(c.esc(c.t('fun_match_label'))),lang+' FUN match label');assert.ok(!card.includes(c.esc(c.t('match_overall'))),lang+' no analysis-style overall label on FUN');}
 }
});
test('static FUN personas keep TR/EN/ES/PT/AR/FR/DE/IT/JA copy and are untouched by the single-locale REAL view',()=>{
 const c=browser();
 for(const p of c.FUN_PERSONAS) assert.deepEqual(Object.keys(p.locales).sort(),['ar','de','en','es','fr','id','it','ja','ko','pt','ru','th','tr','zh']);
 for(const lang of ['tr','en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th']){
  c.localStorage.setItem(c.LS.lang,lang);
  for(let nonce=0;nonce<12;nonce++){
   const fun=c.analyzeFunHandle('alice',nonce%2?'stalk':'mirror',nonce);
   assert.equal(c.realCopyForActiveLang(fun),fun,'FUN results are passed through unchanged');
   const copy=c.FUN_PERSONAS.find(p=>p.id===fun.persona_id).locales[lang];
   const html=c.buildIdentityCard(fun);
   const stalk=fun.mode==='stalk';
   assert.ok(html.includes(c.esc(copy.nickname)) && html.includes(c.esc(stalk?copy.stalk_tagline:copy.tagline)) && html.includes(c.esc(stalk?copy.stalk_comment:copy.comment)),lang+' '+fun.mode+' '+fun.persona_id);
   for(const other of ['tr','en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th'].filter(l=>l!==lang)){const o=c.FUN_PERSONAS.find(p=>p.id===fun.persona_id).locales[other];assert.ok(!html.includes(c.esc(o.comment))&&!html.includes(c.esc(o.stalk_comment)));}
  }
  const m=c.matchFunHandles('alice','bob',3);
  assert.equal(c.realCopyForActiveLang(m),m);
  assert.deepEqual(Object.keys(m.fun_comment).sort(),['ar','de','en','es','fr','id','it','ja','ko','pt','ru','th','tr','zh']);
  assert.ok(c.buildMatchCard(m).includes(c.esc(m.fun_comment[lang])));
 }
});
test('legacy multi-locale REAL results render unchanged; the view only fills a missing active locale',()=>{
 const c=browser();
 const legacy={meta:{tier:'real',locale:'tr'},rarity:{name:'rare'},handle:'alice',hash:1,nickname:{tr:'Meraklı Biri',en:'Curious Mind'},tagline:{tr:'Sorularla ilerliyor.',en:'Questions lead the way.'},comment:{mirror:{tr:'Sorularla konuşmayı açıyorsun.',en:'You open conversations with questions.'}},card:{nickname:{tr:'Meraklı Biri',en:'Curious Mind'},desc:{tr:'Sorularla ilerliyor.',en:'Questions lead the way.'},emoji:'🪞',color:'#0FAFAF',top_behaviors:[{key:'merak',label:{tr:'Merak',en:'Curiosity'},value:80}]}};
 for(const [lang,nick,label] of [['tr','Meraklı Biri','Merak'],['en','Curious Mind','Curiosity']]){
  c.localStorage.setItem(c.LS.lang,lang);
  const view=c.realCopyForActiveLang(legacy);
  assert.equal(JSON.stringify(view),JSON.stringify(legacy),lang+' view is identical when the locale exists');
  const html=c.buildIdentityCard(legacy);assert.ok(html.includes(c.esc(nick)) && html.includes(c.esc(label)));
 }
 c.localStorage.setItem(c.LS.lang,'es');
 const es=c.realCopyForActiveLang(legacy);
 assert.equal(es.nickname.es,'Meraklı Biri','falls back to the generated locale, not an invented translation');
 assert.deepEqual(Object.keys(legacy.nickname),['tr','en'],'stored result is not mutated');
});
test('RTL applies only to Arabic: page direction, scoped CSS and LTR technical inputs',()=>{
 const c=browser();c.document.documentElement={};
 for(const [lang,dir] of [['tr','ltr'],['en','ltr'],['es','ltr'],['pt','ltr'],['ar','rtl'],['fr','ltr'],['ar','rtl'],['de','ltr'],['ar','rtl'],['it','ltr'],['ar','rtl'],['ja','ltr'],['ar','rtl'],['ko','ltr'],['ar','rtl'],['zh','ltr'],['ar','rtl'],['ru','ltr'],['ar','rtl'],['tr','ltr']]){
  c.localStorage.setItem(c.LS.lang,lang);c.applyI18n();
  assert.equal(c.document.documentElement.lang,lang);assert.equal(c.document.documentElement.dir,dir,lang);
 }
 const css=fs.readFileSync('style.css','utf8').replace(/\r\n/g,'\n');
 const rtl=css.slice(css.indexOf('/* ============ RTL (Arapça) ============ */'));
 const rules=rtl.replace(/\/\*[\s\S]*?\*\//g,'').split('}').map(r=>r.trim()).filter(Boolean);
 assert.ok(rules.length>0);
 // Every RTL rule is scoped to dir=rtl, so TR/EN/ES/PT styling is unaffected.
 for(const rule of rules){const selectors=rule.slice(0,rule.indexOf('{')).split(',');for(const sel of selectors)assert.match(sel.trim(),/^\[dir="rtl"\] /,sel);}
 assert.ok(css.indexOf('[dir="rtl"]')>=css.indexOf('/* ============ RTL (Arapça) ============ */'),'no RTL rules outside the RTL section');
 assert.match(rtl,/\[dir="rtl"\] \.handle-input\{direction:ltr\}/);
 assert.match(rtl,/\.handle-input:placeholder-shown\{direction:rtl\}/);
 assert.match(rtl,/\[dir="rtl"\] \*\{letter-spacing:0!important\}/);
 for(const cls of ['.idcard-handle','.credits-pill','.mini-mode','.history-tier','.card-status span','.balance-big'])assert.ok(rtl.includes('[dir="rtl"] '+cls),cls+' isolated LTR');
 // Handle inputs across pages keep the class that receives the LTR rule.
 for(const [page,ids] of [['mirror.html',['mirrorHandleInput']],['stalk.html',['handleInput']],['match.html',['handleA','handleB']],['auth.html',['xora_auth_email','xora_auth_password','xora_auth_username']]])for(const id of ids)assert.match(fs.readFileSync(page,'utf8'),new RegExp('id="'+id+'"[^>]*class="handle-input"'),page+' '+id);
});
test('Arabic mixed-direction content keeps handles, URL, percentages and brand names in LTR order',()=>{
 const c=browser();const LRI='\u2066',PDI='\u2069';
 const fun=c.analyzeFunHandle('alice','mirror',2),m=c.matchFunHandles('alice','bob',1);
 for(const lang of ['tr','en','es','pt','fr','de','it','ja','ko','zh','ru','id','th']){
  c.localStorage.setItem(c.LS.lang,lang);
  for(const text of [c.shareIdentityText(fun),c.shareMatchText(m),c.matchComment({a:'alice',b:'bob',ci:0},lang)])assert.ok(!text.includes(LRI)&&!text.includes(PDI),lang+' output has no bidi controls');
 }
 c.localStorage.setItem(c.LS.lang,'ar');
 const share=c.shareIdentityText(fun);
 assert.match(share,/^بطاقتي في XORA FUN: «.+» 😅 اسحب بطاقتك ← \u2066https:\/\/xora\.roviaqr\.com\/.*\u2069$/);
 const matchShare=c.shareMatchText(m);
 assert.ok(matchShare.startsWith('توافق '+LRI+'@alice × @bob'+PDI+' في XORA FUN: '+LRI+m.overall+'%'+PDI),matchShare);
 const real={...structuredClone(m),meta:{tier:'real',locale:'ar'},rarity:{name:'rare'}};
 assert.ok(c.shareMatchText(real).includes('XORA REAL: '+LRI+real.overall+'%'+PDI+' · نادرة'));
 // Legacy Arabic match copy isolates every handle; no Arabic letter is glued to a Latin handle.
 for(let ci=0;ci<c.MATCH_COMMENTS.ar.length;ci++){
  const text=c.matchComment({a:'alice',b:'bob',ci},'ar');
  for(const [slot,h] of [['{a}','alice'],['{b}','bob']]) if(c.MATCH_COMMENTS.ar[ci].includes(slot)) assert.ok(text.includes(LRI+'@'+h+PDI),ci+': '+text);
  assert.doesNotMatch(text.replace(/⁦@\w+⁩/g,''),/@/,ci+': no unisolated handle');
  assert.doesNotMatch(c.MATCH_COMMENTS.ar[ci],/[\u0600-\u06FF]\{[ab]\}/,'handle placeholder not attached to an Arabic letter');
 }
 const html=c.buildIdentityCard(fun);
 assert.ok(html.includes('<p class="idcard-handle">@alice</p>'),'handle markup unchanged; isolation is CSS-only');
 assert.match(fs.readFileSync('profile.html','utf8'),/main = "<bdi>" \+ target \+ second \+ "<\/bdi> — "/);
});
test('German copy has no word too long for the card: nickname, tagline and comment fit HTML and PNG widths',()=>{
 const c=browser();
 // Words cannot wrap inside themselves. Budgets use ~0.62em average glyph width at each renderer's font size:
 // HTML nickname 31px in ~388px, PNG nickname 56px in 720px, PNG tagline 28px in 700px, PNG comment 26px in 660px.
 const maxChars={nickname:Math.min(Math.floor(388/(31*0.62)),Math.floor(720/(56*0.62))),tagline:Math.floor(700/(28*0.62)),comment:Math.floor(660/(26*0.62))};
 for(const p of c.FUN_PERSONAS)for(const field of ['nickname','tagline','comment']){
  const longest=p.locales.de[field].split(/\s+/).reduce((a,w)=>w.length>a.length?w:a,'');
  assert.ok(longest.length<=maxChars[field],p.id+' '+field+' word too long: '+longest);
 }
 // Match PNG draws these score labels on one unwrapped 24px line inside an 860px frame. English measures ~685px at
 // 58 characters in the browser, so 64 characters keeps a safe margin.
 const line=lang=>['match_flirt','match_vibe','match_humor'].map(k=>c.I18N[lang][k]+' %73').join('  •  ');
 assert.ok(line('de').length<=64,line('de'));
 assert.ok(['match_chaos','match_romance'].map(k=>c.I18N.de[k]+' %73').join('  •  ').length<=64);
});
test('Match PNG score rows fit the card frame in every locale, including ES, FR, IT, JA, KO, ZH and RU',()=>{
 const c=browser();
 // renderMatchPNGBase draws both rows unwrapped at 700 24px Nunito inside an 860px frame (850px inside the border).
 // Browser measurements with worst-case %99 values ranged 11.8-12.1px per character; 12.5px is a conservative bound
 // and 830px keeps a margin inside the frame. Arabic uses different glyph widths and is measured separately (603px).
 const pxPerChar=12.5,maxWidth=830;
 // Full-width Japanese and Korean glyphs are about one em wide at 24px.
 const width=row=>[...row].reduce((w,ch)=>w+(/[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(ch)?24:pxPerChar),0);
 const rows=L=>[L.match_flirt+' %99  •  '+L.match_vibe+' %99  •  '+L.match_humor+' %99',L.match_chaos+' %99  •  '+L.match_romance+' %99'];
 for(const lang of ['tr','en','es','pt','fr','de','it','ja','ko','zh','ru','id','th'])for(const row of rows(c.I18N[lang])) assert.ok(width(row)<=maxWidth,lang+' score row too wide ('+Math.round(width(row))+'px): '+row);
 // The previous ES/FR labels measured 901px and 917px in the browser and must stay out.
 assert.notEqual(c.I18N.es.match_vibe,'Conexión de Vibra');assert.notEqual(c.I18N.fr.match_vibe,"Même longueur d'onde");
 assert.equal(c.I18N.es.match_vibe,'Sintonía');assert.equal(c.I18N.fr.match_vibe,'Complicité');
 // Rendering path: the actual PNG draws exactly these rows.
 const text=[];const ctx=new Proxy({measureText:v=>({width:String(v).length*12}),fillText:(v,x,y)=>text.push({v:String(v),y}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>k in o?o[k]:()=>{}});
 c.document.createElement=()=>({getContext:()=>ctx});
 for(const lang of ['es','fr','it','ja','ko','zh','ru','id','th']){
  c.localStorage.setItem(c.LS.lang,lang);text.length=0;
  const m=c.matchFunHandles('alice','bob',1);Object.assign(m,{flirt:99,vibe:99,humor:99,chaos:99,romance:99});
  // REAL Match draws the AI-scored rows; the same object as FUN draws none of them.
  const real={...m,meta:{...m.meta,tier:'real',locale:lang},fun_comment:undefined,ai_comment:{[lang]:'x'},rarity:{name:'rare'}};
  c.renderMatchPNG(real);
  // REAL Match is drawn by the 4:5 share card: five compatibility bars, not the old one-line rows.
  assert.deepEqual(JSON.parse(JSON.stringify(c.shareCardModel(real).bars)).map(x=>x.label),['match_vibe','match_humor','match_chaos','match_flirt','match_romance'].map(k=>c.I18N[lang][k]),lang+' REAL share-card bars');
  assert.deepEqual(text.filter(p=>p.y===780||p.y===812),[],lang+' no old score rows');
  text.length=0;c.renderMatchPNG(m);
  assert.deepEqual(text.filter(p=>p.y===780||p.y===812),[],lang+' FUN PNG has no score rows');
 }
});
test('wrapText keeps space wrapping for other scripts, including Korean, and wraps Japanese and Chinese on character boundaries',()=>{
 const c=browser();
 const cjk=/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
 const ctx={measureText:v=>({width:[...String(v)].reduce((w,ch)=>w+(cjk.test(ch)?26:13),0)}),fillText(){}};
 const drawnLines=text=>{const out=[];const rec={measureText:ctx.measureText,fillText:v=>out.push(v)};c.wrapText(rec,text,500,0,660,34);return out;};
 // Reference copy of the original space-only algorithm: non-CJK output must stay byte-identical.
 const reference=(text,maxW)=>{const out=[];const words=text.split(' ');let line='';for(let n=0;n<words.length;n++){const test=line+words[n]+' ';if(ctx.measureText(test).width>maxW&&n>0){out.push(line.trim());line=words[n]+' ';}else line=test;}out.push(line.trim());return out;};
 for(const lang of ['tr','en','es','pt','ar','fr','de','it','ko','ru'])for(const p of c.FUN_PERSONAS)for(const field of ['nickname','tagline','comment']){
  const text=p.locales[lang][field];
  assert.deepEqual(drawnLines(text),reference(text,660),lang+' '+p.id+' '+field+' wrapping unchanged');
 }
 // Japanese and Chinese have no spaces: they must still wrap, keep every character and respect basic kinsoku.
 for(const lang of ['ja','zh'])for(const p of c.FUN_PERSONAS){
  const text=p.locales[lang].comment;
  const lines=c.wrapCjkLines(ctx,text,660);
  assert.ok(lines.length>1,p.id+' Japanese comment wraps');
  assert.equal(lines.join(''),text,p.id+' no character lost');
  for(const line of lines){
   assert.ok(ctx.measureText(line).width<=660,p.id+' line fits: '+line);
   assert.doesNotMatch(line,/^[、。，．・：；？！）」』】〕…]/,p.id+' line starts with closing punctuation: '+line);
   assert.doesNotMatch(line,/[（「『【〔]$/,p.id+' line ends with an opening bracket: '+line);
  }
 }
 // Traditional Chinese punctuation is already covered by the existing kinsoku sets; no new characters were added.
 const zhStress='他說：「這件事很有趣。」然後呢？（真的）就這樣了…'.repeat(4);
 for(const line of c.wrapCjkLines(ctx,zhStress,200)){
  assert.doesNotMatch(line,/^[，。！？：；」』）…]/,'zh kinsoku start: '+line);
  assert.doesNotMatch(line,/[「『（]$/,'zh kinsoku end: '+line);
 }
 assert.equal(c.wrapCjkLines(ctx,zhStress,200).join(''),zhStress);
 // Punctuation stress: 。 and 、 never begin a line and 「 never ends one.
 const stress='最初の文です。次は「引用」から始まります、そして続きます。'.repeat(4);
 for(const line of c.wrapCjkLines(ctx,stress,200)){
  assert.doesNotMatch(line,/^[、。」]/,'kinsoku start: '+line);
  assert.doesNotMatch(line,/「$/,'kinsoku end: '+line);
 }
 assert.equal(c.wrapCjkLines(ctx,stress,200).join(''),stress);
 // Korean words are space separated, so the CJK path must not claim them: every line breaks on a space,
 // keeps its words whole and never starts with closing punctuation.
 for(const lang of ['ko','ru'])for(const p of c.FUN_PERSONAS){
  const text=p.locales[lang].comment;
  assert.equal(c.CJK_TEXT.test(text),false,p.id+' '+lang+' stays on the space path');
  const lines=drawnLines(text);
  assert.ok(lines.length>1,p.id+' '+lang+' comment wraps');
  assert.equal(lines.join(' '),text,p.id+' no word lost');
  for(const line of lines) assert.doesNotMatch(line,/^[.,!?…)\]}’”]/,p.id+' line starts with closing punctuation: '+line);
 }
});
test('canvas names Japanese, Korean and Traditional Chinese system fonts only for ja, ko and zh, leaving other locales byte-identical',()=>{
 const c=browser();
 class FakeCtx { set font(v){ this._font=v; } get font(){ return this._font; } }
 const ja=new FakeCtx();c.applyLocaleFont(ja,'ja');
 ja.font='900 56px Nunito, Arial, sans-serif';
 assert.match(ja.font,/^900 56px Nunito, Arial,/);
 assert.match(ja.font,/"Hiragino Sans".*"Yu Gothic".*Meiryo/);
 assert.match(ja.font,/sans-serif$/);
 // Stacks without a generic family (barcode) and other locales are untouched.
 ja.font='26px monospace';assert.equal(ja.font,'26px monospace');
 const ko=new FakeCtx();c.applyLocaleFont(ko,'ko');
 ko.font='900 56px Nunito, Arial, sans-serif';
 assert.match(ko.font,/^900 56px Nunito, Arial,/);
 assert.match(ko.font,/"Apple SD Gothic Neo".*"Malgun Gothic".*"Noto Sans KR"/);
 assert.match(ko.font,/sans-serif$/);
 assert.doesNotMatch(ko.font,/Hiragino|Meiryo/);
 ko.font='26px monospace';assert.equal(ko.font,'26px monospace');
 const zh=new FakeCtx();c.applyLocaleFont(zh,'zh');
 zh.font='900 56px Nunito, Arial, sans-serif';
 assert.match(zh.font,/^900 56px Nunito, Arial,/);
 assert.match(zh.font,/"PingFang TC".*"Microsoft JhengHei".*"Noto Sans TC"/);
 assert.match(zh.font,/sans-serif$/);
 assert.doesNotMatch(zh.font,/Hiragino|Meiryo|Malgun/);
 zh.font='26px monospace';assert.equal(zh.font,'26px monospace');
 for(const lang of ['tr','en','es','pt','ar','fr','de','it','ru']){
  const other=new FakeCtx();c.applyLocaleFont(other,lang);
  other.font='900 56px Nunito, Arial, sans-serif';
  assert.equal(other.font,'900 56px Nunito, Arial, sans-serif',lang+' font stack unchanged');
 }
});
test('browser language detection maps every supported base language, including regional variants',()=>{
 const cases=[['tr-TR','tr'],['tr','tr'],['en-US','en'],['en-GB','en'],['en','en'],['es-MX','es'],['es-ES','es'],['es-AR','es'],['pt-BR','pt'],['pt-PT','pt'],
  ['ar-SA','ar'],['ar-AE','ar'],['ar-QA','ar'],['ar-EG','ar'],['fr-FR','fr'],['fr-CA','fr'],['fr-BE','fr'],['de-DE','de'],['de-AT','de'],['de-CH','de'],
  ['it-IT','it'],['ja-JP','ja'],['ko-KR','ko'],['zh-TW','zh'],['zh-HK','zh'],['zh-MO','zh'],['zh-CN','zh'],['zh-Hant-TW','zh'],['ru-RU','ru'],['ru-KZ','ru'],['EN_us','en']];
 for(const [tag,expected] of cases){
  const c=browser();c.navigator={languages:[tag]};
  assert.equal(c.detectBrowserLang([tag]),expected,tag);
  assert.equal(c.getLang(),expected,tag+' via navigator.languages');
  assert.equal(c.langDir(c.getLang()),expected==='ar'?'rtl':'ltr',tag+' direction');
 }
});
test('detection follows navigator.languages order, skips unsupported entries and falls back to navigator.language, then English',()=>{
 let c=browser();c.navigator={languages:['nl-NL','de-DE','en-US']};assert.equal(c.getLang(),'de','second entry wins when the first is unsupported');
 c=browser();c.navigator={languages:['sv-SE','fi-FI','ko-KR']};assert.equal(c.getLang(),'ko','third entry is found');
 c=browser();c.navigator={languages:['en-US','ja-JP']};assert.equal(c.getLang(),'en','the first supported entry wins, not the last');
 c=browser();c.navigator={languages:[],language:'pt-BR'};assert.equal(c.getLang(),'pt','navigator.language is the fallback');
 c=browser();c.navigator={language:'ja-JP'};assert.equal(c.getLang(),'ja','navigator.language alone');
 for(const unsupported of [['nl-NL'],['sv','fi','pl-PL'],['xx'],[''],[]]){
  c=browser();c.navigator={languages:unsupported};assert.equal(c.getLang(),'en',JSON.stringify(unsupported)+' falls back to en');
 }
 c=browser();assert.equal(c.getLang(),'en','no navigator at all');
 assert.equal(c.detectBrowserLang(null),null);
});
test('a saved language always wins over browser detection, and detection is never persisted',()=>{
 const c=browser();c.navigator={languages:['ja-JP']};
 assert.equal(c.getLang(),'ja');
 assert.equal(c.localStorage.getItem(c.LS.lang),null,'detection does not write a preference');
 c.localStorage.setItem(c.LS.lang,'es');
 assert.equal(c.getLang(),'es','saved es beats browser ja');
 c.navigator={languages:['ar-SA']};assert.equal(c.getLang(),'es','still es when the browser language changes');
 for(const lang of c.LANGS){c.localStorage.setItem(c.LS.lang,lang);assert.equal(c.getLang(),lang,lang+' saved choice wins');}
 // Only the existing key is used; no parallel preference store appears.
 assert.equal(c.LS.lang,'xora_lang');
});
test('language selector lists all 14 languages, applies and persists the pick, closes, and flips RTL/LTR',()=>{
 const c=browser();c.navigator={languages:['ar-SA']};
 c.CustomEvent=class{constructor(type){this.type=type;}};
 const registry=[];const docListeners={};
 const makeEl=()=>{const el={id:'',className:'',hidden:false,innerHTML:'',textContent:'',title:'',attrs:new Map(),children:[],parentNode:null,listeners:{},
  setAttribute(k,v){this.attrs.set(k,String(v));},getAttribute(k){return this.attrs.has(k)?this.attrs.get(k):null;},
  addEventListener(t,fn){(this.listeners[t]=this.listeners[t]||[]).push(fn);},
  appendChild(ch){if(ch.parentNode)ch.parentNode.children=ch.parentNode.children.filter(x=>x!==ch);ch.parentNode=this;this.children.push(ch);return ch;},
  insertBefore(ch,ref){if(ch.parentNode)ch.parentNode.children=ch.parentNode.children.filter(x=>x!==ch);ch.parentNode=this;const i=this.children.indexOf(ref);this.children.splice(i<0?this.children.length:i,0,ch);return ch;},
  contains(n){for(let x=n;x;x=x.parentNode)if(x===this)return true;return false;},
  focus(){c.document.activeElement=this;},querySelector(){return null;},querySelectorAll(){return [];},
  fire(t,e){(this.listeners[t]||[]).forEach(fn=>fn(Object.assign({stopPropagation(){},preventDefault(){}},e||{})));}};registry.push(el);return el;};
 const nav=makeEl();const btn=makeEl();btn.id='langBtn';nav.appendChild(btn);
 c.document.createElement=()=>makeEl();
 c.document.getElementById=id=>registry.find(el=>el.id===id)||null;
 c.document.documentElement={};
 c.document.addEventListener=(t,fn)=>{(docListeners[t]=docListeners[t]||[]).push(fn);};
 c.document.dispatchEvent=()=>true;
 const fireDoc=(t,e)=>(docListeners[t]||[]).forEach(fn=>fn(Object.assign({stopPropagation(){},preventDefault(){}},e||{})));

 c.initLangPicker();c.applyI18n();
 const menu=c.document.getElementById('langMenu');
 assert.ok(menu,'menu created');
 assert.equal(btn.parentNode.className,'lang-picker','button is wrapped in place');
 assert.equal(btn.parentNode.parentNode,nav,'wrapper stays in the header');
 assert.equal(btn.getAttribute('aria-haspopup'),'listbox');
 assert.equal(menu.hidden,true,'closed until clicked');
 // Auto-detected Arabic is applied on first render.
 assert.equal(c.document.documentElement.lang,'ar');assert.equal(c.document.documentElement.dir,'rtl');
 assert.equal(btn.textContent,'AR');

 btn.fire('click');
 assert.equal(menu.hidden,false,'opens on click');assert.equal(btn.getAttribute('aria-expanded'),'true');
 const options=[...menu.innerHTML.matchAll(/data-lang="(\w+)" lang="\w+" dir="(\w+)" aria-selected="(\w+)">([^<]+)<\/button>/g)].map(m=>({code:m[1],dir:m[2],selected:m[3]==='true',label:m[4]}));
 assert.deepEqual(options.map(o=>o.code),['tr','en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th']);
 assert.deepEqual(options.map(o=>o.label),['Türkçe','English','Español','Português','العربية','Français','Deutsch','Italiano','日本語','한국어','繁體中文','Русский','Bahasa Indonesia','ไทย']);
 assert.deepEqual(options.filter(o=>o.selected).map(o=>o.code),['ar'],'current language is marked');
 assert.equal(options.find(o=>o.code==='ar').dir,'rtl');assert.ok(options.filter(o=>o.code!=='ar').every(o=>o.dir==='ltr'));

 const pick=code=>menu.fire('click',{target:{closest:()=>({getAttribute:()=>code})}});
 // Arabic -> English flips the page to LTR.
 pick('en');
 assert.equal(menu.hidden,true,'closes after a pick');assert.equal(btn.getAttribute('aria-expanded'),'false');
 assert.equal(c.localStorage.getItem(c.LS.lang),'en','manual pick is persisted');
 assert.equal(c.getLang(),'en','saved pick now beats the Arabic browser');
 assert.equal(c.document.documentElement.dir,'ltr');assert.equal(c.document.documentElement.lang,'en');
 assert.equal(btn.textContent,'EN');

 // Every option selects its own locale and sets the right direction.
 for(const code of c.LANGS){
  btn.fire('click');assert.equal(menu.hidden,false);
  pick(code);
  assert.equal(c.localStorage.getItem(c.LS.lang),code);assert.equal(c.getLang(),code);
  assert.equal(c.document.documentElement.lang,code);
  assert.equal(c.document.documentElement.dir,code==='ar'?'rtl':'ltr',code+' direction');
  assert.equal(btn.textContent,code.toUpperCase());assert.equal(menu.hidden,true);
  assert.equal(c.t('fun_btn'),c.I18N[code].fun_btn,code+' copy applied');
 }

 // Outside click and Escape close the menu; clicks inside it do not.
 btn.fire('click');assert.equal(menu.hidden,false);
 fireDoc('click',{target:menu});assert.equal(menu.hidden,false,'click inside keeps it open');
 fireDoc('click',{target:makeEl()});assert.equal(menu.hidden,true,'outside click closes');
 btn.fire('click');fireDoc('keydown',{key:'Escape'});assert.equal(menu.hidden,true,'Escape closes');
 // An unsupported value never reaches storage.
 c.setLang('xx');assert.equal(c.localStorage.getItem(c.LS.lang),'th');
});

const LOCALES12=['tr','en','es','pt','ar','fr','de','it','ja','ko','zh','ru','id','th'];
const recorder=(c)=>{
 const cjk=/[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/;
 const text=[],rects=[];
 const target={direction:'ltr',font:'',measureText:v=>({width:[...String(v)].reduce((w,ch)=>w+(cjk.test(ch)?24:12),0)}),fillText:(v,x,y)=>text.push({v:String(v),x,y}),createLinearGradient:()=>({addColorStop(){}})};
 const ctx=new Proxy(target,{get:(o,k)=>k in o?o[k]:()=>{}});
 c.document.createElement=()=>({getContext:()=>ctx,toDataURL:()=>'data:,'});
 const originalRect=c.roundRect;c.roundRect=(cx,x,y,w,h,r)=>{rects.push({x,y,w,h});originalRect(cx,x,y,w,h,r);};
 return {text,rects};
};
test('FUN identity cards show persona style chips and no numeric metrics, in all 12 locales',()=>{
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  const seen=new Map();for(let n=0;n<1000&&seen.size<12;n++){const r=c.analyzeFunHandle('alice','mirror',n);seen.set(r.persona_id,r);}
  for(const [id,r] of seen){
   const persona=c.FUN_PERSONAS.find(p=>p.id===id);
   const html=c.buildIdentityCard(r);
   assert.doesNotMatch(html,/score-bar|score-val|score-chip|idcard-scores|real-metrics/,lang+' '+id+' FUN has no metric rows');
   const chips=[...html.matchAll(/<span class="trait-chip" data-trait="(\w+)"><b>([^<]+)<\/b> ([^<]+)<\/span>/g)].map(m=>({d:m[1],label:m[2],value:m[3]}));
   assert.deepEqual(chips.map(x=>x.d),['humor','reply','timeline'],lang+' '+id+' three chips');
   for(const ch of chips){
    assert.equal(ch.label,c.esc(c.I18N[lang]['trait_'+ch.d]));
    assert.equal(ch.value,c.esc(c.I18N[lang]['trait_'+ch.d+'_'+persona.traits[ch.d]]),lang+' '+id+' '+ch.d);
    assert.doesNotMatch(ch.value+ch.label,/\d|%/,'chips are words, not numbers');
   }
   // PNG: chips drawn, no percentages, no bars, nothing below the footer line except the footer.
   const {text,rects}=recorder(c);c.renderIdentityPNG(r);
   for(const ch of chips) assert.ok(text.some(p=>p.v===c.I18N[lang]['trait_'+ch.d+'_'+persona.traits[ch.d]]),lang+' '+id+' chip value in PNG');
   assert.ok(!text.some(p=>/\d\s?%|%\s?\d/.test(p.v)),lang+' '+id+' no percentages in FUN PNG');
   const box=rects.find(b=>b.x===130&&b.h>=200);assert.ok(box.y+box.h<1090,lang+' '+id+' comment box above footer');
   const chipRects=rects.filter(b=>b.h<60&&b.y>500&&b.y<box.y);
   assert.equal(chipRects.length,6,lang+' '+id+' three chip pills (fill + stroke)');
   for(const b of chipRects){assert.ok(b.x>=130&&b.x+b.w<=870,lang+' '+id+' chip inside 740px row');assert.ok(b.y+b.h<box.y,'chips sit above the comment box');}
  }
  // Every trait value is distinct within its dimension in every locale.
  for(const d of ['humor','reply','timeline']){
   const vals=Object.keys(c.I18N[lang]).filter(k=>k.startsWith('trait_'+d+'_')).map(k=>c.I18N[lang][k]);
   assert.equal(new Set(vals).size,vals.length,lang+' '+d+' values distinct');
  }
 }
});
test('FUN Match shows the entertainment percentage only: no sub-scores in HTML or PNG',()=>{
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  const m=c.matchFunHandles('alice','bob',3);
  const html=c.buildMatchCard(m);
  assert.doesNotMatch(html,/score-bar|score-val|match-rows/,lang);
  for(const k of ['match_flirt','match_vibe','match_humor','match_chaos','match_romance']) assert.ok(!html.includes(c.esc(c.I18N[lang][k])),lang+' '+k+' not in FUN HTML');
  const {text}=recorder(c);c.renderMatchPNG(m);
  for(const k of ['match_flirt','match_vibe','match_humor','match_chaos','match_romance']) assert.ok(!text.some(p=>p.v.includes(c.I18N[lang][k])),lang+' '+k+' not in FUN PNG');
 }
});
test('REAL identity card draws the same 4-6 AI-scored bars as the share card, never raw behavior_signals, in all 12 locales',()=>{
 const signals={reply_ratio:0,original_ratio:0.5,repost_ratio:0.1,quote_ratio:0.08,question_ratio:0,emoji_per_post:0,avg_text_length:142};
 const longComment='You open threads with a question and come back to answer the replies yourself. Most of your posts are your own words rather than reposts, and you keep them compact. When you quote someone, it is usually to add a short counterpoint.';
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  const top=[{key:'direktlik',label:{[lang]:'AI_DIRECT'},value:84},{key:'mizah',label:{[lang]:'AI_HUMOR'},value:67},{key:'merak',label:{[lang]:'AI_CURIOUS'},value:15},{key:'sosyallik',label:{[lang]:'AI_SOCIAL'},value:95},{key:'detaycilik',label:{[lang]:'AI_DETAIL'},value:64}];
  const res={meta:{tier:'real',locale:lang,version:'xora_real_v1'},handle:'alice',hash:7,rarity:{name:'epic',score:80},
   nickname:{[lang]:'Curious Mind'},tagline:{[lang]:'Questions lead the way.'},profile_summary:{[lang]:'Asks open questions in public threads.'},
   comment:{mirror:{[lang]:longComment},stalk:{[lang]:longComment}},behavior_signals:signals,
   card:{color:'#8B5CF6',emoji:'🪞',top_behaviors:top}};
  const html=c.buildIdentityCard(res);
  assert.match(html,/XORA REAL/);assert.ok(html.includes(c.esc(c.t('rarity_epic'))),lang+' rarity');
  assert.match(html,/data-source="ai_metrics"/);assert.doesNotMatch(html,/behavior_signals|reply_ratio|question_ratio|emoji_per_post|avg_text_length|width:0%/,lang+' no raw signal rows');
  const rows=[...html.matchAll(/data-metric="(\w+)"><span class="score-name">([^<]+)<\/span><span class="score-bar"><i style="width:(\d+)%"><\/i><\/span><span class="score-val">([^<]+)<\/span>/g)].map(m=>({key:m[1],label:m[2],value:+m[3],text:m[4]}));
  // In-app rows and share-card bars are the same list, in the same order, with the same values.
  assert.deepEqual(rows.map(r=>({key:r.key,label:r.label,value:r.value})),JSON.parse(JSON.stringify(c.shareCardModel(res).bars)),lang+' same bars as share card');
  assert.deepEqual(rows.map(r=>r.key),top.map(b=>b.key),lang+' rows');
  assert.deepEqual(rows.map(r=>r.text),['84','67','15','95','64'],lang+' values');
  assert.equal(c.buildIdentityCard(res),html,'no randomness: same input, same card');
  assert.equal(c.buildIdentityCard({...res,behavior_signals:{...signals,reply_ratio:0.6}}),html,lang+' raw signals do not change the card');
  const {text}=recorder(c);c.renderIdentityPNG(res);
  assert.ok(text.some(p=>p.v.includes(c.t('rarity_epic'))),lang+' rarity on PNG');
 }
 // Six metrics at most, on both cards.
 const c=browser();c.localStorage.setItem(c.LS.lang,'en');
 const seven=['a','b','c','d','e','f','g'].map((k,i)=>({key:k,label:{en:'M'+k},value:20+i*10}));
 const res={meta:{tier:'real',locale:'en'},handle:'bob',nickname:{en:'X'},tagline:{en:'Y'},comment:{mirror:{en:'Z.'}},card:{color:'#111',emoji:'🪞',top_behaviors:seven}};
 const html=c.buildIdentityCard(res);
 assert.equal((html.match(/class="score-chip"/g)||[]).length,6);assert.equal(c.shareCardModel(res).bars.length,6);
});
test('REAL cards use the comment written for the active mode: Mirror, Stalk and Match, in all 12 locales',()=>{
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  const base={meta:{tier:'real',locale:lang,version:'xora_real_v1'},handle:'alice',hash:7,rarity:{name:'rare',score:72},
   nickname:{[lang]:'Nick'},tagline:{[lang]:'Tag line.'},
   comment:{mirror:{[lang]:'MIRROR_VOICE you write in short bursts.'},stalk:{[lang]:'STALK_VOICE this account writes in short bursts.'}},
   card:{color:'#8B5CF6',emoji:'🪞',top_behaviors:[{key:'mizah',label:{[lang]:'M1'},value:70},{key:'merak',label:{[lang]:'M2'},value:60},{key:'kaos',label:{[lang]:'M3'},value:50},{key:'direktlik',label:{[lang]:'M4'},value:40}]}};
  const mirror=c.buildIdentityCard({...base,mode:'mirror'});
  assert.ok(mirror.includes('MIRROR_VOICE')&&!mirror.includes('STALK_VOICE'),lang+' mirror in-app');
  assert.match(c.shareCardModel({...base,mode:'mirror'}).analysis,/^MIRROR_VOICE/,lang+' mirror share');
  const stalk=c.buildIdentityCard({...base,mode:'stalk'});
  assert.ok(stalk.includes('STALK_VOICE')&&!stalk.includes('MIRROR_VOICE'),lang+' stalk in-app');
  assert.match(c.shareCardModel({...base,mode:'stalk'}).analysis,/^STALK_VOICE/,lang+' stalk share');
  // Older Stalk results that only carry a mirror entry still show their comment.
  assert.ok(c.buildIdentityCard({...base,mode:'stalk',comment:{mirror:base.comment.mirror}}).includes('MIRROR_VOICE'),lang+' stalk fallback');
  const m={mode:'match',a:'alice',b:'bob',handles:['alice','bob'],resA:{archetype:{emoji:'🪞'}},resB:{archetype:{emoji:'🔥'}},
   flirt:40,vibe:70,humor:60,chaos:30,romance:20,overall:64,ci:0,rarity:{name:'rare',score:70},source:'ai',
   meta:{version:'xora_real_match_v1',tier:'real',source:'ai',locale:lang},ai_comment:{[lang]:'MATCH_VOICE the two accounts trade quick replies.'}};
  const match=c.buildMatchCard(m);
  assert.ok(match.includes('MATCH_VOICE'),lang+' match in-app');
  assert.match(c.shareCardModel(m).analysis,/^MATCH_VOICE/,lang+' match share');
 }
});
test('credit packages: 10/20/50/300 with volume pricing, per-credit price, savings and correct capacity, in all 12 locales',()=>{
 const c=browser();
 assert.deepEqual({...c.COSTS},{mirror:5,stalk:5,match:10},'per-analysis prices unchanged');
 const pk=[...c.CREDIT_PACKAGES].map(p=>({id:p.id,credits:p.credits,price:p.price,featured:!!p.featured,label:p.label,note:p.note||null}));
 assert.deepEqual(pk,[
  {id:'starter',credits:10,price:149,featured:false,label:'pkg_starter',note:null},
  {id:'popular',credits:20,price:279,featured:true,label:'pkg_popular',note:null},
  {id:'value',credits:50,price:599,featured:false,label:'pkg_value',note:null},
  {id:'professional',credits:300,price:2999,featured:false,label:'pkg_pro',note:'pkg_pro_note'}]);
 assert.deepEqual([...c.CREDIT_PACKAGES].map(p=>({...c.packageCapacity(p)})),[{mirrorStalk:2,match:1},{mirrorStalk:4,match:2},{mirrorStalk:10,match:5},{mirrorStalk:60,match:30}]);
 const per=c.CREDIT_PACKAGES.map(p=>p.price/p.credits);for(let i=1;i<per.length;i++) assert.ok(per[i]<per[i-1],'bigger packs cost less per credit');
 assert.equal(c.LAUNCH_DISCOUNT,undefined,'no fake launch discount');
 for(const lang of LOCALES12){
  c.localStorage.setItem(c.LS.lang,lang);
  const box={innerHTML:''},banner={textContent:''};
  c.renderCreditPackages(box,banner);
  assert.equal(banner.textContent,c.I18N[lang].pricing_launch,lang+' banner');assert.doesNotMatch(box.innerHTML,/<s /,'no struck prices');
  const packs=[...box.innerHTML.matchAll(/<div class="pack pack-(\w+)( hot)?" data-package="\w+"><p class="pack-badge">([^<]+)<\/p><p class="pack-amount">(\d+) <small>⚡<\/small><\/p><p class="pack-name">([^<]+)<\/p>(?:<p class="pack-note">([^<]+)<\/p>)?<p class="pack-price"><span class="pack-now">([^<]+)<\/span><\/p><p class="pack-per">([^<]+)(?: · <b class="pack-save">[^<]+<\/b>)?<\/p><button type="button" class="btn btn-sm( btn-orange)?" data-amount="(\d+)"/g)];
  assert.equal(packs.length,4,lang+' four packages');
  const fill=(s,v)=>s.replace('{ms}',v.ms).replace('{mt}',v.mt);
  const caps=[[2,1],[4,2],[10,5],[60,30]];
  packs.forEach((m,i)=>{
   const p=c.activeCreditPackages(lang)[i];
   assert.equal(lang==='tr'?'TRY':'USD',c.priceCurrency(lang),lang+' currency');
   assert.equal(m[1],p.id.replace(/_usd$/,''));assert.equal(!!m[2],p.credits===20,lang+' only 20 is highlighted');
   assert.equal(m[3],c.esc(c.I18N[lang][p.label]),lang+' '+p.id+' badge');
   assert.equal(+m[4],p.credits);assert.equal(+m[10],p.credits,'buy button amount');
   assert.equal(m[5],c.esc(fill(c.I18N[lang].pkg_capacity,{ms:caps[i][0],mt:caps[i][1]})),lang+' capacity');
   assert.equal(m[6]||null,p.credits===300?c.esc(c.I18N[lang].pkg_pro_note):null,lang+' pro note');
   assert.equal(m[7],c.esc(c.formatPrice(p.price,lang,p.currency)),lang+' price');if(lang!=='tr') assert.doesNotMatch(box.innerHTML,/₺/,lang+' no lira outside Turkish');assert.ok(m[8].length>0,lang+' per-credit price');
   assert.equal(!!m[9],p.credits===20);
  });
  assert.doesNotMatch(box.innerHTML,/Real Analiz|Real Analysis|pkg[123]_n/,'no generic "N Real Analysis" labels');
 }
 c.localStorage.setItem(c.LS.lang,'tr');const trBox={innerHTML:''};c.renderCreditPackages(trBox,null);
 for(const now of ['149 ₺','279 ₺','599 ₺','2.999 ₺']) assert.ok(trBox.innerHTML.includes('<span class="pack-now">'+now+'<'),now);
 for(const s of ['15 ₺ / kredi','14 ₺ / kredi','12 ₺ / kredi','10 ₺ / kredi','%6 avantajlı','%20 avantajlı','%33 avantajlı']) assert.ok(trBox.innerHTML.includes(s),s);
 c.localStorage.setItem(c.LS.lang,'en');const box={innerHTML:''};c.renderCreditPackages(box,null);
 for(const now of ['$3.99','$7.49','$14.99','$79.99']) assert.ok(box.innerHTML.includes('<span class="pack-now">'+now+'<'),now);
 for(const s of ['$0.40 / credit','$0.37 / credit','$0.30 / credit','$0.27 / credit','Save 6%','Save 25%','Save 33%']) assert.ok(box.innerHTML.includes(s),s);
 assert.match(box.innerHTML,/pack-popular hot"[^]*?>MOST POPULAR</);assert.match(box.innerHTML,/pack-professional"[^]*?>PROFESSIONAL<[^]*?>Creators &amp; Agencies</);
 // The credits page renders from this config and starts checkout with the package id only.
 const page=fs.readFileSync('credits.html','utf8');
 assert.match(page,/id="creditPacks"/);assert.match(page,/renderCreditPackages\(packs, banner\)/);assert.match(page,/startCreditPurchase\(card\.getAttribute\("data-package"\)\)/);assert.match(page,/handlePaymentReturn\(\)/);
 assert.doesNotMatch(page,/data-i18n="pkg[123]_n"|\$11\.99|\$4\.99<\/p>/);
});

// ---------------------------------------------------------------------------------------------
// FUN persona copy is X-native: online behavior only, no offline scenes, no claim of analysis.
const FUN_WORD=s=>new RegExp('(?<!\\p{L})(?:'+s+')(?!\\p{L})','iu');
const FUN_OFFLINE={
 tr:FUN_WORD('kahve\\p{L}*|kafe\\p{L}*|masa(?:da|ya|dan|nın|daki|sı)?|buluşma\\p{L}*|oda(?:da|ya|dan|nın|daki|sı)?|göz göze|yüz ifade\\p{L}*|ses ton\\p{L}*|yüz yüze|yüzünden tek|parti\\p{L}*|toplantı\\p{L}*|kalabalık\\p{L}*'),
 en:FUN_WORD('coffee|caf[eé]|tables?|meetings?|meetups?|rooms?|eye contact|faces?|facial|straight face|voices?|tone of voice|in person|face to face|party|parties|dinner|lunch|gatherings?|hang ?outs?'),
 es:FUN_WORD('caf[eé]|mesas?|reuni[oó]n\\p{L}*|quedadas?|salas?|habitaci[oó]n\\p{L}*|caras?|rostros?|miradas?|voz|tono de voz|en persona|cara a cara|fiestas?|cenas?'),
 pt:FUN_WORD('caf[eé]|mesas?|encontros?|reuni[aã]o|reuni[oõ]es|salas?|quartos?|rostos?|olho no olho|voz|tom de voz|pessoalmente|cara a cara|festas?|botecos?|bar|bares|rodas?'),
 ar:FUN_WORD('[وفبل]?(?:ال)?(?:قهوة|مقهى|طاولة|لقاء|اجتماع|غرفة|وجه|بوجه|نبرة|صوت|حفلة|جلسة|مجلس)'),
 fr:FUN_WORD('caf[eé]|tables?|réunions?|rendez-vous|pièces?|salles?|visages?|regards?|voix|ton de voix|en personne|face à face|soirées?|fêtes?|bar'),
 de:FUN_WORD('Kaffee|Café|Tisch\\p{L}*|\\p{L}*tisch|Treffen|Raum|Zimmer|Blickkontakt|Gesicht\\p{L}*|Miene|Stimme|Tonfall|von Angesicht|Party|Kneipe|Runde'),
 it:FUN_WORD('caff[eè]|tavol[oai]|incontr[oi]|stanz[ae]|sal[ae]|facci[ae]|viso|volto|sguardo|voce|tono di voce|di persona|fest[ae]|bar'),
 ja:/コーヒー|カフェ|テーブル|部屋|目が合|顔|表情|声|口調|対面|会って|飲み会|集まり|会議/u,
 ko:/커피|카페|테이블|방에서|방 안|모임|만나서|직접 만나|눈을 마주|얼굴|표정|목소리|말투|회의|자리에 앉/u,
 zh:/咖啡|桌上|餐桌|桌子|一桌|坐在|聚會|見面|房間|對上眼|臉|聲音|語調|語氣|面對面|派對/u,
 ru:FUN_WORD('коф\\p{L}*|кафе|стол|стола|столом|столе|встреч\\p{L}*|комнат\\p{L}*|вечеринк\\p{L}*|лицо|лица|лицом|лице|взгляд\\p{L}*|в глаза|голос\\p{L}*|интонац\\p{L}*|вживую|тусовк\\p{L}*'),
 id:FUN_WORD('kopi|kafe|meja|ruang\\p{L}*|pesta|wajah|tatap\\p{L}*|suara\\p{L}*|nongkrong|kopdar|ketemuan'),
 th:/กาแฟ|คาเฟ่|โต๊ะ|ห้องนั่งเล่น|ห้องประชุม|ปาร์ตี้|ใบหน้า|สบตา|น้ำเสียง|เจอตัว|นั่งคุย/u
};
const FUN_CLAIM={
 tr:/analiz ett|hesabına baktık|hesabını inceled|son tweet|son postların|verilerin|verilerine göre|ölçtük|hesapladık|postlarına baktık/iu,
 en:/we analy[sz]ed|we looked at your|your (?:recent )?(?:posts|tweets|data) show|according to your|we measured|we calculated|your last tweets|we checked your/iu,
 es:/analizamos|revisamos tu cuenta|tus últimos (?:tuits|posts|tweets)|tus datos muestran|según tus datos|medimos|calculamos/iu,
 pt:/analisamos|olhamos sua conta|seus últimos (?:posts|tweets)|seus dados mostram|de acordo com seus dados|medimos|calculamos/iu,
 ar:/حللنا|تحليل حسابك|نظرنا في حسابك|آخر تغريداتك|بياناتك تظهر|وفقًا لبياناتك|قسنا|حسبنا/u,
 fr:/nous avons analysé|on a analysé|tes derniers (?:posts|tweets)|tes données montrent|selon tes données|nous avons mesuré|nous avons calculé/iu,
 de:/wir haben (?:analysiert|gemessen|berechnet)|deine letzten (?:Posts|Tweets)|deine Daten zeigen|laut deinen Daten|analysiert/iu,
 it:/abbiamo analizzato|i tuoi ultimi (?:post|tweet)|i tuoi dati mostrano|secondo i tuoi dati|abbiamo misurato|abbiamo calcolato/iu,
 ja:/分析しました|分析した結果|あなたのデータ|最近のポストから|測定|計算しました/u,
 ko:/분석했|분석 결과|당신의 데이터|최근 게시물을 보니|측정했|계산했/u,
 zh:/我們分析|分析了你的|你的資料顯示|根據你的資料|最近的貼文看來|測量|計算了/u,
 ru:/мы проанализировали|проанализировали|твои данные показывают|по твоим данным|твои последние посты|мы измерили|мы посчитали/iu,
 id:/kami menganalisis|kami sudah menganalisis|datamu menunjukkan|menurut datamu|postingan terakhirmu|kami mengukur|kami menghitung/iu,
 th:/เราวิเคราะห์|ข้อมูลของคุณแสดง|จากข้อมูลของคุณ|โพสต์ล่าสุดของคุณ|เราวัด|เราคำนวณ/u
};
test('FUN persona copy is X-native in all 12 locales: no offline scenes and no claim that X data was analyzed',()=>{
 const c=browser();
 // The patterns are live: the pre-rewrite copy tripped them 53 times.
 assert.ok(FUN_OFFLINE.en.test('a whole table talking')&&FUN_OFFLINE.tr.test('kısa bir kahvenin')&&FUN_OFFLINE.ja.test('コーヒー'));
 assert.ok(FUN_CLAIM.en.test('we analyzed your posts')&&FUN_CLAIM.tr.test('postlarını analiz ettik'));
 for(const p of c.FUN_PERSONAS)for(const lang of LOCALES12){
  const copy=p.locales[lang],text=copy.tagline+' '+copy.comment;
  const off=text.match(FUN_OFFLINE[lang]);assert.equal(off,null,lang+' '+p.id+' offline context: '+(off&&off[0]));
  assert.doesNotMatch(copy.nickname+' '+text,FUN_CLAIM[lang],lang+' '+p.id+' claims an analysis');
 }
 // Nicknames that named a venue, room, table or gathering were renamed; old names still resolve.
 const renamed={conversation_mediator:{tr:'Masadaki Hakem',ar:'حكيم المجلس',de:'Ruhepol der Runde'},armchair_thinker:{pt:'Filósofo de Boteco',ar:'فيلسوف المقهى',de:'Philosoph am Küchentisch',it:'Filosofo da Bar'},socially_attuned:{en:'Reads the Room'},social_catalyst:{en:'Life of the Party',es:'Alma de la Fiesta',pt:'Anima Qualquer Roda',ar:'روح الجلسة'}};
 for(const [id,old] of Object.entries(renamed)){
  const p=c.FUN_PERSONAS.find(x=>x.id===id);
  for(const [lang,name] of Object.entries(old)){
   assert.notEqual(p.locales[lang].nickname,name);assert.ok(p.legacy_names.includes(name),id+' keeps '+name+' as a legacy name');
   c.localStorage.setItem(c.LS.lang,lang);
   const saved={meta:{tier:'fun'},mode:'mirror',handle:'alice',nickname:{[lang]:name},card:{color:'#000'},hash:1};
   assert.ok(c.buildIdentityCard(saved).includes(c.esc(p.locales[lang].nickname)),lang+' old saved card shows the new nickname');
  }
 }
 // FUN Match comments (current and legacy) follow the same rules.
 for(const lang of LOCALES12)for(const text of [...c.FUN_MATCH_COMMENTS[lang],...c.MATCH_COMMENTS[lang]]){
  const off=text.match(FUN_OFFLINE[lang]);assert.equal(off,null,lang+' FUN match comment offline context: '+(off&&off[0])+' | '+text);
  assert.doesNotMatch(text,FUN_CLAIM[lang],lang+' FUN match comment claims an analysis');
 }
 // French keeps a non-breaking space before : ; ? ! in persona copy.
 for(const p of c.FUN_PERSONAS){const fr=p.locales.fr.tagline+' '+p.locales.fr.comment;assert.doesNotMatch(fr,/ [:;?!]/,p.id+' French spacing');}
});
test('FUN Match shows one big FUN percentage labelled as a XORA FUN score; REAL Match keeps its label',()=>{
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  const m=c.matchFunHandles('alice','bob',5);
  const html=c.buildMatchCard(m);
  assert.equal((html.match(/%\d+|\d+\s?%/g)||[]).length,1,lang+' exactly one percentage on the FUN Match card');
  assert.ok(html.includes('>%'+m.overall+'</h2><p class="idcard-desc">'+c.esc(c.I18N[lang].fun_match_label)+'</p>'),lang+' big % with the FUN label');
  assert.match(c.I18N[lang].fun_match_label,/XORA FUN/);
  assert.ok(!html.includes(c.esc(c.I18N[lang].match_overall)),lang+' no analysis-style overall label');
  const {text}=recorder(c);c.renderMatchPNG(m);
  assert.deepEqual(text.filter(p=>/%\s?\d+|\d+\s?%/.test(p.v)).map(p=>p.v),['%'+m.overall],lang+' PNG: one percentage');
  assert.ok(text.some(p=>p.v===c.I18N[lang].fun_match_label)&&!text.some(p=>p.v===c.I18N[lang].match_overall),lang+' PNG FUN label');
  assert.deepEqual(text.filter(p=>p.y===780||p.y===812),[],lang+' no sub-score rows');
  // REAL Match is untouched: analysis label and AI-scored rows.
  const real={...m,meta:{...m.meta,tier:'real',locale:lang},fun_comment:undefined,ai_comment:{[lang]:'x'},rarity:{name:'rare'}};
  assert.ok(c.buildMatchCard(real).includes(c.esc(c.I18N[lang].match_overall)),lang+' REAL Match keeps match_overall');
  const png=recorder(c);c.renderMatchPNG(real);
  assert.ok(png.text.some(p=>p.v===c.I18N[lang].match_overall),lang+' REAL PNG keeps match_overall');
  for(const k of ['match_vibe','match_humor','match_chaos','match_flirt']) assert.ok(png.text.some(p=>p.v===c.I18N[lang][k]),lang+' REAL PNG tile '+k);
 }
});

// ---------------------------------------------------------------------------------------------
// FUN Mirror speaks to the user; FUN Stalk describes someone else's account from the outside.
const STALK_SECOND_PERSON={tr:new RegExp("(?<!\\p{L})(?:sen|sana|seni|senin|sende|senden|seninle|kendin)(?!\\p{L})|yorsun|(?:abil|ebil)irsin|(?<!\\p{L})(?!herkesin(?!\\p{L}))\\p{L}+(?:sın|sin|sun|sün)(?!\\p{L})","iu"),en:new RegExp("(?<!\\p{L})(?:you|your|yours|yourself)(?!\\p{L})","iu"),es:new RegExp("(?<!\\p{L})(?:tú|tu|tus|te|ti|contigo|vos)(?!\\p{L})","iu"),pt:new RegExp("(?<!\\p{L})(?:você|vocês|te|ti|contigo|teu|tua|teus|tuas)(?!\\p{L})","iu"),ar:new RegExp("(?<!\\p{L})(?:أنت|أنتِ|لك|عندك|معك|بك|منك|إليك|عليك|نفسك|خطك|يومك|حسابك|رصيدك|منشورك|منشوراتك|ردك|ردودك|جملك|جملتك|كلماتك|تفاعلك|بطاقتك|رسالتك|انتباهك|يزعجك|يهمك|يسعدك|يعجبك)(?!\\p{L})","u"),fr:new RegExp("(?<!\\p{L})(?:tu|te|toi|ton|ta|tes)(?!\\p{L})|(?<!\\p{L})t['’]","iu"),de:new RegExp("(?<!\\p{L})(?:du|dich|dir|dein|deine|deinen|deinem|deiner|deines)(?!\\p{L})","iu"),it:new RegExp("(?<!\\p{L})(?:tu|ti|te|tuo|tua|tuoi|tue)(?!\\p{L})","iu"),ja:new RegExp("あなた|君|きみ|お前","u"),ko:new RegExp("당신|(?<!\\p{L})너(?:는|의|를|랑|한테|에게)(?!\\p{L})|(?<!\\p{L})네가(?!\\p{L})","u"),zh:new RegExp("你|妳|您","u"),ru:new RegExp("(?<!\\p{L})(?:ты|тебя|тебе|тобой|твой|твоя|твоё|твое|твои|твоего|твоей|твоих|твоим|твоими|твою)(?!\\p{L})|(?<!\\p{L})(?!лишь(?!\\p{L}))\\p{L}+(?:ешь|ёшь|ишь)(?:ся)?(?!\\p{L})","iu"),id:new RegExp("(?<!\\p{L})(?:kamu|kau|anda|dirimu)(?!\\p{L})|\\p{L}{2,}-?mu(?!\\p{L})","iu"),th:new RegExp("คุณ","u")};
const MIRROR_SECOND_PERSON={tr:new RegExp("(?<!\\p{L})(?:sen|sana|seni|senin|sende|senden|seninle|kendin)(?!\\p{L})|yorsun|(?:abil|ebil)irsin|(?<!\\p{L})(?!herkesin(?!\\p{L}))\\p{L}+(?:sın|sin|sun|sün)(?!\\p{L})","iu"),en:new RegExp("(?<!\\p{L})(?:you|your|yours|yourself)(?!\\p{L})","iu"),es:new RegExp("(?<!\\p{L})(?:tú|tu|tus|te|ti|contigo|vos)(?!\\p{L})|(?<!\\p{L})\\p{L}{2,}(?:as|es)(?!\\p{L})","iu"),pt:new RegExp("(?<!\\p{L})(?:você|vocês|te|ti|contigo|teu|tua|teus|tuas)(?!\\p{L})","iu"),ar:new RegExp("(?<!\\p{L})(?:أنت|أنتِ|لك|عندك|معك|بك|منك|إليك|عليك|نفسك|خطك|يومك|حسابك|رصيدك|منشورك|منشوراتك|ردك|ردودك|جملك|جملتك|كلماتك|تفاعلك|بطاقتك|رسالتك|انتباهك|يزعجك|يهمك|يسعدك|يعجبك)(?!\\p{L})|(?<!\\p{L})ت\\p{L}{2,}","u"),fr:new RegExp("(?<!\\p{L})(?:tu|te|toi|ton|ta|tes)(?!\\p{L})|(?<!\\p{L})t['’]","iu"),de:new RegExp("(?<!\\p{L})(?:du|dich|dir|dein|deine|deinen|deinem|deiner|deines)(?!\\p{L})","iu"),it:new RegExp("(?<!\\p{L})(?:tu|ti|te|tuo|tua|tuoi|tue)(?!\\p{L})|(?<!\\p{L})(?:sai|noti|scegli|aggiungi|cancelli|cambi|rimetti|conosci|pubblichi|lasci|scrivi|inizi|finisci|ritocchi|provi|lanci|trasformi|tieni|resisti|vuoi|senti|leggi|scorri|fai|spieghi)(?!\\p{L})","iu"),ja:new RegExp("あなた|君|きみ|お前","u"),ko:new RegExp("당신|(?<!\\p{L})너(?:는|의|를|랑|한테|에게)(?!\\p{L})|(?<!\\p{L})네가(?!\\p{L})","u"),zh:new RegExp("你|妳|您","u"),ru:new RegExp("(?<!\\p{L})(?:ты|тебя|тебе|тобой|твой|твоя|твоё|твое|твои|твоего|твоей|твоих|твоим|твоими|твою)(?!\\p{L})|(?<!\\p{L})(?!лишь(?!\\p{L}))\\p{L}+(?:ешь|ёшь|ишь)(?:ся)?(?!\\p{L})","iu"),id:new RegExp("(?<!\\p{L})(?:kamu|kau|anda|dirimu)(?!\\p{L})|\\p{L}{2,}-?mu(?!\\p{L})","iu"),th:new RegExp("คุณ","u")};
const STALK_THIRD_PERSON={tr:new RegExp("\\p{L}yor(?!\\p{L})|(?<!\\p{L})(?:onun|ona|onda|onunla|o)(?!\\p{L})","iu"),en:new RegExp("(?<!\\p{L})(?:they|their|them|this account)(?!\\p{L})","iu"),es:new RegExp("(?<!\\p{L})(?:le|les|su|sus|suyo|suya|esta cuenta|la cuenta)(?!\\p{L})","iu"),pt:new RegExp("(?<!\\p{L})(?:essa conta|dessa conta|nessa conta|a conta|ela|dela)(?!\\p{L})","iu"),ar:new RegExp("هذا الحساب|(?<!\\p{L})ي\\p{L}{2,}","u"),fr:new RegExp("(?<!\\p{L})(?:il|lui|son|sa|ses|ce compte)(?!\\p{L})","iu"),de:new RegExp("(?<!\\p{L})(?:er|ihm|ihn|sein|seine|seinen|seinem|seiner|dieser account|diesem account|dieses profil)(?!\\p{L})","iu"),it:new RegExp("(?<!\\p{L})(?:questo account|l'account|gli|suo|sua|suoi|sue|lo)(?!\\p{L})","iu"),ja:new RegExp("このアカウント|この人|タイプだ|人だ","u"),ko:new RegExp("이 계정|이 사람|타입이에요|사람이에요","u"),zh:new RegExp("這個帳號|這個人","u"),ru:new RegExp("(?<!\\p{L})(?:он|его|ему|им|этот аккаунт|этого аккаунта|у этого аккаунта)(?!\\p{L})","iu"),id:new RegExp("(?<!\\p{L})(?:dia|akun ini|baginya|dengannya)(?!\\p{L})|\\p{L}nya(?!\\p{L})","iu"),th:new RegExp("เขา|บัญชีนี้","u")};
test('FUN Mirror copy is second person and FUN Stalk copy is third person in all 12 locales, both X-native',()=>{
 const c=browser();
 // The patterns are live: they separate the two viewpoints on real words.
 for(const [lang,second,third] of [['tr','yazıyorsun','yazıyor'],['en','your','their'],['de','dein','sein'],['ru','пишешь','пишет'],['zh','你','這個人'],['ja','あなた','この人']]){
  assert.ok(STALK_SECOND_PERSON[lang].test(second)&&!STALK_SECOND_PERSON[lang].test(third),lang+' pattern');
 }
 for(const p of c.FUN_PERSONAS)for(const lang of LOCALES12){
  const copy=p.locales[lang],where=lang+' '+p.id;
  const mirror=copy.tagline+' '+copy.comment,stalk=copy.stalk_tagline+' '+copy.stalk_comment;
  assert.ok(copy.stalk_tagline&&copy.stalk_comment,where+' has Stalk copy');
  assert.notEqual(copy.stalk_comment,copy.comment,where);assert.notEqual(copy.stalk_tagline,copy.tagline,where);
  const address=stalk.match(STALK_SECOND_PERSON[lang]);
  assert.equal(address,null,where+' Stalk addresses the reader: '+(address&&address[0]));
  assert.match(stalk,STALK_THIRD_PERSON[lang],where+' Stalk describes the account from the outside');
  // Japanese and Korean drop the pronoun naturally, so Mirror is only checked where the language marks it.
  if(lang!=='ja'&&lang!=='ko') assert.match(mirror,MIRROR_SECOND_PERSON[lang],where+' Mirror speaks to the user');
  for(const text of [mirror,stalk]){
   const off=text.match(FUN_OFFLINE[lang]);assert.equal(off,null,where+' offline context: '+(off&&off[0]));
   assert.doesNotMatch(text,FUN_CLAIM[lang],where+' claims an analysis');
  }
  assert.ok((copy.stalk_comment.match(lang==='ja'||lang==='zh'?/[^。！？]+[。！？]/g:lang==='th'?/[^ ]+(?: |$)/g:/[^.!?]+[.!?]/g)||[]).length>=2,where+' Stalk comment has 2-4 sentences');
 }
});
test('Stalk cards show the Stalk copy and Mirror cards the Mirror copy, in HTML and PNG',()=>{
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  const seen={mirror:new Map(),stalk:new Map()};
  for(const mode of ['mirror','stalk'])for(let n=0;n<1000&&seen[mode].size<12;n++){const r=c.analyzeFunHandle('alice',mode,n);seen[mode].set(r.persona_id,r);}
  for(const mode of ['mirror','stalk'])for(const [id,r] of seen[mode]){
   const copy=c.FUN_PERSONAS.find(p=>p.id===id).locales[lang];
   const want=mode==='stalk'?[copy.stalk_tagline,copy.stalk_comment]:[copy.tagline,copy.comment];
   const avoid=mode==='stalk'?[copy.tagline,copy.comment]:[copy.stalk_tagline,copy.stalk_comment];
   const html=c.buildIdentityCard(r);
   // Compare the rendered elements exactly: in Korean a Stalk line can contain the Mirror line plus "이 계정은".
   const shown=[html.match(/<p class="idcard-desc">([^<]*)<\/p>/)[1],html.match(/<div class="idcard-quote fun-quote"><p>([^<]*)<\/p>/)[1]];
   assert.deepEqual(shown,want.map(t=>c.esc(t)),lang+' '+mode+' '+id+' shows its own tagline and comment');
   for(const t of avoid) assert.ok(!shown.includes(c.esc(t)),lang+' '+mode+' '+id+' does not show the other mode');
   assert.equal(c.funIdentityComment(r,lang),want[1]);
   const {text}=recorder(c);c.renderIdentityPNG(r);
   const drawn=text.filter(p=>p.x===500&&p.y>500&&p.y<1090).map(p=>p.v).join(lang==='ja'||lang==='zh'?'':' ');
   assert.ok(drawn.includes(want[0])&&drawn.includes(want[1]),lang+' '+mode+' '+id+' PNG copy');
   assert.equal(r.nickname[lang],copy.nickname,'nickname and persona selection unchanged');
  }
  // Persona selection is the same seed logic for both modes; only the presentation differs.
  assert.equal(c.analyzeFunHandle('bob','stalk',4).persona_id,c.FUN_CARD_POOL[c.xhash('fun•stalk•bob•4')%12].id);
 }
});
test('Cloudflare Pages build publishes exactly the static site into dist/, and nothing else',()=>{
 const {execFileSync}=require('node:child_process');
 const out=execFileSync(process.execPath,['scripts/build-pages.mjs'],{encoding:'utf8'});
 assert.match(out,/12 pages, 10 assets/);
 const files=fs.readdirSync('dist').sort();
 assert.deepEqual(files,['admin.html','app.js','auth.html','card.js','config.js','credits.html','index.html','legal.html','legal.js','match.html','mirror.html','partner.html','profile.html','robots.txt','stalk.html','style.css','wrapped-agency.html','wrapped-art.js','wrapped-eclipse.png','wrapped-mp4.js','wrapped.css','wrapped.html','wrapped.js','xora.js']);
 // Assets are copied byte for byte; pages only differ in the content-hash version on each asset reference.
 const crypto=require('node:crypto');const assets=['app.js','xora.js','card.js','config.js','style.css','legal.js','wrapped.js','wrapped.css','wrapped-art.js','wrapped-mp4.js'];
 const ver=Object.fromEntries(assets.map(a=>[a,crypto.createHash('sha256').update(fs.readFileSync(a)).digest('hex').slice(0,10)]));
 const assetRef = new RegExp('\\b(?:href|src)="(' + assets.map(a => a.replace(".","\\.")).join("|") + ')([^"]*)"', 'g');
 const strip=h=>h.replace(assetRef,(all,asset,query)=>query ? all.replace(query,"") : all);
 for(const f of files){
  if(f.endsWith('.png')) { assert.deepEqual(fs.readFileSync('dist/'+f),fs.readFileSync(f));continue; }
  const src=fs.readFileSync(f,'utf8'),out=fs.readFileSync('dist/'+f,'utf8');
  if(!f.endsWith('.html')){assert.equal(out,src,f+' copied byte for byte');continue;}
  const refs=[...out.matchAll(assetRef)];
  assert.ok(refs.length>0,f+' has asset refs');
  for(const [,a,q] of refs) assert.equal(q,'?v='+ver[a],f+' '+a+' carries its content hash');
  assert.equal(strip(out),strip(src),f+' otherwise unchanged');
 }
 // A changed asset gets a new URL on the next build, so a browser-cached older copy is never reused.
 assert.ok(fs.readFileSync('dist/stalk.html','utf8').includes('<script src="card.js?v='+ver['card.js']+'"></script>'),'stalk loads versioned card.js');
 assert.equal(JSON.parse(fs.readFileSync('package.json','utf8')).scripts.build,'node scripts/build-pages.mjs');
 fs.rmSync('dist',{recursive:true,force:true});
});

// ---------------------------------------------------------------------------------------------
// REAL 4:5 share card (1080x1350) on the Sessiz Gözlemci structure: header (XORA REAL, mode, rarity,
// @handle), archetype icon, archetype, short description, 4-6 score bars, XORA analysis box, footer.
// The measurer is font-aware so fitting is exercised.
const arr=x=>JSON.parse(JSON.stringify(x));
const shareCtx=()=>{
 const wide=/[　-ヿ㐀-鿿가-힯＀-￯]/;
 const texts=[];
 const target={font:'10px sans-serif',direction:'ltr',textAlign:'left',
  measureText(v){const m=/(\d+)px/.exec(this.font);const px=m?+m[1]:10;const k=/^(800|900)/.test(this.font)?0.64:0.58;return {width:[...String(v)].reduce((w,ch)=>w+(wide.test(ch)?px:px*k),0)};},
  fillText(v,x,y){texts.push({v:String(v),x,y,font:this.font});},createLinearGradient:()=>({addColorStop(){}})};
 return {ctx:new Proxy(target,{get:(o,k)=>k in o?o[k]:()=>{}}),texts};
};
const tb=(lang,rows)=>rows.map(([key,label,value])=>({key,label:{[lang]:label},value}));
const shareIdentity=(lang,mode,over={})=>({mode,meta:{tier:'real',locale:lang,version:'xora_real_v1',sample_size:25,sample:{analyzed:25,original:12,reply:8,quote:2,repost:3}},handle:'alice',hash:7,rarity:{name:'epic',score:80},
 nickname:{[lang]:'Curious Mind'},tagline:{[lang]:'Questions lead the way. Replies follow soon after. Then another question.'},profile_summary:{[lang]:'Asks open questions.'},
 comment:{mirror:{[lang]:'You open threads with a question. Most posts are your own words. When you quote someone, it is to add a counterpoint.'},stalk:{[lang]:'This account opens threads with a question. Most posts are its own words.'}},
 behavior_signals:{reply_ratio:0.32,original_ratio:0.48,repost_ratio:0.12,quote_ratio:0.08,question_ratio:0.25,emoji_per_post:1.4,avg_text_length:142},
 card:{color:'#7C4DFF',emoji:'🦅',top_behaviors:tb(lang,[['detaycilik','Detail',88],['merak','Curiosity',81],['ozgunluk','Originality',76],['tartisma_enerjisi','Debate',58],['mizah','Humor',44]])},...over});
const shareMatch=(lang,over={})=>({mode:'match',a:'alice',b:'bob',ci:0,overall:77,flirt:58,vibe:81,humor:74,chaos:66,romance:42,rarity:{name:'rare'},
 resA:{handle:'alice',nickname:{[lang]:'Curious Mind'},archetype:{emoji:'⚽'}},resB:{handle:'bob',nickname:{[lang]:'Chatty One'},archetype:{emoji:'💻'}},
 meta:{version:'xora_real_match_v1',tier:'real',locale:lang},ai_comment:{[lang]:'Both of you get to the point. One asks, the other answers.'},...over});
const layoutFor=(c,res)=>{const {ctx}=shareCtx();return c.shareCardLayout(c.shareCardModel(c.cardPresentationCopy(c.realCopyForActiveLang(res))),ctx);};
const drawnOn=(c,res)=>{const {ctx,texts}=shareCtx();c.paintShareCard(ctx,c.shareCardLayout(c.shareCardModel(c.cardPresentationCopy(c.realCopyForActiveLang(res))),ctx));return texts.map(t=>t.v);};
function assertLayoutFits(c,L,where){
 const {ctx}=shareCtx();
 assert.deepEqual({...L.size},{w:1080,h:1350},where+' 4:5 canvas');
 for(const t of L.texts){
  ctx.font=t.font;const w=ctx.measureText(t.text).width;
  assert.ok(w<=t.box.w+0.5,where+' '+t.zone+' text fits its box ('+Math.round(w)+'>'+Math.round(t.box.w)+'): '+t.text);
  const x0=t.align==='center'?t.x-w/2:t.align==='right'?t.x-w:t.x;
  assert.ok(x0>=L.card.x+8&&x0+w<=L.card.x+L.card.w-8,where+' '+t.zone+' inside the card: '+t.text);
 }
 const z=L.zones,lowestIcon=Math.max(...L.icons.map(i=>i.y+i.r));
 assert.ok(lowestIcon<z.title.top&&z.title.bottom<=z.bars.top&&z.bars.bottom<=z.analysis.top&&z.analysis.bottom<=L.footTop-14,where+' icon, title, bars, analysis, footer in order '+JSON.stringify(z));
 assert.ok(L.bars.length<=6,where+' at most six bars');
 // Match and REAL both show the whole analysis; only the font size steps down to fit.
 if(L.insight) assert.ok(L.insight.lines.length>=1,where+' analysis drawn');
 if(L.insight&&L.model.kind==='match'&&!/long$/.test(where)) assert.ok(!L.insight.truncated&&L.insight.sentences===L.insight.total,where+' whole chemistry report on the card');
}
test('REAL share card follows the Sessiz Gözlemci structure with REAL data, rarity and the archetype icon',()=>{
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  const cv={width:0,height:0,getContext:()=>shareCtx().ctx};c.document.createElement=()=>cv;
  c.renderIdentityPNG(shareIdentity(lang,'mirror'));assert.deepEqual([cv.width,cv.height],[1080,1350],lang+' PNG size');
  for(const mode of ['mirror','stalk']){
   const model=arr(c.shareCardModel(shareIdentity(lang,mode))),drawn=drawnOn(c,shareIdentity(lang,mode));
   assert.deepEqual([model.modeLabel,model.handleLine,model.title],[mode.toUpperCase(),'@alice','Curious Mind'],lang+' '+mode);
   assert.deepEqual(model.icons,['🦅'],lang+' '+mode+' archetype icon, not a mode icon');
   assert.equal(model.description,'Questions lead the way. Replies follow soon after.',lang+' description: at most two sentences');
   assert.deepEqual(model.bars.map(b=>[b.label,b.value]),[['Detail',88],['Curiosity',81],['Originality',76],['Debate',58],['Humor',44]],lang+' REAL AI-scored metrics as bars');
   assert.equal(model.boxLabel,mode==='stalk'?'XORA STALK':c.I18N[lang].share_label_mirror,lang+' box label');
   for(const want of ['XORA REAL',mode.toUpperCase(),'@alice','Curious Mind','XORA',c.XORA_PUBLIC_HOST]) assert.ok(drawn.includes(want),lang+' '+mode+' draws '+want);
   assert.ok(drawn.some(v=>v.endsWith(c.t('rarity_epic'))),lang+' rarity');
  }
  assert.equal(c.shareCardModel(shareIdentity(lang,'stalk')).analysis,'This account opens threads with a question. Most posts are its own words.',lang+' Stalk comment');
  // Match: score hero, both handles, one AI icon per account, five compatibility bars, chemistry box.
  const m=arr(c.shareCardModel(shareMatch(lang)));
  assert.deepEqual([m.modeLabel,m.handleLine,m.title,m.description,m.boxLabel],['MATCH','@alice × @bob',c.formatPercent(0.77,lang),c.I18N[lang].match_overall,c.I18N[lang].share_label_match],lang+' Match');
  assert.deepEqual(m.icons,['⚽','💻'],lang+' Match icons');
  assert.deepEqual(m.bars.map(b=>[b.label,b.value]),[['match_vibe',81],['match_humor',74],['match_chaos',66],['match_flirt',58],['match_romance',42]].map(([k,v])=>[c.I18N[lang][k],v]),lang+' Match bars');
  assert.deepEqual(arr(c.shareCardModel(shareMatch(lang,{resA:{},resB:undefined})).icons),['👤','👤'],lang+' Match icon fallback');
 }
});
test('share-card bars and icon: 4-6 real metrics without filler, never a fixed mode icon',()=>{
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  for(const n of [4,5,6]){
   const rows=Array.from({length:n},(_,i)=>['k'+i,'Metric '+i,90-i*10]);
   const L=layoutFor(c,shareIdentity(lang,'mirror',{card:{color:'#0FAFAF',emoji:'🛋️',top_behaviors:tb(lang,rows)}}));
   assert.equal(L.bars.length,n,lang+' '+n+' bars shown as returned');assertLayoutFits(c,L,lang+' '+n+' bars');
   for(const b of L.bars) assert.ok(b.fill===b.bar.value&&b.fill>0,'bar length is the score');
  }
  // Earlier REAL results stored a fixed 🪞/👀; the card never shows those as the archetype icon.
  for(const old of ['🪞','👀','']) assert.deepEqual(arr(c.shareCardModel(shareIdentity(lang,'stalk',{card:{color:'#111',emoji:old,top_behaviors:[]},profile_emoji:old})).icons),['✨'],lang+' '+JSON.stringify(old));
 }
});
test('share card text never overflows its box at 1080x1350, in all 12 locales with long native copy',()=>{
 for(const lang of LOCALES12){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  const personas=c.FUN_PERSONAS.map(p=>p.locales[lang]);
  const longest=f=>personas.map(p=>p[f]).sort((a,b)=>b.length-a.length)[0];
  const nick=longest('nickname')+' '+personas[0].nickname,tag=longest('tagline')+' '+longest('stalk_tagline');
  const comment=longest('comment')+' '+longest('stalk_comment');
  const longBars=tb(lang,personas.slice(0,6).map((p,i)=>['k'+i,p.nickname+' '+p.nickname,95-i*14]));
  for(const mode of ['mirror','stalk']){
   assertLayoutFits(c,layoutFor(c,shareIdentity(lang,mode)),lang+' '+mode);
   assertLayoutFits(c,layoutFor(c,shareIdentity(lang,mode,{handle:'abcdefghijklmno',nickname:{[lang]:nick},tagline:{[lang]:tag},comment:{mirror:{[lang]:comment},stalk:{[lang]:comment}},card:{color:'#7C4DFF',emoji:'🦅',top_behaviors:longBars}})),lang+' '+mode+' long');
  }
  assertLayoutFits(c,layoutFor(c,shareMatch(lang)),lang+' match');
  assertLayoutFits(c,layoutFor(c,shareMatch(lang,{a:'abcdefghijklmno',b:'ponmlkjihgfedcb',overall:100,vibe:0,humor:100,chaos:100,flirt:99,romance:15,ai_comment:{[lang]:comment}})),lang+' match long');
 }
 // A real three-sentence chemistry report reaches the shared image whole, not just its first sentence.
 const c=browser();c.localStorage.setItem(c.LS.lang,'tr');
 const report='Ekrem, maç anında uzun analizlerle gol coşkusunu ve sert itirazları aynı akışta veren yüksek tempolu bir Beşiktaş sesi. Alper\u2019in kendi paylaşımları sahiplenici bir Beşiktaş vurgusu taşırken, sık sık takım gündemi paylaşması ortak futbol eksenini belirginleştiriyor.';
 const L=layoutFor(c,shareMatch('tr',{a:'ekremalpay8',b:'alperbah',ai_comment:{tr:report}}));
 assertLayoutFits(c,L,'tr match report');
 assert.equal(L.insight.sentences,2);
});
test('XORA analysis targets three lines, four only as a fallback, dropping whole sentences first',()=>{
 const c=browser();c.localStorage.setItem(c.LS.lang,'en');
 const {ctx}=shareCtx();
 const s1='You open threads with a question and come back to answer the replies yourself.';
 const s2='Most of your posts are your own words rather than reposts, and you keep them compact.';
 const s3='When you quote someone, it is usually to add a short counterpoint.';
 const fit=c.shareFitInsight(ctx,[s1,s2,s3].join(' '),760,500);
 assert.ok(fit.lines.length<=3,'three lines: '+fit.lines.length);
 assert.equal(fit.lines.join(' '),[s1,s2,s3].slice(0,fit.sentences).join(' '),'whole sentences, nothing cut mid-sentence');
 assert.ok(fit.sentences<3,'the last sentence is dropped rather than going to four lines');
 const long='You '+'keep adding one more careful detail to every thread '.repeat(3).trim()+'.';
 const four=c.shareFitInsight(ctx,long,760,500);assert.equal(four.lines.length,4);assert.ok(!four.truncated);
 const huge=c.shareFitInsight(ctx,long.repeat(4),760,500);assert.ok(huge.lines.length<=4&&huge.truncated&&huge.lines[huge.lines.length-1].endsWith('…'));
 assert.deepEqual(arr(c.shareSentences('質問が多い。答えも早い。')),['質問が多い。','答えも早い。']);
});
test('REAL share card draws the complete 3-6 sentence analysis inside the 4:5 card, with 4-6 bars',()=>{
 const tr=['Hesap, gündeme duygusal tepkiden çok gerekçeli yorumla katılan analitik bir profil çiziyor.','Futbol üzerine yazdıkları taraftar coşkusundan ziyade taktik ve veri odaklı; iddiaları sınayıp gerektiğinde yanıtlarda karşı görüşe net biçimde itiraz ediyor.','Mizahı kuru ve kısa, çoğunlukla ciddi bir tespitin sonuna eklenen tek satırlık bir iğneleme olarak ortaya çıkıyor.','Ekonomi yorumlarında da aynı yöntemi kullanarak günlük fiyat değişimlerini genel tabloyla ilişkilendiriyor.','Seyrek gece paylaşımlarında beliren kişisel ve hafif melankolik ton, hesabın genel olarak mesafeli üslubuyla dikkat çekici bir kontrast oluşturuyor.','Dil gündelik ama özenli; argo yerine kısa ve hedefli cümleleri tercih ediyor.'];
 for(const lang of ['tr','en','ja']){
  const c=browser();c.localStorage.setItem(c.LS.lang,lang);
  for(const n of [3,6]) for(const bars of [4,6]){
   const text=tr.slice(0,n).join(' ');
   const rows=Array.from({length:bars},(_,i)=>['k'+i,'Ayrılık ve Kırgınlık Teması',90-i*8]);
   const res=shareIdentity(lang,'mirror',{nickname:{[lang]:'Gece Kuşu'},tagline:{[lang]:'Geceleri daha çok konuşan bir gözlemci.'},comment:{mirror:{[lang]:text},stalk:{[lang]:text}},card:{color:'#7C4DFF',emoji:'🦉',top_behaviors:tb(lang,rows)}});
   const L=layoutFor(c,res);assertLayoutFits(c,L,lang+' '+n+' sentences '+bars+' bars');
   assert.equal(L.bars.length,bars);assert.equal(L.insight.truncated,false,'nothing cut');assert.equal(L.insight.sentences,n,'every sentence drawn');
   assert.equal(L.insight.lines.join(' ').replace(/\s+/g,' '),text,'the drawn lines are the full analysis');
   assert.ok(L.insight.size>=18,'readable size');
   // The in-app card shows the same full text inside the card and no second panel.
   const html=c.buildIdentityCard(res);
   assert.ok(html.includes(c.esc(text)));assert.doesNotMatch(html,/real-analysis-full/);assert.match(html,/data-layout="4:5"/);
   assert.equal((html.match(/class="idcard /g)||[]).length,1,'one card');
  }
 }
});
test('share-card box labels exist in all 12 locales and the retired share-card copy is gone',()=>{
 const c=browser();
 for(const lang of LOCALES12)for(const k of ['share_label_mirror','share_label_match']) assert.ok(typeof c.I18N[lang][k]==='string'&&c.I18N[lang][k].trim(),lang+' '+k);
 assert.equal(c.I18N.tr.share_label_mirror,'XORA AYNA');assert.equal(c.I18N.tr.share_label_match,'KİMYA RAPORU');
 for(const lang of LOCALES12)for(const k of ['share_measured','share_none','share_case','stalk_t_repost','match_band_strong','share_says_mirror','stat_chars']) assert.equal(c.I18N[lang][k],undefined,lang+' '+k+' removed');
});
test('partner and admin links use the bare site root, never the ref remembered in this browser',()=>{
 const c=browser();
 c.localStorage.setItem(c.LS.referral,JSON.stringify({code:'someone',expires_at:new Date(Date.now()+864e5).toISOString()}));
 assert.match(c.getPublicSiteUrl(),/\?ref=someone$/,'shared card text still carries the arriving ref');
 assert.equal(c.getSiteRoot(),'https://xora.roviaqr.com/');
 for(const f of ['admin.html','partner.html']){const h=fs.readFileSync(f,'utf8');assert.ok(h.includes('getSiteRoot()'),f);assert.ok(!h.includes('getPublicSiteUrl()'),f);}
});
