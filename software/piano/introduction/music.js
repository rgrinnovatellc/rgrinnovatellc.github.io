// All transport positions are in quarter notes, including compound meters.
const Music = (() => {
  const black = m => [1,3,6,8,10].includes(m % 12);
  const name = m => 'C C# D D# E F F# G G# A A# B'.split(' ')[m%12]+(Math.floor(m/12)-1);
  function pitch(s) {
    const [,letter,alter,oct] = /^([A-G])([b#]{0,2})(\d)$/.exec(s.replaceAll('♭','b').replaceAll('♯','#'));
    return 12*(1+Number(oct)) + {C:0,D:2,E:4,F:5,G:7,A:9,B:11}[letter]
      + alter.length*(alter.startsWith('b') ? -1 : 1);
  }
  const meterWidth=([beats,unit])=>beats*4/unit;
  function timeline(s){
    const width=meterWidth(s.time),pulse=s.beat_unit==='dotted-quarter'?1.5:1;
    const grid={from:1,time:s.time,width,pulse,qpm:s.tempo*pulse,duration:s.bars.length*width};
    if(s.bars.some(b=>b.time)){
      // Each override applies to one measure only. The eighth-note clock keeps ticking.
      grid.barTimes=s.bars.map(b=>b.time);
      grid.barStarts=[0];
      let end=0;
      for(const time of grid.barTimes){
        end+=time?meterWidth(time):width;
        grid.barStarts.push(end);
      }
      grid.duration=end;
    }
    return grid;
  }
  // Absolute quarter-note position, including the boundary after the final bar.
  const barStart=(s,bar)=>s.barStarts?s.barStarts[bar-1]:(bar-1)*s.width;
  function position(s,at){
    const origin=barStart(s,s.from),absolute=origin+at;
    let bar=s.from+Math.floor(at/s.width);
    if(s.barStarts){
      let low=0,high=s.barStarts.length-1;
      while(low+1<high){
        const mid=Math.floor((low+high)/2);
        if(s.barStarts[mid]<=absolute)low=mid;
        else high=mid;
      }
      bar=low+1;
    }
    const begin=barStart(s,bar),offset=absolute-begin;
    const override=s.barTimes?.[bar-1],time=override||s.time;
    let pulse=s.pulse;
    if(override){
      const [count,unit]=override;
      if(unit===8&&count===4)pulse=1; // Two pairs of eighths.
      else pulse=4/unit*(count>3&&count%3===0?3:1);
    }
    const subdivisions=pulse===1.5?3:time?.[0]===4&&time[1]===8?2:1;
    return {bar,start:begin-origin,absolute,offset,width:barStart(s,bar+1)-begin,pulse,
      beat:1+Math.floor(offset/pulse),subdivisions,time};
  }
  function bars(s, from=1, to=s.bars.length, hand='both') {
    const fingers=globalThis.INK?.fingers?.[s.id]||[];
    const grid=timeline(s), events=[], open=new Map();
    const normal=0.86;
    let volume=normal;
    s.bars.forEach((b,i)=>{
      if(b.velocity!==undefined)volume=normal*b.velocity/90;
      else volume=({pp:0.48,p:0.63,mp:0.8,mf:0.96,f:1.1})[b.dynamic]??volume;
      for(const h of ['rh','lh']){
        if(hand!=='both' && h!==hand)continue;
        let at=barStart(grid,i+1);
        for(const e of b[h]){
          const [n,d=1]=String(e.d).split('/').map(Number), len=n/d;
          e.midi.forEach((m,j)=>{
            const key=h+m;
            let note;
            if(e.tie==='stop'||e.tie==='continue'){
              note=open.get(key);
              if(!note||Math.abs(note.at+note.len-at)>1e-7) throw Error('Broken tie in '+s.id);
              note.len+=len; open.delete(key);
            } else {
              const side=h[0].toUpperCase();
              const plan=fingers.find(n=>n.at===at&&n.m===m&&n.hand===side);
              note={at,len,m,label:e.p[j],hand:side,finger:e.f?.[j]??plan?.finger,printed:!!e.f?.[j],volume};
              events.push(note);
            }
            if(e.tie==='start'||e.tie==='continue')open.set(key,note);
          });
          at+=len;
        }
        if(Math.abs(at-barStart(grid,i+2))>1e-7)throw Error('Incomplete bar in '+s.id+' m.'+(i+1));
      }
    });
    if(open.size)throw Error('Unfinished tie in '+s.id);
    const left=barStart(grid,from), right=barStart(grid,to+1);
    // A tie crossing into a selected excerpt needs a fresh attack at the boundary.
    return {...grid,from,tempo:s.tempo,duration:right-left,
      events:events.filter(e=>e.at<right&&e.at+e.len>left).map(e=>({...e,
        at:Math.max(left,e.at)-left,len:Math.min(right,e.at+e.len)-Math.max(left,e.at)
      })).sort((a,b)=>a.at-b.at)};
  }
  function lab(l,diagram){
    const fingers=l.fingers||globalThis.INK?.labFingers?.[l.number];
    // Only the reader can identify the numbered diagram being followed.
    // A separate listening exercise on the same page may use other pitches.
    const printed=['finger_patterns','scale','chord'].includes(diagram?.type);
    // A simple-meter triplet exercise needs thirds in its location readout.
    // Include any written halves or quarters sharing that exercise's grid.
    const fits=d=>l.events.every(([at,len])=>[at,len].every(t=>Math.abs(t*d-Math.round(t*d))<1e-7));
    const quarterDivisions=[4,3,6,12].find(fits);
    const events=l.events.map(([at,len,label,hand,volume],i)=>{
      // Match a release to its grid point before taking the difference.
      // Adding two rounded thirds can otherwise leave two C4s down on a reattack.
      const end=quarterDivisions?Math.round((at+len)*quarterDivisions)/quarterDivisions:at+len;
      return {at,len:end-at,label,m:pitch(label),hand,volume,finger:fingers?.[i],printed};
    });
    return {events,from:1,width:l.beats,tempo:l.tempo,qpm:l.tempo,pulse:l.pulse||1,
      quarterDivisions,duration:Math.ceil(Math.max(...events.map(e=>e.at+e.len))/l.beats-1e-7)*l.beats};
  }
  function atlas(x,h,style) {
    if(h==='both'){
      const right=atlas(x,'rh',style),left=atlas(x,'lh',style);
      // The scale already has two registers. A triad has just one diagram
      // with two finger rows, so move its LH down without respelling flats.
      const events=right.events.flatMap((r,i)=>{
        const l=left.events[i];
        return [r,x.scale?l:{...l,m:l.m-12,label:l.label.replace(/\d+$/,o=>String(Number(o)-1)),
          printed:false,adapted:true}];
      });
      return {...right,events};
    }
    const data=x.scale?x.scale[h]:x, dir=h==='rh'?'R':'L', fingers=x.scale?data.fingers:data[h];
    const order=data.midi.map((_,i)=>i);
    if(style==='return')order.push(...order.slice(0,-1).reverse());
    const block=style==='block';
    return {events:order.map((i,j)=>({at:block?0:j,len:block?2:1,m:data.midi[i],label:data.notes[i],
      hand:dir,finger:fingers[i],printed:true})),duration:block?2:order.length,from:1,width:block?2:order.length,tempo:72,qpm:72,pulse:1};
  }
  function groups(events){
    const out=[];
    for(const e of events){
      if(!out.length||Math.abs(out[out.length-1][0].at-e.at)>1e-6)out.push([]);
      const g=out[out.length-1];
      if(!g.some(n=>n.m===e.m))g.push(e);
    }
    return out;
  }
  function tapResult(groups,taps,qpm,speed){
    // The first tap sets the starting point. Each following gap is measured
    // separately so one hesitation cannot mark the entire phrase as late.
    const gaps=taps.slice(1).map((t,i)=>{
      const expected=(groups[i+1][0].at-groups[i][0].at)*60000/qpm/speed;
      return {index:i+2,expected,error:t-taps[i]-expected};
    });
    const worst=gaps.reduce((a,b)=>Math.abs(a.error)>Math.abs(b.error)?a:b);
    const mean=gaps.reduce((sum,g)=>sum+Math.abs(g.error),0)/gaps.length;
    return {worst,mean};
  }
  // Prefer starting at C, but include every target within two octaves,
  // even when a scale starts on a black key or a chord is inverted.
  function keyStart(events){
    const keys=windowKeys(events),pitches=events.map(e=>e.m);
    if(!pitches.length)return keys[0];
    const low=Math.min(...pitches),high=Math.max(...pitches);
    const c=keys.find(m=>m%12===0&&m+12<=keys[keys.length-1])??keys[0];
    return Math.min(low,Math.max(c,high-24));
  }
  function windowKeys(events) {
    const ns=events.map(e=>e.m);
    let low=Math.min(...ns), high=Math.max(...ns);
    if(!ns.length){low=60;high=72;}
    if(black(low))low--; if(black(high))high++;
    let down=true;
    while(high-low<19){
      if((down && low>21)||high===108){low--;if(black(low))low--;}
      else {high++;if(black(high))high++;}
      down=!down;
    }
    return Array.from({length:high-low+1},(_,i)=>low+i);
  }
  // Recorded pitch offsets in cents, every minor third from A0 through A7.
  // Use A7 for the final two keys too. The C8 recording is noise-dominated.
  const offsets=[-19,-22,-16,-10,-7,-8,-11,-6,-5,-8,-1,-3,1,-2,1,-3,3,3,3,5,8,8,11,14,11,22,20,27,38];
  const sample=m=>Math.min(105,Math.round(m/3)*3);
  const rate=m=>{
    const source=sample(m);
    return 2**(((m-source)*100-offsets[(source-21)/3])/1200);
  };
  return {black,name,pitch,timeline,barStart,position,bars,lab,atlas,groups,tapResult,windowKeys,keyStart,sample,rate};
})();
if(typeof module!=='undefined')module.exports=Music;
