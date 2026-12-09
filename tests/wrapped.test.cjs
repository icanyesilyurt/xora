const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {edge} = require("./helpers.cjs");
const {setup,q,role,A,B} = require("./db-setup.cjs");

test("Wrapped reuses dated REAL cache and fills uncovered quarters within the read cap",async()=>{
  const {wrappedSample}=edge();
  const sample=(id,date,type="original")=>({id:String(id),created_at:date,text:"evidence",type});
  const cached=Array.from({length:6},(_,i)=>sample(i+1,"2026-01-0"+(i+1)+"T12:00:00Z"));
  cached.push(sample(80,"2025-12-02"),sample(81,"2026-04-02","repost"));
  const calls=[];
  const result=await wrappedSample(cached,Date.UTC(2026,10,1),75,async(limit,window)=>{
    calls.push([limit,new Date(window.start).getUTCMonth()]);
    return [sample(100+calls.length,new Date(window.start).toISOString())];
  });
  assert.deepEqual(calls,[[23,3],[23,6],[24,9]]);
  assert.deepEqual([...result].map(row=>row.id),["1","2","3","4","5","6","101","102","103"]);
});

test("Wrapped falls back to the same recent timeline when dated access is rejected",async()=>{
  const {wrappedSample}=edge();
  const calls=[];
  const result=await wrappedSample([],Date.UTC(2026,10,1),55,async(limit,window)=>{
    calls.push([limit,!!window]);
    return window ? null : [{id:"1",created_at:"2026-10-01",text:"actual",type:"original"},
      {id:"2",created_at:"2025-10-01",text:"old",type:"original"}];
  });
  assert.deepEqual(calls,[[12,true],[40,false]]);
  assert.equal(result.length,1);
  assert.equal(result[0].text,"actual");
});

test("Wrapped uses the same debit, saved REAL analysis and idempotent refund",async()=>{
  const db=await setup();
  try{
    for(const name of ["20261127120000_xora_wrapped","20261127130000_xora_wrapped_orders","20261127230000_xora_wrapped_real","20261209020000_xora_admin_wrapped"]){
      await db.exec(readFileSync("supabase/migrations/"+name+".sql","utf8"));
    }
    await db.query("insert into public.xora_admins(user_id) values ($1)",[A]);
    const adminBegin=(user,ref)=>q(db,"select public.xora_begin_admin_wrapped($1,$2,'tr','[\"alice\"]') as value",[user,ref]);
    await role(db,"authenticated",A);
    await assert.rejects(adminBegin(A,"admin-hidden"),/permission denied/);
    await role(db,"service_role");
    await assert.rejects(adminBegin(B,"admin-denied"),/not_admin/);
    const begin=ref=>q(db,"select public.xora_begin_real($1,$2,'wrapped','tr','[\"alice\"]') as value",[A,ref]);
    const complete=(ref,result)=>q(db,"select public.xora_complete_real($1,$2,$3) as value",[A,ref,result]);
    const failed=ref=>q(db,"select public.xora_fail_real($1,$2,'insufficient_posts') as value",[A,ref]);
    const balance=async()=>Number((await q(db,"select credit_balance from public.users where id=$1",[A]))[0].credit_balance);
    assert.equal((await begin("wrapped-ok"))[0].value.balance,70);
    assert.equal((await begin("wrapped-ok"))[0].value.status,"pending");
    const result={meta:{tier:"real",mode:"wrapped"},rarity:{name:"rare"},nickname:{tr:"Dönem Yazarı"}};
    assert.equal((await complete("wrapped-ok",result))[0].value.status,"succeeded");
    assert.equal((await begin("wrapped-ok"))[0].value.status,"succeeded");
    assert.equal((await q(db,"select count(*)::integer n from analyses where analysis_type='wrapped'"))[0].n,1);
    assert.equal((await begin("wrapped-no-posts"))[0].value.balance,40);
    await failed("wrapped-no-posts");
    await failed("wrapped-no-posts");
    assert.equal(await balance(),70);
    assert.deepEqual((await adminBegin(A,"admin-wrapped-fail"))[0].value,{status:"claimed",balance:70});
    assert.equal((await adminBegin(A,"admin-other-tab"))[0].value.status,"pending");
    await failed("admin-wrapped-fail");
    assert.equal((await adminBegin(A,"admin-wrapped-retry"))[0].value.status,"claimed");
    await complete("admin-wrapped-retry",result);
    assert.equal((await adminBegin(A,"admin-wrapped-again"))[0].value.status,"succeeded");
    assert.equal(await balance(),70);
    assert.equal((await q(db,"select count(*)::integer n from credit_transactions where reference like '%admin-wrapped%'"))[0].n,0);
    await assert.rejects(q(db,"select xora_wrapped_create_order($1,'alice','tr')",[A]),/permission denied/);
  }finally{await db.close();}
});

test("Wrapped summarizes four UTC periods and retains uncovered quarters as empty", () => {
  const {wrappedStats} = edge();
  const post = (id,created_at,type,text) => ({id,created_at,type,text,metrics:{likes:1}});
  const rows = [
    post("1","2026-03-31T23:59:59Z","original","abc"),
    post("2","2026-04-01T00:00:00Z","reply","⚡ test"),
    post("3","2026-04-01T00:10:00Z","quote","xy")
  ];
  const {quarters} = wrappedStats(rows,[0,1,-1],["Sinema","Teknoloji"]);
  assert.deepEqual(JSON.parse(JSON.stringify(quarters)), [
    {count:1,avgLength:3,formats:{original:1,reply:0,quote:0},topic:"Sinema"},
    {count:2,avgLength:4,formats:{original:0,reply:1,quote:1},topic:"Teknoloji"},
    {count:0,avgLength:0,formats:{original:0,reply:0,quote:0},topic:null},
    {count:0,avgLength:0,formats:{original:0,reply:0,quote:0},topic:null}
  ]);
});

test("editorial selections preserve exact source text and omit unsupported quotes and quarters", () => {
  const {wrappedEditorial} = edge();
  const text = "İki  boşluk\nve özgün noktalama!";
  const posts = [
    {id:"1",created_at:"2026-01-01T00:00:00Z",text},
    {id:"2",created_at:"2026-01-03T00:00:00Z",text:"ikincisi"},
    {id:"3",created_at:"2026-01-03T12:00:00Z",text:"üçüncüsü"},
    {id:"4",created_at:"2026-01-05T00:00:00Z",text:"dördüncüsü"},
    {id:"5",created_at:"2026-04-01T00:00:00Z",text:"tek örnek"},
    {id:"6",created_at:"2026-01-24T00:00:00Z",text:"x".repeat(241)}
  ];
  const output = wrappedEditorial(posts,[1,0,1,0,1,-1],["Tasarım","Kod"],{
    design_family:"holo", quarters:[{title:"Model başlığı",style:"Teknik",review:"Model yorumu",post_ref:0},{post_ref:4}],
    picks:{funniest:0,creative:0,thoughtful:100,memorable:5,signature:1},period_notes:"Veri yokken üretilmiş özet"
  },(value,max)=>typeof value==="string"&&value.length<=max?value:"");
  assert.equal(output.family,"holo");
  assert.equal(output.periods[0].post.text,text);
  assert.equal(output.periods[1],null);
  assert.equal(output.change,"");
  assert.deepEqual(Array.from(output.picks,pick=>[pick.category,pick.id,pick.text]),[
    ["funniest","1",text],["signature","2","ikincisi"]
  ]);
});
