'use strict';
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=864e5, INT=[0,1,3,7,16,35], GOAL=20, TOPIC_TILES=3, LS='knowledge-islands-v1';
const pad=n=>String(n).padStart(2,'0');
const dkey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dkey(new Date());
const pl=(n,w)=>n+' '+w+(n===1?'':'s');
const nid=()=>Math.random().toString(36).slice(2,10);
const COLORS=['#7ee0b5','#ff8fc7','#ffb86b','#8fb3ff','#c9a6ff','#ffe36e','#6fe3ff','#ff7a7a'];
const THEMES={
  mountains:{name:'Mountains and lakes',deco:['pine','mountain','pine','rock','house','pine','mountain'],lake:1},
  forest:{name:'Forest and mushrooms',deco:['tree','mushroom','tree','pine','flower','tree'],lake:1},
  town:{name:'Little town',deco:['house','tree','tower','house','lamp','flower']},
  crystals:{name:'Crystals',deco:['crystal','rock','crystal','pyramid','lamp','rock']},
  harbour:{name:'Harbour and flags',deco:['house','flag','tower','tree','house','lamp'],lake:1}
};
const START=[
 {id:'geo',name:'Geography',color:'#7ee0b5',theme:'mountains',use:['topics','cards'],topics:['Atmosphere and winds','Rivers and coasts','Climate zones','Population and cities'],cards:[
  ['What is a foehn wind?','A warm, dry wind blowing down the sheltered side of a mountain range. The sinking air warms by about 1°C per 100 m.'],
  ['Which way does the Coriolis effect deflect motion in the Northern Hemisphere?','To the right (to the left in the Southern Hemisphere). It is zero at the equator.'],
  ['How high is the noon Sun at an equinox?','h = 90° − φ, where φ is the latitude.'],
  ['What is the dry adiabatic lapse rate?','About 1°C per 100 m.'],
  ['What is the saturated adiabatic lapse rate?','Roughly 0.6°C per 100 m. It varies with temperature and moisture.'],
  ['Where do the trade winds blow from and to?','From the subtropical highs to the equatorial low: from the NE in the Northern Hemisphere, from the SE in the Southern.']]},
 {id:'eng',name:'English',color:'#c9a6ff',theme:'harbour',use:['cards'],cards:[
  ['When do we use the Present Perfect?','When the past has a result now, or to talk about experience. Form: have/has + past participle.'],
  ['“Despite” or “although”?','Despite + noun or -ing form. Although + a full clause.'],
  ['How do you form the second conditional?','If + Past Simple, would + infinitive. For unreal situations now.'],
  ['Make or do: a decision, homework?','Make a decision, do homework.'],
  ['What is “used to” for?','Past habits and states that are now over: I used to play the piano.']]},
 {id:'mat',name:'Maths',color:'#8fb3ff',theme:'crystals',use:['topics','tasks'],topics:['Functions','Sequences','Trigonometry','Probability'],cards:[]},
 {id:'lit',name:'Literature',color:'#ffb86b',theme:'town',use:['topics','tasks','cards'],topics:['Poetry terms','Drama','The novel'],cards:[
  ['Who wrote “Pride and Prejudice”?','Jane Austen.'],
  ['What is an oxymoron?','Two words with opposite meanings put together, e.g. “deafening silence”.'],
  ['What is anaphora?','Repeating the same word or phrase at the start of successive lines or sentences.'],
  ['What is a soliloquy?','A speech in which a character, usually alone on stage, says their thoughts aloud.'],
  ['What is dramatic irony?','When the audience knows something important that a character does not.']]}
];
const KINDS={topics:'Topics',tasks:'Tasks',cards:'Flashcards'};
/* ---------- reading saved data ---------- */
// Saved progress and backup files go through the same check, so older saves keep working
// and nothing unexpected reaches the page.
const num=(v,max=1e6)=>{v=Math.floor(Number(v));return Number.isFinite(v)&&v>0?Math.min(v,max):0};
const str=(v,max)=>typeof v==='string'?v.slice(0,max):'';
const day=v=>Plan.isDay(v)?v:'';
const arr=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];
const dayMap=o=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([k])=>Plan.isDay(k)).map(([k,v])=>[k,num(v)]));
const baseOf=b=>b&&day(b.day)&&day(b.exam)&&Plan.between(b.day,b.exam)>0?{day:b.day,exam:b.exam,left:num(b.left),total:num(b.total)}:undefined;
// Saves made before topics existed have "mode" instead of "use".
function useOf(s){
  if(!s.use||typeof s.use!=='object')return s.mode==='tasks'?{topics:false,tasks:true,cards:false}:{topics:false,tasks:num(s.tasks)>0,cards:true};
  const u={topics:!!s.use.topics,tasks:!!s.use.tasks,cards:!!s.use.cards};return u.topics||u.tasks||u.cards?u:{topics:true,tasks:true,cards:true}}
function normalise(v){
  if(!v||!Array.isArray(v.subjects))throw new Error('format');
  const ids=new Set(),uid=x=>{let id=/^[\w-]{1,40}$/.test(x)?x:nid();while(ids.has(id))id=nid();ids.add(id);return id};
  return{subjects:arr(v.subjects).map((s,i)=>({
      id:uid(s.id),name:str(s.name,40)||'Island',color:/^#[0-9a-f]{6}$/i.test(s.color)?s.color:COLORS[i%COLORS.length],
      theme:Object.hasOwn(THEMES,s.theme)?s.theme:'forest',use:useOf(s),exam:day(s.exam),goal:num(s.goal,99999),
      updated:num(s.updated,1e14),tasks:num(s.tasks),anki:num(s.anki),tday:dayMap(s.tday),
      topics:arr(s.topics).filter(t=>str(t.name,120).trim()).map(t=>({id:uid(t.id),name:str(t.name,120),done:day(t.done)})),
      cards:arr(s.cards).filter(c=>typeof c.q==='string'&&typeof c.a==='string').map(c=>({id:uid(c.id),q:str(c.q,400),a:str(c.a,800),lvl:num(c.lvl,5),due:num(c.due,1e14),known:c.known?1:0,kd:day(c.kd)})),
      base:{topics:baseOf(s.base&&s.base.topics),tasks:baseOf(s.base&&s.base.tasks),cards:baseOf(s.base&&s.base.cards)}})),
    exam:day(v.exam),days:dayMap(v.days),updated:num(v.updated,1e14)};
}
const starter=()=>normalise({subjects:START.map(s=>({...s,use:Object.fromEntries(s.use.map(k=>[k,true])),
  topics:(s.topics||[]).map((name,i)=>({id:s.id+'-t'+i,name})),cards:s.cards.map(([q,a],i)=>({id:s.id+'-'+i,q,a}))}))});
function load(){let raw=null;try{raw=localStorage.getItem(LS);if(raw)return normalise(JSON.parse(raw))}catch(e){try{if(raw)localStorage.setItem(LS+'-unreadable',raw)}catch(_){}}return starter()}
let state=load();
let sel=null;
const sub=id=>state.subjects.find(s=>s.id===id);
const hasC=s=>!!s&&s.use.cards;
const known=s=>s.cards.filter(c=>c.known).length;
const mastered=s=>s.cards.filter(c=>c.lvl>=3).length;
const dueN=s=>hasC(s)?s.cards.filter(c=>c.due<=Date.now()).length:0;
const topicsDone=s=>s.topics.filter(t=>t.done).length;
const tilesOf=s=>7+known(s)+mastered(s)+s.tasks+Math.floor(s.anki/5)+TOPIC_TILES*topicsDone(s);
const todayN=()=>state.days[today()]||0;
function streak(){let n=0;const d=new Date();if(!state.days[dkey(d)])d.setDate(d.getDate()-1);while(state.days[dkey(d)]){n++;d.setDate(d.getDate()-1)}return n}

