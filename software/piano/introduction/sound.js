// Sample buffers are shared by the transport and the touch keyboard.
const Sound=(()=>{
  let ac,bus,serial=0,frame,snapshot;
  let delayMs=0;
  function setVisualDelay(ms){
    delayMs=Number.isFinite(ms)?Math.max(-300,Math.min(300,Math.round(ms/25)*25)):0;
    return delayMs;
  }
  const voices=new Set(), cache=new Map();
  function start(){
    if(!ac){
      ac=new AudioContext({latencyHint:'interactive'});
      bus=ac.createDynamicsCompressor();
      bus.threshold.value=-9; bus.ratio.value=6; bus.attack.value=.003; bus.release.value=.15;
      bus.connect(ac.destination);
    }
    return ac.resume();
  }
  function buffer(m){
    const id=Music.sample(m);
    if(!cache.has(id)){
      const bytes=typeof SAMPLE_URLS==='undefined'
        ?Promise.resolve(Uint8Array.from(atob(SAMPLES[id]),c=>c.charCodeAt(0)).buffer)
        :fetch(SAMPLE_URLS[id]).then(response=>{
          if(!response.ok)throw Error('Piano sample '+id+' could not load ('+response.status+').');
          return response.arrayBuffer();
        });
      cache.set(id,bytes.then(data=>ac.decodeAudioData(data)).catch(err=>{cache.delete(id);throw err;}));
    }
    return cache.get(id);
  }
  function tone(e,when,seconds,sample,age=0){
    // Web Audio takes an offset in the original recording's seconds.
    // A held note which already decayed completely stays quiet.
    const rate=Music.rate(e.m),offset=age*rate;
    if(offset>=sample.duration)return;
    const source=ac.createBufferSource(), gain=ac.createGain();
    source.buffer=sample;
    source.playbackRate.value=rate;
    source.connect(gain).connect(bus);
    const peak=(e.volume??.88)*(e.hand==='L'?.79:1);
    if(age>0){
      gain.gain.setValueAtTime(0,when);
      gain.gain.linearRampToValueAtTime(peak,when+Math.min(.008,seconds/2));
    }else gain.gain.setValueAtTime(peak,when);
    const end=when+seconds;
    gain.gain.setTargetAtTime(0,end,.04);
    source.start(when,offset);
    source.stop(end+.24);
    const release=()=>{
      const now=ac.currentTime;
      gain.gain.cancelScheduledValues(now);
      if(when>=now){
        gain.gain.setValueAtTime(0,now);
        source.stop(now);
      }else{
        gain.gain.setTargetAtTime(0,now,.016);
        source.stop(now+.09);
      }
      voices.delete(release);
    };
    voices.add(release);
    source.onended=()=>{voices.delete(release);source.disconnect();gain.disconnect();};
    return release;
  }
  function quiet(){
    serial++;
    snapshot=null;
    cancelAnimationFrame(frame);
    for(const release of voices)release();
  }
  function key(m,fail){
    const ticket=serial;
    let ended=false,off,on;
    Promise.all([start(),buffer(m)]).then(([,buf])=>{
      if(ticket!==serial)return;
      on=ac.currentTime;
      off=tone({m},on,ended?.22:8,buf);
    }).catch(e=>{if(ticket===serial)fail(e);});
    return ()=>{
      ended=true;
      if(off)setTimeout(()=>{if(voices.has(off))off();},Math.max(0,140-(ac.currentTime-on)*1000));
    };
  }
  // Audio is queued ahead of the speakers. Position the visual cursor on
  // the output stream if the device provides a recent timestamp.
  function outputTime(){
    const stamp=ac.getOutputTimestamp?.();
    if(stamp&&stamp.contextTime>0&&stamp.performanceTime>0){
      const age=(performance.now()-stamp.performanceTime)/1000;
      if(age>=-.05&&age<.5)return Math.min(ac.currentTime,stamp.contextTime+age);
    }
    return ac.currentTime-(ac.outputLatency||0)-(ac.baseLatency||0);
  }
  function held(){return snapshot?snapshot():new Map();}
  async function play(score,speed,loop,paint,finish,fail,prepare,from=0,carry){
    quiet();
    const ticket=serial;
    try{
      const sec=60/score.qpm/speed, duration=score.duration*sec;
      let cursor=from,firstPass=true;
      // Save the time already heard for each sounding key before a speed
      // change or pause. Later tempo changes must add only their own time.
      const openingAge=e=>e.at>from?0:carry?.get(e.m)??(from-e.at)*sec;
      snapshot=()=>{
        const ages=new Map();
        for(const e of score.events){
          if(e.at>cursor||e.at+e.len<=cursor)continue;
          const age=firstPass?openingAge(e):0;
          ages.set(e.m,age+(cursor-Math.max(firstPass?from:0,e.at))*sec);
        }
        return ages;
      };
      const [,data]=await Promise.all([start(),Promise.all(score.events.map(e=>buffer(e.m)))]);
      if(ticket!==serial)return;
      // Let the newly zoomed score and the cold hand renderer reach the
      // display before scheduling the first attack. Never delay manual keys.
      if(prepare&&typeof document!=='undefined'){
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        if(ticket!==serial)return;
      }
      // On a speed or loop change, resume inside the current bar. Shorten
      // sustained notes in this first pass only. Later loops play in full.
      const offset=from*sec,base=ac.currentTime+.055+Math.max(0,-delayMs/1000)-offset;
      let cycle=0;
      function schedule(){
        const opening=cycle===0,start=opening?from:0,when=base+duration*cycle++;
        score.events.forEach((e,i)=>{
          if(e.at+e.len<=start)return;
          const skip=Math.max(0,start-e.at);
          const at=when+(e.at+skip)*sec;
          // Skip missed attacks after a stalled display instead of playing a burst.
          if(at>=ac.currentTime-.03)tone(e,at,(e.len-skip)*sec,data[i],opening?openingAge(e):0);
        });
      }
      schedule();
      let elapsed=-Infinity;
      function tick(){
        if(ticket!==serial)return;
        elapsed=Math.max(elapsed,outputTime()-base-delayMs/1000);
        if(!loop&&elapsed>=duration){snapshot=null;finish();return;}
        if(loop&&ac.currentTime-base+.32>=duration*cycle) {
          cycle=Math.max(cycle,Math.floor((ac.currentTime-base)/duration));
          schedule();
        }
        if(elapsed>=offset){
          firstPass=elapsed<duration;
          cursor=elapsed%duration/sec;
          paint(cursor);
        }
        else if(prepare&&!from&&elapsed>=-.085)prepare(elapsed/sec);
        frame=requestAnimationFrame(tick);
      }
      tick();
    }catch(e){if(ticket===serial){quiet();fail(e);}}
  }
  return {key,play,quiet,held,setVisualDelay};
})();
