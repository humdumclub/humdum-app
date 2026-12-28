/* Humdum background music: soft generative ambience made with WebAudio, no audio files.
   Warm pad chords (Cmaj7, Am7, Fmaj7, G6) under a slow kalimba-like melody, through a gentle filter and echo.
   window.HumMusic.set(true|false). Browsers only allow sound after a tap, so it starts on the next tap if needed. */
(function(){
var ctx=null,master=null,bus=null,timer=0,on=false,next=0,bar=0,armed=false;
var CH=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,59,64]],MEL=[72,74,76,79,81,84,86];
function hz(m){return 440*Math.pow(2,(m-69)/12)}
function build(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  var lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1600;lp.Q.value=.4;lp.connect(master);
  var dl=ctx.createDelay(2),fb=ctx.createGain(),wet=ctx.createGain();dl.delayTime.value=.46;fb.gain.value=.38;wet.gain.value=.3;
  dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(lp);
  bus={dry:lp,echo:dl};
}
function pad(m,t,len){
  [0,7].forEach(function(cents,i){var o=ctx.createOscillator(),g=ctx.createGain();o.type=i?"triangle":"sine";o.frequency.value=hz(m);o.detune.value=i?cents:-4;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(i?.012:.022,t+2.6);g.gain.setValueAtTime(i?.012:.022,t+len-2.4);g.gain.linearRampToValueAtTime(0,t+len+.6);
    o.connect(g);g.connect(bus.dry);o.start(t);o.stop(t+len+.8)});
}
function pluck(m,t,v){
  var o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o2.type="sine";o.frequency.value=hz(m);o2.frequency.value=hz(m)*2.01;
  var g2=ctx.createGain();g2.gain.value=.18;o2.connect(g2);g2.connect(g);o.connect(g);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0004,t+2.2);
  g.connect(bus.dry);g.connect(bus.echo);o.start(t);o2.start(t);o.stop(t+2.4);o2.stop(t+2.4);
}
function tick(){
  if(!ctx)return;var ahead=ctx.currentTime+1.5;
  while(next<ahead){
    var ch=CH[bar%CH.length],len=8;ch.forEach(function(m){pad(m,next,len)});
    var t=next+.6;while(t<next+len-1){if(Math.random()<.6){var m=MEL[Math.floor(Math.random()*MEL.length)];pluck(m,t,.05+Math.random()*.025);if(Math.random()<.25)pluck(m-12,t+.02,.03)}t+=1.1+Math.random()*1.4}
    next+=len;bar++;
  }
}
function start(){
  if(!ctx)build();
  if(ctx.state==="suspended")ctx.resume();
  if(timer)return;next=ctx.currentTime+.1;
  master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(master.gain.value,ctx.currentTime);master.gain.linearRampToValueAtTime(.55,ctx.currentTime+3);
  tick();timer=setInterval(tick,400);
}
function stop(){
  if(!ctx)return;clearInterval(timer);timer=0;
  master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(master.gain.value,ctx.currentTime);master.gain.linearRampToValueAtTime(0,ctx.currentTime+1.2);
}
function arm(){if(armed)return;armed=true;var go=function(){document.removeEventListener("pointerdown",go,true);document.removeEventListener("keydown",go,true);armed=false;if(on)start()};
  document.addEventListener("pointerdown",go,true);document.addEventListener("keydown",go,true)}
document.addEventListener("visibilitychange",function(){if(!ctx||!on)return;if(document.hidden){stop();ctx.suspend()}else{ctx.resume();start()}});
window.HumMusic={set:function(v){on=!!v;if(on){try{start();if(ctx.state!=="running")arm()}catch(e){arm()}}else stop()},isOn:function(){return on}};
try{var s=JSON.parse(localStorage.getItem("humdum-app-1")||"{}");if(s.music){on=true;arm()}}catch(e){}
})();
