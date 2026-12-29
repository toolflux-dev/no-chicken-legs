/* ---------- helpers + state ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const parseYmd=k=>{const [y,m,d]=k.split("-").map(Number);return new Date(y,m-1,d);};
const addDays=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x;};
const monday=d=>addDays(d,-((d.getDay()+6)%7));
const today=()=>ymd(new Date());
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:0;};
const r1=n=>Math.round(n*10)/10;
const lt=ml=>Math.round(ml/10)/100;
const fmt=n=>Math.round(n).toLocaleString("en-IN");
let me={who:null,logs:{}}, sel=new Date(), tab="day", draft=null, step=0, swapOpen=false, act=null, swapFor=null, pad={}, edit=null, lastSeen=today();
let fday=today(), fq="", fcat="Usual", undo=null, custOpen=false, clearArm=false, bwDraft=null;
const startDate=()=>me.start?parseYmd(me.start):monday(new Date());
const endYmd=()=>addDays(startDate(),12*7-1);
const weekNo=d=>Math.round((monday(d)-monday(startDate()))/(7*864e5))+1;
const PROG=()=>me.prog==="rec"?REC:STD;
function phase(w){
  if(isDeload(w)) return {p:"Easy week",tip:"Half the sets, 70% weight, on purpose."};
  if(me.prog==="rec") return {p:"Recharge",tip:"Stop each set with 2 good reps left."};
  if(w<1) return {p:"Warm-up weeks",tip:"Stop with 3 good reps left."};
  if(w<=4) return {p:"Foundation",tip:"Clean form. Stop with 3 good reps left."};
  if(w<=8) return {p:"Build",tip:"Stop each set with 2 good reps left."};
  if(w<=12) return {p:"Push",tip:"Heaviest weeks. Stop 1–2 reps before failure."};
  return {p:"Bonus round",tip:"Keep beating last time."};
}
function isDeload(w){return me.prog==="rec"?(w>0&&w%4===0):w===9;}
const block=w=>w<1?0:Math.floor((w-1)/3)%3;

/* ---------- persistence ---------- */
function save(){try{localStorage.setItem("ncl_me",JSON.stringify(me));}catch(e){toast("Couldn't save on this phone. Is private browsing on?");}}
function norm(d){
  d.logs=d.logs||{};
  if(d.who&&!d.limits){d.limits=d.track==="back"?["lb","nk","ft"]:[];}
  delete d.track; d.limits=d.limits||[]; d.focus=d.focus||[];
  const RN={wlateral:"lateral",legpressb:"legpress",rope:"pushdown"};
  Object.values(d.logs).forEach(L=>{L.sets=L.sets||{};Object.keys(RN).forEach(o=>{if(L.sets[o]){if(!L.sets[RN[o]])L.sets[RN[o]]=L.sets[o];delete L.sets[o];}});
    Object.values(L.sets).forEach(a=>{for(let i=0;i<a.length;i++)a[i]=a[i]||{};});});
  if(d.who&&!d.start)d.start="2026-11-16";
  d.food=d.food||{};d.water=d.water||{};d.weights=d.weights||{};d.waist=d.waist||{};d.custom=d.custom||[];d.swaps=d.swaps||{};d.plans=d.plans||{};
  return d;
}

/* ---------- body + targets ---------- */
function bodyKg(k){const ds=Object.keys(me.weights).filter(d=>!k||d<=k).sort();return ds.length?me.weights[ds.at(-1)]:(me.wt||70);}
function targets(){
  if(!me.wt||!me.ht||!me.age) return null;
  const kg=bodyKg(), bmi=kg/((me.ht/100)**2);
  const bmr=10*kg+6.25*me.ht-5*me.age+(me.sex==="f"?-161:me.sex==="m"?5:-78);
  const maint=bmr*({desk:1.35,mix:1.45,feet:1.55}[me.life]||1.4)+150;
  let goal=me.goal||"fit",note="";
  if(goal==="lose"&&(me.age<18||bmi<20)){goal="fit";note=me.age<18?"Under 18, so no calorie cut. Eat well, train, and ask a doctor before trying to lose weight.":"Your weight is already on the lean side, so the app won't set a calorie cut.";}
  let k=maint+(goal==="lose"?-Math.min(500,maint*.2):goal==="gain"?250:0)+(note?0:(me.kadj||0));
  k=Math.max(k,bmr,goal==="lose"?1400:0);
  const pk=Math.min(kg,30*((me.ht/100)**2));
  const p=pk*(goal==="fit"?1.6:1.8);
  return {k:Math.round(k/50)*50,p:Math.round(p/5)*5,w:Math.min(4000,Math.round((kg*35+500)/250)*250),maint:Math.round(maint/50)*50,bmr,goal,note};
}
function eaten(k){return (me.food[k]||[]).reduce((a,f)=>({k:a.k+f.k*f.q,p:a.p+f.p*f.q}),{k:0,p:0});}
function regress(pts){const n=pts.length,mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n;let a=0,b=0;pts.forEach(([x,y])=>{a+=(x-mx)*(y-my);b+=(x-mx)**2;});return b?a/b:0;}
function trend(){
  const from=ymd(addDays(new Date(),-20)), ds=Object.keys(me.weights).filter(d=>d>=from).sort();
  if(ds.length<4) return null;
  const t0=parseYmd(ds[0]), pts=ds.map(d=>[(parseYmd(d)-t0)/864e5,me.weights[d]]);
  if(pts.at(-1)[0]<10) return null;
  return r1(regress(pts)*7);
}
function advice(){
  const T=targets(), s=trend(); if(!T||s===null||T.note) return null;
  if(me.adjAt&&(new Date()-parseYmd(me.adjAt))/864e5<14) return null;
  if(T.goal==="lose"){if(s>-0.2)return T.k-150>=T.bmr?{d:-150,t:`Weight is moving ${s>0?"+":""}${s} kg a week. Aim is about −0.5.`}:null;if(s<-1)return{d:150,t:`Dropping ${Math.abs(s)} kg a week. That's too fast and costs you muscle.`};}
  if(T.goal==="gain"){if(s<0.1)return{d:150,t:`Weight is moving ${s>0?"+":""}${s} kg a week. Aim is +0.25 to 0.5.`};if(s>0.7)return{d:-100,t:`Gaining ${s} kg a week. Slightly slower keeps it muscle, not belly.`};}
  return null;
}

