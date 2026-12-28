/* The Calendar tab and Micro-dates. One list of days for both people, made of tasks, micro-dates,
   Date Plans with a day on them, and reminders pinned on the canvas. Tasks and done marks are shared
   records; the rest are shown here but live where they were made. */
(function(){
"use strict";
var HD=window.Humdum,A=HD.api,D=HumRoom.data,CV=HumRoom.canvas,$=A.$,esc=A.esc,IC=A.IC;
var CAT={Home:"#5B9BE6",Family:"#8E7BEA",Help:"#E8B94A",Meals:"#F08A5D",Closeness:"#F2A9C8",Us:"#E46A9E"};
var DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],BACK=2,WEEKS=26;
var sel=null,fcat=null,day0=today(); /* the open day, and one category to show */

/* ---------- days ---------- */
function pad(n){return (n<10?"0":"")+n}
function key(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function today(){return key(new Date())}
function dateOf(k){var p=k.split("-");return new Date(+p[0],+p[1]-1,+p[2],12)}
function plus(k,n){var d=dateOf(k);d.setDate(d.getDate()+n);return key(d)}
function dow(k){return (dateOf(k).getDay()+6)%7}
function away(k){return Math.round((dateOf(k)-dateOf(today()))/864e5)}
function clk(t){var p=t.split(":"),h=+p[0];return (h%12||12)+":"+p[1]+(h<12?" am":" pm")}
function dayName(k){var n=away(k),d=dateOf(k);if(n===0)return "Today";if(n===1)return "Tomorrow";var t=new Date();
  return DAYS[dow(k)]+" "+d.getDate()+(d.getMonth()!==t.getMonth()||d.getFullYear()!==t.getFullYear()?" "+MON[d.getMonth()]:"")}
/* everything on a day; k is what a done mark is stored under */
function items(day){
  var w=dow(day),out=[];
  D.list("task").forEach(function(r){var t=r.data;if(t.days.length?t.days.indexOf(w)>-1&&t.date<=day:t.date===day)out.push({id:r.id,t:t.t,cat:t.cat,time:t.time,who:t.who,task:true,rep:t.days.length>0})});
  var md=D.get("md",day);if(md)out.push({id:"md",t:"Micro-date: "+md.data.t,cat:"Closeness",time:null,who:"us",src:"Micro-dates"});
  D.list("date").forEach(function(r){if(r.data.d===day)out.push({id:r.id,t:r.data.name||"Date night",cat:"Us",time:r.data.tm||null,who:"us",src:"Date Plans"})});
  CV.items().forEach(function(i){if(i.type==="reminder"&&i.data.date===day)out.push({id:i.id,t:i.data.text,cat:"Us",time:i.data.time||null,who:"us",pin:true,done:!!i.data.done})});
  out.forEach(function(x){x.k=x.id+"."+day;x.day=day;if(!x.pin)x.done=!!D.get("tick",x.k)});
  return out.sort(function(a,b){return a.done-b.done||((a.time||"99")<(b.time||"99")?-1:(a.time||"99")>(b.time||"99")?1:0)});
}
function find(k){var i=k.lastIndexOf(".");return items(k.slice(i+1)).filter(function(x){return x.k===k})[0]}
function setDone(x,v){
  if(x.pin){var i=CV.get(x.id);if(i)CV.edit(x.id,Object.assign({},i.data,{done:v}));return}
  if(v)D.put("tick",x.k,{});else D.del("tick",x.k)}

/* ---------- the page ---------- */
function ini(w){var me=w===D.me();return '<i style="background:'+(me?"var(--you)":"var(--rose)")+'">'+esc((me?A.me():A.pt()).charAt(0))+'</i>'}
function ownMark(x){
  var in_=x.who==="us"?ini(D.me())+ini(D.pt()):x.who==="any"?'<i class="any">+</i>':ini(x.who);
  return x.task?'<button class="own" data-act="cal-own" data-v="'+esc(x.k)+'" aria-label="Who: '+(x.who==="us"?"both":x.who==="any"?"either":esc(x.who===D.me()?A.me():A.pt()))+'">'+in_+'</button>':'<span class="own">'+in_+'</span>'}
function row(x){
  return '<li class="it'+(x.done?" done":"")+'"><span class="tm">'+(x.time?clk(x.time).replace(" ","<br>"):"")+'</span><span class="cb" style="background:'+CAT[x.cat]+'"></span>'+
    '<button class="t" data-act="cal-open" data-v="'+esc(x.k)+'">'+esc(x.t)+(x.rep?'<svg class="rep" viewBox="0 0 24 24" role="img" aria-label="Repeats"><path d="M5 11a7 7 0 0 1 12-4l2 2M19 13a7 7 0 0 1-12 4l-2-2M19 4.500V9h-4.500M5 19.500V15h4.500"/></svg>':"")+'</button>'+ownMark(x)+
    '<button class="tick" role="checkbox" aria-checked="'+x.done+'" aria-label="Done: '+esc(x.t)+'" data-act="cal-tick" data-v="'+esc(x.k)+'">'+IC.check+'</button></li>'}
function week(){
  var t=today(),a=plus(t,-dow(t)-BACK*7),h='<div class="week" id="wk" role="group" aria-label="Days">';
  for(var i=0;i<WEEKS*7;i++){var k=plus(a,i),cats=[];
    items(k).forEach(function(x){if(cats.indexOf(x.cat)<0)cats.push(x.cat)});
    h+='<button class="wd'+(k===sel?" on":"")+(k<t?" past":"")+(i%7===0?" mon":"")+'" data-act="cal-day" data-v="'+k+'" aria-pressed="'+(k===sel)+'" aria-label="'+dateOf(k).toDateString()+'"><span class="dl">'+(k===t?"TODAY":DAYS[i%7].charAt(0))+'</span><b>'+dateOf(k).getDate()+'</b><span class="dots">'+cats.slice(0,4).map(function(c){return '<i style="background:'+CAT[c]+'"></i>'}).join("")+'</span></button>'}
  return h+'</div>'}
function view(){
  if(!sel)sel=today();
  var list=items(sel),cats=[];list.forEach(function(x){if(cats.indexOf(x.cat)<0)cats.push(x.cat)});
  if(fcat&&cats.indexOf(fcat)<0)fcat=null;
  var show=fcat?list.filter(function(x){return x.cat===fcat}):list;
  return '<div class="pg tasks"><section class="calz">'+week()+'</section>'+
   '<section class="dayp"><div class="dh"><b>'+dayName(sel)+'</b><span class="cf">'+cats.map(function(c){return '<button data-act="cal-cat" data-v="'+c+'" aria-pressed="'+(fcat===c)+'" title="'+c+'"><i style="background:'+CAT[c]+'"></i>'+(fcat===c?c:"")+'</button>'}).join("")+'</span></div>'+
   '<ul class="items">'+show.map(row).join("")+'</ul>'+
   '<form class="addrow dayfoot" id="taskForm"><input id="taskIn" class="input" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Add a task for this day" aria-label="Add a task"><button class="plus" type="submit" aria-label="Add">+</button></form></section></div>'}
/* keep the strip, the list and a half-typed task where they were */
function keep(){var w=$("#wk"),l=$(".items"),i=$("#taskIn");return w?{w:w.scrollLeft,l:l.scrollTop,t:i.value,f:document.activeElement===i,s:sel}:null}
function after(was){
  var w=$("#wk"),i=$("#taskIn");if(!w)return;
  if(was){w.scrollLeft=was.w;if(was.s===sel)$(".items").scrollTop=was.l;i.value=was.t;if(was.f)i.focus()}
  else{var on=w.querySelector(".on");if(on)w.scrollLeft=Math.floor([].indexOf.call(w.children,on)/7)*w.clientWidth}
  $("#taskForm").onsubmit=function(e){e.preventDefault();var t=i.value.trim();if(!t)return;i.value="";
    D.put("task",D.id(),{t:t.charAt(0).toUpperCase()+t.slice(1),cat:"Home",date:sel,time:null,who:"any",days:[]})}}

/* ---------- one task ---------- */
function editTask(id,day){
  var r=D.get("task",id);if(!r)return;var w=JSON.parse(JSON.stringify(r.data));
  var who=[[D.me(),A.me()],[D.pt(),A.pt()],["us","Both"],["any","Either"]];
  var m=A.sheet('<div class="axs-hd"><b>Task</b></div><input class="input" id="ctT" maxlength="60" value="'+esc(w.t)+'" aria-label="Task">'+
    '<div class="chipsel" data-g="cat" role="group" aria-label="Category">'+Object.keys(CAT).map(function(c){return '<button data-v="'+c+'" aria-pressed="'+(w.cat===c)+'"><i class="cdot" style="background:'+CAT[c]+'"></i>'+c+'</button>'}).join("")+'</div>'+
    '<div class="axrow"><input class="input" type="date" id="ctD" value="'+w.date+'" aria-label="Date"><input class="input" type="time" id="ctH" value="'+(w.time||"")+'" aria-label="Time"></div>'+
    '<div class="crep" data-g="rep" role="group" aria-label="Repeat every">'+DAYS.map(function(d,i){return '<button data-v="'+i+'" aria-label="Every '+d+'" aria-pressed="'+(w.days.indexOf(i)>-1)+'">'+d.charAt(0)+'</button>'}).join("")+'</div>'+
    '<div class="tog" data-g="who" role="group" aria-label="Who">'+who.map(function(o){return '<button data-v="'+esc(o[0])+'" aria-pressed="'+(w.who===o[0])+'">'+esc(o[1])+'</button>'}).join("")+'</div>'+
    '<div class="axact"><button class="btn sm ghost axdel" data-x="del">Delete</button><button class="btn" data-x="save">Save</button></div>');
  m.addEventListener("click",function(e){
    var b=e.target.closest("button");if(!b)return;var g=b.parentElement.getAttribute("data-g"),v=b.getAttribute("data-v"),x=b.getAttribute("data-x");
    if(g==="cat"||g==="who"){w[g]=v;b.parentElement.querySelectorAll("button").forEach(function(o){o.setAttribute("aria-pressed",o===b)})}
    else if(g==="rep"){var i=w.days.indexOf(+v);if(i>-1)w.days.splice(i,1);else w.days.push(+v);b.setAttribute("aria-pressed",i<0)}
    else if(x==="del"){m.remove();D.del("task",id);A.toast("Task deleted",function(){D.undo(r)})}
    else if(x==="save"){var t=$("#ctT",m).value.trim();if(!t){A.toast("Name the task first.");return}
      w.t=t;w.date=$("#ctD",m).value||w.date;w.time=$("#ctH",m).value||null;m.remove();D.put("task",id,w);
      if(!w.days.length&&w.date!==day){sel=w.date;A.refresh()}}
  });
}
function act(a,v){
  if(a==="cal-day"){sel=v;fcat=null;A.refresh();return}
  if(a==="cal-cat"){fcat=fcat===v?null:v;A.refresh();return}
  var x=find(v);if(!x)return;
  if(a==="cal-tick"){setDone(x,!x.done);if(x.pin)A.refresh();return}
  if(a==="cal-own"){var ord=[D.me(),D.pt(),"us","any"],t=D.get("task",x.id);D.put("task",x.id,Object.assign({},t.data,{who:ord[(ord.indexOf(t.data.who)+1)%4]}));return}
  if(a==="cal-open"){if(x.task)editTask(x.id,x.day);else if(x.src)A.go(x.src);else A.page("us")}
}
/* open the calendar on a day, with one item lit */
function show(k){var i=k.lastIndexOf(".");sel=k.slice(i+1);fcat=null;A.page("tasks");after(null);
  var b=document.querySelector('[data-act="cal-tick"][data-v="'+k+'"]'),li=b&&b.closest("li");if(li){li.scrollIntoView({block:"center"});li.classList.add("flash")}}
function addToday(t){var id=D.id();D.put("task",id,{t:t,cat:"Closeness",date:today(),time:null,who:"us",days:[]});show(id+"."+today())}
window.HumCal={view:view,keep:keep,after:after,act:act,items:items,today:today,plus:plus,away:away,clk:clk,show:show,addToday:addToday,home:function(){sel=today();fcat=null},
  /* back after midnight: don't sit on yesterday */
  wake:function(){if(day0!==today()){if(!sel||sel===day0)sel=today();day0=today()}},CAT:CAT};

/* ---------- Micro-dates ---------- */
var MICRO=[["Tea on the balcony",10],["A ten-minute walk",10],["Share a mango",10],["One song, one dance",5],["Filter coffee, phones away",15],["Sunset from the terrace",15],["Read each other a page",10],["Cook one dish together",30]];
HD.registerGame({title:"Micro-dates",cat:"spark",tint:"tb",
 get icon(){var m=D.get("md",today());return m?'<span class="gbs"><i class="t">Today</i></span>':""},
 mount:function(el,A){
  function paint(){var md=D.get("md",today()),t=md&&md.data.t,own=t&&!MICRO.some(function(m){return m[0]===t}),i=el.querySelector("#spin"),half=i?i.value:"";
   el.innerHTML='<div class="spk">'+(own?'<p class="spk-now">Today: <b>'+esc(t)+'</b></p>':'')+'<div class="dlist">'+MICRO.map(function(m,i){return '<button class="dopt'+(t===m[0]?" on":"")+'" data-sp="md" data-v="'+i+'" aria-pressed="'+(t===m[0])+'"><span>'+esc(m[0])+'</span><em>'+m[1]+' min</em></button>'}).join("")+'</div><form class="cust"><input class="input" id="spin" maxlength="60" placeholder="Or plan your own" aria-label="Your own micro-date"><button class="btn">Add</button></form></div>';
   el.querySelector("#spin").value=half;
   el.querySelector("form").onsubmit=function(e){e.preventDefault();var v=el.querySelector("#spin").value.trim();if(!v){A.toast("Write the plan first.");return}el.querySelector("#spin").value="";set(v)}}
  function set(t){D.put("md",today(),{t:t});A.toast("On today\u2019s Calendar, for both of you.")}
  paint();A.onClose(D.on("md",paint));
  el.addEventListener("click",function(e){var b=e.target.closest("[data-sp]");if(!b)return;var t=MICRO[+b.getAttribute("data-v")][0],md=D.get("md",today());
   if(md&&md.data.t===t)D.del("md",today());else set(t)});
 }});
})();