/* ---------- exam plan ---------- */
const examOf=s=>s.exam||state.exam;
const fmt=d=>{const [y,m,n]=d.split('-').map(Number);return new Date(y,m-1,n).toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
// What is left for this island and how much of it belongs to today. null = no exam ahead.
function planOf(s){
  const exam=examOf(s),t=today();if(!exam)return null;const days=Plan.between(t,exam);if(days<1)return null;
  const n={};
  if(s.use.topics&&s.topics.length)n.topics={left:s.topics.length-topicsDone(s),did:s.topics.filter(x=>x.done===t).length,total:s.topics.length};
  if(s.use.tasks&&s.goal)n.tasks={left:Math.max(0,s.goal-s.tasks),did:Math.min(s.tday[t]||0,s.goal),total:s.goal};
  if(s.use.cards&&s.cards.length)n.cards={left:s.cards.length-known(s),did:s.cards.filter(c=>c.known&&c.kd===t).length,total:s.cards.length};
  const p={exam,days,reviews:hasC(s)?s.cards.filter(c=>c.known&&c.due<=Date.now()).length:0};
  for(const k in n){p[k]=Plan.step(s.base[k],{today:t,exam,...n[k]});s.base[k]=p[k].base}
  p.todo=(p.topics?p.topics.todo:0)+(p.tasks?p.tasks.todo:0)+(p.cards?p.cards.todo:0)+p.reviews;
  p.did=(p.topics?p.topics.did:0)+(p.tasks?p.tasks.did:0)+(p.cards?p.cards.did:0);
  return p;
}
const examText=s=>{const e=examOf(s);if(!e)return'';const d=Plan.between(today(),e);return d>0?`Exam in ${pl(d,'day')} · ${fmt(e)}`:d===0?'Exam today. Good luck!':'Exam date has passed'};
function planParts(s,p){const o=[];
  if(p.topics&&p.topics.todo)o.push(pl(p.topics.todo,'topic'));
  if(p.tasks&&p.tasks.todo)o.push(pl(p.tasks.todo,'task'));
  if(p.cards&&p.cards.todo)o.push(pl(p.cards.todo,'new card'));
  if(p.reviews)o.push(pl(p.reviews,'review'));return o}

/* ---------- saving ---------- */
// Everything stays in this browser (localStorage). There is no server and no account.
let saveFailed=false;
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify(state));saveFailed=false}catch(e){if(!saveFailed){saveFailed=true;setTimeout(()=>toast('Your browser is not saving progress. Make a backup.'),0)}}}
function touch(sid){const now=Date.now(),s=sid&&sub(sid);if(s)s.updated=now;state.updated=now;saveLocal()}

/* ---------- backup ---------- */
function download(name,text,type){const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),10000)}
const readBackup=text=>({...normalise(JSON.parse(text)),updated:Date.now()});