/* ---------- sessions ---------- */
const isOk=s=>!!(s&&(s.ok||(s.w&&s.r)));
const oks=(L,k)=>((L&&L.sets&&L.sets[k])||[]).filter(isOk);
function weekPlan(d){return me.plans[ymd(monday(d))]||DEF;}
function sesFor(d){return weekPlan(d)[(d.getDay()+6)%7];}
function effSes(d){const sk=sesFor(d),L=me.logs[ymd(d)];if(me.prog!=="rec"||!L||!L.back||sk==="OFF"||sk==="SAT")return sk;if(L.back==="hi")return "W";if(L.back==="mid"&&(sk==="LA"||sk==="LB"))return "W";return sk;}
function dayHasLog(k){const L=me.logs[k];return !!(L&&(L.done||Object.keys(L.sets||{}).some(x=>oks(L,x).length)));}
function log(k){const L=me.logs[k]||(me.logs[k]={done:false,sets:{},rehab:[]});L.sets=L.sets||{};const d=parseYmd(k);L.session=effSes(d);if(isDeload(weekNo(d))||L.low)L.dl=1;else delete L.dl;return L;}
function range(r){const n=(String(r).match(/\d+/g)||[]).map(Number);return n.length?[n[0],n[1]||n[0]]:[1,1];}
function pickEx(slot,used,b){
  const lim=me.limits, bad=k=>LIB[k].st.filter(x=>lim.includes(x)), sw=me.swaps[slot.k];
  let k=(slot.rot&&slot.rot[b])||slot.k, why="", manual=false;
  if(sw&&LIB[sw]&&!used.has(sw)){k=sw;manual=true;}
  else{
    const from=k, b0=bad(k).length;
    if(b0||used.has(k)){
      const c=[...new Set([slot.k,...(slot.rot||[]),...LIB[k].alts,...LIB[slot.k].alts])].filter(a=>!used.has(a)).map(a=>[a,bad(a).length]).sort((x,y)=>x[1]-y[1]);
      if(c.length&&(used.has(k)||c[0][1]<b0)){k=c[0][0];if(b0)why=`Swapped from ${LIB[from].n} to protect your ${bad(from).map(x=>LIM[x].toLowerCase()).join(" & ")}`;}
    }
  }
  return used.has(k)?null:{k,why,manual};
}
function slotCands(s){return [...new Set([s.k,...(s.rot||[]),...(s.rot||[s.k]).flatMap(r=>LIB[r].alts),me.swaps[s.k]].filter(x=>x&&LIB[x]))];}
/* What was logged always wins over what is planned, so old days never lose sets */
function dayList(d){
  const key=ymd(d), L=me.logs[key], sk=effSes(d), w=weekNo(d), b=block(w), dl=isDeload(w), used=new Set(), P=PROG();
  const slots=[...P[sk].ex];
  if(me.goal==="lose"&&me.prog!=="rec"&&(sk==="UA"||sk==="UB"))slots.push(Z("finish",1,"10 min"));
  const logged=new Set(Object.keys((L&&L.sets)||{}).filter(k=>LIB[k]&&oks(L,k).length)), claim={};
  if(logged.size){
    slots.forEach((s,i)=>{const p=(s.rot&&s.rot[b])||s.k;if(me.swaps[s.k]&&key>=today())return;if(logged.has(p)&&!Object.values(claim).includes(p))claim[i]=p;});
    slots.forEach((s,i)=>{if(claim[i]||(me.swaps[s.k]&&key>=today()))return;const c=slotCands(s).find(k=>logged.has(k)&&!Object.values(claim).includes(k));if(c)claim[i]=c;});
    Object.values(claim).forEach(k=>used.add(k));
  }
  const out=[];
  slots.forEach((s,i)=>{
    let x=claim[i]?{k:claim[i],why:"",manual:me.swaps[s.k]===claim[i]}:pickEx(s,used,b); if(!x)return; used.add(x.k);
    const E=LIB[x.k], focus=me.focus.includes(E.m);
    let n=s.s+(focus&&!E.time?1:0); if(dl&&!E.time)n=Math.ceil(n/2);
    let r=E.r||s.r; if(E.u==="s"&&range(r)[1]<20)r="20–40"+(x.k==="sideplank"?"/side":""); if(!E.u&&!E.time&&(!/\d/.test(r)||(E.m==="core"&&range(r)[0]>=20)))r="8–12"; if(E.u==="rd")r="round"; if(E.u==="trip")r="trip";
    out.push(Object.assign({},E,{k:x.k,base:s.k,s:n,r,side:/side|leg/.test(r),star:!!s.star,c:s.c,focus:focus&&!E.time,why:x.why,manual:x.manual,conflict:E.st.filter(z=>me.limits.includes(z)),cands:slotCands(s)}));
  });
  logged.forEach(k=>{if(!used.has(k)){const E=LIB[k];out.push(Object.assign({},E,{k,base:"x_"+k,s:oks(L,k).length,r:E.r||"8–12",extra:1,conflict:[],cands:[]}));}});
  return out;
}
function lastFor(k,before){
  const ok=Object.keys(me.logs).filter(d=>d<before&&oks(me.logs[d],k).length).sort();
  const full=ok.filter(d=>!me.logs[d].dl), d=(full.length?full:ok).at(-1);
  return d?{d,sets:oks(me.logs[d],k)}:null;
}
const stepOf=e=>e.stp||2.5;
const roundTo=(v,s)=>Math.max(0,Math.round(v/s)*s);
function suggest(e,key){
  const L=me.logs[key], t=oks(L,e.k), prev=lastFor(e.k,key), [lo,hi]=range(e.r), light=isDeload(weekNo(parseYmd(key)))||(L&&L.low);
  const base=e.u==="s"?Math.max(lo,20):lo;
  if(t.length){const s=t.at(-1);return {w:num(s.w),r:num(s.r)||base,tip:""};}
  if(!prev) return {w:e.bw?0:e.w||0,r:base,tip:e.bw?"First time. Go for clean reps.":"First time. This is a light guess, change it."};
  const ws=prev.sets.map(s=>num(s.w)), rs=prev.sets.map(s=>num(s.r)), top=e.assist?Math.min(...ws):Math.max(...ws);
  let w=top, r=rs[0]||base, tip="";
  if(light){w=roundTo(e.assist?w*1.2:w*.7,stepOf(e));r=base;tip="Light today on purpose.";}
  else if(!e.u&&rs.length>=2&&rs.every(x=>x>=hi)){
    if(e.bw)tip=`You hit ${hi} on every set. Slow the lowering to 3 s.`;
    else{w=Math.max(0,w+(e.assist?-1:1)*stepOf(e));r=lo;tip=e.assist?"You earned less help. Assist goes down.":"You hit the top last time. Weight goes up.";}
  } else if(!e.u) tip=`Beat last time: one more rep than ${rs[0]||base}.`;
  return {w,r,tip};
}
/* Energy for one set: body weight x time (about 2.8 METs, rest included) + the work of moving the load at ~20% efficiency */
const ROM={chest:.4,back:.5,shoulders:.45,arms:.3,legs:.45,glutes:.35,core:.3,cardio:.3,mob:0};
function setKcal(e,s,kg){
  if(e.time) return e.met*3.5*kg/200*e.min*(e.rounds?Math.max(1,num(s.r)):1);
  const side=e.side?2:1, reps=num(s.r)||range(e.r)[0];
  const sec=(e.u==="s"?reps*side:e.sec?e.sec:reps*3.5*side)+(e.rest||60);
  const load=e.assist?Math.max(0,kg-num(s.w)):e.bw?kg*(e.bwf||0):num(s.w)*(e.db?2:1);
  const work=e.u?0:load*9.81*(e.rom||ROM[e.m]||.3)*reps*side/.2/4184;
  return (e.u==="trip"?4:2.8)*3.5*kg/200*sec/60+work;
}
function burn(k){const L=me.logs[k];if(!L)return 0;const kg=bodyKg(k);return dayList(parseYmd(k)).reduce((a,e)=>a+oks(L,e.k).reduce((b,s)=>b+setKcal(e,s,kg),0),0);}
function volume(k){const L=me.logs[k];return Object.keys((L&&L.sets)||{}).reduce((a,x)=>{const E=LIB[x];return !E||E.assist||E.u||E.time?a:a+oks(L,x).reduce((b,s)=>b+num(s.w)*num(s.r)*(E.db?2:1),0);},0);}
function estMin(list){return Math.round(list.reduce((a,e)=>a+(e.time?e.min*(e.rounds?8:1):e.s*((e.u==="s"?range(e.r)[0]*(e.side?2:1):e.sec||range(e.r)[1]*3.5*(e.side?2:1))+e.rest*.75)/60),0)/5)*5;}

/* ---------- toast + rest timer ---------- */
function toast(t,u){undo=u||null;$("toast").innerHTML=`<span>${esc(t)}</span>${u?'<button type="button" id="undoBtn">Undo</button>':""}`;$("toast").classList.remove("hidden");clearTimeout(toast.t);toast.t=setTimeout(()=>$("toast").classList.add("hidden"),u?4500:2400);}
let restEnd=0,restTick=null,actx=null;
function beep(){try{if(navigator.vibrate)navigator.vibrate([200,100,200]);[0,.25].forEach(t=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(actx.destination);o.start(actx.currentTime+t);o.stop(actx.currentTime+t+.15);});}catch(_){}}
function rest(sec){if(me.noRest)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();}catch(_){}
  restEnd=Date.now()+sec*1000;clearInterval(restTick);restTick=setInterval(drawRest,250);drawRest();}
function stopRest(){clearInterval(restTick);restEnd=0;$("rest").classList.add("hidden");}
function drawRest(){const s=Math.ceil((restEnd-Date.now())/1000);if(s<=0){const late=s<-5;stopRest();if(!late){beep();toast("Rest over. Next set.");}return;}
  $("rest").classList.toggle("hidden",tab!=="day");$("restT").textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;}

/* ---------- render: shell ---------- */
const VIEWS={day:"dayView",fuel:"fuelView",cal:"calView",stats:"statsView",setup:"setupView"};
const TITLES={day:"Train",fuel:"Fuel",cal:"Calendar",stats:"Progress",setup:"Setup"};
function render(){
  const wiz=!!draft||!me.who;
  $("pickView").classList.toggle("hidden",!wiz);
  Object.entries(VIEWS).forEach(([t,id])=>$(id).classList.toggle("hidden",wiz||t!==tab));
  $("tabs").classList.toggle("hidden",wiz);$("meBtn").classList.toggle("hidden",wiz);
  $("title").textContent=wiz?"Set up":TITLES[tab];
  if(wiz){if(!draft)newDraft();renderWiz();return;}
  $("meBtn").textContent=me.who;
  document.querySelectorAll("#tabs button").forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle("on",on);on?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current");});
  ({day:renderDay,fuel:renderFuel,cal:renderCal,stats:renderStats,setup:renderSetup})[tab]();
}
function go(t){tab=t;swapOpen=false;swapFor=null;edit=null;clearArm=false;if(t==="fuel")fday=today();if(t!=="day")$("rest").classList.add("hidden");render();window.scrollTo(0,0);}

