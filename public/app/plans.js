/* Travel Plans and Date Plans: a wall of framed plans, soonest first. Both can add, change and remove.
   A plan with a day on it also shows on the Calendar. Photos are the couple's own, stored like the canvas ones. */
(function(){
"use strict";
var HD=window.Humdum,A=HD.api,D=HumRoom.data,esc=A.esc;
function pad(n){return (n<10?"0":"")+n}
function todayStr(){return HumCal.today()}
var MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],MONL=["January","February","March","April","May","June","July","August","September","October","November","December"],WD=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function hash(s){var h=7;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%100003;return h}
function niceTime(t){if(!t)return "";var p=t.split(":"),h=+p[0],m=+p[1];return ((h+11)%12+1)+(m?":"+pad(m):"")+" "+(h<12?"am":"pm")}
var PIN='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5a7 7 0 0 0-7 7c0 5 7 12 7 12s7-7 7-12a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z"/></svg>';
var PAL=[["#BFD8F6","#E8D9F7"],["#F6CFDF","#F9E6C9"],["#C9EBDD","#D6E2FA"],["#E0D4FA","#F6D3E2"],["#F7E2B8","#F3C9C9"],["#CDE7F2","#E3F1D2"]];
function artTravel(seed){var p=PAL[seed%PAL.length];
  return '<svg viewBox="0 0 80 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="at'+seed+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+p[0]+'"/><stop offset="1" stop-color="'+p[1]+'"/></linearGradient></defs><rect width="80" height="100" fill="url(#at'+seed+')"/><circle cx="'+(20+seed%40)+'" cy="30" r="9" fill="#FFF4D6"/><path d="M0 78 L22 50 L34 64 L50 40 L80 76 V100 H0Z" fill="#8E9BD6" opacity=".55"/><path d="M0 88 L18 70 L38 86 L58 66 L80 84 V100 H0Z" fill="#6F7DC4" opacity=".6"/><path d="M10 22c8-4 16-4 24 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/></svg>'}
function artDate(seed){var p=PAL[(seed+3)%PAL.length];
  return '<svg viewBox="0 0 80 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ad'+seed+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+p[0]+'"/><stop offset="1" stop-color="'+p[1]+'"/></linearGradient></defs><rect width="80" height="100" fill="url(#ad'+seed+')"/><circle cx="58" cy="22" r="6" fill="#FFF4D6" opacity=".9"/><path d="M26 44h12l-2 14a4 4 0 0 1-8 0z M32 62v12 M26 74h12" stroke="#6F7DC4" stroke-width="2" fill="rgb(255 255 255 / .55)" stroke-linejoin="round"/><path d="M44 44h12l-2 14a4 4 0 0 1-8 0z M50 62v12 M44 74h12" stroke="#C0688F" stroke-width="2" fill="rgb(255 255 255 / .55)" stroke-linejoin="round"/><path d="M40 34c-3-4-9-2-8 2 1 3 8 7 8 7s7-4 8-7c1-4-5-6-8-2z" fill="#E88AAF"/></svg>'}


function planApp(cfg){
  function info(it){
    if(cfg.app==="trip"){
      if(it.y==null||it.m==null)return {v:null,past:false,label:"Unplanned"};
      var n=new Date(),v=it.y*12+it.m;return {v:v,past:v<n.getFullYear()*12+n.getMonth(),label:MONL[it.m]+" "+it.y}}
    if(!it.d)return {v:null,past:false,label:"Unplanned"};
    var p=it.d.split("-"),day=new Date(+p[0],+p[1]-1,+p[2]),tp=it.tm?it.tm.split(":"):[0,0];
    return {v:+day+(+tp[0]*60+ +tp[1])*6e4,past:it.d<todayStr(),label:WD[day.getDay()]+", "+day.getDate()+" "+MON[day.getMonth()]+(day.getFullYear()!==new Date().getFullYear()?" "+day.getFullYear():"")+(it.tm?" \u00b7 "+niceTime(it.tm):"")}}
  function frame(o){
    var r=o.r,it=r.data,f=o.f,seed=hash(r.id),pic=r.media?'<img src="/api/media/'+r.media+'" alt="" loading="lazy">':(cfg.app==="trip"?artTravel(seed):artDate(seed));
    return '<button class="pfr'+(f.v==null?" un":"")+(f.past?" past":"")+'" data-pf="'+esc(r.id)+'" aria-label="'+esc((it.name||"Untitled")+", "+f.label)+'">'+
      '<span class="pfr-mould"><span class="pfr-mat"><span class="pfr-pic">'+pic+(f.v==null?'<span class="pfr-stamp">Unplanned</span>':'')+(it.link?'<span class="pfr-pin" title="Has a link">'+PIN+'</span>':'')+'</span>'+
      '<span class="pfr-plq"><b>'+esc(it.name||"Untitled")+'</b>'+(f.v==null?'':'<em>'+esc(f.label)+'</em>')+'</span></span></span></button>'}
  function list(){
    var up=[],un=[],past=[];
    D.list(cfg.app).forEach(function(r){var f=info(r.data);(f.v==null?un:f.past?past:up).push({r:r,f:f})});
    if(!up.length&&!un.length&&!past.length)return '<div class="pfr-empty"><b>'+cfg.empty+'</b></div>';
    up.sort(function(a,b){return a.f.v-b.f.v});past.sort(function(a,b){return b.f.v-a.f.v});
    function part(t,l){return l.length?(t?'<div class="pfr-div"><span>'+t+'</span></div>':"")+l.map(frame).join(""):""}
    return part("",up)+part("Unplanned",un)+part(cfg.past,past)}
  function edit(r){
    var isNew=!r,w=r?JSON.parse(JSON.stringify(r.data)):{name:""},media=r?r.media:null,blob=null,busy=false,y0=new Date().getFullYear(),years=[0,1,2,3,4,5].map(function(k){return y0+k});
    if(w.y&&years.indexOf(w.y)<0)years.unshift(w.y);
    var when=cfg.app==="trip"
      ?'<div class="axrow"><select class="input" id="axm" aria-label="Month"><option value="">Month</option>'+MONL.map(function(m,i){return '<option value="'+i+'"'+(w.m===i?" selected":"")+'>'+m+'</option>'}).join("")+'</select><select class="input" id="axy" aria-label="Year"><option value="">Year</option>'+years.map(function(y){return '<option'+(w.y===y?" selected":"")+'>'+y+'</option>'}).join("")+'</select></div>'
      :'<div class="axrow"><input class="input" type="date" id="axd" value="'+esc(w.d||"")+'" aria-label="Date"><input class="input" type="time" id="axt" value="'+esc(w.tm||"")+'" aria-label="Time"></div>';
    var m=A.sheet('<div class="axs-hd"><b>'+(isNew?"New ":"Edit ")+cfg.noun+'</b></div>'+
      '<label class="axph"><span id="axp"></span><input type="file" accept="image/*" id="axf" hidden></label><button class="axlink" data-x="noimg">Remove photo</button>'+
      '<input class="input" id="axn" maxlength="40" placeholder="'+cfg.namePh+'" value="'+esc(w.name)+'" aria-label="Name">'+when+
      (cfg.app==="date"?'<input class="input" id="axl" inputmode="url" maxlength="490" placeholder="Google Maps or any link" value="'+esc(w.link||"")+'" aria-label="Link">'+(w.link?'<a class="btn sm ghost axopen" href="'+esc(w.link)+'" target="_blank" rel="noopener">'+PIN+' Open link</a>':''):'')+
      '<div class="axact">'+(isNew?'':'<button class="btn sm ghost axdel" data-x="del">Remove</button>')+'<button class="btn" data-x="save">'+(isNew?"Add to the wall":"Save")+'</button></div>');
    function $(s){return m.querySelector(s)}
    function pic(){var u=blob?URL.createObjectURL(blob):media?"/api/media/"+media:"";$("#axp").innerHTML=u?'<img src="'+u+'" alt="">':"+ Add a photo";$(".axlink").hidden=!u}
    pic();
    $("#axf").addEventListener("change",function(e){var f=e.target.files[0];e.target.value="";if(!f)return;HumPhoto.shrink(f,1000,.8).then(function(s){blob=s.blob;pic()},function(){A.toast("That photo couldn\u2019t be read. Try a JPG or PNG.")})});
    m.addEventListener("click",function(e){
      var b=e.target.closest("[data-x]"),x=b&&b.getAttribute("data-x");if(!b||busy)return;
      if(x==="noimg"){e.preventDefault();blob=media=null;pic();return}
      if(x==="del"){m.remove();D.del(cfg.app,r.id);A.toast("Removed",function(){D.undo(r)});return}
      var o={name:$("#axn").value.trim()};
      if(!o.name&&!media&&!blob){A.toast("Add a name or a photo.");return}
      if(cfg.app==="trip"){var mv=$("#axm").value,yv=$("#axy").value;if(mv!==""&&yv!==""){o.m=+mv;o.y=+yv}else if(mv!==""||yv!==""){A.toast("Pick both the month and the year.");return}}
      else{var d=$("#axd").value,t=$("#axt").value,l=$("#axl").value.trim();if(d){o.d=d;if(t)o.tm=t}else if(t){A.toast("Pick the day too.");return}
        if(l){if(!/^https?:\/\//i.test(l))l="https://"+l;try{l=new URL(l);if(l.hostname.indexOf(".")<1)throw 0;o.link=l.href}catch(z){A.toast("That link doesn\u2019t look right.");return}}}
      busy=true;b.textContent="Saving\u2026";
      (blob?HumPhoto.send(blob):Promise.resolve(media)).then(function(id){m.remove();D.put(cfg.app,r?r.id:D.id(),o,id)},function(er){busy=false;b.textContent=isNew?"Add to the wall":"Save";A.toast(er.message)})})}
  HD.registerGame({title:cfg.title,app:cfg.app,cat:"plans",tint:cfg.tint,mount:function(el,A){
    var hd=el.parentElement.querySelector(".oghd");hd.classList.add("act");hd.insertAdjacentHTML("beforeend",'<button class="btn sm">+ Add '+cfg.noun+'</button>');hd.lastElementChild.onclick=function(){edit(null)};
    el.innerHTML='<div class="pfa"><div class="pfr-grid"></div></div>';var g=el.querySelector(".pfr-grid");
    function paint(){g.innerHTML=list()}paint();
    g.addEventListener("click",function(e){var f=e.target.closest("[data-pf]");if(f){var r=D.get(cfg.app,f.getAttribute("data-pf"));if(r)edit(r)}});
    A.onClose(A.clearSheets);A.onClose(D.on(cfg.app,paint))}});
}
planApp({app:"trip",title:"Travel Plans",noun:"place",namePh:"Place or trip name",tint:"tb",past:"Been there",empty:"Your travel wall is empty"});
planApp({app:"date",title:"Date Plans",noun:"date",namePh:"Place or plan",tint:"tp",past:"Done",empty:"No dates yet"});
})();
