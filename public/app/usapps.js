/* Humdum Us apps: Mood Nudge (After Dark, 18+) and Anger Translator (Cool Down).
   Registered with cat "us" so they open from the Us tab and stay off the Activities shelf. */
(function(){
var HD=window.Humdum;if(!HD)return;var api=HD.api;
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function names(){var i=api.info();return {me:i.me,pt:i.pt}}
var TI='stroke="#2E3566" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
function tile(a,b,inner){var id="ut"+a.slice(1);return '<svg class="axtile" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><rect width="100" height="100" fill="url(#'+id+')"/>'+inner+'</svg>'}
var MN_ART='<rect x="40" y="44" width="20" height="34" rx="4" fill="#FFF4E0" '+TI+'/><path d="M50 24c4 6 9 9 9 15a9 9 0 0 1-18 0c0-6 5-9 9-15z" fill="#F7B267" '+TI+'/><path d="M50 32c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8z" fill="#FFE08A"/><path d="M28 80h44" '+TI+'/>';
var AT_ART='<path d="M18 26h40a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H36l-10 8v-8h-8a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6z" fill="#F28B8B" '+TI+'/><path d="M28 36l6 4M46 36l-6 4M30 47q7-4 14 0" fill="none" '+TI+'/><path d="M46 52h34a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6h-6v8l-10-8H46a6 6 0 0 1-6-6V58" fill="#A9D8C8" '+TI+'/><path d="M54 64q8 6 16 0" fill="none" '+TI+'/>';
var DD_ART='<rect x="24" y="30" width="30" height="44" rx="5" fill="#fff" transform="rotate(-10 39 52)" '+TI+'/><rect x="44" y="26" width="30" height="44" rx="5" fill="#F7D3E3" transform="rotate(8 59 48)" '+TI+'/><path d="M59 44c-2-3-6-1-5 1.5 1 2 5 4.5 5 4.5s4-2.5 5-4.5c1-2.5-3-4.5-5-1.5z" fill="#E86AA8"/>';
var BB_ART='<path d="M50 20l24 10v16c0 16-10 27-24 34-14-7-24-18-24-34V30z" fill="#CFE6DD" '+TI+'/><path d="M40 50l7 7 14-14" fill="none" '+TI+'/>';
HD.registerGame({title:"Desire Deck",sub:"Swipe privately. Only the matches show.",cat:"intimacy",soon:true,tint:"tp",icon:tile("#F8D6E6","#E2D6FA",DD_ART),mount:function(){}});
HD.registerGame({title:"Boundary Builder",sub:"Yes, maybe, not for us. Agreed together.",cat:"intimacy",soon:true,tint:"tl",icon:tile("#D5EDE6","#E1E4FA",BB_ART),mount:function(){}});
/* Night School: an 18+ course with its own age gate, in nightschool/night.js. priv keeps it out of the activity log and Suggested. */
var NS=null;
HD.registerGame({title:"Night School",sub:"",cat:"intimacy",ord:-1,priv:true,tint:"tp",icon:'<img class="axtile" src="nightschool/img/warm.webp" alt="">',
 back:function(){return !!(NS&&NS.back())},
 mount:function(el,A){var og=el.closest(".og"),t=document.title,box=document.createElement("div");el.classList.add("frame");og.classList.add("ns");el.appendChild(box);
  function cover(on){document.body.classList.toggle("nscover",on);document.title=on?"Shopping list":t}
  NS=window.NightSchool(box,cover);
  A.onClose(function(){if(NS)NS.stop();NS=null;cover(false)})}});
function pick(a,not){var x;do{x=a[Math.floor(Math.random()*a.length)]}while(a.length>1&&x===not);return x}
function cuse(n){try{return window.claude&&window.claude.use?window.claude.use(n):Promise.resolve(null)}catch(e){return Promise.resolve(null)}}

/* ======================= Mood Nudge ======================= */
var SET=["Fairy lights on, window open a crack","Candles, and both phones in another room","A long, warm shower together first","The balcony after midnight, one blanket","Fresh sheets and one low lamp","Rain sounds, lights off","Warm massage oil and no clock in sight","The couch, not the bed","A slow song you both know, on repeat","Morning, before the alarm, before the day"];
var MOOD=["Slow. No rush and no goal.","Playful. Laughing is allowed.","Teasing. Make them wait for it.","Tender. Lots of eye contact.","Bold. One of you leads tonight.","Sleepy and close.","New. Try one thing you haven't.","Quiet. Say it with your hands."];
var TRY=[["Spooning","Close and slow, easy to whisper."],["Lotus","Seated, wrapped up, face to face."],["Missionary, slower","Eye contact is the whole point."],["Switch who's on top","Whoever usually doesn't, leads."],["Edge of the bed","A change of height changes everything."],["Side by side","Lazy Sunday energy, any day."],["From behind","Lots of trust. Check in often."],["The chair","One sits, one settles on their lap."],["Massage first","Ten minutes each. Then see where it goes."]];
var MN_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c.5 2.6 3.5 4 3.5 7.2A3.5 3.5 0 0 1 12 13.7a3.5 3.5 0 0 1-3.5-3.5C8.5 8.5 10 7.6 10 6"/><path d="M7 21h10M8.5 21v-4.5a3.5 3.5 0 0 1 7 0V21"/></svg>';
HD.registerGame({title:"Mood Nudge",sub:"A setting, a mood and one thing to try. Shuffle until it feels right.",cat:"intimacy",tint:"tp",icon:tile("#F6CFE0","#DCCBF7",MN_ART),mount:function(el,A){
  var cur={s:pick(SET),m:pick(MOOD),t:pick(TRY)},keep={s:false,m:false,t:false},n=names();
  el.innerHTML='<div class="mn"><p class="mn-lead">Tonight, maybe:</p>'+
    '<button class="mn-c" data-mn="s"><span class="mn-k">Setting</span><b id="mns"></b><i class="mn-lk">Keep</i></button>'+
    '<button class="mn-c" data-mn="m"><span class="mn-k">Mood</span><b id="mnm"></b><i class="mn-lk">Keep</i></button>'+
    '<button class="mn-c" data-mn="t"><span class="mn-k">Try</span><b id="mnt"></b><small id="mnt2"></small><i class="mn-lk">Keep</i></button>'+
    '<div class="mn-act"><button class="btn sm ghost" data-mn="shuffle">Shuffle</button><button class="btn" data-mn="hint">Send as a hint to '+esc(n.pt)+'</button></div>'+
    '<p class="mn-after"><b>After:</b> water, a cuddle, and one thing you loved.</p>'+
    '</div>';
  function paint(flip){[["s","mns"],["m","mnm"]].forEach(function(p){var b=el.querySelector("#"+p[1]);b.textContent=cur[p[0]]});
    el.querySelector("#mnt").textContent=cur.t[0];el.querySelector("#mnt2").textContent=cur.t[1];
    ["s","m","t"].forEach(function(k){var c=el.querySelector('[data-mn="'+k+'"]');c.classList.toggle("kept",keep[k]);c.setAttribute("aria-pressed",keep[k]);if(flip&&!keep[k]){c.classList.remove("flip");void c.offsetWidth;c.classList.add("flip")}})}
  paint();
  el.addEventListener("click",function(e){var b=e.target.closest("[data-mn]");if(!b)return;var v=b.getAttribute("data-mn");
    if(v==="shuffle"){if(!keep.s)cur.s=pick(SET,cur.s);if(!keep.m)cur.m=pick(MOOD,cur.m);if(!keep.t)cur.t=pick(TRY,cur.t);paint(true);return}
    if(v==="hint"){A.say("Tonight? "+cur.s+".");A.toast("Sent to "+n.pt+".");return}
    keep[v]=!keep[v];paint();
  });
}});

/* ======================= Anger Translator ======================= */
var AT_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h9a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H9l-3 2.5V13H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M15 9h5a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-1v2.5L16 17h-3"/><path d="M6.5 8.6l1.2 1.2M9.7 8.6l-1.2 1.2" opacity=".8"/></svg>';
var MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
var COPY='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
var RULES=[[/phone|insta|scroll|reel|screen|laptop|ignor|not listen|don'?t listen|never listen/i,"unheard","I'm talking and it feels like you're somewhere else","you to put the phone down and be here with me"],
  [/dish|clean|mess|chore|laundry|cook|kitchen|bed ?sheet|house ?work|everything myself/i,"stretched thin","the housework keeps landing on me","us to split this more evenly"],
  [/late|wait|time|cancel|forgot|forget|plan/i,"let down","plans change without a heads-up","a little more notice, and for us to stick to what we say"],
  [/mom|mum|mother|dad|father|family|in-?law|sister|brother/i,"caught in the middle","family stuff comes between us","to feel like we're a team on this"],
  [/money|spend|spent|bill|rent|emi|loan|salary|shopping/i,"anxious","money decisions happen without me","us to decide the big ones together"],
  [/lie|lied|lying|hid|hide|secret/i,"hurt and unsure","I find out about things later","honesty, even when it's awkward"],
  [/friend|out with|party|drink/i,"left out","plans with others come first","to feel like a priority too"]];
var SAFE=/\b(hit|hits|hitting|slap|push(ed)? me|hurt me|scared of (him|her|you)|afraid of (him|her|you)|threat|kill|die|suicid|end it|harm myself)\b/i;
function ruleTranslate(raw,pt){
  var r=null;for(var i=0;i<RULES.length;i++)if(RULES[i][0].test(raw)){r=RULES[i];break}
  var feel=r?r[1]:"frustrated",sit=r?r[2]:"this happens",need=r?r[3]:"us to talk it through properly";
  return {feelings:r?[feel,"tired"]:["frustrated","hurt"],need:need,
    calm:"Hey "+pt+", something's been bothering me and I'd rather say it than sit on it. When "+sit+", I end up feeling "+feel+". Can we talk about it tonight?",
    honest:"When "+sit+", I feel "+feel+". I'm not trying to fight. I just need "+need+".",
    pause:"I'm too worked up to say this well right now. Can I take twenty minutes and come find you? I do want to sort it out."};
}
HD.registerGame({title:"Anger Translator",sub:"",cat:"cool",tint:"tv",icon:tile("#D6E6F8","#E3DBFA",AT_ART),mount:function(el,A){
  var n=names(),dict=null;
  el.innerHTML='<div class="at">'+
    '<label class="at-l" for="atraw">What you want to say</label>'+
    '<div class="at-box"><textarea id="atraw" rows="5" placeholder="Type it raw. Swear if you need to. '+esc(n.pt)+' never sees this part."></textarea>'+
    '<button class="at-mic" id="atmic" hidden aria-label="Speak instead">'+MIC+'</button></div>'+
    '<p class="at-live" id="atlive" aria-live="polite"></p>'+
    '<div class="at-act"><button class="btn sm ghost" data-at="burn">Let it go</button><button class="btn" data-at="go">Translate</button></div>'+
    '<div id="atout" aria-live="polite"></div></div>';
  var ta=el.querySelector("#atraw"),out=el.querySelector("#atout"),mic=el.querySelector("#atmic"),live=el.querySelector("#atlive");
  cuse("dictation").then(function(d){dict=d;if(!d)return;mic.hidden=false;
    d.onPartial(function(o){live.textContent=o.text});
    d.onFinal(function(o){ta.value=(ta.value?ta.value.replace(/\s*$/," "):"")+o.text;live.textContent=""});
    d.onState(function(o){mic.classList.toggle("on",o.state==="listening");if(o.state!=="listening")live.textContent=""})});
  mic.addEventListener("click",function(){if(!dict)return;if(mic.classList.contains("on")){dict.stop().catch(function(){});return}
    dict.start().catch(function(e){if(e&&e.code==="not_granted"){mic.hidden=true;A.toast("No mic. Typing works just as well.")}})});
  A.onClose(function(){if(dict&&mic.classList.contains("on"))dict.stop().catch(function(){})});
  function card(k,label,txt){return '<div class="at-c" data-k="'+k+'"><span class="at-k">'+label+'</span><p>'+esc(txt)+'</p><div class="at-cb"><button class="btn sm ghost" data-at="send" data-v="'+k+'">Send to '+esc(n.pt)+'</button><button class="btn at-copy" data-at="copy" data-v="'+k+'">'+COPY+'<span>Copy</span></button></div></div>'}
  var last=null;
  function show(r){last=r;
    if(r.safety){out.innerHTML='<div class="at-safe"><b>This sounds bigger than a bad day.</b><p>If you feel unsafe, or someone is getting hurt, please reach out to someone you trust or a local helpline right now. You deserve support, not just better wording.</p></div>';return}
    out.innerHTML='<div class="at-feel"><span>Underneath, maybe:</span>'+(r.feelings||[]).slice(0,3).map(function(f){return '<i>'+esc(f)+'</i>'}).join("")+(r.need?'<span class="at-need">What you need: '+esc(r.need.replace(/^(you need|i need)\s*/i,""))+'</span>':'')+'</div>'+
      card("calm","Gentle",r.calm)+card("honest","Straight",r.honest)+card("pause","Not now, later",r.pause);
    [].forEach.call(out.querySelectorAll(".at-c"),function(c,i){c.style.animationDelay=(i*90)+"ms"});
  }
  function translate(){
    var raw=ta.value.trim();if(!raw){A.toast("Say it first. Messy is fine.");ta.focus();return}
    if(SAFE.test(raw)){show({safety:true});return}
    show(ruleTranslate(raw,n.pt));
  }
  el.addEventListener("click",function(e){var b=e.target.closest("[data-at]");if(!b)return;var a=b.getAttribute("data-at"),v=b.getAttribute("data-v");
    if(a==="go"){translate();return}
    if(a==="burn"){if(!ta.value.trim()){A.toast("Nothing to let go of. Nice.");return}ta.classList.add("burn");setTimeout(function(){ta.value="";ta.classList.remove("burn");out.innerHTML=""},700);A.toast("Gone. Only the kinder version stays.");return}
    if(a==="copy"&&last){var t=last[v];(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){b.classList.add("done");b.querySelector("span").textContent="Copied";setTimeout(function(){b.classList.remove("done");b.querySelector("span").textContent="Copy"},1800)},function(){A.toast("Copy didn't work here. Long-press the text instead.")});return}
    if(a==="send"&&last){A.say(last[v]);A.toast("Sent to "+n.pt+".");b.disabled=true;b.textContent="Sent";return}
  });
}});
})();
