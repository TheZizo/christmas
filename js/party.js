/* Christmas Village After Dark: the party's shared memory.
   Every page (village, games, post office) reads and writes the same localStorage record,
   so teams, players, house rules and the Naughty or Nice Cup carry through the whole night. */
(function(){
const KEY='xv-party';
const TEAM_PRESETS=[
  {n:'Team Naughty',e:'😈',c:'#d7263d'},
  {n:'Team Nice',e:'😇',c:'#2f9e5b'},
  {n:'Team Tipsy',e:'🥂',c:'#e0a92e'},
  {n:'Team Merry',e:'🎄',c:'#3b82f6'}
];
const GAMES={
  says:{n:'Santa Says',sub:'Last Elf Standing',w:1,icon:'🎅',file:'games/says.html',min:10},
  gift:{n:'Naughty or Nice',sub:'The Gift Grab',w:2,icon:'🎁',file:'games/gift.html',min:40},
  quiz:{n:'The Tree Quiz',sub:'Answer, earn, decorate',w:2,icon:'🎄',file:'games/quiz.html',min:30},
  santa:{n:'Secret Santa',sub:'Guess your Santa',w:0,icon:'📮',file:'post-office.html',min:30}
};
const RANK_PTS={1:[3],2:[3,1],3:[3,2,1],4:[4,3,2,1]};

const blank=()=>({v:1,players:[],teams:TEAM_PRESETS.slice(0,2).map(t=>({...t})),spiked:true,results:{},bonus:[],
  custom:{group:[],likely:[],dares:[]},programme:['says','gift','food','quiz','santa','cup'],ready:false});

function get(){
  let p=null;try{p=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!p||!p.teams)p=blank();
  const b=blank();for(const k in b)if(p[k]===undefined)p[k]=b[k];
  for(const k in b.custom)if(!p.custom[k])p.custom[k]=[];
  return p;
}
function save(p){try{localStorage.setItem(KEY,JSON.stringify(p))}catch(e){}try{window.dispatchEvent(new Event('party'))}catch(e){}}
function update(fn){const p=get();fn(p);save(p);return p}

const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* teams with their members, in seat order */
function teams(p=get()){
  return p.teams.map((t,i)=>({...t,i,members:p.players.filter(x=>x.t===i).map(x=>x.n)}));
}
function players(p=get()){return p.players.map(x=>({...x}))}
/* split players into k teams as evenly as possible, at random */
function draw(p,k){
  k=Math.max(2,Math.min(4,k));
  const old=p.teams;
  p.teams=TEAM_PRESETS.slice(0,k).map((t,i)=>old[i]&&old[i].custom?{...old[i]}:{...t});
  shuffle(p.players.map((_,i)=>i)).forEach((pi,j)=>{p.players[pi].t=j%k});
  return p;
}
/* whose turn it is inside a team: rotates so everyone gets a go */
function turnOf(teamIdx,k,p=get()){
  const m=teams(p)[teamIdx]?.members||[];return m.length?m[k%m.length]:null;
}

/* drinking: every sip has a soft alternative for anyone on mocktails or driving */
function isMock(name,p=get()){return !!p.players.find(x=>x.n===name&&x.m)}
function sip(n,name,p=get()){
  if(!p.spiked)return `forfeit: ${n} press-up${n>1?'s':''} or sing a line of a carol`;
  const s=`${n} sip${n>1?'s':''}`;
  if(name&&isMock(name,p))return `${s} of mocktail`;
  return s;
}

/* the Naughty or Nice Cup */
function rankPoints(scores){
  const n=scores.length,table=RANK_PTS[Math.min(4,n)]||RANK_PTS[4];
  const order=scores.map((s,i)=>({s,i})).sort((a,b)=>b.s-a.s);
  const out=Array(n).fill(0);let r=0;
  while(r<n){let e=r;while(e+1<n&&order[e+1].s===order[r].s)e++;
    let sum=0;for(let k=r;k<=e;k++)sum+=table[k]||0;const each=sum/(e-r+1);
    for(let k=r;k<=e;k++)out[order[k].i]=each;r=e+1}
  return out;
}
function report(game,scores,detail){
  return update(p=>{
    const g=GAMES[game]||{w:1};const rp=rankPoints(scores).map(x=>x*g.w);
    p.results[game]={scores,pts:rp,detail:detail||'',at:Date.now(),teams:p.teams.map(t=>t.n)};
  });
}
function addBonus(t,pts,why){return update(p=>{p.bonus.push({t,p:pts,why,at:Date.now()})})}
function cup(p=get()){
  const T=teams(p).map(t=>({...t,total:0,lines:[]}));
  for(const g in p.results){const r=p.results[g];(r.pts||[]).forEach((x,i)=>{if(T[i]){T[i].total+=x;T[i].lines.push({g,p:x})}})}
  for(const b of p.bonus){if(T[b.t]){T[b.t].total+=b.p;T[b.t].lines.push({g:'bonus',p:b.p,why:b.why})}}
  T.forEach(t=>t.total=Math.round(t.total*10)/10);
  return T;
}
const fmt=x=>Number.isInteger(x)?String(x):x.toFixed(1);

/* tiny shared bits */
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function others(name,n,p=get()){return shuffle(p.players.map(x=>x.n).filter(x=>x!==name)).slice(0,n)}

window.Party={KEY,GAMES,TEAM_PRESETS,get,save,update,teams,players,draw,turnOf,sip,isMock,rankPoints,report,addBonus,cup,fmt,shuffle,esc,pick,others,blank};
})();
