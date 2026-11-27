const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {edge} = require("./helpers.cjs");
const {setup,q,role,A,B} = require("./db-setup.cjs");

test("Wrapped orders bind an authenticated X identity and cannot be duplicated or forged", async () => {
  const db = await setup();
  try {
    await db.exec("create table auth.identities(user_id uuid, provider text, provider_id text, identity_data jsonb, last_sign_in_at timestamptz)");
    await db.exec(readFileSync("supabase/migrations/20261127120000_xora_wrapped.sql","utf8"));
    await db.exec(readFileSync("supabase/migrations/20261127130000_xora_wrapped_orders.sql","utf8"));
    const createOrder = (owner,handle) => q(db,"select xora_wrapped_create_order($1,$2,'tr') as id",[owner,handle]);
    await assert.rejects(createOrder(A,"alice"),/wrapped_unavailable/);
    await db.exec("update xora_wrapped_settings set live_enabled=true,post_read_cost=5000,user_read_cost=10000,ai_call_ceiling=500000");
    await q(db,"insert into auth.identities values($1,'x','42','{\"preferred_username\":\"Alice\"}',now())",[A]);
    await role(db,"authenticated",A);
    await assert.rejects(createOrder(A,"alice"),/permission denied/);
    await role(db,"service_role");
    await assert.rejects(createOrder(B,"alice"),/wrapped_x_identity_required/);
    await assert.rejects(createOrder(A,"bob"),/wrapped_x_identity_required/);
    const [order] = await createOrder(A,"alice");
    assert.deepEqual(await createOrder(A,"alice"),[order]);
    assert.deepEqual(await q(db,"select profile_id, state, analysis_locale, consent_at is not null as consent from xora_wrapped_jobs"),
      [{profile_id:"42",state:"awaiting_payment",analysis_locale:"tr",consent:true}]);
  } finally { await db.close(); }
});

test("Wrapped date windows respect account age and the current year cutoff", () => {
  const {wrappedWindows} = edge();
  const midyear = wrappedWindows(Date.UTC(2026,6,5), "2026-05-14T18:00:00Z");
  assert.equal(midyear.windows[0].start,Date.parse("2026-05-14T18:00:00Z"));
  assert.ok(midyear.windows.every(w => w.end <= midyear.end));
  assert.equal(wrappedWindows(Date.UTC(2027,4,1)).windows.length,24);
  assert.equal(wrappedWindows(Date.UTC(2027,4,1)).end,Date.UTC(2027,0,1));
});

test("full archive sampling reserves before reads, deduplicates and computes sample-only metrics", async () => {
  const {collectWrapped,wrappedStats} = edge({URLSearchParams});
  let pending = false;
  const calls = [];
  const budget = [];
  const {posts} = await collectWrapped({
    handle:"alice",bearer:"test",now:Date.UTC(2026,1,1),maxPosts:40,
    reserve:async (operation,quota) => {
      pending = true;
      budget.push([operation,quota]);
      return {settle:async actual => assert.ok(actual <= quota)};
    },
    bindProfile:async id => assert.equal(id,"42"),
    transport:async input => {
      assert.ok(pending);
      pending = false;
      const url = new URL(input);
      if (url.pathname.includes("users")) return Response.json({data:{id:"42",protected:false}});
      calls.push(url);
      assert.equal(url.pathname,"/2/tweets/search/all");
      assert.equal(url.searchParams.get("query"),"from:alice -is:retweet");
      const row = {id:"99",author_id:"42",created_at:url.searchParams.get("start_time"),text:"example",public_metrics:{like_count:2}};
      return Response.json({data:[row,row],meta:{result_count:2}});
    }
  });
  assert.deepEqual(budget.map(x => x[0]),["user","posts","posts"]);
  assert.ok(calls.every(url => !url.searchParams.has("expansions")));
  assert.equal(posts.length,1);
  assert.equal(wrappedStats(posts).bestPost.metrics.likes,2);
});

