/* Humdum sticker catalogue and themes (prototype). In a real build this comes from the server, so new packs ship without an app update.
   A sticker is addressed as "<pack>:<id>"; the original free set keeps its short keys (love, brk, ...) so old messages still show.
   Art: one rendered image per sticker in stickers/<name>.webp, shared by chat and the Us scrapbook.
   HD_ART[name] = [height / width, main colour]. HD_WORDS = stickers with their words in the picture, drawn slightly larger. */
(function(){
var HD_ART={"accha":[0.437,"#80477B"],"anar":[1.061,"#E28275"],"arre":[0.766,"#C6503A"],"behave":[0.409,"#A6325D"],"bell":[1.255,"#7B6924"],"boat":[0.775,"#468ABF"],"brk":[0.849,"#C2844E"],"call":[0.478,"#329C8E"],"camera":[0.591,"#744F56"],"cane":[1.51,"#9A4D45"],"chai":[2.193,"#905D36"],"chaiq":[0.621,"#A77953"],"cherry":[1.12,"#8F4232"],"chili":[0.989,"#BA2E2E"],"cloud":[0.794,"#7C99C8"],"comeh":[0.843,"#8266AC"],"cuffs":[0.516,"#B13656"],"diya":[0.736,"#AE6636"],"dphoto":[0.648,"#9C6937"],"drop":[1.462,"#4B91C9"],"dwish":[0.879,"#A15241"],"feather":[1.338,"#DB658A"],"flameheart":[1.4,"#CA3A3A"],"frog":[0.725,"#6BA548"],"gift":[1.074,"#CD5136"],"gm":[0.835,"#CC7D49"],"gn":[1.238,"#927A91"],"haha":[1.268,"#D2714B"],"heart":[0.896,"#DE608C"],"hoho":[1.632,"#AD1420"],"home":[1.071,"#B18D68"],"hug":[1.427,"#844525"],"jaanu":[0.481,"#9F3C59"],"khaana":[1.0,"#C26E50"],"kiss":[0.72,"#C53352"],"kyahua":[0.72,"#315EB6"],"laddoo":[0.783,"#BF8326"],"lantern":[1.876,"#CA8573"],"lips":[0.654,"#B92445"],"love":[0.896,"#CE2C3C"],"marigold":[1.028,"#C07E16"],"mask":[0.766,"#683980"],"miss":[1.04,"#E5C67A"],"moons":[1.04,"#E5BF7B"],"mug":[1.213,"#B62738"],"omw":[0.684,"#918936"],"pakka":[0.475,"#467754"],"pin":[1.48,"#CF376E"],"plane":[0.626,"#A3B8DE"],"proud":[1.074,"#845071"],"rainbow":[0.558,"#AF775E"],"rangoli":[0.989,"#B5534B"],"reached":[0.492,"#A14880"],"rocket":[1.251,"#CB5853"],"snow":[1.123,"#BECDF0"],"snowman":[1.046,"#B85D5E"],"sorry":[0.486,"#405E9F"],"sparkle":[0.931,"#E7B948"],"sparkler":[1.314,"#FAB183"],"star":[0.945,"#DFA833"],"stocking":[1.556,"#973234"],"sun":[1.113,"#E09B36"],"suno":[0.431,"#C45A47"],"tapeB":[0.245,"#8AB1D6"],"tapeP":[0.245,"#E697B1"],"thanks":[0.61,"#986035"],"ticket":[0.745,"#E49863"],"tonight":[0.475,"#B46486"],"toran":[0.464,"#8E8119"],"tree":[1.295,"#795C38"],"umbrella":[1.017,"#A34B9C"],"upset":[0.904,"#BDAA5D"],"wink":[0.995,"#D59F38"],"xwish":[0.527,"#953635"],"yes":[0.385,"#BB2460"]};
var ALIAS={"spicy:moon":"moons","moon":"miss","kandil":"lantern","ladoo":"laddoo"},WORDS={"gm":1,"gn":1,"omw":1,"reached":1,"sorry":1,"thanks":1,"proud":1,"haha":1,"yes":1,"suno":1,"arre":1,"jaanu":1,"chaiq":1,"khaana":1,"pakka":1,"kyahua":1,"accha":1,"dwish":1,"dphoto":1,"xwish":1,"hoho":1,"tonight":1,"comeh":1,"behave":1};
function file(k){return ALIAS[k]||k.split(":").pop()}
function img(k,cls){var f=file(k);return HD_ART[f]?'<img class="'+(cls||"")+(WORDS[f]?" wd":"")+'" src="stickers/'+f+'.webp" alt="" aria-hidden="true" draggable="false" decoding="sync">':""}
var PACKS=[
 {"id":"classic","name":"Humdum Classics","price":0,"tint":["#F3EEFF","#FFEAF3"],"cover":"love","stickers":[["love","I love you"],["brk","Break?"],["miss","Miss you"],["hug","Hug?"],["kiss","Kiss"],["call","Call me?"],["upset","I'm upset"]]},
 {"id":"say","name":"Say it","price":0,"tint":["#FFF1D6","#E9E2FF"],"cover":"say:thanks","stickers":[["say:gm","Good morning"],["say:gn","Good night"],["say:omw","On my way"],["say:reached","Reached!"],["say:thanks","Thank you"],["say:sorry","Sorry"],["say:proud","Proud of you"],["say:yes","Yes!"],["say:haha","Ha ha ha"]]},
 {"id":"desi","name":"Desi","price":10,"tint":["#FFE9C9","#FFDDE8"],"cover":"desi:arre","stickers":[["desi:chaiq","Chai?"],["desi:khaana","Khaana khaya?"],["desi:arre","Arre yaar!"],["desi:suno","Suno na"],["desi:jaanu","Jaanu"],["desi:pakka","Pakka?"],["desi:kyahua","Kya hua?"],["desi:accha","Accha ji"]]},
 {"id":"diwali","name":"Diwali","price":10,"tint":["#FFF1D6","#FFE0E6"],"cover":"diwali:diya","stickers":[["diwali:dwish","Happy Diwali"],["diwali:diya","Happy Diwali"],["diwali:laddoo","Sweets?"],["diwali:sparkler","You light me up"],["diwali:rangoli","Rangoli time"],["diwali:lantern","Home soon"],["diwali:rocket","Crackers!"],["diwali:dphoto","Boom!"],["diwali:anar","Sparks"],["diwali:toran","Welcome home"]]},
 {"id":"monsoon","name":"Monsoon","price":5,"tint":["#E1ECFF","#E3F5EC"],"cover":"monsoon:umbrella","stickers":[["monsoon:umbrella","Share my umbrella"],["monsoon:cloud","Rainy"],["monsoon:boat","Paper boat"],["monsoon:rainbow","Rainbow"],["monsoon:frog","Ribbit"],["monsoon:drop","Drip"]]},
 {"id":"xmas","name":"Christmas","price":10,"tint":["#E4F5EC","#FFE3E8"],"cover":"xmas:tree","stickers":[["xmas:xwish","Merry Christmas"],["xmas:tree","Merry Christmas"],["xmas:gift","Gift for you"],["xmas:snowman","Brrr"],["xmas:cane","Sweet"],["xmas:mug","Cocoa date?"],["xmas:star","My star"],["xmas:hoho","Ho ho ho"],["xmas:stocking","Been good?"],["xmas:bell","Jingle"],["xmas:snow","So cold"]]},
 {"id":"spicy","name":"Spicy","price":10,"adult":true,"tint":["#FFE1E6","#EDE1FF"],"cover":"spicy:flameheart","stickers":[["spicy:flameheart","Hot"],["spicy:moon","Tonight?"],["spicy:wink","Wink"],["spicy:lips","Come here"],["spicy:chili","Spicy"],["spicy:cherry","Cherry on top"],["spicy:tonight","Tonight?"],["spicy:comeh","Come closer"],["spicy:behave","Behave."],["spicy:cuffs","Caught you"],["spicy:mask","Guess who"],["spicy:feather","Ticklish?"]]}
];
/* Themes keep the app's glass and transparency; they only change the background colour field and tint. */
var THEMES=[
 {id:"none",name:"Humdum",price:0,sw:["#9FC4F2","#B9A6F2","#F5B4CF"]},
 {id:"xmas",name:"Christmas",price:29,sw:["#D9534F","#3FA672","#F2C14E"]},
 {id:"winter",name:"Winter",price:29,sw:["#9CC9F2","#D6DEEA","#B8B0F0"]},
 {id:"spring",name:"Spring",price:29,sw:["#F5AACB","#97DDBE","#F5E08C"]},
 {id:"marigold",name:"Marigold",price:29,sw:["#F5A93C","#F07A3C","#F8D36E"]},
 {id:"rose",name:"Midnight Rose",price:49,sw:["#C8508C","#7A50A0","#F0A0C0"]}
];
window.HD_STORE={PACKS:PACKS,THEMES:THEMES,img:img,
  art:function(k){return HD_ART[file(k)]||null},src:function(k){return "stickers/"+file(k)+".webp"},
  pack:function(id){for(var i=0;i<PACKS.length;i++)if(PACKS[i].id===id)return PACKS[i];return null},
  label:function(k){for(var i=0;i<PACKS.length;i++)for(var j=0;j<PACKS[i].stickers.length;j++)if(PACKS[i].stickers[j][0]===k)return PACKS[i].stickers[j][1];return ""},
  packOf:function(k){return k.indexOf(":")>-1?k.split(":")[0]:"classic"}};
/* keep the first five handy, so the bar never blinks in */
["love","brk","miss","hug","kiss"].forEach(function(k){(new Image()).src=HD_STORE.src(k)});
})();