/* ---------- 3D ---------- */
const HAS3D=!!window.THREE;
const isl={};let syncScene=()=>{},focus=()=>{},bumpCam=()=>{};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function hs(str){let h=2166136261;for(const ch of str){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function rnd(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2f);h^=h>>>13;return(h>>>0)/4294967296}
if(HAS3D){
  const T=THREE,SQ=Math.sqrt(3),stage=$('#stage'),canvas=$('#c');
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,antialias:true})}catch(e){renderer=null}
  if(!renderer){stage.insertAdjacentHTML('beforeend','<div id="nogl">This device cannot show 3D graphics. Cards and progress still work.</div>')}
  else{
  renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
  const scene=new T.Scene();scene.background=new T.Color('#151030');scene.fog=new T.Fog('#151030',70,190);
  const cam=new T.PerspectiveCamera(40,1,.1,500);
  scene.add(new T.HemisphereLight('#e3d8ff','#3a2870',.95));
  const sunL=new T.DirectionalLight('#fff1dc',.85);sunL.position.set(25,40,18);scene.add(sunL);
  const fillL=new T.DirectionalLight('#9b7dff',.4);fillL.position.set(-25,-8,-20);scene.add(fillL);
  {const n=700,p=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*2-1,a=Math.random()*6.283,r=160+Math.random()*60,s=Math.sqrt(1-u*u);p[i*3]=r*s*Math.cos(a);p[i*3+1]=r*u;p[i*3+2]=r*s*Math.sin(a)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));scene.add(new T.Points(g,new T.PointsMaterial({color:'#d8ceff',size:.9,fog:false})))}
  const MC={};
  const mat=(c,e)=>MC[c+(e?'e':'')]||(MC[c+(e?'e':'')]=new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.85,metalness:0,emissive:e?c:'#000000',emissiveIntensity:e?.6:0}));
  const flagM=new T.MeshStandardMaterial({color:'#ff7ab6',side:T.DoubleSide,flatShading:true});
  const sh=(h,t)=>'#'+new T.Color(h).lerp(new T.Color(t>0?'#ffffff':'#20124a'),Math.abs(t)).getHexString();
  const G={
    tile:new T.CylinderGeometry(.97,.97,.5,6).translate(0,-.25,0),
    cone:new T.ConeGeometry(.97,1,6).rotateX(Math.PI).translate(0,-.5,0),
    trunk:new T.CylinderGeometry(.07,.1,.4,5).translate(0,.2,0),
    ball:new T.IcosahedronGeometry(.34,0),
    pine:new T.ConeGeometry(.32,.7,6).translate(0,.35,0),
    mount:new T.ConeGeometry(.85,1.5,5).translate(0,.75,0),
    snow:new T.ConeGeometry(.35,.6,5).translate(0,1.2,0),
    box:new T.BoxGeometry(.5,.4,.5).translate(0,.2,0),
    roof:new T.ConeGeometry(.45,.35,4).rotateY(Math.PI/4).translate(0,.575,0),
    tower:new T.CylinderGeometry(.22,.28,1.1,8).translate(0,.55,0),
    troof:new T.ConeGeometry(.32,.5,8).translate(0,1.35,0),
    crys:new T.OctahedronGeometry(.25,0).scale(1,2,1).translate(0,.5,0),
    rock:new T.DodecahedronGeometry(.22,0).translate(0,.1,0),
    stem:new T.CylinderGeometry(.06,.08,.25,6).translate(0,.125,0),
    cap:new T.SphereGeometry(.22,8,4,0,Math.PI*2,0,Math.PI/2).translate(0,.24,0),
    dot:new T.IcosahedronGeometry(.09,0),
    pole:new T.CylinderGeometry(.03,.03,.9,4).translate(0,.45,0),
    flag:new T.PlaneGeometry(.36,.22).translate(.18,.76,0),
    pyr:new T.ConeGeometry(.5,.7,4).translate(0,.35,0),
    beacon:new T.OctahedronGeometry(.42,0).scale(1,1.6,1)
  };
  const HEX=[[0,0]];const DIR=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  for(let k=1;k<=17;k++){let q=-k,r=k;for(let i=0;i<6;i++)for(let j=0;j<k;j++){HEX.push([q,r,k]);q+=DIR[i][0];r+=DIR[i][1]}}
  HEX[0][2]=0;const HEXN=HEX.length;
  const ORD={};
  const order=seed=>ORD[seed]||(ORD[seed]=HEX.map((h,i)=>({h,k:h[2]+(i?rnd(seed,i)*1.5:-9)})).sort((a,b)=>a.k-b.k).map(o=>o.h));
  const pops=[];
  function deco(type,col,r,r2){
    const g=new T.Group(),m=(geo,c,e)=>{const x=new T.Mesh(geo,mat(c,e));g.add(x);return x},leaf=sh(col,-.38);
    switch(type){
      case'tree':m(G.trunk,'#8a5a44');m(G.ball,leaf).position.y=.6;break;
      case'pine':{m(G.trunk,'#8a5a44');m(G.pine,leaf).position.y=.22;const b=m(G.pine,leaf);b.position.y=.55;b.scale.setScalar(.72);break}
      case'mountain':m(G.mount,'#b6aae6');m(G.snow,'#ffffff');break;
      case'house':m(G.box,'#fff7ef');m(G.roof,'#ff7ab6');break;
      case'tower':m(G.tower,'#f3eeff');m(G.troof,sh(col,-.3));break;
      case'crystal':m(G.crys,sh(col,.2),1);break;
      case'rock':m(G.rock,'#a79cd9');break;
      case'mushroom':m(G.stem,'#fff3e6');m(G.cap,'#ff5a7a');break;
      case'flower':for(let i=0;i<5;i++){const d=m(G.dot,['#ffffff','#ffe36e','#ff8fc7','#ffffff','#ffb86b'][i]);d.position.set(Math.cos(i*1.3+r*6)*.4,.08,Math.sin(i*1.3+r*6)*.4)}break;
      case'lamp':m(G.pole,'#4b3d85');m(G.dot,'#ffe36e',1).position.y=.95;break;
      case'pyramid':m(G.pyr,'#ffe2a8');break;
      case'flag':{m(G.pole,'#4b3d85');const f=new T.Mesh(G.flag,flagM);g.add(f);break}
    }
    g.rotation.y=r*6.283;g.position.set((r2-.5)*.45,0,(r-.5)*.45);return g;
  }
  function buildIsland(s,prev){
    const n=Math.min(tilesOf(s),HEXN),seed=hs(s.id),ord=order(seed),th=THEMES[s.theme]||THEMES.forest;
    const g=new T.Group(),top=mat(s.color),side=mat(sh(s.color,.55)),u1=mat('#e9e2ff'),u2=mat('#cbbff4'),water=mat('#62c9ff');
    const now=performance.now();let spin=null;
    for(let i=0;i<n;i++){
      const [q,r,k]=ord[i],h1=rnd(seed,i*3+1),h2=rnd(seed,i*3+2),h3=rnd(seed,i*3+3);
      const t=new T.Group();t.position.set(SQ*(q+r/2),i?Math.floor(h1*3)*.17:.34,1.5*r);
      const lake=i>4&&th.lake&&h2<.09;
      if(lake)t.position.y=0;
      t.add(new T.Mesh(G.tile,lake?[side,water,side]:[side,top,side]));
      const c=new T.Mesh(G.cone,h3>.5?u1:u2);c.position.y=-.5;c.scale.y=.35+h3*1.1+Math.max(0,4-k)*.6;t.add(c);
      if(i===0){const b=new T.Mesh(G.beacon,mat(s.color,1));b.position.y=1.4;t.add(b);spin=b}
      else if(!lake&&h2>.4)t.add(deco(th.deco[Math.floor(rnd(seed,i*3+7)*th.deco.length)],s.color,h3,h1));
      if(prev>0&&i>=prev){t.scale.setScalar(.001);pops.push({o:t,t0:now+(i-prev)*160})}
      g.add(t);
    }
    g.userData={sid:s.id,rad:Math.sqrt(n/3)*1.9+1.6,spin,ph:seed%100};
    return g;
  }
  let worldR=10;const center=new T.Vector3();
  function layout(){
    const subs=state.subjects.filter(s=>isl[s.id]);
    const rs=subs.map(s=>isl[s.id].g.userData.rad);
    if(subs.length===1){isl[subs[0].id].goal.set(0,0,0);worldR=rs[0]}
    else if(subs.length){
      const circ=rs.reduce((a,r)=>a+2*r+5,0),R=Math.max(circ/(2*Math.PI),Math.max(...rs)+4);let acc=0;
      subs.forEach((s,i)=>{const w=2*rs[i]+5,a=(acc+w/2)/circ*Math.PI*2+.4;acc+=w;isl[s.id].goal.set(Math.cos(a)*R,i%2?1.4:-1,Math.sin(a)*R)});
    }
    if(subs.length){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;subs.forEach((s,i)=>{const g=isl[s.id].goal,r=rs[i];x0=Math.min(x0,g.x-r);x1=Math.max(x1,g.x+r);z0=Math.min(z0,g.z-r);z1=Math.max(z1,g.z+r)});
      center.set((x0+x1)/2,0,(z0+z1)/2);worldR=Math.max(x1-x0,z1-z0)/2}
    subs.forEach(s=>{const o=isl[s.id];if(o.fresh){o.cur.copy(o.goal);o.fresh=false}});
  }
  syncScene=()=>{
    for(const id in isl)if(!sub(id)){scene.remove(isl[id].g);delete isl[id]}
    state.subjects.forEach(s=>{
      const n=Math.min(tilesOf(s),HEXN),key=n+s.color+s.theme,o=isl[s.id];
      if(!o||o.key!==key){
        const g=buildIsland(s,o?o.n:0);
        if(o){scene.remove(o.g);o.g=g;o.n=n;o.key=key}else isl[s.id]={g,n,key,goal:new T.Vector3(),cur:new T.Vector3(),fresh:true};
        scene.add(g);
      }
    });
    layout();focus();
  };
  const tgt=new T.Vector3(),tgtGoal=new T.Vector3();let az=.75,pol=.98,dist=60,distGoal=60,lastUser=0;
  focus=()=>{
    const fit=Math.max(1,1.4/Math.max(cam.aspect,.3));
    if(sel&&isl[sel]){tgtGoal.copy(isl[sel].goal);distGoal=(isl[sel].g.userData.rad*2.3+8)*fit}
    else{tgtGoal.copy(center);distGoal=(worldR*1.9+6)*fit}
  };
  const ro=new ResizeObserver(()=>{const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();focus()});ro.observe(stage);
  const pts=new Map();let down=null,pinch0=0,dist0=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  canvas.addEventListener('pointerdown',e=>{
    try{canvas.setPointerCapture(e.pointerId)}catch(_){}
    pts.set(e.pointerId,{x:e.clientX,y:e.clientY});lastUser=performance.now();
    if(pts.size===1)down={x:e.clientX,y:e.clientY,t:performance.now(),moved:0};
    else{const [a,b]=[...pts.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y)||1;dist0=distGoal;if(down)down.moved=99}
  });
  canvas.addEventListener('pointermove',e=>{
    const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;lastUser=performance.now();
    if(pts.size===1){az-=dx*.008;pol=clamp(pol-dy*.006,.3,1.32);if(down)down.moved+=Math.abs(dx)+Math.abs(dy)}
    else if(pts.size===2){const [a,b]=[...pts.values()];distGoal=clamp(dist0*pinch0/(Math.hypot(a.x-b.x,a.y-b.y)||1),6,260)}
  });
  const up=e=>{
    if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);
    if(down&&pts.size===0&&down.moved<8&&performance.now()-down.t<600)pick(e);
    if(pts.size===0)down=null;
  };
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();distGoal=clamp(distGoal*(1+e.deltaY*.0012),6,260);lastUser=performance.now()},{passive:false});
  const ray=new T.Raycaster(),v2=new T.Vector2();
  function pick(e){
    const r=canvas.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(v2,cam);
    const hit=ray.intersectObjects(Object.values(isl).map(o=>o.g),true)[0];
    if(!hit)return;let o=hit.object;while(o&&!(o.userData&&o.userData.sid))o=o.parent;
    if(o)select(o.userData.sid);
  }
  bumpCam=()=>{lastUser=performance.now()-3000};
  const tmp=new T.Vector3();
  function loop(t){
    requestAnimationFrame(loop);if(document.hidden)return;
    if(!reduce&&pts.size===0&&t-lastUser>4000)az+=.0012;
    tgt.lerp(tgtGoal,.07);dist+=(distGoal-dist)*.07;
    cam.position.set(tgt.x+dist*Math.sin(pol)*Math.sin(az),tgt.y+dist*Math.cos(pol),tgt.z+dist*Math.sin(pol)*Math.cos(az));cam.lookAt(tgt);
    for(const id in isl){const o=isl[id],u=o.g.userData;o.cur.lerp(o.goal,.06);o.g.position.set(o.cur.x,o.cur.y+(reduce?0:Math.sin(t*.0007+u.ph)*.3),o.cur.z);if(u.spin&&!reduce)u.spin.rotation.y=t*.0012}
    for(let i=pops.length-1;i>=0;i--){const p=pops[i],k=(t-p.t0)/550;if(k<0)continue;if(k>=1){p.o.scale.setScalar(1);pops.splice(i,1);continue}const c=1.7,x=k-1;p.o.scale.setScalar(Math.max(.001,1+(c+1)*x*x*x+c*x*x))}
    renderer.render(scene,cam);
    const w=stage.clientWidth,h=stage.clientHeight;
    document.querySelectorAll('.lab').forEach(el=>{const o=isl[el.dataset.id];if(!o)return;tmp.copy(o.g.position);tmp.y+=2.4+o.g.userData.rad*.35;tmp.project(cam);
      if(tmp.z>1){el.style.visibility='hidden';return}el.style.visibility='';el.style.transform=`translate(${((tmp.x+1)/2*w).toFixed(1)}px,${((1-tmp.y)/2*h).toFixed(1)}px) translate(-50%,-100%)`});
  }
  syncScene();dist=distGoal;tgt.copy(tgtGoal);requestAnimationFrame(loop);
  }
}else{$('#stage').insertAdjacentHTML('beforeend','<div id="nogl">The 3D graphics did not load. Cards and progress still work.</div>')}