test("Wrapped budget cannot overrun either category and account owners cannot read job internals", async () => {
  const db = await setup();
  try {
    await db.exec(readFileSync("supabase/migrations/20261127120000_xora_wrapped.sql","utf8"));
    const [{id}] = await q(db,"insert into public.xora_wrapped_jobs(owner_id,handle,state,profile_id,consent_at) values($1,'alice','running','42',now()) returning id",[A]);
    await assert.rejects(q(db,"select * from xora_wrapped_reserve($1,'x',1,'user')",[id]),/wrapped_unavailable/);
    await db.exec("update public.xora_wrapped_settings set live_enabled=true,post_read_cost=5000,user_read_cost=10000,ai_call_ceiling=500000");
    await role(db,"service_role");
    await q(db,"select * from xora_wrapped_reserve($1,'x',1,'user')",[id]);
    await q(db,"select * from xora_wrapped_reserve($1,'x',298,'posts')",[id]);
    await q(db,"select * from xora_wrapped_reserve($1,'other',1,'analysis')",[id]);
    await assert.rejects(q(db,"select * from xora_wrapped_reserve($1,'x',1,'posts')",[id]),/wrapped_budget_exceeded/);
    await assert.rejects(q(db,"select * from xora_wrapped_reserve($1,'other',1,'analysis')",[id]),/wrapped_budget_exceeded/);
    const [{id:renamed}] = await q(db,"insert into public.xora_wrapped_jobs(owner_id,handle,state,profile_id,consent_at) values($1,'alice_new','running','42',now()) returning id",[A]);
    await assert.rejects(q(db,"select * from xora_wrapped_reserve($1,'x',1,'user')",[renamed]),/wrapped_budget_exceeded/);
    await role(db,"authenticated",A);
    await assert.rejects(q(db,"select * from xora_wrapped_jobs"),/permission denied/);
    await assert.rejects(q(db,"select * from xora_wrapped_reserve($1,'x',1,'posts')",[id]),/permission denied/);
    const handles = Array.from({length:50},(_,i) => "handle_"+i);
    const [first] = await q(db,"select * from xora_wrapped_request_quote($1)",[handles]);
    const [second] = await q(db,"select * from xora_wrapped_request_quote($1)",[[...handles].reverse()]);
    assert.equal(first.quote_id,second.quote_id);
    assert.equal(first.estimate_cents,40000);
    await role(db,"authenticated",B);
    assert.deepEqual(await q(db,"select * from xora_wrapped_agency_quotes"),[]);
  } finally {await db.close();}
});

test("Wrapped uses verified payment to unlock one job and leaves the wallet ledger intact", async () => {
  const db = await setup();
  try {
    await db.exec(readFileSync("supabase/migrations/20261127120000_xora_wrapped.sql","utf8"));
    await q(db,"insert into xora_wrapped_jobs(owner_id,handle,profile_id,consent_at) values($1,'alice','42',now())",[A]);
    await db.exec("update xora_wrapped_settings set live_enabled=true,post_read_cost=5000,user_read_cost=10000,ai_call_ceiling=500000");
    await role(db,"service_role");
    await assert.rejects(q(db,"select xora_wrapped_begin_checkout($1,'alice',1000)",[B]),/wrapped_payment_unavailable/);
    await assert.rejects(q(db,"select xora_wrapped_begin_checkout($1,'alice',999)",[A]),/wrapped_price_changed/);
    const [{payment}] = await q(db,"select xora_wrapped_begin_checkout($1,'alice',1000) payment",[A]);
    assert.equal(payment.amount,10);
    assert.equal(payment.credits,0);
    await assert.rejects(q(db,"select xora_wrapped_begin_checkout($1,'alice',1000)",[A]),/unique constraint/);
    await q(db,"update xora_wrapped_payments set provider_token='test_token' where id=$1",[payment.id]);
    await assert.rejects(q(db,"select xora_wrapped_settle_checkout($1,'test_token','test_id',9,'USD')",[payment.id]),/payment_mismatch/);
    for (let i=0;i<2;i++) {
      const [{status}] = await q(db,"select xora_wrapped_settle_checkout($1,'test_token','test_id',10,'USD') status",[payment.id]);
      assert.equal(status,"completed");
    }
    assert.deepEqual(await q(db,"select state from xora_wrapped_jobs"),[{state:"ready"}]);
    await db.exec("reset role");
    assert.deepEqual(await q(db,"select credit_balance from users where id=$1",[A]),[{credit_balance:100}]);
    assert.deepEqual(await q(db,"select id from credit_transactions where user_id=$1",[A]),[]);
  } finally {await db.close();}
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
