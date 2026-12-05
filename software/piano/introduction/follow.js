// Both the printed reader and practice player use the same audio-clock positions.
// All rectangles are fractions of their original image, independent of zoom.
const Follow=(()=>{
  const unit={left:0,top:0,w:1,h:1};
  const sounding=(e,t)=>e.at<=t+1e-7&&t+1e-7<e.at+e.len;
  function project(mark,box=unit){
    return {...mark,x:box.left+mark.x*box.w,y:box.top+mark.y*box.h,
      w:mark.w*box.w,h:mark.h*box.h};
  }
  function written(marks,at,hand='both'){
    const group=marks.filter(m=>sounding(m,at)&&(hand==='both'||hand[0].toUpperCase()===m.hand));
    // A whole-bar rest under a sounding melody should not compete for attention.
    return group.some(m=>m.m!=null)?group.filter(m=>m.m!=null):group;
  }
  function diagram(marks,events,at){
    const hits=[];
    for(const m of marks){
      if(m.at!=null&&!sounding(m,at))continue;
      const e=events.find(e=>e.m===m.m&&(m.hand==='*'||m.hand===e.hand));
      if(e)hits.push({...m,hand:e.hand,shape:'diagram',attack:e.at});
    }
    return hits;
  }
  function paint(layer,hits,region=unit){
    if(!layer)return;
    const signature=hits.map(m=>[m.hand,m.x,m.y,m.attack??m.at,m.m].join(',')).join('/');
    if(layer.dataset.frame===signature)return;
    layer.dataset.frame=signature;
    let cursor='';
    if(hits.length&&!hits[0].shape){
      const latest=Math.max(...hits.map(m=>m.at));
      const fresh=hits.filter(m=>Math.abs(m.at-latest)<1e-7);
      const x=fresh.reduce((n,m)=>n+m.x,0)/fresh.length;
      cursor='<span class="beatRail" style="left:'+100*x+'%;top:'+100*(region.top+.045*region.h)+'%;height:'+91*region.h+'%"></span>';
    }
    layer.innerHTML=cursor+hits.map(m=>{
      const type=m.shape||'note';
      const cls=m.m==null?'rest':m.hand;
      return '<span class="lit '+type+' '+cls+'" data-midi="'+(m.m??'rest')+'" style="left:'+m.x*100+'%;top:'+m.y*100+'%;width:'+m.w*100+'%;height:'+m.h*100+'%"></span>';
    }).join('');
  }
  function clear(root=document){
    for(const layer of root.querySelectorAll('.lights'))paint(layer,[]);
  }
  function labLine(n,t,lines=INK.labs[n]){
    return lines.find(s=>s.start<=t+1e-7&&t+1e-7<s.end);
  }
  function musicLine(src){
    const meta=INK.scores[src];
    return meta?meta.marks:[];
  }
  function imageURL(src){
    return window.IMAGES?.[src]||(window.ART_VERSION?src+'?v='+window.ART_VERSION:src);
  }
  function pageImage(kind,page){
    return window.FACSIMILE?'data:image/webp;base64,'+window.FACSIMILE[kind][page-1]:imageURL('reader/'+kind+'-'+page+'.webp');
  }
  function screen(src,alt){
    return '<span class="tracked"><img alt="'+esc(alt)+'" src="'+esc(imageURL(src))+'"><span class="lights" aria-hidden="true"></span></span>';
  }
  function strip(container,src,hits,alt){
    if(!container)return;
    if(!src){container.hidden=true;return;}
    if(container.dataset.src!==src){
      container.dataset.src=src;container.innerHTML=screen(src,alt);
    }
    container.hidden=false;
    paint(container.querySelector('.lights'),hits);
  }
  function center(scroller,stage,hits,force=false){
    if(!scroller||!hits.length||!scroller.clientWidth||!stage.clientWidth)return;
    const xs=hits.map(m=>m.x*stage.clientWidth), ys=hits.map(m=>m.y*stage.clientHeight);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const midX=(x0+x1)/2,midY=(y0+y1)/2;
    const width=scroller.clientWidth,height=scroller.clientHeight;
    const left=scroller.scrollLeft,top=scroller.scrollTop;
    if(stage.clientWidth>width&&(force||x0<left+width*.08||x1>left+width*.88)){
      scroller.scrollLeft=Math.max(0,midX-width*.43);
    }
    if(stage.clientHeight>height&&(force||y0<top+height*.13||y1>top+height*.85)){
      scroller.scrollTop=Math.max(0,midY-height*.46);
    }
  }
  return {sounding,project,written,diagram,paint,clear,labLine,musicLine,pageImage,screen,strip,center};
})();
