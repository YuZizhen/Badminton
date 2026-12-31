window.createCourtAudio=function(legacy=false){
const buffers={};
let audience;
// Local PCM WAVs are packed for file:// playback. Decode once on first user gesture.
function loadSamples(){
  for(const [key,data] of Object.entries(window.courtSamples)){
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    const pcm=new Int16Array(bytes.buffer,44);
    const buffer=ac.createBuffer(1,pcm.length,32000);
    const channel=buffer.getChannelData(0);
    for(let i=0;i<pcm.length;i++) channel[i]=pcm[i]/32768;
    buffers[key]=buffer;
  }
}
function play(key,volume,rate,far){
  const src=ac.createBufferSource(),gain=ac.createGain();
  src.buffer=buffers[key];
  src.playbackRate.value=rate;
  gain.gain.value=volume;
  if(far){
    const filter=ac.createBiquadFilter();
    filter.frequency.value=5100;
    src.connect(filter).connect(gain);
  }else src.connect(gain);
  gain.connect(out);
  if(far)gain.connect(verb);
  src.start();
  return {src,gain};
}
function fadeAudience(seconds){
  if(!audience)return;
  const {src,gain}=audience;
  const t=ac.currentTime;
  gain.gain.setValueAtTime(gain.gain.value,t);
  gain.gain.linearRampToValueAtTime(0,t+seconds);
  src.stop(t+seconds);
  audience=null;
}
let ac,out,verb,crowd,muted=false;
function sound(){ if(ac){ac.resume();return}
  try{ac=new(window.AudioContext||webkitAudioContext)();out=ac.createGain();out.gain.value=muted?0:.8;out.connect(ac.destination);
    verb=ac.createConvolver();const n=ac.sampleRate*1.3,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3.5}verb.buffer=b;const w=ac.createGain();w.gain.value=.35;verb.connect(w);w.connect(out);
    if(!legacy){loadSamples();return}
    const s=noise(4,true),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=520;f.Q.value=.5;crowd=ac.createGain();crowd.gain.value=.03;s.connect(f);f.connect(crowd);crowd.connect(out);s.start()}catch(e){ac=null}}
function noise(sec,loop){const s=ac.createBufferSource(),n=ac.sampleRate*sec,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;s.buffer=b;s.loop=!!loop;return s}
function burst(freq,len,vol,type='bandpass',q=.8){if(!ac)return;const s=noise(len),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f);f.connect(g);g.connect(out);g.connect(verb);s.start()}
function tone(a,b,len,vol){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(out);g.connect(verb);o.start();o.stop(t+len)}
function hitSound(kind,p,far){if(!ac)return;
  if(!legacy){
    fadeAudience(.05);
    const key=buffers[kind]?kind:'lift';
    play(key,p*(far?.54:1),.96+.04*p+(Math.random()-.5)*.045,far);
    return
  }
  const v=far?.45:1;
  if(kind==='smash'){burst(2600,.07,1.5*p*v,'highpass');burst(1300,.12,1.75*p*v);tone(420,70,.15,1.3*p*v);tone(170,62,.13,.5*p*v)}
  else if(kind==='net'){burst(2100,.035,.3*v);tone(700,480,.04,.12*v)}
  else{burst(1700,.06,.8*v);tone(330,120,.08,.5*v)}}
function cheer(v){
  if(!ac)return;
  if(!legacy){
    fadeAudience(.035);
    audience=play('cheer',.065+.47*v,1.05-v*.13,false);
    return
  }const t=ac.currentTime,g=crowd.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+.12);g.exponentialRampToValueAtTime(.03,t+2.2)}
function hush(){if(!ac)return;if(!legacy)return fadeAudience(.04);const t=ac.currentTime,g=crowd.gain;g.cancelScheduledValues(t);g.setTargetAtTime(.008,t,.05);g.setTargetAtTime(.03,t+.8,.3)}


function mute(v){muted=v;if(ac)out.gain.value=v?0:.8}
function close(){if(ac)ac.close();ac=null;audience=null}
return {sound,hitSound,burst,cheer,hush,mute,close};
};
