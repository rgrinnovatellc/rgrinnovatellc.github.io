// A track includes the exact printed target, not just the pitches it sounds.
// A separate listening example may differ from the example on the page.
function tracksForPage(kind,p){
  const entries=[];
  if(kind==='book'){
    const page=C.pages[p-1];
    for(const l of C.lessons)if(p===l.page||page.id.startsWith(l.id+'-continued-')){
      const task=LABS[l.number-1],dest='lesson/'+l.number;
      const mos=INK.diagrams[p]||[];
      if(p===l.page)for(const demo of INK.demos[l.number]||[]){
        entries.push([demo.title,dest,Music.lab(demo,l.diagram),{marks:demo.marks,page:p}]);
      }
      entries.push([task.title,dest,Music.lab(task,mos.length?l.diagram:null),{page:p,marks:mos,lab:l.number}]);
    }
    for(const [i,k] of C.atlas.entries()){
      const target='atlas/'+(i+1);
      if(p===k.page)for(const h of ['rh','lh']){
        entries.push([k.name+' · '+h.toUpperCase(),target,Music.atlas(k,h,'return'),
          {page:p,marks:INK.diagrams[p].filter(m=>m.hand===h[0].toUpperCase()),h}]);
      }
      for(const t of k.triads)if(t.page===p)t.positions.forEach((v,j)=>{
        const label=t.roman+' · '+t.name+' · '+['Root position','1st inversion','2nd inversion'][j];
        const marks=INK.diagrams[p].filter(m=>m.degree===t.degree&&m.pos===j);
        for(const h of ['rh','lh']){
          entries.push([label+' · '+h.toUpperCase(),target,Music.atlas(v,h,'block'),{
            page:p,marks,degree:t.degree,pos:j,h}]);
        }
      });
    }
  }
  for(const s of (kind==='songs'?C.songs:[...C.studies,...C.checks])){
    if(!s.systemPages.includes(p))continue;
    const dest=(kind==='songs'?'song':C.checks.includes(s)?'checkpoint':'study')+'/'+s.number;
    const a=s.systemPages.indexOf(p)*s.bars_per_system+1;
    const b=Math.min(s.bars.length,(s.systemPages.lastIndexOf(p)+1)*s.bars_per_system);
    const range=a===1&&b===s.bars.length?'':' · bars '+a+'–'+b;
    const title=s.version?nn(s.number)+' · '+versionNames[s.version]+range+' · '+s.pageTitle:s.title+range;
    entries.push([title,dest,Music.bars(s,a,b),{score:s,page:p}]);
  }
  return entries;
}
function pageTrackIndex(tracks,dest,hand,degree,pos){
  // Both-hand practice uses an adapted triad. The printed chart shows the
  // original register, so open its RH version when coming from that exercise.
  const h=hand==='lh'?'lh':'rh';
  const picked=tracks.findIndex(([,target,,where])=>target===dest&&
    (!where.h||where.h===h)&&(!where.degree||where.degree===degree&&where.pos===pos));
  return Math.max(0,picked);
}
function pageHit(tracks,track,p,rect,x,y){
  let best=null;
  function consider(mark,index,at){
    const dx=(x-mark.x)*rect.width,dy=(y-mark.y)*rect.height;
    const cost=(dx/Math.max(10,mark.w*rect.width*.65))**2+(dy/Math.max(10,mark.h*rect.height*.65))**2;
    if(cost<1&&(!best||cost<best.cost))best={index,at,cost};
  }
  tracks.forEach((tr,i)=>{
    const [,,s,where]=tr;
    // Both finger rows point to the same three keys. Preserve the hand
    // chosen in the selector, even when tapping another inversion.
    if(where.degree&&track?.[3].h&&where.h!==track[3].h)return;
    if(where.score){
      for(const src of where.score.systems){
        const line=INK.scores[src];if(line.page!==p)continue;
        for(const m of line.marks)if(m.m!=null)consider(Follow.project(m,line.box),i,m.at-(s.from-1)*s.width);
      }
    }else for(const m of where.marks){
      const n=s.events.find(n=>n.m===m.m&&(m.hand==='*'||m.hand===n.hand)&&(m.at==null||Follow.sounding(m,n.at)));
      if(n)consider(Follow.project(m,INK.boxes[p][m.index||0]),i,n.at);
    }
  });
  return best;
}
function pageFrame(track,t){
  const [,,s,where]=track;
  const active=s.events.filter(e=>Follow.sounding(e,t));
  if(where.score){
    const fullTime=t+(s.from-1)*s.width;
    const line=Math.floor((fullTime+1e-7)/s.width/where.score.bars_per_system);
    const src=where.score.systems[line],system=INK.scores[src];
    const hits=Follow.written(system.marks,fullTime).map(m=>Follow.project(m,system.box));
    return {active,hits,line,region:system.box};
  }
  if(where.marks.length){
    const marks=Follow.diagram(where.marks,active,t);
    const boxes=INK.boxes[where.page];
    const hits=marks.map(m=>Follow.project(m,boxes[m.index||0]));
    const index=marks[0]?.index||0;
    return {active,hits,line:index,region:boxes[index]};
  }
  const score=Follow.labLine(where.lab,t);
  return {active,hits:[],score,notes:score?Follow.written(score.marks,t):[]};
}
(()=>{
  const reader=$('#reader'),music=$('#pageMusic'),paper=$('#paper'),picture=$('#paper img');
  const play=$('#readPlay'),cue=$('#readingCue'),turn=$('#pageNo'),layer=$('#paper .lights');
  const spread=$('#reader .spread'),strip=$('#pageScore'),follow=$('#followPage'),size=$('#size');
  const textButton=$('#readPageText'),textPane=$('#pageTextContent'),controls=$('#readerControls');
  let textPaperPoint=null;
  const hands=$('#pageHands'),handSwitch=$('#handSwitch'),hold=$('#holdPage');
  const pausePanel=$('#pagePause'),replay=$('#replayPageBar'),copy=$('#copyPageLocation'),field=$('#pageLocation');
  const timeline=$('#pageTimeline'),seek=$('#pageSeek'),elapsed=$('#pageTime');
  const sheet=$('#sheet'),tail=$('#remainder'),gap=$('#inlay');
  let showHands=true,paused=false,split=0,added=0,preferredWidth=0;
  // The two clips share a single page image. Keep the original, unscaled
  // coordinate system for the lights and shift only the paper below the line.
  function joinPage(){
    split=added=0;
    gap.hidden=tail.hidden=true;
    sheet.style.paddingBottom=paper.style.clipPath=hands.style.width='';
  }
  function place(f){
    if(!large&&auto&&f.region)sheet.style.width=preferredWidth+'px';
    if(!showHands||!f.region){
      if(added)joinPage();
      if(f.score&&hands.parentElement!==reader)strip.after(hands);
      return;
    }
    if(!paper.clientHeight)return;
    if(hands.parentElement!==gap)gap.appendChild(hands);
    if(tail.dataset.page!==kind+p){
      tail.src=picture.src;tail.dataset.page=kind+p;
    }
    gap.hidden=tail.hidden=false;
    hands.style.width=Math.min(paper.clientWidth,spread.clientWidth-(spread.clientWidth<800?8:24))+'px';
    if(auto&&!large&&picture.naturalWidth){
      // On a short landscape display the full-width grand staff alone
      // can consume the viewport. Reserve space for its actual hand guide.
      const aspect=picture.naturalHeight/picture.naturalWidth;
      const available=spread.clientHeight-hands.offsetHeight-16;
      const fit=Math.max(320,Math.floor(available/(f.region.h*aspect)));
      if(fit<preferredWidth){
        sheet.style.width=fit+'px';
        hands.style.width=Math.min(fit,parseFloat(hands.style.width))+'px';
      }
    }
    split=Math.round((f.region.top+f.region.h)*paper.clientHeight);
    gap.style.top=split+'px';
    added=hands.offsetHeight;
    sheet.style.paddingBottom=tail.style.top=added+'px';
    paper.style.clipPath='inset(0 0 calc(100% - '+split+'px) 0)';
    tail.style.clipPath='inset('+split+'px 0 0 0)';
  }
  function position(f,force){
    if(!auto||!f.region||!picture.complete)return;
    const h=paper.clientHeight,area=f.region;
    const lineTop=area.top*h,end=(area.top+area.h)*h+added;
    const viewport=spread.clientHeight;
    const points=f.hits.map(m=>({...m,y:area.h*h<viewport*.81?area.top+area.h/2:m.y}));
    Follow.center(spread,paper,points,force);
    // Keep the active system and its hands together, including after a line
    // break. A tall diagram may need to pan to the sounding keys instead.
    if(force&&end-lineTop<viewport){
      spread.scrollTop=Math.max(0,lineTop-(viewport-end+lineTop)*.39);
    }
  }
  let kind,p,tracks,running=false,auto=true,large=false,lastLine=null,lastAt=0,track=null;
  let awaitingOutput=false,explicitTrack=false,pausedNotes=null;
  let origin=null,waitingForPage=null,scrubbing=null;
  function progress(at){
    if(!track)return;
    const s=track[2],seconds=60/s.qpm/Number($('#pageSpeed').value);
    const time=clock(at*seconds)+' / '+clock(s.duration*seconds);
    if(elapsed.textContent!==time)elapsed.textContent=time;
    if(scrubbing===null)seek.value=String(at);
    const spoken=paused?playbackLocation(s,at,track[3].score).position:'Bar '+(s.from+Math.floor(at/s.width));
    const label=spoken+' · '+time;
    if(seek.getAttribute('aria-valuetext')!==label)seek.setAttribute('aria-valuetext',label);
  }
  function readingPosition(){
    return textPaperPoint||{left:spread.scrollLeft,top:spread.scrollTop,width:paper.clientWidth};
  }
  function showPageText(show){
    if(show===!textPane.hidden)return;
    if(show)textPaperPoint=readingPosition();
    textButton.setAttribute('aria-expanded',String(show));
    textPane.hidden=!show;
    spread.style.visibility=show?'hidden':'';
    reader.classList.toggle('readingText',show);
    controls.tabIndex=show?0:-1;
    if(show)controls.scrollTop=0;
    else{
      if(running&&auto){lastLine=null;paint(lastAt);}
      else if(textPaperPoint)returnToPosition(textPaperPoint);
      textPaperPoint=null;
    }
  }
  textButton.onclick=()=>showPageText(textPane.hidden);
  function returnToPosition(point){
    if(!picture.complete||!paper.clientHeight){waitingForPage=point;return;}
    waitingForPage=null;
    const ratio=paper.clientWidth/Math.max(1,point.width);
    spread.scrollLeft=point.left*ratio;
    spread.scrollTop=point.top*ratio;
  }
  function resize(){
    const base=Math.min(830,spread.clientWidth-(spread.clientWidth<800?8:24));
    // Keep large screens within the dialog. On phones a wider page makes
    // the symbols legible and we pan only as they approach the edges.
    const zoomed=running&&auto&&track&&(track[3].score||track[3].marks?.length);
    const width=large?Math.max(1120,base*1.42):zoomed?Math.max(550,base*1.22):base;
    preferredWidth=Math.max(1,Math.round(width));
    sheet.style.width=preferredWidth+'px';
    size.setAttribute('aria-pressed',String(large));
    size.setAttribute('aria-label',large?'Fit width':'Enlarge page');
    size.textContent=large?'Fit width':'Enlarge';
    lastLine=null;
  }
  function halt(natural=false,restarting=false){
    const was=running;
    running=false;paused=false;awaitingOutput=false;pausedNotes=null;scrubbing=null;
    // With an early visual cue the final note can still be sounding.
    if(natural!==true)Sound.quiet();
    play.textContent='Play';cue.textContent='';
    if(!restarting&&reader.open&&(document.activeElement===hold||pausePanel.contains(document.activeElement)))play.focus({preventScroll:true});
    hold.hidden=true;hold.textContent='Pause';hold.classList.remove('resume');
    pausePanel.hidden=true;field.hidden=true;field.value='';Hands.hide(hands);
    if(added)joinPage();
    Follow.paint(layer,[]);layer.style.visibility='';strip.hidden=true;Follow.clear(strip);
    if(restarting)return;
    lastAt=0;progress(0);
    if(was&&reader.open){
      resize();
      if(origin)returnToPosition(origin);
    }
    origin=null;
  }
  function choose(seeking=false){
    if(!seeking)halt();
    track=tracks[+music.value]||null;
    timeline.hidden=!track;
    const scoreHelp=$('#printedScoreHelp');
    scoreHelp.hidden=!track?.[3].score;
    if(track){
      // The final endpoint is a release. Keep the thumb on the last
      // playable frame so a seek to the end never crosses a page boundary.
      seek.max=String(track[2].duration-.001);
      progress(0);
      const {degree=0,pos=0,h}=track[3];
      $('#openActivity').href='#'+track[1]+(h?'/'+degree+'/'+pos+'/'+h:'');
      const song=kind==='songs'&&track[3].score;
      const excerpt=score===song&&(first!==1||last!==song.bars.length);
      const destination=song&&!excerpt&&song.systemPages.some(n=>n!==p)?'Full song':'Practice';
      $('#openActivity').textContent=destination+' →';
      if(!scoreHelp.hidden)scoreHelp.textContent='The selected passage on this page begins at bar '+track[2].from+
        '. Choose '+destination+' and open “Read a bar in words” for the notes, beats and rests in your chosen arrangement.';
    }
  }
  function draw(n){
    halt();
    waitingForPage=null;
    const count=kind==='book'?C.pages.length:songPages;
    p=Math.min(count,Math.max(1,Math.round(n)||1));
    const original=$('#original');
    original.href=pdfURL(kind,p);
    original.dataset.pdf=kind;
    original.dataset.page=p;
    turn.value=p;turn.max=count;
    $('#pageCount').textContent='/ '+count;
    $('#prevPage').disabled=p===1;$('#nextPage').disabled=p===count;
    const label=kind==='book'?C.pages[p-1].folio:p;
    $('#folio').textContent=label?'Printed p. '+label:'Cover';
    picture.src=Follow.pageImage(kind,p);
    picture.alt=kind==='book'?C.pages[p-1].title+' · PDF page '+p:'Song companion, page '+p;
    if(textPane.dataset.page!==kind+'/'+p){
      textPaperPoint=null;
      textPane.dataset.page=kind+'/'+p;
      textPane.setAttribute('aria-label','Text from PDF page '+p);
      const text=kind==='book'?C.pages[p-1].text:C.songPageText?.[p-1];
      $('#pageTranscript').textContent=text===undefined?'This edition has no page text for this page.':text||'This page has no selectable text.';
      textPane.scrollTop=0;
    }
    tracks=tracksForPage(kind,p);
    $('#reader .audition').hidden=!tracks.length;
    const picked=pageTrackIndex(tracks,route+'/'+number,hand,degree,pos);
    music.innerHTML=options(tracks.map((t,i)=>[i,t[0]]),picked);
    explicitTrack=false;choose();resize();
    spread.scrollTop=0;spread.scrollLeft=0;
  }
  function open(which,n,saved){
    if(training||rhythm)backgroundPractice();else stop();
    $('#finder').close();kind=which;large=saved?.large||false;
    $('#pageSpeed').innerHTML=options(speeds.map(v=>[String(v).replace(/^0\./,'.'),v+'×']),speed);
    reader.showModal();draw(n);$('#leave').focus();
    if(saved){
      showPageText(Number.isFinite(saved.textTop));
      if(!textPane.hidden)textPane.scrollTop=saved.textTop;
      music.value=saved.selection;explicitTrack=saved.explicitTrack;choose();
      returnToPosition(saved.point);
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-reader]');
    if(b)open(b.dataset.reader,+b.dataset.page);
  });
  reader.addEventListener('close',halt);
  window.addEventListener('hashchange',()=>{if(reader.open)reader.close();});
  function backgroundReader(){
    if(!reader.open)return;
    waitingForPage=null;scrubbing=null;
    if(running&&!paused){awaitingOutput=false;hold.onclick();}
    saveActivity({kind,p,large,auto,showHands,selection:music.value,explicitTrack,textTop:textPane.hidden?null:textPane.scrollTop,
      point:origin||readingPosition(),at:running?lastAt:null});
  }
  $('#original').addEventListener('click',backgroundReader);
  window.addEventListener('pianopause',backgroundReader);
  window.addEventListener('pagehide',()=>{if(reader.open)halt();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)backgroundReader();});
  function refresh(){
    lastLine=null;
    if(running)paint(lastAt);
  }
  window.addEventListener('resize',()=>{if(reader.open){resize();requestAnimationFrame(refresh);}});
  picture.onload=()=>{
    if(waitingForPage&&!running)returnToPosition(waitingForPage);
    refresh();
  };
  hands.addEventListener('handlayout',refresh);
  if(window.ResizeObserver)new ResizeObserver(()=>{
    if(running&&showHands&&added&&hands.offsetHeight!==added)refresh();
  }).observe(hands);
  $('#leave').onclick=()=>reader.close();
  $('#openActivity').onclick=e=>{
    halt();
    if(track){
      const which=kind,page=p;
      const saved={point:readingPosition(),large,selection:music.value,explicitTrack,textTop:textPane.hidden?null:textPane.scrollTop};
      readerReturn={dest:track[1],label:'Back to '+(kind==='book'?'book':'songbook')+' p. '+page,
                    open:()=>open(which,page,saved)};
    }
    reader.close();
    if(!track||!$('#studio')||track[1]!==route+'/'+number)return;
    const where=track[3];
    // A chart defaults to the right-hand row for two-hand practice.
    // Only a new selection should replace the studio's chosen pattern.
    if(where.h){
      if((where.degree||0)!==degree||(where.pos||0)!==pos)return;
      if(where.h!==hand&&!(hand==='both'&&!explicitTrack))return;
    }
    e.preventDefault();e.stopPropagation();
    showReturns();
    $('#studio').scrollIntoView();
    $('#play').focus({preventScroll:true});
  };
  size.onclick=()=>{large=!large;resize();if(running)paint(lastAt);};
  follow.onclick=()=>{
    auto=!auto;follow.setAttribute('aria-pressed',String(auto));
    if(!auto)large=false;
    resize();if(running)paint(lastAt);
  };
  handSwitch.onclick=()=>{
    showHands=!showHands;handSwitch.setAttribute('aria-pressed',String(showHands));
    if(!showHands)Hands.hide(hands);
    if(running){lastLine=null;paint(lastAt);}
  };
  $('#prevPage').onclick=()=>draw(p-1);
  $('#nextPage').onclick=()=>draw(p+1);
  turn.onchange=()=>draw(+turn.value);
  turn.onkeydown=e=>{if(e.key==='Enter'){draw(+turn.value);turn.blur();}};
  music.onchange=()=>{explicitTrack=true;choose();};
  $('#pageSpeed').onchange=()=>{
    setSpeed(+$('#pageSpeed').value);
    progress(lastAt);
    if(paused)showLocation();
    else if(running)start(lastAt,Sound.held());
  };
  function paint(at){
    lastAt=at;
    progress(at);
    const s=track[2],f=pageFrame(track,at),prior=layer.dataset.frame;
    // A resize, an image load or a tool button can request layout during
    // preparation. Only the audio clock may reveal the first sounding note.
    if(awaitingOutput){
      if(showHands&&hands.hidden)Hands.prepare(hands,s,at);
      place(f);position(f,true);lastLine=f.line;
      return;
    }
    if(showHands)Hands.show(hands,f.active,s,at,+$('#pageSpeed').value);
    const change=lastLine!==f.line||lastLine===null;
    if(change)place(f);
    Follow.paint(layer,f.hits,f.region);
    if(layer.style.visibility)layer.style.visibility='';
    if(f.score){
      const before=strip.querySelector('.lights')?.dataset.frame;
      Follow.strip(strip,f.score.src,f.notes,'Listening example · '+track[0]);
      const stage=strip.querySelector('.tracked');
      if(auto&&before!==stage.querySelector('.lights').dataset.frame)Follow.center(strip,stage,f.notes);
    }
    if(change||prior!==layer.dataset.frame)position(f,change);
    lastLine=f.line;
    const measure=track[1].startsWith('atlas/')?'':'Bar '+(s.from+Math.floor(at/s.width))+' · ';
    const label=measure+(f.active.map(e=>fmt(e.label)).join(' + ')||'Rest');
    if(cue.textContent!==label)cue.textContent=label;
  }
  function start(at=0,carry){
    if(!track)return;
    const focusTransport=document.activeElement===play||document.activeElement===hold||document.activeElement===replay;
    // A pause, speed change or tap on the next line is part of the same
    // listening pass. Keep the reading position from before the first zoom.
    if(!origin)origin=readingPosition();
    waitingForPage=null;halt(false,true);
    const s=track[2];
    running=true;awaitingOutput=true;lastAt=at;play.textContent='Stop';hold.hidden=false;
    progress(at);
    if(focusTransport)hold.focus({preventScroll:true});
    const f=pageFrame(track,at);
    if(!f.region&&hands.parentElement!==reader)strip.after(hands);
    if(showHands)Hands.prepare(hands,s,at);
    if(f.score)Follow.strip(strip,f.score.src,[],'Listening example · '+track[0]);
    resize();
    place(f);position(f,true);
    // Lay out the first overlay offscreen, then reveal it on the actual
    // output clock. The blank layer still has its final dimensions.
    if(f.hits.length){
      layer.style.visibility='hidden';
      Follow.paint(layer,f.hits,f.region);
    }
    lastLine=f.line;
    const clip=at===0?s:{...s,duration:s.duration-at,events:s.events.filter(e=>e.at+e.len>at)
      .map(e=>({...e,at:Math.max(0,e.at-at),len:e.len-Math.max(0,at-e.at)}))};
    Sound.play(clip,+$('#pageSpeed').value,false,t=>{awaitingOutput=false;paint(at+t);},()=>halt(true),()=>{halt();cue.textContent='Audio unavailable.';},
      t=>{if(showHands&&at===0)Hands.show(hands,[],s,t,+$('#pageSpeed').value);},0,carry);
  }
  function showLocation(){
    const [label,dest,s,where]=track;
    const loc=playbackLocation(s,lastAt,where.score,where.h||'both');
    const title=kind==='songs'?'Track '+nn(where.score.number)+' · '+
      (where.score.pageTitle||where.score.title)+(where.score.version?' · '+versionNames[where.score.version]:''):label;
    const page=kind==='songs'?'Songbook PDF p. '+p:'Course PDF p. '+p+' · '+C.pages[p-1].title;
    const bar=s.from+Math.floor((loc.start+1e-7)/s.width);
    $('#pagePosition').textContent='Paused · '+loc.position;
    $('#pageNotes').textContent=loc.notes;
    replay.textContent=dest.startsWith('atlas/')?'Replay example':'Replay from bar '+bar;
    replay.onclick=()=>start(loc.start);
    field.value=[page,title,loc.position,loc.notes,'Speed '+Number($('#pageSpeed').value)+'×','#'+dest].join(' · ');
    copy.textContent='Copy location';
    field.hidden=true;pausePanel.hidden=false;
  }
  copy.onclick=()=>copyLocation(field.value,copy,field);
  function freeze(){
    paused=true;
    hold.textContent='Resume';hold.classList.add('resume');showLocation();
    // The location panel shortens the viewport. Keep the frozen line and
    // its finger guide together, including on a phone in landscape.
    resize();paint(lastAt);
  }
  hold.onclick=()=>{
    if(!running)return;
    if(paused){start(lastAt,pausedNotes);return;}
    pausedNotes=Sound.held();Sound.quiet();freeze();
  };
  function preview(){
    if(!track)return;
    if(scrubbing===null){
      scrubbing=running&&!paused;
      if(!origin)origin=readingPosition();
      waitingForPage=null;Sound.quiet();pausedNotes=null;
      running=true;hold.hidden=false;play.textContent='Stop';
    }
    awaitingOutput=false;
    lastAt=Math.min(+seek.max,Math.max(0,+seek.value));
    freeze();
  }
  function commitSeek(){
    if(!track)return;
    if(scrubbing===null)preview();
    const resume=scrubbing;scrubbing=null;
    if(resume)start(lastAt);
  }
  seek.oninput=preview;
  seek.onchange=commitSeek;
  seek.onpointercancel=()=>{scrubbing=null;};
  seek.onkeydown=e=>{
    if(!track||!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    const step=(track[2].pulse||1)*(e.shiftKey ? .25 : 1);
    seek.value=String(Math.max(0,Math.min(+seek.max,lastAt+(/Right|Up/.test(e.key)?step:-step))));
    preview();commitSeek();
  };
  reader.addEventListener('keydown',e=>{
    if(!running||e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||e.target===controls||e.target!==seek&&e.target.closest('input,select,textarea,button,a,#pageTextContent'))return;
    e.preventDefault();if(!e.repeat)hold.click();
  });
  play.onclick=()=>{if(running)halt();else start();};
  // Tapping an engraved note starts the page at that attack. A chord starts
  // together, even if the player tapped only one of its noteheads.
  sheet.addEventListener('click',e=>{
    if(gap.contains(e.target))return;
    const rect=paper.getBoundingClientRect();
    const dy=e.clientY-rect.top;
    if(added&&dy>=split&&dy<split+added)return;
    const x=(e.clientX-rect.left)/rect.width,y=(dy-(dy>=split?added:0))/rect.height;
    const best=pageHit(tracks,track,p,rect,x,y);
    if(best){explicitTrack=true;music.value=String(best.index);choose(true);start(best.at);}
  });
  if(restoredPage&&['book','songs'].includes(restoredPage.kind)){
    showHands=restoredPage.showHands!==false;auto=restoredPage.auto!==false;
    handSwitch.setAttribute('aria-pressed',String(showHands));
    follow.setAttribute('aria-pressed',String(auto));
    open(restoredPage.kind,restoredPage.p,restoredPage);
    if(track&&Number.isFinite(restoredPage.at)){
      origin=restoredPage.point;seek.value=String(restoredPage.at);preview();commitSeek();
    }
  }
})();
