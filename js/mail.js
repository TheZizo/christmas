/* Santa's Post Office: the draw, private links and encrypted mailboxes.
   Links carry only their owner's own match. Wishlists and questions live in tiny
   storage boxes on jsonblob.com, each encrypted (AES-GCM) with a key that only
   travels inside the private links, so the storage service sees only gibberish. */
(function(){
const API='https://jsonblob.com/api/jsonBlob';
const enc=new TextEncoder(),dec=new TextDecoder();
const b64u=bytes=>{let s='';bytes.forEach(b=>s+=String.fromCharCode(b));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64u=str=>{str=str.replace(/-/g,'+').replace(/_/g,'/');while(str.length%4)str+='=';const s=atob(str);return Uint8Array.from(s,c=>c.charCodeAt(0))};

/* links: JSON, lightly scrambled so a glance (or a link preview) gives nothing away */
const MASK=enc.encode('santas-little-helper');
const scramble=b=>b.map((x,i)=>x^MASK[i%MASK.length]^((i*31)&255));
function packLink(obj){return 'v1.'+b64u(scramble(enc.encode(JSON.stringify(obj))))}
function unpackLink(str){
  if(!str)return null;str=decodeURIComponent(str.replace(/^#/,''));
  if(!str.startsWith('v1.'))return null;
  try{return JSON.parse(dec.decode(scramble(unb64u(str.slice(3)))))}catch(e){return null}
}

/* crypto */
const hasCrypto=()=>!!(window.crypto&&crypto.subtle);
async function newKey(){const k=crypto.getRandomValues(new Uint8Array(16));return b64u(k)}
async function keyOf(k){return crypto.subtle.importKey('raw',unb64u(k),'AES-GCM',false,['encrypt','decrypt'])}
async function seal(k,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyOf(k),enc.encode(JSON.stringify(obj)));return{iv:b64u(iv),ct:b64u(new Uint8Array(ct))}}
async function unseal(k,box){if(!box||!box.ct)return null;const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64u(box.iv)},await keyOf(k),unb64u(box.ct));return JSON.parse(dec.decode(pt))}

/* storage */
async function create(data){
  const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)});
  if(!r.ok)throw new Error('create '+r.status);
  const id=r.headers.get('X-jsonblob-id')||(r.headers.get('Location')||'').split('/').pop();
  if(!id)throw new Error('no id');return id;
}
async function read(id){const r=await fetch(API+'/'+id,{cache:'no-store',headers:{Accept:'application/json'}});if(!r.ok)throw new Error('read '+r.status);return r.json()}
async function write(id,data){const r=await fetch(API+'/'+id,{method:'PUT',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)});if(!r.ok)throw new Error('write '+r.status);return true}

/* a person's mailbox: {wish:{love,no,size}, opened, thread:[{f:'s'|'m',t,at}]} */
const emptyBox=()=>({wish:{love:'',no:'',size:''},opened:0,wished:0,thread:[]});
async function openBox(ref){const raw=await read(ref[0]);return Object.assign(emptyBox(),await unseal(ref[1],raw)||{})}
async function saveBox(ref,box){return write(ref[0],await seal(ref[1],box))}
async function changeBox(ref,fn){const box=await openBox(ref);fn(box);await saveBox(ref,box);return box}

/* the draw: everyone gives once and gets once, never themselves or a blocked person.
   It tries to avoid two people simply swapping gifts, and falls back if it must. */
function draw(names,blocked){
  const no=new Set();(blocked||[]).forEach(([a,b])=>{no.add(a+'\u0000'+b);no.add(b+'\u0000'+a)});
  const ok=(g,r,res,strict)=>g!==r&&!no.has(g+'\u0000'+r)&&!(strict&&res[r]===g);
  const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  for(const strict of names.length>2?[true,false]:[false]){
    for(let attempt=0;attempt<60;attempt++){
      const givers=shuffle(names),res={},taken=new Set();let steps=0;
      const go=i=>{if(++steps>20000)return false;if(i===givers.length)return true;const g=givers[i];
        for(const r of shuffle(names)){if(taken.has(r)||!ok(g,r,res,strict))continue;res[g]=r;taken.add(r);if(go(i+1))return true;delete res[g];taken.delete(r)}return false};
      if(go(0))return res;
    }
  }
  return null;
}

window.Mail={API,packLink,unpackLink,hasCrypto,newKey,seal,unseal,create,read,write,emptyBox,openBox,saveBox,changeBox,draw,b64u};
})();