/* ---------- UI ---------- */
function select(id){sel=id||null;arranging=false;renderAll();focus();bumpCam();if(sel)$('#panel').scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})}
function renderAll(){
  const cs=sub(sel),ds=$('#dockStudy'),da=$('#dockAdd'),next=cs&&cs.topics.find(t=>!t.done);
  delete ds.dataset.sid;delete ds.dataset.topic;ds.hidden=false;da.hidden=cs?!hasC(cs):!state.subjects.some(hasC);
  const set=(act,text)=>{ds.dataset.act=act;ds.textContent=text};
  if(cs&&!hasC(cs)){
    if(cs.use.tasks){set('log1','+1 task');ds.dataset.sid=cs.id}
    else if(next){set('topic','Done: '+next.name);ds.dataset.topic=next.id}
    else set('addtopics','+ Topics')}
  else if(!cs&&!state.subjects.some(hasC))ds.hidden=true;
  else{const d=cs?dueN(cs):state.subjects.reduce((a,s)=>a+dueN(s),0);set('study',(cs?'Study: '+cs.name:'Study all cards')+(d?` (${Math.min(d,20)})`:''))}
  renderChips();renderPanel();renderLabels();$('#streak').textContent=pl(streak(),'day');$('#allBtn').hidden=!sel;saveLocal()}
const summary=s=>[s.use.topics&&`${topicsDone(s)}/${pl(s.topics.length,'topic')}`,s.use.tasks&&(s.goal?`${s.tasks}/${pl(s.goal,'task')}`:pl(s.tasks,'task')),s.use.cards&&`${known(s)}/${pl(s.cards.length,'card')}`].filter(Boolean);
function renderLabels(){$('#labels').innerHTML=state.subjects.map(s=>`<button class="lab${sel===s.id?' on':''}" data-sel="${esc(s.id)}" data-id="${esc(s.id)}">${esc(s.name)}<span>${summary(s)[0]}</span></button>`).join('')}
function renderChips(){$('#chips').innerHTML=`<button class="chip${sel?'':' on'}" data-sel="">All</button>`+state.subjects.map(s=>`<button class="chip${sel===s.id?' on':''}" data-sel="${esc(s.id)}" style="--c:${esc(s.color)}"><i></i>${esc(s.name)}</button>`).join('')+`<button class="chip add" data-act="newsub">+ New island</button>`}
const lv=c=>`<span class="lv" aria-label="level ${c.lvl} of 5">${[1,2,3,4,5].map(i=>`<i class="${c.lvl>=i?'f':''}"></i>`).join('')}</span>`;
function renderPanel(){
  const p=$('#panel');
  if(!sel){
    const tk=state.subjects.reduce((a,s)=>a+known(s),0),days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return{k:dkey(d),n:state.days[dkey(d)]||0,l:['Su','Mo','Tu','We','Th','Fr','Sa'][d.getDay()]}}),mx=Math.max(GOAL,...days.map(d=>d.n));
    const plans=state.subjects.map(s=>({s,p:planOf(s)})).filter(x=>x.p).sort((a,b)=>a.p.days-b.p.days),hasPlan=plans.length>0;
    const did=plans.reduce((a,x)=>a+x.p.did,0),todo=plans.reduce((a,x)=>a+x.p.todo,0);
    p.innerHTML=`<div class="wrap2"><div>
      ${todayPlan(plans,did,todo)}
      <h2>Your progress</h2>
      <section class="stats"><div class="hot"><b>${streak()}</b><span>day streak</span></div><div><b>${todayN()}${hasPlan?'':`<small class="muted" style="font-size:18px">/${GOAL}</small>`}</b><span>done today</span></div><div><b>${tk}</b><span>cards learned</span></div></section>
      <h3>Last 7 days</h3>
      <div class="week">${days.map((d,i)=>`<div class="${i===6?'now':''}"><span>${d.n||''}</span><i style="height:${Math.round(d.n/mx*100)}%"></i>${d.l}</div>`).join('')}</div>
    </div><div>
      <h2>Your islands</h2>
      <div class="isl">${state.subjects.map(s=>{
        const act=hasC(s)?`<button class="primary" data-act="study" data-sid="${esc(s.id)}">Study</button>`:s.use.tasks?`<button class="primary" data-act="log1" data-sid="${esc(s.id)}">+1 task</button>`:'';
        return`<div class="rowwrap${act?'':' solo'}"><button class="row" data-sel="${esc(s.id)}" style="--c:${esc(s.color)}"><span class="dot"></span><span><b>${esc(s.name)}</b><small>${summary(s).join(' · ')}</small></span><span class="due">${pl(tilesOf(s),'tile')}</span></button>${act}</div>`}).join('')||'<p class="muted">No islands yet. Add your first one.</p>'}</div>
      <p class="muted" style="font-size:14px">The starter topics and cards are examples. Replace them with your own.</p>
      <div class="ankibox"><p>Have cards in Anki? Bring them here, or send yours to Anki.</p><button data-act="anki">Anki: import and export</button></div>
      <div class="ankibox"><p>Progress is saved only in this browser. Make a backup to keep it safe or move it to another device.</p><button data-act="backup">Make a backup</button><button data-act="restore">Load a backup</button><input type="file" id="bk_file" accept=".json,application/json" hidden></div>
    </div></div>`;
    return;
  }
  const s=sub(sel);if(!s){sel=null;return renderPanel()}
  const k=known(s),t=s.cards.length,d=dueN(s),plan=planOf(s),i=state.subjects.indexOf(s);
  const settings=`<details><summary>Island settings</summary>
      <label for="sname">Name</label><input type="text" id="sname" value="${esc(s.name)}" maxlength="40">
      <label>What is on this island</label>${useBoxes(s.use)}
      <label for="sgoal">Task goal (0 = no goal)</label><input type="number" id="sgoal" min="0" max="99999" inputmode="numeric" value="${s.goal}">
      <label>Position</label><div class="two"><button data-act="mvsub" data-d="-1" ${i===0?'disabled':''}>Move earlier</button><button data-act="mvsub" data-d="1" ${i===state.subjects.length-1?'disabled':''}>Move later</button></div>
      <label>Colour</label><div class="sw">${COLORS.map(c=>`<button data-act="color" data-c="${c}" style="--c:${c}" class="${c===s.color?'on':''}" aria-label="Colour ${c}"></button>`).join('')}</div>
      <label for="stheme">Look</label><select id="stheme">${Object.entries(THEMES).map(([k,v])=>`<option value="${k}"${k===s.theme?' selected':''}>${v.name}</option>`).join('')}</select>
      <button class="danger" data-act="delsub" id="delsub">Delete island</button>
    </details>`;
  p.innerHTML=`<div class="head" style="--c:${esc(s.color)}"><span class="dot"></span><h2>${esc(s.name)}</h2><span class="muted">${pl(tilesOf(s),'tile')}</span></div>
    ${examBox(s,plan)}
    ${settings}
    ${s.use.topics?topicList(s,plan):''}
    ${s.use.tasks?taskBox(s,plan):''}
    ${s.use.cards?`<h3>Flashcards</h3>
    <div class="bar" style="--c:${esc(s.color)}"><i style="width:${t?Math.round(k/t*100):0}%"></i></div>
    <p class="muted" style="margin:6px 0 0">${k} of ${pl(t,'card')} learned · ${mastered(s)} mastered</p>
    <div class="actions"><button class="primary" data-act="study">${d?`Study (${Math.min(d,20)})`:'Extra practice'}</button><button data-act="add">Add a card</button><button data-act="ai">Cards with AI</button><button data-act="anki">Anki</button></div>
    ${t>5?'<input type="search" id="find" placeholder="Search cards" aria-label="Search cards" style="margin-bottom:10px">':''}
    <ul class="cards" style="--c:${esc(s.color)}">${s.cards.map(c=>`<li data-card="${esc(c.id)}" tabindex="0"><b>${esc(c.q)}</b>${lv(c)}<p>${esc(c.a)}</p></li>`).join('')||'<p class="muted">Nothing here yet. Add a card or use AI.</p>'}</ul>
    <details><summary>Reviews done in Anki: ${s.anki}</summary>
      <label for="loganki">How many today? 5 reviews = 1 tile</label>
      <div class="logrow"><input type="number" id="loganki" min="1" max="999" inputmode="numeric" placeholder="e.g. 20"><button data-act="log" data-k="anki">Add</button></div>
    </details>`:''}
`;
}
const useBoxes=u=>`<div class="uses">${Object.entries(KINDS).map(([k,n])=>`<label class="chk"><input type="checkbox" data-use="${k}"${u[k]?' checked':''}> ${n}</label>`).join('')}</div>`;
function todayPlan(plans,did,todo){
  if(!plans.length)return`<div class="ankibox" style="margin:18px 0 0"><p>When is your exam? Set a date and your material is spread over the days that are left.</p><button class="primary" data-act="exams">Set exam date</button></div>`;
  return`<div class="head"><h2>Today's plan</h2><button data-act="exams" style="margin-left:auto">Exam dates</button></div>
    <div class="bar" style="margin:10px 0 6px"><i style="width:${did+todo?Math.round(did/(did+todo)*100):100}%"></i></div>
    <p class="muted" style="margin:0 0 10px">${todo?`${did} of ${did+todo} done`:'All done for today'}</p>
    <div class="isl">${plans.map(({s,p})=>{const o=planParts(s,p);return`<button class="row" data-sel="${esc(s.id)}" style="--c:${esc(s.color)}"><span class="dot"></span><span><b>${esc(s.name)}</b><small>${o.length?o.join(' · '):'Done for today ✓'}</small></span><span class="due">${pl(p.days,'day')} left</span></button>`}).join('')}</div>`}
