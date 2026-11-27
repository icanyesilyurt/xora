const START = Date.UTC(2026, 0, 1);
const END = Date.UTC(2027, 0, 1);
type SamplePost = {id:string;text:string;created_at:string|null;type:string};
type WrappedPost = {id:string;text:string;created_at:string;type:"original"|"reply"|"quote";metrics:{likes:number;replies:number;reposts:number;quotes?:number}};

// Samples at most one bounded timeline page per underrepresented quarter.
// Reserve the requested page sizes, including any rejected dated request.
export async function wrappedSample<T extends SamplePost>(
  cached:T[], now:number, cap:number, timeline:(limit:number,window?:{start:number;end:number})=>Promise<T[]|null>
) {
  const end=Math.min(END,Math.floor((now-30000)/1000)*1000);
  const posts=new Map<string,T>();
  let remaining=cap;
  const add=(rows:T[],start=START,stop=end)=>{
    for (const post of rows) {
      const time=Date.parse(post.created_at || "");
      if (/^\d+$/.test(post.id) && time>=start && time<stop && post.type!=="repost" && post.text.trim()) posts.set(post.id,post);
    }
  };
  const sampleEnd=(quarter:number)=>Math.min(end,Date.UTC(2026,(quarter+1)*3,1));
  add(cached);
  const windows=[];
  for (let quarter=0;quarter<4;quarter++) {
    const start=Date.UTC(2026,quarter*3,1), stop=sampleEnd(quarter);
    if (start>=stop) break;
    const inQuarter=[...posts.values()].filter(post=>Date.parse(post.created_at || "")>=start&&Date.parse(post.created_at || "")<stop);
    const days=new Set(inQuarter.map(post=>post.created_at?.slice(0,10)));
    if (inQuarter.length>=6 && days.size>=2) continue;
    windows.push({start,end:stop});
  }
  for (const [index,window] of windows.entries()) {
    if (remaining<5) break;
    const limit=Math.min(40,remaining,Math.max(5,Math.floor((remaining-5)/(windows.length-index))));
    remaining-=limit;
    const rows=await timeline(limit,window);
    if (rows===null) break;
    if (rows.some(post=>Date.parse(post.created_at || "")<window.start || Date.parse(post.created_at || "")>=window.end)) {
      add(rows);
      break;
    }
    add(rows,window.start,window.end);
  }
  if (end>START && remaining>=5 && posts.size<6) add((await timeline(Math.min(40,remaining))) || []);
  return [...posts.values()].sort((a,b)=>Date.parse(a.created_at || "")-Date.parse(b.created_at || ""));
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