/* ---------- render: setup wizard ---------- */
function newDraft(){draft={who:me.who||"",goal:me.goal||"",sex:me.sex||"",age:me.age||"",ht:me.ht||"",wt:me.wt?bodyKg():"",life:me.life||"",diet:me.diet||"",prog:me.prog||"std",limits:[...(me.limits||[])],limSet:!!me.who,focus:[...(me.focus||[])],start:me.start?"keep":"this"};step=0;}
const chips=(f,opts,multi)=>`<div class="chipset">${opts.map(([v,l,s])=>{const on=multi?(v==="none"?draft.limSet&&!draft[f].length:draft[f].includes(v)):draft[f]===v;return `<button type="button" class="pchip ${s?"wide":""} ${on?"on":""}" data-df="${f}" data-dv="${v}" aria-pressed="${on}">${l}${s?`<small>${s}</small>`:""}</button>`;}).join("")}</div>`;
function renderWiz(){
  const old=!!me.who, f=(id,l,u,mode)=>`<label class="fld" for="d_${id}"><span>${l}</span><i><input id="d_${id}" data-dn="${id}" type="number" inputmode="${mode||"numeric"}" step="any" value="${esc(draft[id])}"><b>${u}</b></i></label>`;
  const pages=[
   `<h2>${old&&!me.goal?"New: food, water, calories and core":"Enter the arena"}</h2><p class="soft">${old?"Your logs are safe. Check three short pages so the numbers fit your body.":"Three short pages. Then you mostly tap."}</p>${old?"":`<label class="ghost" for="importFirst">Used it before? Restore my backup</label><input type="file" id="importFirst" accept=".json,application/json" class="vh">`}
    <label class="fld" for="d_who"><span>Your name</span><input id="d_who" data-dn="who" type="text" maxlength="20" autocomplete="given-name" value="${esc(draft.who)}"></label>
    <h3>Main goal</h3>${chips("goal",[["lose","Lose fat","Smaller belly, keep the muscle"],["gain","Build muscle","Eat a little over, lift heavier"],["fit","Get fit and strong","Hold weight, better numbers"]])}
    <h3>Your body</h3><div class="grid2">${f("age","Age","years")}${f("ht","Height","cm")}${f("wt","Weight","kg","decimal")}</div>
    ${chips("sex",[["m","Male"],["f","Female"],["x","Rather not say"]])}`,
   `<h2>Your day, your plate</h2><h3>Most of your day is</h3>${chips("life",[["desk","Sitting"],["mix","Mixed"],["feet","On my feet all day"]])}
    <h3>You eat</h3>${chips("diet",[["v","Vegetarian"],["e","Veg + eggs"],["n","Everything"]])}
    <h3>Anything that hurts?</h3>${chips("limits",[["none","Nothing"],...Object.entries(LIM)],1)}<p class="soft">Risky moves get swapped for safer ones.</p>`,
   `<h2>Your plan</h2>${chips("prog",[["std","Standard","Six days. Build muscle and strength"],["rec","Recharge","Same days. Back-safe moves, a mobility Wednesday, easy Saturday. For sore backs and tired legs"]])}
    <h3>Grow most <span class="soft">(up to 2, optional)</span></h3>${chips("focus",Object.entries(FOCUS),1)}<p class="soft">These get one extra set. Core is already in every session.</p>
    <h3>Week 1 starts</h3>${chips("start",[...(me.start?[["keep",`Keep ${parseYmd(me.start).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`]]:[]),["this","This Monday"],["next","Next Monday"]])}
    <p class="soft">Not medical advice. Sharp pain, numbness or pain shooting down a leg means stop and see a doctor or physio. If you're pregnant or have a medical condition, ask your doctor for your food numbers. Everything stays on this phone.</p>`];
  $("pickView").innerHTML=`<div class="steps" aria-label="Page ${step+1} of 3">${[0,1,2].map(i=>`<i class="${i<=step?"on":""}"></i>`).join("")}</div>${pages[step]}<div class="wnav">${step?'<button type="button" class="ghost" id="wBack">Back</button>':old?'<button type="button" class="ghost" id="wCancel">Not now</button>':""}<button type="button" class="big" id="wNext">${step<2?"Next":old?"Save":"Let's go"}</button></div>`;
}
function wizCheck(){
  if(step===0){if(!String(draft.who).trim())return "Type your name";if(!draft.goal)return "Pick a goal";const a=num(draft.age),h=num(draft.ht),w=num(draft.wt);if(a<13||a>90)return "Check your age";if(h<120||h>230)return "Height in cm, like 175";if(w<30||w>250)return "Weight in kg, like 78";if(!draft.sex)return "Pick one: male, female or rather not say";}
  if(step===1){if(!draft.life)return "How is most of your day?";if(!draft.diet)return "Pick what you eat";if(!draft.limSet)return "Tick what hurts, or Nothing";}
  return "";
}
function wizSave(){
  const m0=monday(new Date());
  if(me.goal&&me.goal!==draft.goal){me.kadj=0;delete me.adjAt;}
  const w=r1(num(draft.wt)); if(!me.wt||w!==bodyKg())me.weights[today()]=w;
  Object.assign(me,{who:String(draft.who).trim(),goal:draft.goal,sex:draft.sex,age:Math.round(num(draft.age)),ht:Math.round(num(draft.ht)),wt:w,life:draft.life,diet:draft.diet,prog:draft.prog,limits:draft.limits,focus:draft.focus});
  if(draft.start==="this")me.start=ymd(m0);if(draft.start==="next")me.start=ymd(addDays(m0,7));
  draft=null;pad={};save();try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(_){}
  tab="day";sel=new Date();render();window.scrollTo(0,0);
}

/* ---------- render: train ---------- */
function meter(v,t,cls){return `<div class="meter ${cls||""}"><i style="width:${t?Math.min(100,v/t*100):0}%"></i></div>`;}
function fuelStrip(key){
  const T=targets(); if(!T) return `<button type="button" class="strip one" id="needBody">Set your calorie and water targets <b>→</b></button>`;
  const e=eaten(key), w=me.water[key]||0;
  return `<div class="strip"><button type="button" data-go="fuel" aria-label="Open food log"><span>Food / ${fmt(T.k)}</span><b>${fmt(e.k)}</b>${meter(e.k,T.k)}</button><button type="button" data-go="fuel" aria-label="Open food log"><span>Protein / ${T.p}</span><b>${Math.round(e.p)} g</b>${meter(e.p,T.p,"p")}</button><button type="button" data-water="250" data-wk="${key}" aria-label="Add 250 ml water"><span>Tap: +250 ml</span><b>${lt(w)} L</b>${meter(w,T.w,"w")}</button></div>`;
}
const setTxt=(e,s)=>e.u==="rd"?"Done":e.u==="trip"?`${num(s.w)} kg`:e.u==="s"?`${num(s.r)} s`:e.bw?`${num(s.r)}`:`${num(s.w)}×${num(s.r)}`;
function renderDay(){
  const mon=monday(sel), w=weekNo(sel), ph=phase(w), plan=weekPlan(sel), key=ymd(sel), td=today(), sk=effSes(sel), L=me.logs[key]||{}, P=PROG();
  const strip=`<div class="weeknav"><button type="button" id="prevWk" aria-label="Previous week">◀</button><span>Week ${w} · ${ph.p}</span><button type="button" id="nextWk" aria-label="Next week">▶</button></div>
  <div class="days">${plan.map((x,i)=>{const d=addDays(mon,i),k=ymd(d),done=me.logs[k]&&me.logs[k].done;return `<button type="button" data-date="${k}" class="${k===key?"sel":""} ${k===td?"today":""} ${done?"done":""}" aria-label="${DN[d.getDay()]} ${d.getDate()}, ${P[x].name}${done?", done":""}"><b>${DN[d.getDay()]}</b><span>${done?"✓":d.getDate()}</span><small>${ABBR[x]}</small></button>`;}).join("")}</div>`;
  const list=dayList(sel), S0=P[sk];
  const tot=list.reduce((a,e)=>a+e.s,0), got=list.reduce((a,e)=>a+Math.min(e.s,oks(L,e.k).length),0), kc=burn(key);
  const check=me.prog==="rec"&&sesFor(sel)!=="OFF"?`<div class="check"><p>Back this morning, 0 to 10?</p><div class="seg">${[["lo","0–3"],["mid","4–5"],["hi","6+ or tingling"]].map(([v,l])=>`<button type="button" data-back="${v}" class="${L.back===v?"on":""}" aria-pressed="${L.back===v}">${l}</button>`).join("")}</div>${L.back==="mid"?`<p class="soft">Upper body is fine. Leg days switch to Reset.</p>`:L.back==="hi"?`<p class="soft">Reset only. If it lasts 3 days, or numbness spreads or the leg feels weak, see the physio or a doctor.</p>`:""}</div>`:"";
  const hero=`<div class="hero ${sk==="OFF"?"offday":""}">${L.done?'<div class="stamp">Done</div>':""}<h2>${S0.name}</h2>${sk==="OFF"?`<p>${esc(S0.tag)}. Eat your protein, sleep early.</p>`:`<div class="facts"><span><b>${got}/${tot}</b> sets</span><span><b>~${estMin(list)}</b> min</span><span><b>${kc?"~"+fmt(kc):0}</b> kcal burned</span></div>${meter(got,tot,"g")}`}
    <div class="hbtns"><button type="button" class="ghost dark" id="swapSes" aria-expanded="${swapOpen}">${swapOpen?"Close":"Swap session"}</button>${sk==="OFF"?"":`<button type="button" class="ghost dark ${L.low?"on":""}" id="lowBtn" aria-pressed="${!!L.low}">Tired? Go 70%</button>`}</div>${swapOpen?swapPanel(plan,mon,key):""}</div>${sk==="OFF"?"":`<p class="soft">${ph.tip}</p>`}`;
  let first=null; list.forEach(e=>{if(!first&&oks(L,e.k).length<e.s)first=e.base;});
  const open=act===null?(L.done?null:first):act; let core=false;
  const cards=list.map(e=>{let h="";if(e.c&&!core){core=true;h=`<h3 class="sec">Core finisher</h3>`;}return h+card(e,L,key,open===e.base);}).join("");
  const ri=me.prog==="rec"?DAILY10:[...new Set(me.limits.flatMap(x=>REHAB_FOR[x]||[]))].sort((a,b)=>a-b);
  const rd=(L.rehab||[]).filter(i=>ri.includes(i)).length;
  const rehab=ri.length?`<details class="rehab" ${rehab_open?"open":""}><summary><b>${me.prog==="rec"?"10-minute morning block":"Rehab block"}</b><span>${rd}/${ri.length}</span></summary>${ri.map(i=>`<label><input type="checkbox" data-rehab="${i}" ${(L.rehab||[]).includes(i)?"checked":""}> ${esc(REHAB[i])}</label>`).join("")}</details>`:"";
  $("dayView").innerHTML=strip+fuelStrip(key)+check+(me.prog==="rec"?rehab:"")+hero+cards+(me.prog==="rec"?"":rehab)+(sk==="OFF"&&!list.length?"":`<button type="button" class="big ${L.done?"done":""}" id="finish">${L.done?"Done ✓ Tap to undo":"Finish workout"}</button>`);
}
let rehab_open=false;
function swapPanel(plan,mon,key){
  const P=PROG();
  if(dayHasLog(key)) return `<div class="panel"><p>This day has logged sets, so its session is locked.</p><button type="button" class="ghost dark" id="clearDay">${clearArm?"Tap again to erase this day's sets":"Clear this day's sets"}</button></div>`;
  const cur=sesFor(sel);
  return `<div class="panel"><p>It trades places with the day it was on. Each session still happens once this week.</p><div class="opts">${DEF.filter(x=>x!==cur).map(x=>{const dd=addDays(mon,plan.indexOf(x)),busy=dayHasLog(ymd(dd));return `<button type="button" data-swapto="${x}" ${busy?"disabled":""}><b>${esc(P[x].name)}</b><small>${busy?"done on ":"from "}${DN[dd.getDay()]}</small></button>`;}).join("")}</div>${me.plans[ymd(mon)]?`<button type="button" class="link" id="resetWeek">Reset this week's order</button>`:""}</div>`;
}
function card(e,L,key,open){
  const done=oks(L,e.k), full=done.length>=e.s;
  if(e.chk) return `<button type="button" class="row chk ${full?"full":""}" data-one="${e.base}" aria-pressed="${full}"><i class="box">${full?"✓":""}</i><span><b>${esc(e.n)}</b><small>${esc(e.r)} · ${esc(e.cue)}</small></span></button>`;
  const sub=e.time?e.r:e.u==="rd"?`${e.s} rounds`:e.u==="trip"?`${e.s} trips`:`${e.s} × ${e.u==="s"?e.r.replace("/side"," s/side")+(/side/.test(e.r)?"":" s"):e.u==="rd"?"round":e.u==="trip"?"trip":e.r}`;
  if(!open) return `<button type="button" class="row ${full?"full":""}" data-open="${e.base}" aria-expanded="false"><i class="box">${full?"✓":done.length||""}</i><span><b>${esc(e.n)}</b><small>${done.length?done.map(s=>e.time?(e.rounds?`${num(s.r)} rounds`:"Done"):setTxt(e,s)).join(" · "):sub}</small></span><em>${full?"":sub.split(" × ")[0]===sub?"":""}›</em></button>`;
  const pk=key+e.k, ed=edit&&edit.k===e.k?edit.i:null, sg=suggest(e,key);
  if(!pad[pk]) pad[pk]={w:sg.w,r:sg.r};
  const p=pad[pk], prev=lastFor(e.k,key), n=done.length+1;
  const stepper=(f,l,st)=>`<div class="stp"><span id="l_${f}">${l}</span><div><button type="button" data-st="${f}" data-d="${-st}" aria-label="Less ${l}">−</button><input data-pf="${f}" type="number" inputmode="decimal" step="any" value="${p[f]}" aria-labelledby="l_${f}"><button type="button" data-st="${f}" data-d="${st}" aria-label="More ${l}">+</button></div></div>`;
  let body;
  if(e.time) body=(e.rounds?`<div class="steppers">${stepper("r","rounds",1)}</div>`:"")+`<button type="button" class="logb" data-log="1">${full?"Update":"Mark done"}</button>${full?`<button type="button" class="link" data-del="0">Undo this one</button>`:""}`;
  else{
    const cols=[]; if(!e.bw)cols.push(stepper("w",e.assist?"kg of help":e.db?"kg each hand":"kg",stepOf(e))); if(e.u==="s")cols.push(stepper("r",e.side?"seconds a side":"seconds",5)); else if(!e.u)cols.push(stepper("r",e.side?"reps a side":"reps",1));
    body=`${done.length?`<div class="sets">${done.map((s,i)=>`<button type="button" data-ed="${i}" class="${ed===i?"on":""}" aria-label="Edit set ${i+1}">${setTxt(e,s)}</button>`).join("")}</div>`:""}${ed===null&&sg.tip?`<p class="tip">${esc(sg.tip)}</p>`:""}${cols.length?`<div class="steppers">${cols.join("")}</div>`:""}<button type="button" class="logb" data-log="1">${ed!==null?`Save set ${ed+1}`:full?"Log an extra set":`Log set ${n} of ${e.s}`}</button>${ed!==null?`<div class="row2"><button type="button" class="link" data-del="${ed}">Delete set ${ed+1}</button><button type="button" class="link" data-ed="x">Cancel</button></div>`:""}`;
  }
  const flags=(e.focus?`<span class="flag fo">+1 set for your ${esc(FOCUS[e.m]||"").toLowerCase()} focus</span>`:"")+(e.why?`<span class="flag">${esc(e.why)}</span>`:"")+(e.conflict.length?`<span class="flag wa">Loads your ${esc(e.conflict.map(x=>LIM[x].toLowerCase()).join(" & "))}. Go light or swap</span>`:"");
  const opts=e.cands.filter(x=>x!==e.k&&!dayList(sel).some(y=>y.k===x));
  const sw=swapFor===e.base?`<div class="opts one">${opts.map(o=>{const c=LIB[o].st.filter(x=>me.limits.includes(x));return `<button type="button" data-exto="${o}"><b>${esc(LIB[o].n)}</b><small>${c.length?"Loads your "+esc(c.map(x=>LIM[x].toLowerCase()).join(" & ")):esc(LIB[o].cue)}</small></button>`;}).join("")}${me.swaps[e.base]?`<button type="button" data-exreset="1"><b>Back to automatic</b><small>Let the plan choose</small></button>`:""}</div>`:"";
  return `<article class="ex ${full?"full":""}" data-base="${e.base}"><button type="button" class="exh" data-open="${e.base}" aria-expanded="true"><b>${e.star?'<i class="star">★</i> ':""}${esc(e.n)}</b><span>${esc(sub)}</span></button><p class="cue">${esc(e.cue)}</p>${flags?`<div class="flags">${flags}</div>`:""}${prev&&!e.time?`<p class="last">Last time: ${prev.sets.map(s=>setTxt(e,s)).join(" · ")}</p>`:""}${body}${opts.length?`<button type="button" class="link" id="exSw" aria-expanded="${swapFor===e.base}">${swapFor===e.base?"Close":"Swap exercise"}</button>`:""}${sw}</article>`;
}

/* ---------- render: fuel ---------- */
const allowed=f=>me.diet==="v"?f.d==="v":me.diet==="e"?f.d!=="n":true;
const allFoods=()=>[...me.custom.map(c=>({id:"c_"+c.n,n:c.n,por:"your food",k:c.k,p:c.p,c:"Mine",d:"v",mine:1})),...FOODS.filter(allowed)];
function usual(){const c={},from=ymd(addDays(new Date(),-30));Object.entries(me.food).forEach(([d,a])=>{if(d>=from)a.forEach(f=>c[f.i]=(c[f.i]||0)+1);});
  const st=me.diet==="v"?["roti","dal","sabzi","rice","curd","milk","paneer","whey"]:me.diet==="e"?["roti","egg","dal","sabzi","rice","curd","whey","milk"]:["roti","egg","chcurry","dal","rice","sabzi","curd","whey"];
  const ids=[...new Set([...Object.keys(c).sort((a,b)=>c[b]-c[a]),...st])];const A=allFoods();return ids.map(i=>A.find(f=>f.id===i)).filter(Boolean).slice(0,12);}
function foodGrid(){
  const q=fq.trim().toLowerCase(), A=allFoods(), L=q?A.filter(f=>f.n.toLowerCase().includes(q)):fcat==="Usual"?usual():A.filter(f=>f.c===fcat), t=me.food[fday]||[];
  return L.length?L.map(f=>{const x=t.find(y=>y.i===f.id);return `<button type="button" class="food ${x?"on":""}" data-food="${esc(f.id)}"><b>${esc(f.n)}</b><small>${esc(f.por)}</small><span>${fmt(f.k)} kcal · ${r1(f.p)} g</span>${x?`<i>${x.q}</i>`:""}</button>`;}).join(""):`<p class="soft">Nothing called “${esc(fq)}”. Add it below with its calories.</p>`;
}
function gap(T,e){
  const p=T.p-e.p, k=T.k-e.k; if(p<15) return T.goal==="gain"&&k>250?{t:`${fmt(k)} kcal still to eat. Easy ones:`,f:["milk","pb","banana","peanut"]}:null;
  const f=(me.diet==="v"?["whey","soya","paneer","curd"]:me.diet==="e"?["whey","egg","soya","paneer"]:["whey","chicken","egg","fish"]); if(T.goal==="lose")f.sort((a,b)=>{const g=i=>{const x=FOODS.find(z=>z.id===i);return x.p/x.k;};return g(b)-g(a);});
  return {t:`${Math.round(p)} g protein to go. Best options:`,f};
}
function renderFuel(){
  const T=targets(), td=today(), nav=`<div class="weeknav"><button type="button" data-fd="-1" aria-label="Previous day">◀</button><span>${fday===td?"Today":fday===ymd(addDays(new Date(),-1))?"Yesterday":parseYmd(fday).toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})}</span><button type="button" data-fd="1" ${fday>=td?"disabled":""} aria-label="Next day">▶</button></div>`;
  if(!T){$("fuelView").innerHTML=`<div class="hero"><h2>One minute first</h2><p>Your goal, height, weight and age set your calorie, protein and water targets.</p><button type="button" class="big" id="needBody">Set my targets</button></div>`;return;}
  const e=eaten(fday), left=T.k-e.k, w=me.water[fday]||0, t=me.food[fday]||[], yk=ymd(addDays(parseYmd(fday),-1)), y=me.food[yk]||[], b=burn(fday), g=fday===td?gap(T,e):null;
  $("fuelView").innerHTML=nav+`<div class="hero fuel"><div class="bigs"><div><b>${fmt(Math.abs(left))}</b><span>${left>=0?"kcal left":"kcal over"}</span></div><div><b>${Math.max(0,Math.round(T.p-e.p))} g</b><span>${e.p>=T.p?"protein done ✓":"protein left"}</span></div></div>
    <p class="lab"><span>Eaten ${fmt(e.k)}</span><span>Target ${fmt(T.k)}</span></p>${meter(e.k,T.k)}<p class="lab"><span>Protein ${Math.round(e.p)} g</span><span>Target ${T.p} g</span></p>${meter(e.p,T.p,"p")}
    ${b>1?`<p class="soft">Gym burned about ${fmt(b)} kcal. Your target already counts training, so don't eat it back.</p>`:""}${T.note?`<p class="soft">${T.note}</p>`:""}</div>
   ${g?`<div class="gap"><p>${g.t}</p><div>${g.f.slice(0,3).map(i=>{const x=FOODS.find(z=>z.id===i);return `<button type="button" data-food="${i}">+ ${esc(x.n)}</button>`;}).join("")}</div></div>`:""}
   <div class="water"><p><b>${lt(w)} L</b> of ${lt(T.w)} L water</p>${meter(w,T.w,"w")}<div>${[250,500,750].map(m=>`<button type="button" data-water="${m}">+${m} ml</button>`).join("")}<button type="button" data-water="-250" ${w?"":"disabled"} aria-label="Remove 250 ml">−</button></div></div>
   <h3 class="sec">Add food</h3><input id="fq" class="search" type="search" placeholder="Search roti, egg, dosa…" value="${esc(fq)}" aria-label="Search food" autocomplete="off">
   <div class="cats">${["Usual","Meals","Protein","Breakfast","Snacks","Treats",...(me.custom.length?["Mine"]:[])].map(c=>`<button type="button" data-cat="${c}" class="${c===fcat&&!fq?"on":""}" aria-pressed="${c===fcat}">${c}</button>`).join("")}</div>
   <div class="foods" id="foods">${foodGrid()}</div>
   ${y.length?`<button type="button" class="ghost" id="copyY">${t.length?"Add":"Same as"} the day before (${fmt(eaten(yk).k)} kcal)</button>`:""}
   <button type="button" class="ghost" id="custBtn" aria-expanded="${custOpen}">${custOpen?"Close":"Type my own food"}</button>
   ${custOpen?`<div class="cust"><label class="fld" for="c_n"><span>Food</span><input id="c_n" type="text" maxlength="30" value="${esc(fq)}"></label><div class="grid2"><label class="fld" for="c_k"><span>Calories</span><i><input id="c_k" type="number" inputmode="numeric"><b>kcal</b></i></label><label class="fld" for="c_p"><span>Protein</span><i><input id="c_p" type="number" inputmode="decimal"><b>g</b></i></label></div><button type="button" class="logb" id="custAdd">Add and remember it</button></div>`:""}
   ${t.length?`<h3 class="sec">Eaten</h3><div class="eaten">${t.map((f,i)=>`<div><span><b>${esc(f.n)}</b><small>${fmt(f.k*f.q)} kcal · ${r1(f.p*f.q)} g</small></span><button type="button" data-q="-1" data-qi="${i}" aria-label="One less ${esc(f.n)}">−</button><b>${f.q}</b><button type="button" data-q="1" data-qi="${i}" aria-label="One more ${esc(f.n)}">+</button></div>`).join("")}</div>`:""}
   <p class="soft">Food values are typical home portions. Expect them to be off by 10–20%. The weekly weigh-in corrects for that.</p>`;
}

/* ---------- render: progress ---------- */
function lineChart(o,unit){
  const ds=Object.keys(o).sort().slice(-20); if(ds.length<2) return "";
  const v=ds.map(d=>o[d]), lo=Math.min(...v)-.5, hi=Math.max(...v)+.5, t0=+parseYmd(ds[0]), t1=+parseYmd(ds.at(-1)), x=d=>8+(parseYmd(d)-t0)/(t1-t0)*284, y=n=>12+(hi-n)/(hi-lo)*86;
  const sd=d=>parseYmd(d).toLocaleDateString("en-IN",{day:"numeric",month:"short"});
  return `<svg viewBox="0 0 300 124" class="chart" role="img" aria-label="${v[0]} to ${v.at(-1)} ${unit}"><polyline points="${ds.map(d=>x(d).toFixed(1)+","+y(o[d]).toFixed(1)).join(" ")}" fill="none" stroke="var(--blood)" stroke-width="2.5" stroke-linejoin="round"/>${ds.map((d,i)=>`<circle cx="${x(d).toFixed(1)}" cy="${y(o[d]).toFixed(1)}" r="${i===ds.length-1?4.5:2.5}" fill="var(--blood)"/>`).join("")}<text x="8" y="119">${sd(ds[0])}</text><text x="292" y="119" text-anchor="end">${sd(ds.at(-1))}</text></svg>`;
}
function bestSets(){const best={};Object.entries(me.logs).forEach(([d,l])=>Object.keys(l.sets||{}).forEach(k=>{const E=LIB[k];if(!E||E.time||E.u)return;oks(l,k).forEach(s=>{const w=num(s.w),r=num(s.r);if(!w&&!E.bw)return;const sc=E.bw?r:E.assist?-w*100+r:w*100+r;if(!best[k]||sc>best[k].sc)best[k]={sc,w,r,d,k};});}));return best;}
function renderStats(){
  const T=targets(), td=today(), mon=monday(new Date()), wk=[0,1,2,3,4,5,6].map(i=>ymd(addDays(mon,i))), done=Object.keys(me.logs).filter(d=>me.logs[d].done).sort();
  const last7=[6,5,4,3,2,1,0].map(i=>ymd(addDays(new Date(),-i))), fed=last7.filter(d=>d!==td&&(me.food[d]||[]).length), A=advice(), tr=trend();
  const avg=f=>fed.length?fed.reduce((a,d)=>a+f(d),0)/fed.length:0, wb=wk.reduce((a,d)=>a+burn(d),0), wet=last7.filter(d=>me.water[d]);
  if(bwDraft===null)bwDraft=me.weights[td]||bodyKg();
  const mx=T?Math.max(T.k*1.15,...last7.map(d=>eaten(d).k)):1, best=Object.values(bestSets()).sort((a,b)=>LIB[a.k].n.localeCompare(LIB[b.k].n));
  $("statsView").innerHTML=(A?`<div class="hero"><h2>Adjust the food?</h2><p>${A.t}</p><div class="hbtns"><button type="button" class="logb" data-adj="${A.d}">${A.d>0?"Add":"Cut"} ${Math.abs(A.d)} kcal</button><button type="button" class="ghost dark" data-adj="0">Keep it</button></div></div>`:"")+
  `<div class="hero"><h2>Weigh-in</h2><p>Morning, before food. ${tr!==null?`Trend: <b>${tr>0?"+":""}${tr} kg a week</b>.`:"Four weigh-ins over 10 days unlock your trend."}</p><div class="steppers"><div class="stp"><span id="l_bw">kg</span><div><button type="button" data-bw="-0.1" aria-label="Less weight">−</button><input id="bwIn" type="number" inputmode="decimal" step="any" value="${bwDraft}" aria-labelledby="l_bw"><button type="button" data-bw="0.1" aria-label="More weight">+</button></div></div><div class="stp"><span id="l_ws">waist cm, optional</span><div><input id="wsIn" type="number" inputmode="decimal" step="any" value="${me.waist[td]||""}" placeholder="${esc(Object.keys(me.waist).length?me.waist[Object.keys(me.waist).sort().at(-1)]:"–")}" aria-labelledby="l_ws"></div></div></div><button type="button" class="logb" id="bwSave">${me.weights[td]?"Update today":"Save today"}</button>${lineChart(me.weights,"kg")}${Object.keys(me.waist).length>1?`<p class="lab"><span>Waist at the belly button</span></p>${lineChart(me.waist,"cm")}`:""}</div>
  <div class="stats"><div><b>${wk.filter(d=>me.logs[d]&&me.logs[d].done).length}/6</b><span>sessions this week</span></div><div><b>${fmt(wb)}</b><span>kcal burned lifting this week</span></div><div><b>${wet.length?r1(wet.reduce((a,d)=>a+me.water[d],0)/wet.length/1000):0} L</b><span>water a day</span></div></div>
  ${T?`<div class="hero"><h2>Food, last 7 days</h2><p>${fed.length?`Average ${fmt(avg(d=>eaten(d).k))} kcal and ${Math.round(avg(d=>eaten(d).p))} g protein. Target ${fmt(T.k)} and ${T.p} g.`:"Averages start after your first full day of logging."}</p><div class="bars"><u style="bottom:${(T.k/mx*100).toFixed(1)}%"></u>${last7.map(d=>{const v=eaten(d).k;return `<div><i style="height:${(v/mx*100).toFixed(1)}%"></i></div>`;}).join("")}</div><div class="barl">${last7.map(d=>`<span>${DN[parseYmd(d).getDay()]}</span>`).join("")}</div><p class="soft">Dashed line is your target.</p></div>`:""}
  <h3 class="sec">Best lifts</h3>${best.length?`<table><tr><th>Move</th><th>Best</th><th>Date</th></tr>${best.map(r=>`<tr><td>${esc(LIB[r.k].n)}${LIB[r.k].assist?" (less help is better)":""}</td><td>${LIB[r.k].bw?r.r+" reps":`${r.w} kg × ${r.r}`}</td><td>${r.d.slice(8)}/${r.d.slice(5,7)}</td></tr>`).join("")}</table>`:`<p class="soft">No sets logged yet.</p>`}
  <h3 class="sec">Sessions done: ${done.length}</h3>${done.length?`<table><tr><th>Date</th><th>Session</th><th>Burned</th></tr>${done.slice().reverse().slice(0,20).map(d=>{const sk=me.logs[d].session||sesFor(parseYmd(d));return `<tr><td>${DN[parseYmd(d).getDay()]} ${d.slice(8)}/${d.slice(5,7)}</td><td>${esc((PROG()[sk]||STD.OFF).name)}</td><td>~${fmt(burn(d))} kcal</td></tr>`;}).join("")}</table>`:""}
  <p class="soft">Burn is an estimate from your weight, sets, reps, load and rest. Treat it as within about 30%.</p>`;
}

/* ---------- render: calendar ---------- */
let calMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);
function dayStatus(d){const k=ymd(d),L=me.logs[k];if(L&&L.done)return "done";if(dayHasLog(k))return "part";const sk=sesFor(d);if(sk==="OFF"||(sk==="SAT"&&me.prog==="rec"))return "rest";if(d<startDate())return "pre";return k<today()?"miss":"up";}
function renderCal(){
  const y=calMonth.getFullYear(),m=calMonth.getMonth(),first=new Date(y,m,1),n=new Date(y,m+1,0).getDate(),lead=(first.getDay()+6)%7,td=today(),c={done:0,part:0,miss:0},T=targets();
  let h=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=>`<div class="h">${x}</div>`).join("")+"<div></div>".repeat(lead);
  for(let i=1;i<=n;i++){const d=new Date(y,m,i),k=ymd(d),st=dayStatus(d);if(c[st]!==undefined)c[st]++;const a=ABBR[sesFor(d)],p=T&&eaten(k).p>=T.p*.9;h+=`<button type="button" class="${st} ${k===td?"today":""}" data-cal="${k}" aria-label="${i}, ${a}, ${st}${p?", protein target hit":""}"><b>${i}</b><small>${st==="done"?"✓":a}</small>${p?"<i></i>":""}</button>`;}
  const tr=c.done+c.part,pl=tr+c.miss;
  $("calView").innerHTML=`<div class="weeknav"><button type="button" id="calPrev" aria-label="Previous month">◀</button><span>${first.toLocaleString("en-IN",{month:"long",year:"numeric"})}</span><button type="button" id="calNext" aria-label="Next month">▶</button></div><div class="stats"><div><b>${c.done}</b><span>done</span></div><div><b>${c.miss}</b><span>missed</span></div><div><b>${pl?Math.round(tr/pl*100):0}%</b><span>show-up rate</span></div></div><div class="cal">${h}</div><div class="legend"><span><i class="done"></i>Done</span><span><i class="part"></i>Started</span><span><i class="miss"></i>Missed</span><span><i class="rest"></i>Rest</span><span><i class="dotk"></i>Protein hit</span></div><p class="soft">Tap a day to open it. You can fill in a day you forgot.</p>`;
}

/* ---------- render: setup ---------- */
const CODES=["MO","TU","WE","TH","FR","SA"];
const calTime=()=>me.calTime||"07:00";
const pad2=n=>String(n).padStart(2,"0");
const stamp=(d,h,m)=>`${d.getFullYear()}${pad2(d.getMonth()+1)}${pad2(d.getDate())}T${pad2(h)}${pad2(m)}00`;
const until=()=>{const e=endYmd();return `${e.getFullYear()}${pad2(e.getMonth()+1)}${pad2(e.getDate())}T235959Z`;};
function nextDow(i){const t=new Date();t.setHours(0,0,0,0);let d=startDate()>t?startDate():t;while((d.getDay()+6)%7!==i)d=addDays(d,1);return d;}
function icsText(){const [h,m]=calTime().split(":").map(Number),L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//NoChickenLegs//EN","CALSCALE:GREGORIAN"];CODES.forEach((c,i)=>{const d=nextDow(i),e=new Date(d);e.setHours(h,m+15);L.push("BEGIN:VEVENT",`UID:ncl-${c}@nochickenlegs`,`DTSTAMP:${stamp(d,0,0)}`,`DTSTART:${stamp(d,h,m)}`,`DTEND:${stamp(e,e.getHours(),e.getMinutes())}`,`RRULE:FREQ=WEEKLY;BYDAY=${c};UNTIL=${until()}`,"SUMMARY:Gym day - No Chicken Legs","BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:Gym day","TRIGGER:PT0M","END:VALARM","END:VEVENT");});L.push("END:VCALENDAR");return L.join("\r\n");}
function gcal(){const [h,m]=calTime().split(":").map(Number),t=new Date();t.setHours(0,0,0,0);let d=startDate()>t?startDate():t;while(d.getDay()===0)d=addDays(d,1);const e=new Date(d);e.setHours(h,m+15);return "https://calendar.google.com/calendar/render?"+new URLSearchParams({action:"TEMPLATE",text:"Gym day: No Chicken Legs",dates:`${stamp(d,h,m)}/${stamp(e,e.getHours(),e.getMinutes())}`,ctz:Intl.DateTimeFormat().resolvedOptions().timeZone||"Asia/Kolkata",details:location.origin+location.pathname,recur:`RRULE:FREQ=WEEKLY;BYDAY=${CODES.join(",")};UNTIL=${until()}`});}
function download(n,t,ty){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:ty}));a.download=n;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}
function renderSetup(){
  const T=targets();
  $("setupView").innerHTML=`<div class="hero"><h2>${esc(me.who)}</h2>${T?`<p>${{lose:"Losing fat",gain:"Building muscle",fit:"Fit and strong"}[me.goal]} · ${bodyKg()} kg · ${me.prog==="rec"?"Recharge":"Standard"} plan</p><div class="facts"><span><b>${fmt(T.k)}</b> kcal</span><span><b>${T.p} g</b> protein</span><span><b>${lt(T.w)} L</b> water</span></div><p class="soft">You burn about ${fmt(T.maint)} kcal on an average day, training included. These are starting estimates. Weigh in and the app suggests changes.</p>`:""}<button type="button" class="logb" id="editMe">Edit goal, body, limits or plan</button></div>
  <div class="hero"><h2>Rest timer</h2><p>Starts by itself when you log a set.</p><button type="button" class="ghost dark" id="restTog" aria-pressed="${!me.noRest}">${me.noRest?"Off. Turn on":"On. Turn off"}</button></div>
  <div class="hero"><h2>Gym reminder</h2><p>One tap adds Monday to Saturday to Google Calendar, until ${endYmd().toLocaleDateString("en-IN",{day:"numeric",month:"short"})}.</p><label class="fld" for="calTime"><span>Time</span><input type="time" id="calTime" value="${calTime()}"></label><div class="hbtns"><a class="logb" href="${gcal()}" target="_blank" rel="noopener">Add to Google Calendar</a><button type="button" class="ghost dark" id="icsBtn">iPhone calendar file</button></div></div>
  <div class="hero"><h2>Put it on your phone</h2><p><b>Android:</b> Chrome menu, then Add to Home screen.<br><b>iPhone:</b> Safari Share, then Add to Home Screen.</p></div>
  <div class="hero"><h2>Backup</h2><p>Your logs live only on this phone. Clearing browser data erases them.${me.backAt?` Last backup: ${parseYmd(me.backAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}.`:" No backup yet."}</p><div class="hbtns"><button type="button" class="logb" id="exportBtn">Save backup</button><label class="ghost dark" for="importFile">Restore</label><input type="file" id="importFile" accept=".json,application/json" class="vh"></div></div>`;
}

/* ---------- events ---------- */
function curEx(t){const a=t.closest(".ex");return a?dayList(sel).find(e=>e.base===a.dataset.base):null;}
function setQ(k,i,d){const a=me.food[k];a[i].q=r1(a[i].q+d);if(a[i].q<=0)a.splice(i,1);if(!a.length)delete me.food[k];}
function addFood(id){const f=allFoods().find(x=>x.id===id)||FOODS.find(x=>x.id===id);if(!f)return;const k=fday,a=me.food[k]=me.food[k]||[],x=a.find(y=>y.i===id);if(x)x.q=r1(x.q+1);else a.push({i:id,n:f.n,k:f.k,p:f.p,q:1});save();render();toast(`${f.n} added`,()=>{const i=(me.food[k]||[]).findIndex(y=>y.i===id);if(i>-1)setQ(k,i,-1);});}
function addWater(ml,k){me.water[k]=Math.max(0,(me.water[k]||0)+ml);if(!me.water[k])delete me.water[k];save();render();if(ml>0)toast(`+${ml} ml water`,()=>{me.water[k]=Math.max(0,(me.water[k]||0)-ml);});}
function logSet(e){
  const key=ymd(sel),L=log(key),a=L.sets[e.k]=(L.sets[e.k]||[]).filter(isOk),p=pad[key+e.k]||suggest(e,key),before=e.time||e.u?null:bestSets()[e.k];
  const s={ok:true}; if(!e.bw&&!e.time)s.w=String(p.w); if(e.time?e.rounds:!e.u||e.u==="s")s.r=String(p.r);
  if(!e.bw&&!e.time&&!e.assist&&!num(p.w)){if(!a.length)delete L.sets[e.k];toast("Set the weight first");return;}
  if(s.r!==undefined&&!num(s.r)){if(!a.length)delete L.sets[e.k];toast(e.rounds?"How many rounds?":"How many reps?");return;}
  if(e.time){a.length=0;a.push(s);act=null;toast(`${e.n} done`);}
  else if(edit&&edit.k===e.k){a[edit.i]=s;edit=null;delete pad[key+e.k];toast("Set updated");}
  else{a.push(s);const n=a.length;if(n===e.s){act=null;delete pad[key+e.k];}
    const sc=x=>e.bw?num(x.r):e.assist?-num(x.w)*100+num(x.r):num(x.w)*100+num(x.r);
    if(before&&before.d<key&&sc(s)>before.sc)toast(`New best: ${setTxt(e,s)}${e.bw?" reps":""}`);
    rest(isDeload(weekNo(sel))?Math.min(60,e.rest):e.rest);}
  save();render();
  if(act===null&&a.length>=e.s){const x=document.querySelector("#dayView .ex");if(x){const y=x.getBoundingClientRect().top;if(y<0||y>innerHeight*.6)x.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});}}
}
let holdT=null,held=false;
function bump(b){const e=curEx(b);if(!e)return;const p=pad[ymd(sel)+e.k],f=b.dataset.st;p[f]=Math.max(0,r1(num(p[f])+num(b.dataset.d)));const i=b.parentElement.querySelector("input");i.value=p[f];}
document.addEventListener("pointerdown",ev=>{const b=ev.target.closest("[data-st]");if(!b)return;held=false;clearInterval(holdT);clearTimeout(holdT);holdT=setTimeout(()=>{held=true;holdT=setInterval(()=>bump(b),110);},420);});
["pointerup","pointercancel","pointerleave"].forEach(n=>document.addEventListener(n,()=>{clearTimeout(holdT);clearInterval(holdT);}));
document.addEventListener("contextmenu",ev=>{if(ev.target.closest("[data-st]"))ev.preventDefault();});
document.addEventListener("click",ev=>{
  const t=ev.target.closest("button"); if(!t) return; const D=t.dataset, id=t.id, key=ymd(sel);
  if(D.st){if(held){held=false;return;}bump(t);return;}
  if(id==="undoBtn"){const u=undo;$("toast").classList.add("hidden");if(u){u();save();render();}return;}
  if(id==="restSkip"){stopRest();return;} if(id==="restAdd"){restEnd+=15000;drawRest();return;}
  /* wizard */
  if(D.df){const f=D.df,v=D.dv;if(f==="limits"){draft.limSet=true;draft.limits=v==="none"?[]:draft.limits.includes(v)?draft.limits.filter(x=>x!==v):[...draft.limits,v];}else if(f==="focus"){if(draft.focus.includes(v))draft.focus=draft.focus.filter(x=>x!==v);else if(draft.focus.length>=2){toast("Two at most");return;}else draft.focus=[...draft.focus,v];}else draft[f]=v;renderWiz();return;}
  if(id==="wNext"){const m=wizCheck();if(m){toast(m);return;}if(step<2){step++;renderWiz();window.scrollTo(0,0);}else wizSave();return;}
  if(id==="wBack"){step--;renderWiz();window.scrollTo(0,0);return;}
  if(id==="wCancel"){draft=null;me.later=today();save();render();return;}
  if(id==="editMe"||id==="needBody"){newDraft();render();window.scrollTo(0,0);return;}
  if(id==="meBtn"){go("setup");return;}
  if(D.tab){if(D.tab==="day"&&tab!=="day")sel=new Date();go(D.tab);return;}
  if(D.go){const k=key;go("fuel");if(k<=today())fday=k;render();return;}
  /* train */
  if(id==="prevWk"||id==="nextWk"){sel=addDays(sel,id==="prevWk"?-7:7);act=null;swapOpen=false;edit=null;render();return;}
  if(D.date||D.cal){sel=parseYmd(D.date||D.cal);act=null;swapFor=null;edit=null;clearArm=false;if(D.cal)go("day");else render();return;}
  if(D.water){addWater(+D.water,D.wk||fday);return;}
  if(D.back){const L=log(key);L.back=L.back===D.back?undefined:D.back;log(key);act=null;save();render();return;}
  if(id==="lowBtn"){const L=log(key);L.low=!L.low;log(key);pad={};save();render();toast(L.low?"Weights set to 70%. Showing up counts.":"Back to full weight");return;}
  if(id==="swapSes"){swapOpen=!swapOpen;clearArm=false;render();return;}
  if(id==="clearDay"){if(!clearArm){clearArm=true;render();return;}const old=JSON.stringify(me.logs[key]);delete me.logs[key];clearArm=false;pad={};act=null;save();render();toast("Day cleared",()=>{me.logs[key]=JSON.parse(old);});return;}
  if(D.swapto){const mon=monday(sel),plan=[...weekPlan(sel)],i=(sel.getDay()+6)%7,j=plan.indexOf(D.swapto);[plan[i],plan[j]]=[plan[j],plan[i]];me.plans[ymd(mon)]=plan;swapOpen=false;act=null;save();render();toast(`${PROG()[plan[i]].name} today. ${PROG()[plan[j]].name} moved to ${DN[addDays(mon,j).getDay()]}`);return;}
  if(id==="resetWeek"){const mon=monday(sel),pl=weekPlan(sel);if(pl.some((x,i)=>x!==DEF[i]&&dayHasLog(ymd(addDays(mon,i))))){toast("Some moved days already have logs");return;}delete me.plans[ymd(mon)];swapOpen=false;save();render();return;}
  if(D.open){const L=me.logs[key]||{},list=dayList(sel);let f=null;list.forEach(e=>{if(!f&&oks(L,e.k).length<e.s)f=e.base;});const cur=act===null?(L.done?null:f):act;act=cur===D.open?"none":D.open;swapFor=null;edit=null;render();return;}
  if(D.one){const e=dayList(sel).find(x=>x.base===D.one),L=log(key);if(oks(L,e.k).length)delete L.sets[e.k];else L.sets[e.k]=[{ok:true}];save();render();return;}
  if(D.log){logSet(curEx(t));return;}
  if(D.ed){const e=curEx(t);if(D.ed==="x"||(edit&&edit.k===e.k&&edit.i===+D.ed)){edit=null;delete pad[key+e.k];}else{const s=oks(me.logs[key],e.k)[+D.ed];edit={k:e.k,i:+D.ed};pad[key+e.k]={w:num(s.w),r:num(s.r)};act=e.base;}render();return;}
  if(D.del){const e=curEx(t),L=log(key),a=oks(L,e.k),old=[...a];a.splice(+D.del,1);if(a.length)L.sets[e.k]=a;else delete L.sets[e.k];edit=null;delete pad[key+e.k];act=e.base;save();render();toast("Set deleted",()=>{L.sets[e.k]=old;});return;}
  if(id==="exSw"){const e=curEx(t);swapFor=swapFor===e.base?null:e.base;render();return;}
  if(D.exto){const e=curEx(t);me.swaps[e.base]=D.exto;swapFor=null;act=e.base;edit=null;save();render();toast(`${LIB[D.exto].n} from now on`);return;}
  if(D.exreset){const e=curEx(t);delete me.swaps[e.base];swapFor=null;save();render();return;}
  if(id==="finish"){const L=log(key);if(!L.done&&!Object.keys(L.sets).some(k=>oks(L,k).length)){if(!clearArm){clearArm=true;toast("No sets logged yet. Tap again to finish anyway.");return;}}clearArm=false;L.done=!L.done;L.doneAt=L.done?new Date().toISOString():null;stopRest();act=null;save();render();if(L.done){const v=volume(key);toast(`Done. ~${fmt(burn(key))} kcal${v?`, ${fmt(v)} kg moved`:""}`);window.scrollTo(0,0);}return;}
  /* fuel */
  if(D.fd){const n=ymd(addDays(parseYmd(fday),+D.fd));if(n<=today())fday=n;render();return;}
  if(D.food){addFood(D.food);return;}
  if(D.cat){fcat=D.cat;fq="";render();return;}
  if(D.q){setQ(fday,+D.qi,+D.q);save();render();return;}
  if(id==="copyY"){const k=fday,y=me.food[ymd(addDays(parseYmd(k),-1))],old=JSON.stringify(me.food[k]||[]),a=me.food[k]=me.food[k]||[];y.forEach(f=>{const x=a.find(z=>z.i===f.i);if(x)x.q=r1(x.q+f.q);else a.push({...f});});save();render();toast("Copied. Fix what was different.",()=>{me.food[k]=JSON.parse(old);if(!me.food[k].length)delete me.food[k];});return;}
  if(id==="custBtn"){custOpen=!custOpen;render();if(custOpen)$("c_n").focus();return;}
  if(id==="custAdd"){const n=$("c_n").value.trim(),k=Math.round(num($("c_k").value)),p=r1(num($("c_p").value));if(!n){toast("Name the food");return;}if(k<=0||k>5000){toast("Add its calories");return;}me.custom=me.custom.filter(c=>c.n.toLowerCase()!==n.toLowerCase());me.custom.unshift({n,k,p});custOpen=false;fq="";addFood("c_"+n);return;}
  /* progress */
  if(D.bw){bwDraft=r1(num($("bwIn").value)+num(D.bw));$("bwIn").value=bwDraft;return;}
  if(id==="bwSave"){const w=r1(num($("bwIn").value)),c=r1(num($("wsIn").value));if(w<30||w>250){toast("Weight in kg, like 78.4");return;}me.weights[today()]=w;if(c>=40&&c<=200)me.waist[today()]=c;bwDraft=null;save();render();toast("Weigh-in saved");return;}
  if(D.adj){me.kadj=(me.kadj||0)+num(D.adj);me.adjAt=today();save();render();toast(num(D.adj)?`New target: ${fmt(targets().k)} kcal`:"Keeping it. I'll check again in 2 weeks.");return;}
  if(id==="calPrev"||id==="calNext"){calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+(id==="calPrev"?-1:1),1);renderCal();return;}
  /* setup */
  if(id==="restTog"){me.noRest=!me.noRest;if(me.noRest)stopRest();save();render();return;}
  if(id==="icsBtn"){download("no-chicken-legs-reminders.ics",icsText(),"text/calendar");return;}
  if(id==="exportBtn"){me.backAt=today();save();download(`no-chicken-legs-${me.who.toLowerCase().replace(/[^a-z0-9]+/g,"-")}-${today()}.json`,JSON.stringify(me),"application/json");render();toast("Backup saved to your downloads");return;}
});
document.addEventListener("input",ev=>{
  const t=ev.target;
  if(t.dataset.dn){draft[t.dataset.dn]=t.value;return;}
  if(t.id==="fq"){fq=t.value;$("foods").innerHTML=foodGrid();document.querySelectorAll(".cats button").forEach(b=>b.classList.toggle("on",!fq&&b.dataset.cat===fcat));return;}
  if(t.dataset.pf){const e=curEx(t);if(e)pad[ymd(sel)+e.k][t.dataset.pf]=Math.max(0,num(t.value));return;}
  if(t.id==="bwIn"){bwDraft=num(t.value);return;}
});
document.addEventListener("change",ev=>{
  const t=ev.target;
  if(t.dataset.rehab!==undefined){const L=log(ymd(sel)),i=+t.dataset.rehab;L.rehab=L.rehab||[];L.rehab=t.checked?[...new Set([...L.rehab,i])]:L.rehab.filter(x=>x!==i);rehab_open=true;save();render();return;}
  if(t.id==="calTime"){me.calTime=t.value||"07:00";save();render();return;}
  if((t.id==="importFile"||t.id==="importFirst")&&t.files[0]){t.files[0].text().then(x=>{const d=JSON.parse(x);if(!d||!d.logs)throw 0;me=norm(d);pad={};draft=null;if(me.who&&!me.goal)newDraft();save();render();toast("Backup restored");}).catch(()=>toast("That file isn't a tracker backup"));}
});
document.addEventListener("focusin",ev=>{if(ev.target.matches(".stp input"))ev.target.select();});
document.addEventListener("toggle",ev=>{if(ev.target.matches&&ev.target.matches("details.rehab"))rehab_open=ev.target.open;},true);
/* Opened again on a new day: jump to today instead of showing yesterday */
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;if(lastSeen!==today()){lastSeen=today();sel=new Date();fday=today();act=null;pad={};bwDraft=null;if(!draft)render();}});

/* ---------- boot ---------- */
try{const s=JSON.parse(localStorage.getItem("ncl_me")||"null");if(s&&s.logs){me=norm(s);const ct=localStorage.getItem("ncl_time");if(ct&&!me.calTime)me.calTime=ct;}else me=norm(me);}
catch(_){me=norm({who:null,logs:{}});toast("This browser won't save data. Open it in a normal tab.");}
if(me.who&&!me.goal&&!me.later)newDraft();
render();
if(!draft&&me.who){const L=me.logs[today()];if(L&&!L.done&&dayHasLog(today())){const x=document.querySelector("#dayView .ex");if(x)x.scrollIntoView({block:"start"});}}
if("serviceWorker" in navigator&&location.protocol==="https:")navigator.serviceWorker.register("sw.js").catch(()=>{});