function examBox(s,p){
  if(!p)return`<div class="ankibox" style="margin-top:14px"><p>${examOf(s)?examText(s):'Set an exam date to get a plan for each day.'}</p><button data-act="exams">${examOf(s)?'Change date':'Set exam date'}</button></div>`;
  const o=planParts(s,p),pace=[p.topics&&p.topics.left&&`topics: ${Plan.pace(p.topics.left,p.days)}`,p.tasks&&p.tasks.left&&`tasks: ${Plan.pace(p.tasks.left,p.days)}`,p.cards&&p.cards.left&&`new cards: ${Plan.pace(p.cards.left,p.days)}`].filter(Boolean);
  return`<div class="logbox" style="margin-top:14px"><div class="head" style="margin:0"><b>${examText(s)}</b><button data-act="exams" style="margin-left:auto">Change</button></div>
    <p style="margin:8px 0 0"><b>Today:</b> ${o.length?o.join(' · '):'done ✓'}</p>
    ${pace.length?`<p class="muted" style="margin:4px 0 0;font-size:14px">Pace: ${pace.join(' · ')}</p>`:''}
    ${p.cards&&p.cards.todo||p.reviews?'<button class="primary" style="margin-top:12px" data-act="studyplan">Study today\'s cards</button>':''}</div>`}
let arranging=false;
const openSettings=()=>{$('#sname').closest('details').open=true};
function topicList(s,p){let u=0;const n=s.topics.length;
  return`<h3>Topics (${topicsDone(s)}/${n})</h3>
    <ul class="topics" style="--c:${esc(s.color)}">${s.topics.map((t,i)=>{const id=esc(t.id),nm=esc(t.name);
      if(arranging)return`<li><input type="text" data-tname="${id}" value="${nm}" maxlength="120" aria-label="Topic name"><button data-act="mvtopic" data-topic="${id}" data-d="-1" aria-label="Move up: ${nm}" ${i===0?'disabled':''}>↑</button><button data-act="mvtopic" data-topic="${id}" data-d="1" aria-label="Move down: ${nm}" ${i===n-1?'disabled':''}>↓</button><button data-act="deltopic" data-topic="${id}" aria-label="Delete: ${nm}">×</button></li>`;
      const by=!t.done&&p&&p.topics?p.topics.dayOf(u++):'';
      return`<li><button class="topic${t.done?' done':''}" data-act="topic" data-topic="${id}" role="checkbox" aria-checked="${!!t.done}"><i>${t.done?'✓':''}</i><span>${nm}</span>${by?`<small class="${by===today()?'now':''}">${by===today()?'today':fmt(by)}</small>`:''}</button></li>`}).join('')||'<li class="muted">No topics yet. Paste your syllabus to start.</li>'}</ul>
    <div class="actions"><button data-act="addtopics">+ Topics</button>${n?`<button data-act="arrange">${arranging?'Finish arranging':'Arrange'}</button>`:''}</div>`}
function taskBox(s,p){const td=s.tday[today()]||0;
  return`<h3>Tasks</h3><div class="logbox" style="--c:${esc(s.color)}">
      <div class="logstats"><div><b>${td}</b><span>tasks today</span></div><div><b>${s.tasks}${s.goal?`<small class="muted" style="font-size:18px">/${s.goal}</small>`:''}</b><span>tasks in total<br>1 task = 1 tile</span></div></div>
      ${s.goal?'':'<p class="muted" style="font-size:14px;margin:10px 0 0">Set a task goal in the island settings to include tasks in your plan.</p>'}
      <button class="primary full" style="margin-top:14px;font-size:18px" data-act="log1" data-sid="${esc(s.id)}">Task done (+1)</button>
      <label for="logtasks">Several tasks at once?</label>
      <div class="logrow"><input type="number" id="logtasks" min="1" max="999" inputmode="numeric" placeholder="e.g. 5"><button data-act="log" data-k="tasks">Add</button></div>
    </div>`}

/* sheet */
const sheet=$('#sheet'),box=$('#box'),body=$('#sheetBody');let lastFocus=null,study=null;
function openSheet(html,cls){lastFocus=document.activeElement;box.className='box'+(cls?' '+cls:'');body.innerHTML=html;sheet.hidden=false;const f=body.querySelector('textarea,input,.primary,button');if(f)f.focus()}
function closeSheet(){sheet.hidden=true;study=null;if(lastFocus&&lastFocus.focus)lastFocus.focus()}
function cardForm(c){const cs=state.subjects.filter(hasC);const cur=hasC(sub(sel))?sel:(cs[0]&&cs[0].id);openSheet(`<h2>${c?'Edit card':'New card'}</h2>
  ${c?'':`<label for="fs">Island</label><select id="fs">${cs.map(s=>`<option value="${esc(s.id)}"${s.id===cur?' selected':''}>${esc(s.name)}</option>`).join('')}</select>`}
  <label for="fq">Question</label><textarea id="fq" maxlength="400">${esc(c?c.q:'')}</textarea>
  <label for="fa">Answer</label><textarea id="fa" maxlength="800">${esc(c?c.a:'')}</textarea>
  <div class="two" style="margin-top:14px">${c?'<button class="danger" style="margin:0" data-act="delcard">Delete</button>':'<span></span>'}<button class="primary" data-act="savecard" data-id="${c?esc(c.id):''}">${c?'Save':'Add'}</button></div>
  ${c?'':'<p class="muted" style="font-size:14px">The form stays open after you add a card, so you can enter several in a row.</p>'}`);editing=c?c.id:null}
