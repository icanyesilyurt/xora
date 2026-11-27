const START = Date.UTC(2026, 0, 1);
const END = Date.UTC(2027, 0, 1);
const MIN_PAGE = 10;

export function wrappedWindows(now: number, accountCreated?: string) {
  const end = Math.min(END, Math.floor((now - 30000) / 1000) * 1000);
  const earliest = Math.max(START, Math.ceil((Date.parse(accountCreated || "") || START) / 1000) * 1000);
  const windows: Array<{month: number; start: number; end: number; quota: number; token?: string}> = [];
  for (let month = 0; month < 12; month++) {
    const boundaries = [Date.UTC(2026, month, 1), Date.UTC(2026, month, 16), Date.UTC(2026, month + 1, 1)];
    for (let half = 0; half < 2; half++) {
      const start = Math.max(earliest, boundaries[half]);
      const stop = Math.min(end, boundaries[half + 1]);
      if (start < stop) windows.push({ month, start, end: stop, quota: 12 });
    }
  }
  return {end, windows};
}

type WrappedPost = {
  id: string;
  text: string;
  created_at: string;
  lang: string | null;
  type: "original" | "reply" | "quote";
  metrics: { likes: number; replies: number; reposts: number; quotes: number };
};
type Reserve = (operation: "user" | "posts" | "analysis", units: number) =>
  Promise<{ settle: (units: number) => Promise<void> }>;

function wrappedPost(row: any): WrappedPost {
  const references = row.referenced_posts ?? row.referenced_tweets;
  const refs = Array.isArray(references) ? references : [];
  const count = (v: unknown) => Number.isSafeInteger(v) && Number(v) >= 0 ? Number(v) : 0;
  return {
    id: row.id, text: typeof row.text === "string" ? row.text : "", created_at: row.created_at,
    lang: typeof row.lang === "string" ? row.lang : null,
    type: refs.some((r: any) => r.type === "quoted") ? "quote" : refs.some((r: any) => r.type === "replied_to") ? "reply" : "original",
    metrics: {likes: count(row.public_metrics?.like_count), replies: count(row.public_metrics?.reply_count),
      reposts: count(row.public_metrics?.repost_count ?? row.public_metrics?.retweet_count), quotes: count(row.public_metrics?.quote_count)}
  };
}

export async function collectWrapped({
  handle, bearer, now, maxPosts, reserve, bindProfile, transport = fetch
}: {
  handle: string; bearer: string; now: number; maxPosts: number; reserve: Reserve;
  bindProfile: (id: string) => Promise<void>; transport?: typeof fetch;
}) {
  const headers = {Authorization: "Bearer " + bearer};
  const deadline = Date.now() + 70000;
  async function read(path: string) {
    const response = await transport("https://api.x.com/2/" + path, {headers, signal: AbortSignal.timeout(12000)});
    if (response.status === 429) throw new Error("wrapped_rate_limited");
    if (!response.ok) throw new Error("wrapped_x_error");
    const parsed = await response.json();
    if (parsed.errors?.length && parsed.data === undefined) throw new Error("wrapped_x_error");
    return parsed;
  }
  await reserve("user", 1);
  const {data: profile} = await read("users/by/username/" + encodeURIComponent(handle) + "?user.fields=created_at,protected");
  if (!/^\d+$/.test(profile?.id ?? "") || profile?.protected !== false) throw new Error("wrapped_profile_unavailable");
  await bindProfile(profile.id);
  const {end, windows} = wrappedWindows(now, profile.created_at);
  const posts = new Map<string, WrappedPost>();
  let count = 0;
  async function page(window: typeof windows[number], quota: number) {
    if (Date.now() > deadline) throw new Error("wrapped_collection_timeout");
    const charge = await reserve("posts", quota);
    const params = new URLSearchParams({
      query: "from:" + handle + " -is:retweet",
      start_time: new Date(window.start).toISOString(),
      end_time: new Date(window.end).toISOString(),
      max_results: String(quota),
      "tweet.fields": "author_id,created_at,lang,public_metrics,referenced_tweets,withheld"
    });
    if (window.token) params.set("next_token", window.token);
    const envelope = await read("tweets/search/all?" + params);
    const rows = envelope.data ?? [];
    if (!Array.isArray(rows) || rows.length > quota || envelope.errors?.length ||
        !Number.isInteger(envelope.meta?.result_count) || envelope.meta.result_count !== rows.length) {
      throw new Error("wrapped_x_error");
    }
    await charge.settle(rows.length);
    count += rows.length;
    const previousToken = window.token;
    window.token = envelope.meta?.next_token;
    if (window.token === previousToken) window.token = undefined;
    for (const row of rows) {
      const time = Date.parse(row.created_at);
      const refs = row.referenced_posts ?? row.referenced_tweets ?? [];
      if (row.author_id === profile.id && !row.withheld && /^\d+$/.test(row.id) && time >= window.start && time < window.end &&
          Array.isArray(refs) && !refs.some((r: any) => r.type === "retweeted")) {
        posts.set(row.id, wrappedPost(row));
      }
    }
  }
  // Give each half-month a first-round quota before redistributing any unused budget.
  for (const window of windows) {
    const quota = Math.min(window.quota, maxPosts - count);
    if (quota < MIN_PAGE) break;
    await page(window, quota);
  }
  while (maxPosts - count >= MIN_PAGE && windows.some(w => w.token)) {
    for (const window of windows.filter(w => w.token)) {
      const quota = Math.min(24, maxPosts - count);
      if (quota < MIN_PAGE) break;
      const before = count;
      await page(window, quota);
      if (count === before) window.token = undefined;
    }
  }
  return {profile, end, posts: [...posts.values()].sort((a,b) => a.created_at.localeCompare(b.created_at))};
}

