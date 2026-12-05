// Finger numbers follow piano convention, from thumb (1) to little finger (5).
// Positions are the ten visible nail centers on the unaltered overhead cutout.
const Hands=(()=>{
  const names=['','Thumb','Index','Middle','Ring','Little'];
  const points={
    L:[[674,458],[509,119],[355,52],[230,104],[73,261]],
    R:[[850,460],[1023,126],[1177,57],[1305,104],[1458,261]]
  };
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let animate=!reduced?.matches;
  const state=new WeakMap();
  function model(){
    const digits=Object.entries(points).map(([side,positions])=>positions.map(([x,y],i)=>
      '<span class="digit '+side+'" data-digit="'+side+(i+1)+'" style="left:'+x/15.36+'%;top:'+y/10.24+'%">'+(i+1)+'</span>').join('')).join('');
    const column=(side,title)=>'<div class="fingerList '+side+'"><strong>'+title+'</strong><div data-side="'+side+'"></div></div>';
    return column('L','Left hand')+'<button type="button" class="handModel"><canvas aria-hidden="true"></canvas><img alt="" width="1536" height="1024" src="'+
      (window.HAND_IMAGE||'hands.png')+'">'+digits+'</button>'+column('R','Right hand');
  }
  function show(el,events,seq,at=0,speed=1,loop=false){
    if(!el)return;
    el.hidden=false;
    if(!el.querySelector('.handModel')){
      el.innerHTML=model();
      el.querySelector('.handModel').onclick=()=>{
        animate=!animate;
        const args=state.get(el);
        if(args)show(el,...args);
        el.dispatchEvent(new Event('handlayout'));
      };
    }
    state.set(el,[events,seq,at,speed,loop]);
    const modelButton=el.querySelector('.handModel');
    if(!modelButton.disabled){
      let moving=false;
      if(animate&&window.HAND_MESH){
        try{
          moving=Motion.draw(el,seq?.events||[],at,seq?60/seq.qpm/speed:1,loop?seq.duration:0);
        }catch(_){moving=false;}
        if(!moving)modelButton.disabled=true;
      }
      if(el.dataset.display!==(moving?'motion':'photo')){
        el.dataset.display=moving?'motion':'photo';
        modelButton.classList.toggle('moving',!!moving);
        modelButton.title=moving?'Show still hands':'Show moving hands';
        modelButton.setAttribute('aria-label',modelButton.title);
        if(!moving){
          delete el.querySelector('canvas').dataset.pose;
          for(const dot of el.querySelectorAll('.digit')){
            const [side,f]=dot.dataset.digit,[x,y]=points[side][f-1];
            dot.style.left=x/15.36+'%';dot.style.top=y/10.24+'%';
          }
        }
      }
    }
    const key=events.map(n=>[n.at,n.m,n.label,n.hand,n.finger,n.printed,n.adapted].join('-')).join('|')||'rest';
    if(el.dataset.group===key)return;
    el.dataset.group=key;
    for(const dot of el.querySelectorAll('.digit')){
      const active=events.some(e=>e.hand+e.finger===dot.dataset.digit);
      dot.classList.toggle('on',active);
    }
    for(const side of ['L','R']){
      const own=events.filter(e=>e.hand===side).sort((a,b)=>a.m-b.m);
      const source=own.length?(own.every(e=>e.adapted)?'Adapted':own.every(e=>e.printed)?'Printed':own.some(e=>e.printed)?'Mixed*':'Suggested'):'';
      const rows=own.map(e=>'<div class="fingerNote"><span>'+esc(fmt(e.label))+'</span>'+
        (e.finger?'<b>'+e.finger+'</b><span class="fingerName">'+names[e.finger]+'</span>':'<span>Move</span>')+
        (source==='Mixed*'&&!e.printed?'<sup>*</sup>':'')+'</div>').join('');
      el.querySelector('[data-side="'+side+'"]').innerHTML=(rows||'<span class="noSound">Rest</span>')+
        (source?'<small>'+(source==='Mixed*'?'* Suggested':source)+'</small>':'');
    }
  }
  function prepare(el,seq,at){
    show(el,[]);
    if(el?.dataset.display==='motion')Motion.prime(el,seq.events,at);
  }
  function hide(el){
    if(el)el.hidden=true;
  }
  return {show,hide,prepare};
})();