let editing=null;
function openAdd(){state.subjects.some(hasC)?cardForm():newSubForm()}
function newSubForm(){openSheet(`<h2>New island</h2>
  <label for="nn">Subject or topic</label><input type="text" id="nn" maxlength="40" placeholder="e.g. Chemistry, History, Law">
  <label>Colour</label><div class="sw" id="nsw">${COLORS.map((c,i)=>`<button data-act="pickc" data-c="${c}" style="--c:${c}" class="${i===state.subjects.length%COLORS.length?'on':''}" aria-label="Colour ${c}"></button>`).join('')}</div>
  <label>What is on this island</label>${useBoxes({topics:true,tasks:true,cards:true})}
  <label for="nt">Look</label><select id="nt">${Object.entries(THEMES).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select>
  <button class="primary full" style="margin-top:16px" data-act="createsub">Create island</button>`)}
// AI without keys or accounts: copy a ready prompt into any chatbot, then paste its answer back.
function examForm(){const min=Plan.add(today(),1);openSheet(`<h2>Exam dates</h2>
  <label for="exall">Main exam date</label><input type="date" id="exall" data-exam="" min="${min}" value="${esc(state.exam)}">
  <p class="muted" style="font-size:14px;margin:6px 0 0">Used for every island without its own date. Clear a date to remove it.</p>
  <h3>Different date for one subject</h3>
  ${state.subjects.map(s=>`<label for="ex_${esc(s.id)}">${esc(s.name)}</label><input type="date" id="ex_${esc(s.id)}" data-exam="${esc(s.id)}" min="${min}" value="${esc(s.exam)}">`).join('')}
  <button class="primary full" style="margin-top:16px" data-act="close">Done</button>`)}
function topicForm(){const s=sub(sel);openSheet(`<h2>Add topics</h2>
  <label for="tps">One topic per line. You can paste a whole syllabus.</label><textarea id="tps" style="min-height:180px"></textarea>
  <button class="primary full" style="margin-top:12px" data-act="savetopics">Add to: ${esc(s.name)}</button>`)}
function aiForm(){const s=sub(sel);openSheet(`<h2>Cards with AI</h2>
  <label for="at">1. Topic</label><input type="text" id="at" maxlength="120" placeholder="e.g. photosynthesis, plate tectonics">
  <label for="ac">How many cards</label><select id="ac"><option>5</option><option selected>8</option><option>12</option></select>
  <button class="primary full" style="margin-top:12px" data-act="gen">Copy the prompt</button>
  <label for="ap">2. Paste the prompt into any AI chat, then paste its answer here</label><textarea id="ap"></textarea>
  <button class="full" style="margin-top:8px" data-act="aiadd">Add cards to: ${esc(s.name)}</button>
  <p id="genMsg" class="muted" role="status"></p>`)}
const aiPrompt=(name,topic,n)=>`You are a teacher helping a student prepare for a final school exam.
Subject: ${name}
Topic: ${topic}
Write exactly ${n} flashcards. The question (q) must be short and specific. The answer (a) must be factually correct, in plain language, 30 words at most. Focus on processes, definitions, formulas and things that often come up in exams. Do not repeat questions.
Return only JSON: an array of objects {"q": "...", "a": "..."}.`;
function parseAI(text){const i=text.indexOf('['),j=text.lastIndexOf(']');if(i<0||j<i)return[];
  try{return JSON.parse(text.slice(i,j+1)).filter(x=>x&&typeof x.q==='string'&&typeof x.a==='string'&&x.q.trim()&&x.a.trim()).slice(0,30)}catch(e){return[]}}
function aiAdd(s){const arr=parseAI($('#ap').value);
  if(!arr.length){$('#genMsg').textContent='No cards found. Paste the whole answer, including the [ ] brackets.';return}
  arr.forEach(x=>s.cards.push({id:nid(),q:x.q.trim().slice(0,400),a:x.a.trim().slice(0,800),lvl:0,due:0,known:0}));
  touch(s.id);closeSheet();renderAll();toast(`Added ${pl(arr.length,'card')}. Check that they are correct.`)}

/* anki */
function ankiForm(){const cur=sel||'';openSheet(`<h2>Anki</h2>
  <h3 style="margin-top:6px">Import from Anki</h3>
  <ol class="steps"><li>In Anki on a computer: File, Export.</li><li>Choose “Notes in Plain Text (.txt)” and your deck.</li><li>Load that file here. CSV works too.</li></ol>
  <label for="ai_to">Which island</label><select id="ai_to">${state.subjects.filter(hasC).map(s=>`<option value="${esc(s.id)}"${s.id===cur?' selected':''}>${esc(s.name)}</option>`).join('')}<option value="__new"${state.subjects.length?'':' selected'}>New island (named after the deck)</option></select>
  <label for="ai_file">Anki file</label><input type="file" id="ai_file" accept=".txt,.csv,.tsv,text/plain,text/csv">
  <label class="chk"><input type="checkbox" id="ai_known" checked> I already know these in Anki (the island grows right away)</label>
  <p id="impMsg" class="muted" role="status"></p>
  <hr>
  <h3 style="margin-top:6px">Export to Anki</h3>
  <label for="ae_from">Which island</label><select id="ae_from">${state.subjects.filter(hasC).map(s=>`<option value="${esc(s.id)}"${s.id===cur?' selected':''}>${esc(s.name)}</option>`).join('')}</select>
  <button class="primary full" style="margin-top:12px" data-act="ankiexp">Download the file for Anki</button>
  <p class="muted" style="font-size:14px">In Anki: File, Import, then pick this file. The deck gets the island's name.</p>`)}
