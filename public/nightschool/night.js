/* Night School, drawn straight into Humdum (no frame). Its styles live in a shadow root so they can't touch the rest of the app.
   Content is in nights.js. NightSchool(el,onCover) returns {back,stop}. */
window.NightSchool=function(el,onCover){
const root=el.attachShadow({mode:'open'});
root.innerHTML=`<style>

:host{color-scheme:dark;--bg:#1b1036;--up:#2b1a50;--fg:#fdf3fb;--mute:#cdb9e2;--rose:#ff8fc0;--lit:#ffc27a;--ink:#2a1230;--line:rgb(255 255 255/.14);--f:'Hanken Grotesk',system-ui,sans-serif;--c:"Casual",var(--f)}
*{box-sizing:border-box;min-width:0}:host{display:block;flex:1;min-height:0}.ns{position:relative;height:100%;container-type:size;overflow:hidden}.scr{height:100%;overflow-y:auto;overflow-x:hidden}
.ns{margin:0;background:var(--bg);color:var(--fg);font:400 17px/1.5 var(--f);overflow-x:clip;}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit}
h1,h2,h3,p{margin:0}h1,h2,h3{font-family:var(--c);font-weight:400;line-height:1.12;text-wrap:balance}
a{color:var(--rose)}:focus-visible{outline:3px solid var(--lit);outline-offset:3px;border-radius:5px}
#app{max-width:560px;margin:0 auto;min-height:100cqh;position:relative;overflow:clip}
.btn{min-height:50px;padding:12px 22px;border-radius:5px;background:var(--rose);color:var(--ink);font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-align:center}
.btn.g{background:rgb(255 255 255/.12);color:var(--fg);font-weight:600}.btn:disabled{opacity:.4}
.ic{width:46px;height:46px;border-radius:5px;display:grid;place-items:center;background:rgb(27 16 54/.5);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}.ic svg{width:22px;height:22px}
svg{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}


/* home: the room */
.room{position:relative;aspect-ratio:774/1008;background:#1c1140;overflow:hidden;margin-bottom:-40px}
.room img{position:absolute;inset:0;width:100%;height:100%;display:block}
.room .cl{mix-blend-mode:screen;opacity:0;transition:opacity 1.6s ease-out}.room .cl.on{opacity:1}
@keyframes flick{0%,100%{opacity:1}22%{opacity:.86}41%{opacity:.97}58%{opacity:.8}77%{opacity:.95}}
.room .cl.on.set{animation:flick 3.4s ease-in-out infinite}
.room::after{content:"";position:absolute;inset:auto 0 0;height:34%;background:linear-gradient(transparent,var(--bg));pointer-events:none}
.room .hit{position:absolute;top:18%;height:22%;width:13.6%;z-index:2}
.bar{position:absolute;z-index:3;top:calc(12px + 0px);left:18px;right:14px;display:flex;align-items:center;gap:8px}
.bar h1{flex:1;font-size:32px}
.grid{position:relative;z-index:2;display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:0 16px calc(36px + 0px)}
.tile{position:relative;aspect-ratio:1;border-radius:5px;overflow:hidden;background:var(--up)}
.tile:first-child{grid-column:1/-1;aspect-ratio:16/10}
.tile img{width:100%;height:100%;object-fit:cover;display:block;transition:filter .5s}
.tile.lock img{filter:brightness(.42) saturate(.7)}
.tile b{position:absolute;left:0;right:0;bottom:0;padding:44px 14px 12px;font:400 22px/1.1 var(--c);background:linear-gradient(transparent,rgb(20 8 40/.82))}
.tile svg{position:absolute;right:12px;top:12px;width:24px;height:24px}
.tile .fl{fill:var(--lit);stroke:none;filter:drop-shadow(0 0 7px #ff9d3c)}
.only .grid,.only .bar h1,.only .bar .ic:not(.x){display:none}.only .bar{justify-content:flex-end}.only{background:#20124a;height:100cqh;display:flex;flex-direction:column;justify-content:flex-end}.only .room{margin:0;-webkit-mask:linear-gradient(transparent,#000 16%);mask:linear-gradient(transparent,#000 16%)}
/* a night */
.night{height:100cqh;display:flex;flex-direction:column}
.pic{position:relative;flex:1 1 46%;min-height:150px;overflow:hidden}.pic img{width:100%;height:100%;object-fit:cover;display:block}
.pic::after{content:"";position:absolute;inset:auto 0 0;height:45%;background:linear-gradient(transparent,var(--bg));pointer-events:none}
.pic h2{position:absolute;z-index:1;left:22px;right:22px;bottom:8px;text-shadow:0 2px 14px rgb(20 8 40/.7);font-size:38px}
.cards{flex:none;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.cards::-webkit-scrollbar{display:none}
.card{flex:0 0 100%;scroll-snap-align:center;padding:12px 22px 6px}.card h3{font-size:25px;color:var(--rose);margin-bottom:8px}.card p{font-size:18px;line-height:1.48;min-height:7.4em}
.foot{flex:none;display:flex;align-items:center;gap:12px;padding:10px 22px calc(18px + 0px)}
.dots{flex:1;display:flex;gap:7px;justify-content:center}.dots i{width:8px;height:8px;border-radius:50%;background:rgb(255 255 255/.25)}.dots i.on{background:var(--lit)}
.back{width:76px;height:46px;border-radius:23px;background:rgb(255 255 255/.12);display:grid;place-items:center}.back svg{width:22px}.back{display:none}.foot{padding-bottom:12px}
/* games */
.game{background:linear-gradient(rgb(27 16 54/.62),rgb(27 16 54/.9)),url(nightschool/img/swatch.webp) 50% 50%/cover;min-height:100cqh;display:flex;flex-direction:column;padding:calc(18px + 0px) 0 0}
.gb{flex:1;display:flex;flex-direction:column;justify-content:center;gap:18px;padding:0 22px}
.q{font:400 31px/1.2 var(--c);min-height:4.4em;display:flex;align-items:center;justify-content:center;text-align:center;text-wrap:balance}
.fb{min-height:4.6em;text-align:center;font-size:18px}.fb b{color:var(--lit)}
.row{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}.row .btn{padding:12px 6px}
.pg{height:6px;border-radius:3px;background:rgb(255 255 255/.14);margin:0 22px;overflow:hidden}.pg i{display:block;height:100%;width:0;background:var(--lit);transition:width .35s}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chips button{min-height:44px;padding:8px 14px;border-radius:5px;background:rgb(255 255 255/.11);font-weight:500}.chips button[aria-pressed=true]{background:var(--rose);color:var(--ink);font-weight:700}
.pairs{display:grid;grid-template-columns:1fr 1fr;gap:9px}.pairs button{box-shadow:inset 0 0 0 1px var(--line);width:100%;min-height:62px;margin-bottom:9px;padding:8px 12px;border-radius:5px;background:var(--up);font-weight:600;font-size:16px;line-height:1.25;transition:background .25s}
.pairs .sel{background:var(--rose);color:var(--ink)}.pairs .ok{background:var(--lit);color:var(--ink)}.pairs .no{background:#7a2447}
.silk{position:relative;flex:1;min-height:300px;overflow:hidden;touch-action:none;cursor:none;background:var(--up)}
.silk>img:first-child{width:100%;height:100%;object-fit:cover;position:absolute;filter:brightness(.7) saturate(.85)}
.silk .fe{position:absolute;width:150px;left:0;top:0;margin:-190px 0 0 -4px;pointer-events:none;filter:drop-shadow(8px 14px 10px rgb(20 0 20/.5));transform:translate(45cqw,46cqh);max-width:none}
.spd{position:relative;height:44px;margin:0 22px;border-radius:5px;background:linear-gradient(90deg,#5b4d9c 0 14%,var(--lit) 20% 62%,#c2275f 74%);font-weight:700;color:var(--ink);display:flex;align-items:center;justify-content:space-between;padding:0 12px;font-size:15px}
.spd span:not(:nth-child(2)){color:#fff}.spd i{position:absolute;top:-5px;bottom:-5px;width:5px;border-radius:3px;background:#fff;left:0;box-shadow:0 0 0 2px var(--bg)}
.fit{padding:14px 0;border-top:1px solid var(--line)}.fit h3{font-size:23px;margin-bottom:3px}.fit p{font-size:16px}.fit em{font-style:normal;color:var(--lit);font-size:14px;font-weight:600;display:block;margin-top:5px}
.say{font:400 27px/1.3 var(--c);min-height:5.4em}.say u{text-decoration-color:var(--rose);text-decoration-thickness:3px;text-underline-offset:5px}
.ped{position:relative;height:36cqh;min-height:190px;overflow:hidden}.ped img{width:100%;height:100%;object-fit:cover;object-position:50% 38%;transition:filter .7s}.ped{-webkit-mask:linear-gradient(#000 60%,transparent);mask:linear-gradient(#000 60%,transparent)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:18px}.two h3{font-size:21px;margin-bottom:8px;color:var(--rose)}.two div+div h3{color:#b9a7ff}.two p{margin-bottom:5px;font-size:16px}
/* gate, sheet, cover */
.gate{min-height:100cqh;display:flex;flex-direction:column;justify-content:flex-end;padding:0 22px calc(28px + 0px);gap:14px;background:linear-gradient(transparent 28%,rgb(27 16 54/.94) 62%),url(nightschool/img/fit.webp) 50% 0/auto 72% no-repeat}
.gate h1{font-size:52px}.gate .btn{width:100%}
.sw{display:flex;align-items:center;justify-content:space-between;min-height:52px;font-weight:600;border-top:1px solid var(--line);width:100%}.sw i{width:48px;height:28px;border-radius:14px;background:rgb(255 255 255/.22);position:relative;transition:background .2s}.sw i::after{content:"";position:absolute;width:22px;height:22px;top:3px;left:3px;border-radius:50%;background:#fff;transition:transform .2s}.sw[aria-checked=true] i{background:var(--rose)}.sw[aria-checked=true] i::after{transform:translateX(20px)}
.dim{position:absolute;inset:0;z-index:20;background:rgb(10 4 24/.7);display:grid;place-items:center;padding:18px}
.sheet{background:var(--up);border-radius:5px;padding:22px;max-width:480px;width:100%;max-height:86cqh;overflow:auto;display:grid;gap:14px}.sheet h2{font-size:27px}.sheet h3{font-size:20px;color:var(--rose)}.sheet ul{margin:0;padding-left:18px;font-size:15px;line-height:1.5}
.cover{position:fixed;inset:0;z-index:50;background:#fff;color:#222;padding:calc(28px + env(safe-area-inset-top,0px)) 22px;font:400 18px/1.4 system-ui,sans-serif;color-scheme:light;overflow:auto}.cover h1{font:700 26px/1.2 system-ui,sans-serif;margin-bottom:14px;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}.cover label{display:flex;gap:12px;align-items:center;min-height:48px;border-bottom:1px solid #e6e6e6}.cover input{width:20px;height:20px}
#toast{position:absolute;left:0;right:0;bottom:26px;z-index:30;display:grid;place-items:center;pointer-events:none}#toast p{background:#fff;color:#2a1230;font-weight:600;padding:12px 18px;border-radius:5px;margin:0 16px}
</style><div class="ns"><div class="scr"><main id="app"></main></div><div id="over"></div><div id="toast" role="status" aria-live="polite"></div></div>`;

const $=(s,r=root)=>r.querySelector(s),$$=(s,r=root)=>[...r.querySelectorAll(s)],app=$('#app'),over=$('#over'),KEY='nightschool-1';
let S={ok:false,done:[],hidden:false,told:false};
try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
S.hidden=false;
const back_=()=>{if(S.hidden)return true;if($('.dim')){over.innerHTML='';return true}if(app.classList.contains('only')){off.clear();home();return true}return goBack()};
const goBack=()=>{if(at.v==='night'){home();return true}if(at.v==='game'){night(at.i,NIGHTS[at.i].cards.length-1);return true}if(at.v==='try'){play(at.i);return true}return false};
const hostCover=on=>{onCover(on)};
let at={v:'home'},fresh=null,off=new Set(),stopGame=()=>{};
const I={hide:'<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0 1 12 6c5 0 8.5 4 9.5 6a14 14 0 0 1-2.6 3.4M6.5 7.6A14.500 14.500 0 0 0 2.500 12c1 2 4.500 6 9.500 6a9.800 9.800 0 0 0 4.300-1M9.900 10a3 3 0 0 0 4.200 4.200"/></svg>',
 more:'<svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.200"/></svg>',room:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
 back:'<svg viewBox="0 0 24 24"><path d="M14.500 5.500L8 12l6.500 6.500"/></svg>',lock:'<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2" fill="#fff" stroke="none"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="#fff" stroke-width="2.200"/></svg>',
 flame:'<svg class="fl" viewBox="0 0 24 24"><path d="M12 2c1 4 6 7 6 12.500A6 6 0 0 1 6 14.500C6 10 11 7 12 2z"/></svg>'};
const ib=(a,l,i,c='')=>`<button class="ic ${c}" data-a="${a}" aria-label="${l}">${i}</button>`;
const back=`<button class="back" data-a="back" aria-label="Back">${I.back}</button>`;
let tt;const toast=t=>{$('#toast').innerHTML=`<p>${t}</p>`;clearTimeout(tt);tt=setTimeout(()=>$('#toast').innerHTML='',2600)};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const open=i=>i===0||S.done.includes('ask');

function gate(){let ok=false;
 app.innerHTML=`<section class="gate"><h1>Night School</h1><p>Frank lessons about sex, for adults. No nudity.</p><button class="sw" role="switch" aria-checked="false" id="sw">I'm 18 or older<i></i></button><button class="btn" id="go" disabled>Come in</button><button class="btn g" id="no">I'm not</button></section>`;
 $('#sw').onclick=e=>{ok=!ok;e.currentTarget.setAttribute('aria-checked',ok);$('#go').disabled=!ok};
 $('#go').onclick=()=>{S.ok=true;save();home()};
 $('#no').onclick=()=>{app.innerHTML='<section class="gate" style="background:none;justify-content:center"><h1>See you later, then.</h1></section>'}}

function home(){stopGame();at={v:'home'};app.className='';
 const lit=i=>S.done.includes(NIGHTS[i].id)&&!off.has(i);
 app.innerHTML=`<header class="bar"><h1>Night School</h1>${S.done.length?ib('room','Just the room',I.room):''}${ib('hide','Hide this screen',I.hide)}${ib('more','More',I.more)}</header>
 <section class="room" aria-label="A bedroom with seven candles, ${S.done.length} lit"><img src="nightschool/img/base.webp" alt="">${NIGHTS.map((n,i)=>`<img class="cl ${lit(i)&&fresh!==i?'on set':''}" style="animation-delay:${-i*.83}s;animation-duration:${3+i*.37}s" src="nightschool/img/c${i}.webp" alt="">`).join('')}${NIGHTS.map((n,i)=>`<button class="hit" style="left:${1.600+i*13.800}%" data-c="${i}" aria-label="${n.name}"></button>`).join('')}</section>
 <section class="grid">${NIGHTS.map((n,i)=>`<button class="tile ${open(i)?'':'lock'}" data-n="${i}"><img src="nightschool/img/${n.img}.webp" alt="${n.alt}" ${i>1?'loading="lazy"':''}><b>${n.name}</b>${!open(i)?I.lock:S.done.includes(n.id)?I.flame:''}</button>`).join('')}</section>`;
 $('.scr').scrollTop=0;
 if(fresh!==null){const c=$$('.cl')[fresh];fresh=null;setTimeout(()=>{c.classList.add('on');setTimeout(()=>c.classList.add('set'),1700)},500);if(S.done.length===NIGHTS.length)setTimeout(()=>toast('All seven lit. Class dismissed.'),1900)}}

function enter(i){if(!open(i)){toast('Asking comes first. Always does.');return}night(i,0)}
function night(i,k){stopGame();at={v:'night',i,k};app.className='';const n=NIGHTS[i];
 app.innerHTML=`<section class="night"><div class="pic"><img src="nightschool/img/${n.img}.webp" alt="${n.alt}"><h2>${n.name}</h2></div><div class="cards" tabindex="0" aria-label="Lessons">${n.cards.map(c=>`<article class="card"><h3>${c[0]}</h3><p>${c[1]}</p></article>`).join('')}</div><div class="foot">${back}<div class="dots">${n.cards.map(()=>'<i></i>').join('')}</div><button class="btn" id="nx">Next</button></div></section>`;
 hideBtn();const sc=$('.cards'),N=n.cards.length;
 const paint=()=>{const c=Math.min(N-1,Math.round(sc.scrollLeft/sc.clientWidth));at.k=c;$$('.dots i').forEach((d,j)=>d.classList.toggle('on',j<=c));$('#nx').textContent=c===N-1?'Play':'Next'};
 const go=d=>sc.scrollTo({left:(at.k+d)*sc.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
 sc.onscroll=paint;sc.scrollLeft=k*sc.clientWidth;paint();$('.scr').scrollTop=0;
 sc.onkeydown=e=>{if(e.key==='ArrowRight'){go(1);e.preventDefault()}if(e.key==='ArrowLeft'){go(-1);e.preventDefault()}};
 $('#nx').onclick=()=>at.k===N-1?play(i):go(1)}
function hideBtn(){const b=document.createElement('div');b.className='bar';b.style.justifyContent='flex-end';b.innerHTML=ib('hide','Hide this screen',I.hide);$('section',app).append(b)}
function play(i){stopGame();at={v:'game',i};app.innerHTML='<section class="game"></section>';$('.scr').scrollTop=0;G[NIGHTS[i].game]($('.game'),()=>tryit(i));hideBtn()}
function tryit(i){stopGame();at={v:'try',i};const n=NIGHTS[i],d=S.done.includes(n.id);
 app.innerHTML=`<section class="night"><div class="pic"><img src="nightschool/img/${n.img}.webp" alt=""><h2>If you both feel like it</h2></div><article class="card" style="flex:none"><h3>${n.tryit[0]}</h3><p>${n.tryit[1]}</p></article><div class="foot">${back}<button class="btn" style="flex:1" id="lt">${d?'Back to the room':'Light the candle'}</button></div></section>`;hideBtn();$('.scr').scrollTop=0;
 $('#lt').onclick=()=>{if(!d){S.done.push(n.id);save();fresh=i}home()}}

/* ---------- games ---------- */
const foot=(l='Skip')=>`<div class="foot">${back}<span style="flex:1"></span><button class="btn g" id="sk">${l}</button></div>`;
function quiz(el,done,deck,opts,right){let q=shuffle(deck),n=0;const tot=q.length;
 el.innerHTML=`<div class="pg" style="margin-right:80px"><i></i></div><div class="gb"><div class="q"></div><div class="fb" aria-live="polite"></div><div class="row"></div></div>${foot()}`;$('#sk').onclick=done;
 const ask=()=>{if(!q.length)return done();$('.q',el).textContent=q[0][0];$('.fb',el).innerHTML='';$('.row',el).innerHTML=opts.map(o=>`<button class="btn g" data-o="${o[0]}">${o[1]}</button>`).join('');
  $$('.row button',el).forEach(b=>b.onclick=()=>{const c=q.shift(),ok=b.dataset.o===String(c[1]);if(ok)n++;else q.push(c);
   $('.pg i',el).style.width=n/tot*100+'%';$('.fb',el).innerHTML=`<b>${ok?right:opts.find(o=>o[0]===String(c[1]))[1]+', actually.'}</b> ${c[2]}`;
   $('.row',el).innerHTML='<button class="btn">'+(q.length?'Next':'Done')+'</button>';const nb=$('.row button',el);nb.onclick=ask;nb.focus({preventScroll:true})})};ask()}
const G={
 signals:(el,d)=>quiz(el,d,SIGNALS,[['go','Go on'],['check','Check in'],['stop','Stop']],'Right.'),
 facts:(el,d)=>quiz(el,d,FACTS,[['true','True'],['false','Myth']],'Correct.'),
 flame(el,done){let q=shuffle(PEDALS).slice(0,8),h=.5;const on=[],offs=[];
  el.style.paddingTop=0;el.innerHTML=`<div class="ped"><img src="nightschool/img/warm.webp" alt=""></div><div class="gb"><div class="q"></div><div class="row"></div></div>${foot()}`;$('#sk').onclick=done;
  const lamp=()=>$('.ped img',el).style.filter=`brightness(${.3+h*.95}) saturate(${.55+h*.6})`;lamp();
  const ask=()=>{if(!q.length){const li=a=>a.length?a.map(t=>`<p>${t}</p>`).join(''):'<p>Nothing today</p>';$('.gb',el).innerHTML=`<div class="two"><div><h3>Turns me on</h3>${li(on)}</div><div><h3>My brakes</h3>${li(offs)}</div></div><button class="btn">Done</button>`;$('.gb .btn',el).onclick=done;return}
   $('.q',el).textContent=q[0];$('.row',el).innerHTML='<button class="btn g">Brake</button><button class="btn g">Neither</button><button class="btn g">Turns me on</button>';
   $$('.row button',el).forEach((b,j)=>b.onclick=()=>{const c=q.shift();if(j===0){offs.push(c);h=Math.max(0,h-.15)}if(j===2){on.push(c);h=Math.min(1,h+.15)}lamp();ask()})};ask()},
 pairs(el,done){const L=shuffle(PAIRS.map((p,i)=>[i,p[0]])),R=shuffle(PAIRS.map((p,i)=>[i,p[1]]));let a=null,n=0;
  const col=(x,s)=>`<div>${x.map(([i,t])=>`<button data-s="${s}" data-i="${i}">${t}</button>`).join('')}</div>`;
  el.innerHTML=`<div class="gb"><h2 style="font-size:31px">Match them up</h2><div class="pairs">${col(L,0)}${col(R,1)}</div></div>${foot()}`;$('#sk').onclick=done;
  $$('.pairs button',el).forEach(b=>b.onclick=()=>{if(b.classList.contains('ok'))return;
   if(!a||a.dataset.s===b.dataset.s){a?.classList.remove('sel');a=a===b?null:b;a?.classList.add('sel');return}
   const p=a;a=null;p.classList.remove('sel');if(p.dataset.i===b.dataset.i){p.classList.add('ok');b.classList.add('ok');if(++n===PAIRS.length){const s=$('#sk');s.textContent='Done';s.classList.remove('g');s.focus({preventScroll:true})}}
   else{[p,b].forEach(x=>{x.classList.add('no');setTimeout(()=>x.classList.remove('no'),550)})}})},
 stroke(el,done){el.style.paddingTop=0;
  el.innerHTML=`<div class="silk"><img draggable="false" src="nightschool/img/swatch.webp" alt=""><img draggable="false" class="fe" src="stickers/feather.webp" alt=""></div><div style="padding-top:18px"><div class="spd"><span>Slow</span><span>Lovely</span><span>Fast</span><i></i></div></div><div class="pg" style="margin-top:16px"><i></i></div>${foot()}`;$('#sk').onclick=done;
  const z=$('.silk',el),fe=$('.fe',el),bg=$('img',z),pin=$('.spd i',el),bar=$('.pg i',el),PX=matchMedia('(pointer:coarse)').matches?58:38,NEED=15;
  let last=null,trav=0,v=0,good=0,down=false,raf,t0=performance.now(),fin=false;
  const pos=e=>{const r=z.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  z.onpointerdown=e=>{e.preventDefault();down=true;last=pos(e);try{z.setPointerCapture(e.pointerId)}catch(_){}fe.style.transform=`translate(${last[0]}px,${last[1]}px)`};
  z.onpointermove=e=>{if(!down)return;const p=pos(e),dx=p[0]-last[0];trav+=Math.hypot(dx,p[1]-last[1]);last=p;fe.style.transform=`translate(${p[0]}px,${p[1]}px) rotate(${Math.max(-16,Math.min(16,-dx*2.200))}deg)`;fe.style.transformOrigin='4px 190px'};
  z.onpointerup=z.onpointercancel=()=>down=false;
  const tick=t=>{const dt=Math.min(.1,Math.max(.001,(t-t0)/1000));t0=t;const now=trav/PX/dt;trav=0;v+=(now-v)*Math.min(1,dt*4);
   /* scale: 1 cm/s sits at 16%, 10 cm/s at 66% */
   const x=v<=.05?0:Math.max(0,Math.min(98,16+50*Math.log10(v)));pin.style.left=x+'%';
   if(down&&v>=1&&v<=10)good+=dt;const g=Math.min(1,good/NEED);bar.style.width=g*100+'%';bg.style.filter=`brightness(${.7+g*.5}) saturate(${.85+g*.35})`;
   if(g>=1&&!fin){fin=true;const s=$('#sk');s.textContent='Done';s.classList.remove('g')}raf=requestAnimationFrame(tick)};
  raf=requestAnimationFrame(tick);stopGame=()=>{cancelAnimationFrame(raf);stopGame=()=>{}}},
 finder(el,done){const on=new Set();
  el.innerHTML=`<div class="gb" style="justify-content:flex-start"><h2 style="font-size:31px;padding-right:56px">What do you need tonight?</h2><div class="chips">${NEEDS.map(n=>`<button data-k="${n[0]}" aria-pressed="false">${n[1]}</button>`).join('')}</div><div id="fr" aria-live="polite"></div></div>${foot('Done')}`;$('#sk').onclick=done;
  const nm=Object.fromEntries(NEEDS),paint=()=>{const r=FITS.map(f=>[f,f[2].filter(t=>on.has(t))]).sort((a,b)=>b[1].length-a[1].length).filter(x=>!on.size||x[1].length).slice(0,on.size?3:8);
   $('#fr').innerHTML=r.map(([f,m])=>`<article class="fit"><h3>${f[0]}</h3><p>${f[1]}</p>${m.length?`<em>${m.map(t=>nm[t]).join(', ')}</em>`:''}</article>`).join('')};paint();
  $$('.chips button',el).forEach(b=>b.onclick=()=>{const k=b.dataset.k;on.has(k)?on.delete(k):on.add(k);b.setAttribute('aria-pressed',on.has(k));paint()})},
 words(el,done){const w={love:null,next:null};
  el.innerHTML=`<div class="gb"><p class="say" aria-live="polite"></p>${['love','next'].map(k=>`<div class="chips">${WORDS[k].map(t=>`<button data-k="${k}" aria-pressed="false">${t}</button>`).join('')}</div>`).join('<span></span>')}</div>${foot()}`;$('#sk').onclick=done;
  const paint=()=>{$('.say',el).innerHTML=`“I loved <u>${w.love||'&nbsp;…&nbsp;'}</u>. Next time, <u>${w.next||'&nbsp;…&nbsp;'}</u>?”`;if(w.love&&w.next){$('#sk').textContent='Done';$('#sk').classList.remove('g')}};paint();
  $$('.chips button',el).forEach(b=>b.onclick=()=>{w[b.dataset.k]=b.textContent;$$(`[data-k=${b.dataset.k}]`,el).forEach(x=>x.setAttribute('aria-pressed',x===b));paint()})}
};

/* ---------- hide, more ---------- */
function cover(){S.hidden=true;save();hostCover(true);over.innerHTML=`<section class="cover"><h1 tabindex="0">Shopping list</h1>${['Atta, 5 kg','Onions','Curd','Dishwash liquid','Coriander','AAA batteries','Bananas','Phenyl'].map(t=>`<label><input type="checkbox">${t}</label>`).join('')}</section>`;
 let h;const t=$('.cover h1'),out=()=>{S.hidden=false;save();hostCover(false);over.innerHTML=''};
 t.onpointerdown=()=>h=setTimeout(out,900);t.onpointerup=t.onpointerleave=t.onpointercancel=()=>clearTimeout(h);t.oncontextmenu=e=>e.preventDefault();t.onkeydown=e=>{if(e.key==='Enter')out()}}
const sheet=h=>{over.innerHTML=`<div class="dim"><section class="sheet" role="dialog" aria-modal="true">${h}</section></div>`;$('.dim').onclick=e=>{if(e.target.classList.contains('dim')||e.target.closest('[data-x]'))over.innerHTML=''};$('.sheet button')?.focus({preventScroll:true})};
function hide(){if(S.told)return cover();sheet('<h2>This turns into a shopping list</h2><p>To come back, press and hold the words “Shopping list”.</p><button class="btn" id="hk">Got it, hide</button>');$('#hk').onclick=()=>{S.told=true;cover()}}
function more(){sheet(`<h2>More</h2>
 <h3>If something isn't right</h3><p>Being pushed, scared or hurt is never part of this. In India, call <a href="tel:112">112</a> in an emergency, <a href="tel:181">181</a> for the women's helpline, or <a href="tel:14416">14416</a> for Tele-MANAS mental health support.</p>
 <h3>Not medical advice</h3><p>For pain, infections, contraception or pregnancy, see a doctor.</p>
 <h3>Where this comes from</h3><ul><li><a href="https://www.eurekalert.org/news-releases/840893">Herbenick and others, 2017</a>, on orgasm and touch</li><li><a href="https://pubmed.ncbi.nlm.nih.gov/19363489/">Löken and others, 2009</a>, on the speed of pleasant touch</li><li>Bancroft and Janssen, the dual control model</li><li><a href="https://health.cornell.edu/sites/health/files/pdf-library/sensate-focus.pdf">Cornell Health</a>, sensate focus</li><li><a href="https://www.cdc.gov/condom-use">CDC</a>, condoms</li><li><a href="https://www.who.int/news-room/fact-sheets/detail/emergency-contraception">WHO</a>, emergency contraception</li></ul>
 <button class="btn g" id="er">Erase my progress</button><button class="btn" data-x>Close</button>`);
 $('#er').onclick=e=>{const b=e.currentTarget;if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again to erase';return}try{localStorage.removeItem(KEY)}catch(_){}S={ok:false,done:[],hidden:false,told:false};over.innerHTML='';off.clear();gate()}}

root.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-n],[data-c]');if(!b)return;
 if(b.dataset.n)return enter(+b.dataset.n);
 if(b.dataset.c){const i=+b.dataset.c;if(!app.classList.contains('only'))return enter(i);if(!S.done.includes(NIGHTS[i].id))return;off.has(i)?off.delete(i):off.add(i);const c=$$('.cl')[i];c.classList.remove('set');c.classList.toggle('on',!off.has(i));if(!off.has(i))setTimeout(()=>c.classList.add('set'),1700);return}
 const a=b.dataset.a;if(a==='hide')hide();if(a==='more')more();
 if(a==='room'){app.classList.add('only');$('.bar').insertAdjacentHTML('beforeend',ib('leave','Leave the room',I.x,'x'))}
 if(a==='leave'){off.clear();home()}
 if(a==='back')goBack()});
if(S.ok)home();else gate();
return{back:back_,stop:()=>stopGame()};
};