export function wrappedStats(posts: WrappedPost[], assignments: number[] = [], topicLabels: string[] = []) {
  const hours = Array<number>(24).fill(0);
  const days = Array<number>(7).fill(0);
  const months = Array<number>(12).fill(0);
  const formats = {original: 0, reply: 0, quote: 0};
  const quarters = Array.from({length:4}, () => ({count:0,characters:0,formats:{original:0,reply:0,quote:0},topics:new Map<number,number>()}));
  const engagement = (p: WrappedPost) => Object.values(p.metrics).reduce((a,b) => a + b, 0);
  for (const [index,post] of posts.entries()) {
    const d = new Date(post.created_at);
    hours[d.getUTCHours()]++;
    days[d.getUTCDay()]++;
    months[d.getUTCMonth()]++;
    formats[post.type]++;
    const quarter = quarters[Math.floor(d.getUTCMonth()/3)];
    quarter.count++;
    quarter.characters += Array.from(post.text).length;
    quarter.formats[post.type]++;
    const topic = assignments[index];
    if (topicLabels[topic]) quarter.topics.set(topic,(quarter.topics.get(topic) ?? 0) + 1);
  }
  const top = posts.reduce<WrappedPost | null>((a,b) => !a || engagement(b) > engagement(a) ? b : a, null);
  return {hours, days, months, formats, quarters:quarters.map(quarter => {
    const first = [...quarter.topics].sort((a,b)=>b[1]-a[1] || a[0]-b[0])[0];
    return {count:quarter.count,avgLength:quarter.count ? Math.round(quarter.characters/quarter.count) : 0,
      formats:quarter.formats,topic:first ? topicLabels[first[0]] : null};
  }), bestPost: top && {id: top.id, date: top.created_at, metrics: top.metrics}};
}

export const WRAPPED_FAMILIES = ["pulse","holo","cinema","pop","editorial","prestige"] as const;
export const WRAPPED_PICKS = ["funniest","creative","thoughtful","memorable","signature"] as const;
export const WRAPPED_MIN_QUARTER = 4;
export const WRAPPED_QUOTE_LIMIT = 240;

// The model can only nominate indexes. The server owns dates, IDs and verbatim quote text.
export function wrappedEditorial(
  posts: WrappedPost[], assignments: number[], labels: string[], raw: any,
  clean: (value: unknown, max: number) => string
) {
  const quarterOf = (post: WrappedPost) => Math.floor(new Date(post.created_at).getUTCMonth()/3);
  const exact = (ref: unknown) => {
    if (!Number.isInteger(ref) || Number(ref) < 0 || Number(ref) >= posts.length) return null;
    const post = posts[Number(ref)];
    if (!post.text.trim() || Array.from(post.text).length > WRAPPED_QUOTE_LIMIT) return null;
    return {id:post.id,date:post.created_at,text:post.text};
  };
  const safe = (value: unknown,max: number) => {
    try { return clean(value,max); } catch { return ""; }
  };
  const periods = Array.from({length:4},(_,quarter) => {
    const refs = posts.flatMap((post,index) => quarterOf(post) === quarter ? [index] : []);
    const days = new Set(refs.map(index => posts[index].created_at.slice(0,10)));
    if (refs.length < WRAPPED_MIN_QUARTER || days.size < 2) return null;
    const counts = new Map<number,number>();
    for (const ref of refs) {
      const topic = assignments[ref];
      if (labels[topic]) counts.set(topic,(counts.get(topic) ?? 0)+1);
    }
    const topics = [...counts].sort((a,b)=>b[1]-a[1] || a[0]-b[0]).slice(0,3)
      .map(([index,count])=>({label:labels[index],count}));
    const draft = Array.isArray(raw?.quarters) ? raw.quarters[quarter] : null;
    const post = refs.includes(draft?.post_ref) ? exact(draft.post_ref) : null;
    return {topics,title:safe(draft?.title,70),style:safe(draft?.style,135),review:safe(draft?.review,220),post};
  });
  const used = new Set<string>();
  const picks = WRAPPED_PICKS.flatMap(category => {
    const post = exact(raw?.picks?.[category]);
    if (!post || used.has(post.id)) return [];
    used.add(post.id);
    return [{category,...post}];
  });
  const family = WRAPPED_FAMILIES.find(key => key === raw?.design_family) ?? "editorial";
  const change = periods.filter(Boolean).length >= 2 ? safe(raw?.period_notes,400) : "";
  return {family,periods,picks,change};
}