function splitLine(line,sep){if(sep==='\t'&&!line.includes('"'))return line.split('\t');const out=[];let f='',q=false;for(let i=0;i<line.length;i++){const ch=line[i];if(q){if(ch==='"'){if(line[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}else if(ch==='"'&&f==='')q=true;else if(ch===sep){out.push(f);f=''}else f+=ch}out.push(f);return out}
function clean(h){const d=new DOMParser().parseFromString('<body>'+String(h).replace(/<br\s*\/?>/gi,'\n').replace(/<\/(div|p|li)>/gi,'\n')+'</body>','text/html');return(d.body.textContent||'').replace(/\[sound:[^\]]*\]/g,'').replace(/\n{2,}/g,'\n').trim()}
function parseAnki(text){
  const lines=text.replace(/^\ufeff/,'').split(/\r?\n/);let sep=null,deck='';const skip=new Set();
  for(const l of lines){if(!l.startsWith('#'))continue;const m=l.match(/^#(\w[\w ]*?):(.*)$/);if(!m)continue;const k=m[1].toLowerCase().trim(),v=m[2].trim();
    if(k==='separator')sep={tab:'\t',comma:',',semicolon:';',pipe:'|',space:' ',colon:':'}[v.toLowerCase()]||v;
    else if(k==='deck')deck=v;
    else if(/column$/.test(k))skip.add(+v-1)}
  const body=lines.filter(l=>l.trim()&&!l.startsWith('#'));
  if(!sep){const t=body.slice(0,20).join('\n');sep=t.includes('\t')?'\t':t.includes(';')?';':','}
  const cards=[];
  for(const l of body){const cols=splitLine(l,sep).filter((_,i)=>!skip.has(i)).map(clean).filter(Boolean);if(cols.length>=2)cards.push({q:cols[0].slice(0,400),a:cols[1].slice(0,800)})}
  return{cards,deck};
}
document.addEventListener('change',e=>{
  if(e.target.id!=='ai_file')return;const f=e.target.files&&e.target.files[0],msg=$('#impMsg');if(!f)return;
  if(/\.(apkg|colpkg)$/i.test(f.name)){msg.textContent='This is an .apkg file. Export the deck as “Notes in Plain Text (.txt)” instead.';return}
  const rd=new FileReader();rd.onload=()=>{
    const {cards,deck}=parseAnki(String(rd.result));
    if(!cards.length){msg.textContent='No cards in this file. Check that it is a plain text export.';return}
    let to=$('#ai_to').value,s;
    if(to==='__new'){const name=(deck.split('::').pop()||f.name.replace(/\.[^.]+$/,'')).slice(0,40)||'Anki';const id=nid();s=normalise({subjects:[{id,name,color:COLORS[state.subjects.length%COLORS.length],theme:'forest',use:{topics:false,tasks:false,cards:true}}]}).subjects[0];state.subjects.push(s)}
    else s=sub(to);if(!s)return;
    const mk=$('#ai_known').checked;const have=new Set(s.cards.map(c=>c.q.trim().toLowerCase()));let n=0;
    cards.forEach(c=>{const k=c.q.trim().toLowerCase();if(have.has(k))return;have.add(k);s.cards.push(mk?{id:nid(),q:c.q,a:c.a,lvl:1,due:Date.now()+(1+Math.floor(Math.random()*3))*DAY,known:1}:{id:nid(),q:c.q,a:c.a,lvl:0,due:0,known:0});n++});
    touch(s.id);closeSheet();sel=s.id;syncScene();renderAll();focus();
    toast(n?`Imported ${pl(n,'card')} into ${s.name}`:'These cards are already here.');
  };rd.onerror=()=>{msg.textContent='The file could not be read.'};rd.readAsText(f);
});
async function ankiExport(){
  const s=sub($('#ae_from').value);if(!s)return;
  const one=x=>String(x).replace(/[\t\r]/g,' ').replace(/\n/g,'<br>');
  const txt='#separator:tab\n#html:true\n#notetype:Basic\n#deck:'+s.name.replace(/\n/g,' ')+'\n'+s.cards.map(c=>one(c.q)+'\t'+one(c.a)).join('\n')+'\n';
  const fn='Islands-'+s.name.replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')+'.txt';
  download(fn,txt,'text/plain;charset=utf-8');toast('File downloaded. Import it in Anki.');
}

/* study */
// planned: only what today's plan asks for on this island
function startStudy(only,planned){
  const now=Date.now(),subs=(only?[sub(only)]:state.subjects).filter(hasC);
  const all=[];subs.forEach(s=>s.cards.forEach(c=>all.push({s:s.id,c})));
  const rev=all.filter(x=>x.c.known&&x.c.due<=now).sort((a,b)=>a.c.due-b.c.due),fresh=all.filter(x=>!x.c.known&&x.c.due<=now);
  let q=[...rev.slice(0,15),...fresh.slice(0,Math.max(5,20-Math.min(rev.length,15)))].slice(0,20);
  if(planned){const p=planOf(sub(only));if(p)q=[...rev,...fresh.slice(0,p.cards?p.cards.todo:0)].slice(0,20)}
  let extra=false;
  if(!q.length){q=[...all].sort(()=>Math.random()-.5).slice(0,12);extra=true}
  if(!q.length){openAdd();return}
  if(!only)q.sort(()=>Math.random()-.5);
  study={q:q.map(x=>({s:x.s,c:x.c.id})),i:0,shown:false,gain:0,ok:0,re:{},extra};renderStudy();
}
function cur(){const it=study.q[study.i],s=it&&sub(it.s),c=s&&s.cards.find(x=>x.id===it.c);return{s,c}}
function renderStudy(){
  if(study.i>=study.q.length){openSheet(`<h2>Session finished</h2><p class="q">You knew ${study.ok} of ${study.i}</p><p class="a">Your islands grew by ${pl(study.gain,'tile')}. Streak: ${pl(streak(),'day')}.</p><button class="primary full" data-act="close">Back to the islands</button>`,'study');study=null;return}
  const {s,c}=cur();if(!c){study.i++;return renderStudy()}
  const html=`<p class="prog">${esc(s.name)} · ${study.i+1} of ${study.q.length}${study.extra?' · extra practice':''}</p><p class="q">${esc(c.q)}</p>`+
    (study.shown?`<div class="a">${esc(c.a)}</div><div class="two"><button class="no" data-act="ans" data-ok="0">Not yet</button><button class="yes" data-act="ans" data-ok="1">I know it</button></div>`
    :`<button class="primary full" data-act="show">Show answer</button>`);
  if(sheet.hidden)openSheet(html,'study');else{box.className='box study';body.innerHTML=html;const f=body.querySelector('.yes,.primary');if(f)f.focus()}
}
function answer(ok){
  const {s,c}=cur();if(!c)return;const now=Date.now();
  if(ok){study.ok++;if(!c.known){c.known=1;c.kd=today();study.gain++}const was=c.lvl;c.lvl=Math.min(5,c.lvl+1);if(was<3&&c.lvl>=3)study.gain++;c.due=now+INT[c.lvl]*DAY}
  else{c.lvl=Math.max(0,c.lvl-1);c.due=now;if(!study.re[c.id]){study.re[c.id]=1;study.q.push({s:s.id,c:c.id})}}
  state.days[today()]=(state.days[today()]||0)+1;
  study.i++;study.shown=false;touch(s.id);syncScene();renderAll();renderStudy();
}

/* toast */
let tt=0,undoFn=null;
function toast(msg,undo){$('#toastMsg').textContent=msg;undoFn=undo||null;$('#toastUndo').hidden=!undo;$('#toast').classList.add('show');clearTimeout(tt);tt=setTimeout(()=>{$('#toast').classList.remove('show');undoFn=null},undo?6000:2800)}
$('#toastUndo').addEventListener('click',()=>{if(undoFn){undoFn();undoFn=null}$('#toast').classList.remove('show')});

/* events */
document.addEventListener('click',async e=>{
  const sl=e.target.closest('[data-sel]');if(sl){select(sl.dataset.sel);return}
  const li=e.target.closest('[data-card]');if(li){const s=sub(sel),c=s&&s.cards.find(x=>x.id===li.dataset.card);if(c)cardForm(c);return}
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,s=sub(sel);
  if(a==='close')closeSheet();
  else if(a==='newsub')newSubForm();
  else if(a==='exams')examForm();
  else if(a==='studyplan'&&s)startStudy(s.id,true);
  else if(a==='addtopics'&&s)topicForm();
  else if(a==='savetopics'&&s){const names=$('#tps').value.split('\n').map(x=>x.trim().slice(0,120)).filter(Boolean).slice(0,500);if(!names.length){$('#tps').focus();return}
    names.forEach(name=>s.topics.push({id:nid(),name,done:''}));touch(s.id);closeSheet();renderAll();toast('Added '+pl(names.length,'topic'))}
  else if(a==='arrange'){arranging=!arranging;renderAll()}
  else if(a==='topic'&&s){const t=s.topics.find(x=>x.id===b.dataset.topic);if(!t)return;const was=t.done,now=today();
    const count=n=>state.days[now]=Math.max(0,(state.days[now]||0)+n);
    if(was){t.done='';if(was===now)count(-1)}else{t.done=now;count(1)}
    touch(s.id);syncScene();renderAll();
    if(!was)toast(`Topic done · island +${pl(TOPIC_TILES,'tile')}`,()=>{if(t.done){t.done='';count(-1);touch(s.id);syncScene();renderAll()}})}
  else if(a==='mvtopic'&&s){const i=s.topics.findIndex(x=>x.id===b.dataset.topic),j=i+ +b.dataset.d;if(i<0||j<0||j>=s.topics.length)return;
    [s.topics[i],s.topics[j]]=[s.topics[j],s.topics[i]];const d=b.dataset.d,id=b.dataset.topic;touch(s.id);renderAll();
    const same=[...document.querySelectorAll('[data-act=mvtopic]')].filter(x=>x.dataset.topic===id&&!x.disabled);(same.find(x=>x.dataset.d===d)||same[0]||b).focus()}
  else if(a==='deltopic'&&s){const i=s.topics.findIndex(x=>x.id===b.dataset.topic);if(i<0)return;const [t]=s.topics.splice(i,1),sid=s.id;touch(sid);syncScene();renderAll();
    toast('Topic deleted',()=>{const x=sub(sid);if(!x)return;x.topics.splice(i,0,t);touch(sid);syncScene();renderAll()})}
  else if(a==='mvsub'&&s){const i=state.subjects.indexOf(s),j=i+ +b.dataset.d;if(j<0||j>=state.subjects.length)return;
    [state.subjects[i],state.subjects[j]]=[state.subjects[j],state.subjects[i]];touch(s.id);syncScene();renderAll();openSettings()}
  else if(a==='pickc'){b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))}
  else if(a==='createsub'){const n=$('#nn').value.trim();if(!n){$('#nn').focus();return}const id=nid(),c=($('#nsw .on')||{}).dataset?.c||COLORS[0];const use=Object.fromEntries([...document.querySelectorAll('#sheetBody [data-use]')].map(x=>[x.dataset.use,x.checked]));if(!Object.values(use).some(Boolean)){toast('Choose at least one: topics, tasks or flashcards');return}
    state.subjects.push(normalise({subjects:[{id,name:n,color:c,theme:$('#nt').value,use}]}).subjects[0]);touch(id);closeSheet();sel=id;syncScene();renderAll();focus();toast('Island ready')}
  else if(a==='study')startStudy(b.dataset.sid||sel);
  else if(a==='show'&&study){study.shown=true;renderStudy()}
  else if(a==='ans'&&study)answer(b.dataset.ok==='1');
  else if(a==='add')openAdd();
  else if(a==='backup'){download('knowledge-islands-backup-'+today()+'.json',JSON.stringify(state,null,1),'application/json');toast('Backup downloaded')}
  else if(a==='restore')$('#bk_file').click();
  else if(a==='aiadd'&&s)aiAdd(s)
  else if(a==='anki')ankiForm();
  else if(a==='log1'){const t=sub(b.dataset.sid||sel);if(!t)return;t.tasks=(t.tasks||0)+1;t.tday=t.tday||{};t.tday[today()]=(t.tday[today()]||0)+1;state.days[today()]=(state.days[today()]||0)+1;touch(t.id);syncScene();renderAll();
    toast(`Task done! Today: ${t.tday[today()]}`,()=>{t.tasks=Math.max(0,t.tasks-1);t.tday[today()]=Math.max(0,t.tday[today()]-1);state.days[today()]=Math.max(0,(state.days[today()]||0)-1);touch(t.id);syncScene();renderAll()})}
  else if(a==='log'&&s){const inp=$('#log'+b.dataset.k),n=Math.round(+inp.value);if(!(n>=1&&n<=999)){inp.focus();toast('Enter a number from 1 to 999');return}
    const k=b.dataset.k,sid=s.id;s[k]=(s[k]||0)+n;if(k==='tasks'){s.tday=s.tday||{};s.tday[today()]=(s.tday[today()]||0)+n}state.days[today()]=(state.days[today()]||0)+n;touch(sid);syncScene();renderAll();
    const add=k==='tasks'?n:Math.floor(s.anki/5)-Math.floor((s.anki-n)/5);
    toast(`+${pl(n,k==='tasks'?'task':'review')} · island +${pl(add,'tile')}`,()=>{const t=sub(sid);if(!t)return;t[k]=Math.max(0,(t[k]||0)-n);if(k==='tasks'&&t.tday)t.tday[today()]=Math.max(0,(t.tday[today()]||0)-n);state.days[today()]=Math.max(0,(state.days[today()]||0)-n);touch(sid);syncScene();renderAll()})}
  else if(a==='ankiexp')ankiExport();
  else if(a==='ai')aiForm();
  else if(a==='savecard'){const s=editing?sub(sel):sub($('#fs')&&$('#fs').value);if(!s)return;const q=$('#fq').value.trim(),an=$('#fa').value.trim();if(!q||!an){(q?$('#fa'):$('#fq')).focus();return}
    if(editing){const c=s.cards.find(x=>x.id===editing);if(c){c.q=q;c.a=an}closeSheet();toast('Card saved')}
    else{s.cards.push({id:nid(),q,a:an,lvl:0,due:0,known:0});$('#fq').value='';$('#fa').value='';$('#fq').focus();toast('Added. Enter another or close.')}
    touch(s.id);renderAll();syncScene()}
  else if(a==='delcard'&&s){const i=s.cards.findIndex(x=>x.id===editing);if(i<0)return;const [c]=s.cards.splice(i,1),sid=s.id;touch(sid);closeSheet();renderAll();syncScene();
    toast('Card deleted',()=>{const t=sub(sid);if(!t)return;t.cards.splice(i,0,c);touch(sid);renderAll();syncScene()})}
  else if(a==='color'&&s){s.color=b.dataset.c;touch(s.id);renderAll();syncScene();openSettings()}
  else if(a==='delsub'&&s){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Sure? Tap again';return}
    const i=state.subjects.indexOf(s);state.subjects.splice(i,1);touch(s.id);sel=null;syncScene();renderAll();focus();
    toast('Deleted island '+s.name,()=>{state.subjects.splice(i,0,s);touch(s.id);sel=s.id;syncScene();renderAll();focus()})}
  else if(a==='gen'&&s){
    const topic=$('#at').value.trim();if(!topic){$('#at').focus();return}
    const p=aiPrompt(s.name,topic,+$('#ac').value);
    try{await navigator.clipboard.writeText(p);$('#genMsg').textContent='Copied. Paste the prompt into an AI chat.'}
    catch(_){$('#ap').value=p;$('#ap').select();$('#genMsg').textContent='Copy the selected text yourself, then replace it with the answer from the chat.'}
  }
});
document.addEventListener('change',async e=>{
  if(e.target.id!=='bk_file')return;const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  let next;try{next=readBackup(await f.text())}catch(_){toast('This is not a Knowledge Islands backup.');return}
  const prev=state;const apply=v=>{state=v;sel=null;saveLocal();syncScene();renderAll();focus()};
  apply(next);toast('Backup loaded',()=>apply(prev));
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!sheet.hidden){closeSheet();return}
  if(e.key==='Enter'&&e.target.matches&&e.target.matches('li[data-card]')){e.target.click();return}
  if(!study||sheet.hidden||e.target.matches('input,textarea,select'))return;
  if(!study.shown&&(e.key===' '||e.key==='Enter')){e.preventDefault();study.shown=true;renderStudy()}
  else if(study.shown&&e.key==='ArrowRight')answer(true);
  else if(study.shown&&e.key==='ArrowLeft')answer(false);
});
document.addEventListener('input',e=>{
  if(e.target.id==='find'){const v=e.target.value.toLowerCase();document.querySelectorAll('.cards li').forEach(li=>li.style.display=li.textContent.toLowerCase().includes(v)?'':'none')}
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.exam!==undefined){if(el.value&&!Plan.isDay(el.value))return;const x=sub(el.dataset.exam);if(x)x.exam=el.value;else state.exam=el.value;touch(el.dataset.exam);renderAll();return}
  const s=sub(sel);if(!s)return;
  if(el.dataset.tname){const t=s.topics.find(x=>x.id===el.dataset.tname),v=el.value.trim();if(t&&v){t.name=v;touch(s.id)}else if(t)el.value=t.name;return}
  if(el.dataset.use&&!el.closest('#sheet')){const u={...s.use,[el.dataset.use]:el.checked};
    if(!u.topics&&!u.tasks&&!u.cards){el.checked=true;toast('Keep at least one: topics, tasks or flashcards');return}
    s.use=u;touch(s.id);renderAll();syncScene();openSettings();return}
  if(el.id==='sgoal'){s.goal=num(el.value,99999);touch(s.id);renderAll();openSettings();return}
  if(el.id==='sname'){const v=e.target.value.trim();if(v){s.name=v;touch(s.id);renderChips();renderLabels();document.querySelector('.head h2').textContent=v}}
  else if(e.target.id==='stheme'){s.theme=e.target.value;touch(s.id);syncScene()}
});
renderAll();
}
