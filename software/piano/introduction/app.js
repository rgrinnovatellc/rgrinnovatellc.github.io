// Only the public introduction loads this directory. Its data and PDF are
// separately assembled from the opening lessons and the C major atlas.
window.Introduction = {
  directory(route) {
    if (route === 'lessons') return overview();
    if (route === 'studies') {
      return head('Free introduction', 'Reading studies', 'Clap the rhythm, then try one line on your keyboard.') +
        C.studies.map(s => rowFor('study', s)).join('');
    }
    if (route === 'atlas') {
      return head('Free introduction', 'Key atlas', 'Begin with the C major scale. Compare a triad with its inversions.') +
        link('atlas/1', 'C major', 'One scale and seven triads');
    }
    if (route === 'guide') {
      const reading = C.practice_plan[0];
      return head('Free introduction', 'How to practice', reading.focus) +
        C.frontmatter.how_to_use.filter(h => h.steps).map(h => panel(h.heading, list(h.steps))).join('') +
        panel(reading.week, para([reading.routine, reading.ready_when])) +
        panel('Try a reading study', C.studies.map(s => rowFor('study', s)).join('')) +
        link('references', 'Sources for the eight lessons', 'Open the readings cited in the excerpt.');
    }
    if (route === 'pages' || route === 'references') return directory();
    const next = this.nextPractice();
    return head('Piano · Free introduction', 'Start at the keyboard') +
      '<p class="lede" id="nextIntroPrompt">' + esc(next.prompt) + '</p>' +
      '<div class="actions"><a class="btn primary" id="nextIntroLesson" href="' + next.href + '">' + next.label + '</a>' +
      pdf({page:1}, 'book', 'Textbook excerpt') + '</div>' +
      '<section class="panel"><h2>Practice in this edition</h2>' +
      link('lessons', 'First eight lessons', 'Find the keys, read both staves, count a rest and shape a phrase.') +
      link('studies', 'Two reading studies', 'Follow the notes, slow down a line and practice either hand.') +
      link('atlas/1', 'C major atlas', 'Hear the scale and compare the same chord in three positions.') +
      link('pages', 'Pages in the excerpt', 'The listening view numbers the 19 excerpt pages in order. In a PDF reader that supports page labels, enter the printed textbook folio.') +
      '</section>' +
      '<section class="panel"><h2>Check your practice</h2><p>Try the notes checks the pitches you enter with the on-screen or computer keys. Tap rhythm checks the time between your taps. To check playing on your instrument, listen to yourself and compare with the example. Practice marks stay in this browser.</p>' +
      '<div class="actions"><button data-sync>Sync sound and lights</button></div></section>' +
      PracticeMarks.panelHTML() +
      details('Privacy and saved practice', '<p>The downloaded introduction works offline. The website loads practice files as you use them. Both versions use no microphone, account or analytics. Practice marks and preferences stay in this browser. Clearing its site data removes them. A different browser or a separately saved copy may keep its own marks. Export writes only completed activities and practice dates to the file you choose.</p><p>Copy location puts the selected practice details on your clipboard. The PDF opens in your reader. Outside references open in your browser and use the linked site’s privacy settings.</p>') +
      '<section class="panel"><h2>Credits</h2><p>Piano samples by Alexander Holm, Salamander Grand Piano, distributed via Tone.js. Playback adjusts tuning, gain and releases. ' +
      ext('https://sfzinstruments.github.io/pianos/salamander/', 'Instrument source') + ' · ' +
      ext('https://creativecommons.org/licenses/by/3.0/', 'CC BY 3.0') + '</p>' +
      details('Font license', '<pre style="white-space:pre-wrap">' + esc(window.FONT_LICENSE) + '</pre>') +
      details('Hand model license', '<pre style="white-space:pre-wrap">' + esc(window.HAND_LICENSE) + '</pre>') + '</section>';
  },
  nextPractice() {
    const lesson = C.lessons.find(l => !progress['lesson/' + l.number]);
    if (lesson) {
      const prompt = lesson.number === 1 ? 'Listen to the two Cs, find them on your instrument, then try the question from memory.' :
        'Continue with “' + lesson.title + '”. Try its keyboard exercise, then answer the recall question.';
      return {href: '#lesson/' + lesson.number, label: 'Open lesson ' + lesson.number, prompt};
    }
    const study = C.studies.find(s => !progress['study/' + s.number]);
    if (study) return {href: '#study/' + study.number, label: 'Open study ' + study.number,
      prompt: 'You marked all eight lessons as practiced. Open “' + study.title + '” and count through its first bar at a comfortable pace.'};
    return {href: '#lesson/1', label: 'Revisit lesson 1',
      prompt: 'You marked all eight lessons and both studies as practiced. Try the opening two Cs again from memory, then compare them with the recording.'};
  },
  refreshStart() {
    const link = document.querySelector('#nextIntroLesson');
    if (!link) return;
    const next = this.nextPractice();
    link.href = next.href;
    link.textContent = next.label;
    document.querySelector('#nextIntroPrompt').textContent = next.prompt;
  }
};

'use strict';
const C=window.COURSE, $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=m=>m.replaceAll('#','♯').replaceAll('b','♭');
const nn=n=>String(n).padStart(2,'0');
const para=arr=>(arr||[]).map(t=>'<p>'+esc(t)+'</p>').join('');
const list=arr=>arr?.length?'<ol>'+arr.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>':'';
const ext=(url,title)=>'<a rel="noopener noreferrer" target="_blank" href="'+esc(url)+'">'+esc(title)+'</a>';
const img=(src,label)=>'<button class="figure" data-zoom="'+esc(src)+'" aria-label="Enlarge '+esc(label)+'">'+Follow.screen(src,label)+'</button>';
const link=(href,title,sub='')=>'<a class="link" href="#'+href+'"><span><strong>'+esc(title)+'</strong>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</span><b aria-hidden="true">›</b></a>';
const details=(title,content,id='')=>'<details'+(id?' id="'+id+'"':'')+'><summary>'+esc(title)+'</summary>'+content+'</details>';
const panel=(title,body)=>body?'<section class="panel"><h2>'+esc(title)+'</h2>'+body+'</section>':'';
const check=c=>c?.question?panel('Cover & recall','<p>'+esc(c.question)+'</p>'+details('Check your answer',para([c.answer]))):'';
const options=(rows,value)=>rows.map(([id,t])=>'<option value="'+id+'" '+(id==value?'selected':'')+'>'+esc(t)+'</option>').join('');
const getLesson=id=>C.lessons.find(l=>l.id===id);
const byId=(a,id)=>a.find(x=>x.id===id);
function pdf(p,kind='book',label='',id=''){
  const title=label||(kind==='book'?'Book':'Songbook')+' PDF · p. '+(p.folio||p.page);
  return '<a class="btn mini"'+(id?' id="'+id+'"':'')+' data-pdf="'+kind+'" data-page="'+p.page+'" href="'+pdfURL(kind,p.page)+'" target="_blank" rel="noopener">'+esc(title)+' ↗</a>';
}
const readWithSound=(p,kind,label='Read with sound')=>'<button class="mini" data-reader="'+kind+'" data-page="'+p.page+'">'+esc(label)+'</button>';
const pageActions=(p,kind='book',label='')=>'<span class="inline">'+pdf(p,kind,label)+readWithSound(p,kind)+'</span>';
const head=(section,title,goal='',extra='')=>'<div class="heads"><span class="kicker">'+esc(section)+'</span>'+extra+'</div><h1>'+esc(title)+'</h1>'+(goal?'<p class="lede">'+esc(goal)+'</p>':'');
$('#courseCopyright').textContent='Course © '+C.meta.year+' '+C.meta.copyright_holder;
const dest={lesson:C.lessons,study:C.studies,song:[...C.songs,...(INK.supplements||[])],checkpoint:C.assessments};
const songPages=Math.max(...C.songs.map(s=>s.page));
const songNumber=s=>s.baseSong||s.number;
const songList=dest.song.filter(s=>songNumber(s)===s.number);
const songEditions=new Map([['video',INK.recordingSongs||[]],['full',INK.fullSongs||[]]]);
const editionSong=(number,edition)=>songEditions.get(edition)?.find(s=>s.number===number);
const preferredSong=s=>editionSong(s.number,'video')||editionSong(s.number,'full')||s;
const versionsOf=s=>(songEditions.get(s.edition)||dest.song).filter(v=>songNumber(v)===songNumber(s));
const songHash=s=>'#song/'+s.number+(songEditions.has(s.edition)?'/'+s.edition:'');
const versionNames={original:'Book version',bass:'Melody + bass',chords:'Melody + left-hand chords',partner:'Backing for singer'};
const versionTips={
  original:'The book version keeps the original hand assignments. For the tune on top, choose left chords + right melody in Hand.',
  bass:'In Hand, choose Left chords + right melody for both parts, or Right only · melody to learn the tune first.',
  chords:'In Hand, choose Left chords + right melody to hear both parts. Choose Left only · chords to practice the three-note shapes alone.',
  partner:'Choose a melody version to learn the vocal line, then return here to practice the backing.'
};
const sections={lesson:'Lessons',study:'Studies',song:'Songs',checkpoint:'Checkpoints',atlas:'Key atlas',library:'Library'};
const routeFor={lesson:'lessons',study:'studies',song:'songs',checkpoint:'checkpoints',atlas:'atlas',library:'library'};
let route,number,item,score,lab,seq,blind,playing,training,loop=false,speed=1,hand,first,last,degree,pos,style;
let progress={},lastStored={},saved=true;
let rhythm=null,playhead=0,keyBase=60;
let listening=null,readerReturn=null,lineReturn=null;
let versionJump=null,pauseState=null,scrub=null;
const songVisits=new Map();
let activeSongVisit=null;
const held=new Map(),urls={};
const progressKey=C.introduction?'piano.introduction.v1':'piano.course.v1';
function refreshSavedProgress(){
  let raw;
  try{raw=localStorage.getItem(progressKey);}catch{saved=false;return;}
  try{
    const record=raw==null?{}:JSON.parse(raw);
    if(record&&typeof record==='object'&&!Array.isArray(record)){
      // Apply this tab's edits to the current record. Another course tab can
      // import, mark, or remove an activity while this tab is still open.
      const latest={...record};
      for(const key of Object.keys(lastStored))if(!Object.prototype.hasOwnProperty.call(progress,key))delete latest[key];
      for(const [key,value] of Object.entries(progress))if(value!==lastStored[key])latest[key]=value;
      lastStored=record;
      progress=latest;
    }
  }catch{/* Keep the current session's marks if on-disk data is damaged. */}
}
refreshSavedProgress();
const entryLesson=progress.last||1;
// Device timestamps give an initial estimate. The learner can adjust the
// display by ear for the current output without changing the audio clock.
const syncPanel=$('#sync');
const syncStorage='piano.visual-delay.v1';
let savedDelay=0,trialDelay=0,testing=false;
try{savedDelay=Sound.setVisualDelay(Number(localStorage.getItem(syncStorage)));}catch{}
function endSyncTest(){
  testing=false;
  $('#syncLight').classList.remove('litBeat');
  $('#syncTest').textContent='Play six notes';
}
function changeDelay(value){
  trialDelay=Sound.setVisualDelay(value);
  $('#earlier').disabled=trialDelay<=-300;
  $('#later').disabled=trialDelay>=300;
  $('#syncValue').textContent=trialDelay===0?'Automatic timing':
    'Lights '+Math.abs(trialDelay)+' ms '+(trialDelay<0?'earlier':'later')+' than automatic';
}
function compareTiming(){
  Sound.quiet();
  if(testing){endSyncTest();return;}
  const events=Array.from({length:6},(_,at)=>({at,len:.22,m:72,hand:'R',volume:.74}));
  testing=true;$('#syncTest').textContent='Stop test';
  Sound.play({events,qpm:60,duration:6},1,false,at=>{
    $('#syncLight').classList.toggle('litBeat',at%1<.22);
  },endSyncTest,()=>{
    endSyncTest();
    $('#syncValue').textContent='Audio could not start. Check media volume and try again.';
  });
}
function dismissSync(){
  if(testing)Sound.quiet();
  endSyncTest();
  Sound.setVisualDelay(savedDelay);
}
syncPanel.addEventListener('close',dismissSync);
function save(){
  refreshSavedProgress();
  try{localStorage.setItem(progressKey,JSON.stringify(progress));lastStored={...progress};saved=true;}catch{saved=false;}
}
function storageNote(){
  return saved?'Your practice marks stay on this device.':'Storage is unavailable. Marks last for this session only.';
}
function offlineURL(name,source,type,filename){
  if(!urls[name]){
    const parts=[];
    for(let i=0;i<source.length;i+=65536){
      const chunk=atob(source.slice(i,i+65536)),bytes=new Uint8Array(chunk.length);
      for(let j=0;j<chunk.length;j++)bytes[j]=chunk.charCodeAt(j);
      parts.push(bytes);
    }
    const file=filename?new File(parts,filename,{type}):new Blob(parts,{type});
    urls[name]=URL.createObjectURL(file);
  }
  return urls[name];
}
function downloadURL(name){
  const version=window.DOWNLOAD_VERSIONS?.[name];
  return version?name+'?v='+version:name;
}
function pdfURL(kind,page){
  let file=downloadURL(kind+'.pdf');
  if(window.PDFS){
    const layout=new URLSearchParams(location.search||'').get('pdf');
    const names={book:C.meta.filename,songs:'Six-Songs-at-the-Piano.pdf',fingers:'Piano-Fingering-Guide.pdf'};
    if(layout==='library')file='../pdf/'+encodeURIComponent(names[kind]);
    else if(layout==='beside'&&C.introduction)file=encodeURIComponent(names[kind]);
    else file=offlineURL(kind,PDFS[kind],'application/pdf',names[kind]);
  }
  return file+'#page='+page;
}
function savePack(){
  if(window.PianoAndroid){PianoAndroid.savePracticePack();return;}
  const a=document.createElement('a');
  a.href=window.PRACTICE_PACK?offlineURL('pack',PRACTICE_PACK,'application/zip'):downloadURL('practice.zip');
  a.download='Piano-practice-pack.zip';a.click();
}
let pausedTapClock=null;
const tapClock=()=>globalThis.performance?.now()??Date.now();
function resumeTapClock(){
  if(pausedTapClock&&rhythm===pausedTapClock.attempt){
    const elapsed=tapClock()-pausedTapClock.since;
    rhythm.taps=rhythm.taps.map(t=>t+elapsed);
  }
  pausedTapClock=null;
}
function pauseMedia(except){
  if(!except?.hasAttribute('data-fifth'))resumeTapClock();
  for(const media of $$('video[data-demo], audio[data-fifth]')){
    if(media!==except&&media.paused===false)media.pause();
  }
}
function loadDemos(){
  for(const video of $$('video[data-demo]')){
    const name=video.dataset.demo;
    if(window.PIANO_DEMOS?.[name])video.src=offlineURL(name,PIANO_DEMOS[name],'video/mp4');
    else if(window.HOSTED_DEMOS?.[name])video.src=name;
    const track=video.querySelector('track');
    if(track&&window.PIANO_CAPTIONS?.[name])track.src=offlineURL(name+'.vtt',PIANO_CAPTIONS[name],'text/vtt');
    else if(track&&window.HOSTED_DEMOS?.[name])track.src=HOSTED_DEMOS[name];
    video.onplay=()=>pauseMedia(video);
  }
}
function demoVideo(name,title){
  return '<video data-demo="'+name+'" controls playsinline preload="metadata" aria-label="'+esc(title)+'">'+
    '<track kind="captions" srclang="en" label="English"></video>';
}
function fifthExperiment(){
  const model=INK.fifthPartials;
  if(!model)return '';
  const control=(name,label,caption)=>'<div><h3>'+label+'</h3><p>'+caption+'</p>'+
    '<audio data-fifth="'+name+'" aria-label="'+label+', isolated upper partials" controls preload="none" '+
    'src="data:audio/wav;base64,'+model[name].wav+'"></audio></div>';
  return '<details id="fifthExperiment" class="panel"><summary>Hear the beating in a fifth</summary>'+
    '<p>Set A4 to 440 Hz. Each six-second example isolates two upper components of the A–E sound. '+
    'Listen for a steady tone, then for a slow swell and fade. These swells are acoustic beats, independent of the musical tempo.</p>'+
    control('pure','Pure fifth','E5 is 440 × 3/2 = 660 Hz. A’s third harmonic and E’s second harmonic coincide at 1,320 Hz.')+
    control('equal','Equal-tempered fifth','E5 is 440 × 2<sup>7/12</sup> ≈ '+model.equal.upper.toFixed(2)+' Hz. '+
      'Its second harmonic is '+model.equal.partial.toFixed(2)+' Hz. The difference from 1,320 Hz gives about '+
      model.equal.beats.toFixed(2)+' swells per second. Count the strongest moments.')+
    '<p>An acoustic piano has many partials. String stiffness shifts their frequencies, and a tuner may stretch the octaves. '+
    'These examples use two ideal sine waves.</p><p>'+
    ext('https://openstax.org/books/university-physics-volume-1/pages/17-6-beats','OpenStax · Beats')+' · '+
    ext('https://newt.phys.unsw.edu.au/jw/musFAQ.html','UNSW · Acoustics FAQ')+'</p></details>';
}
function listenToFifths(){
  const panel=$('#fifthExperiment');
  if(!panel)return;
  panel.ontoggle=()=>{if(!panel.open&&panel.isConnected)pauseMedia();};
  for(const audio of panel.querySelectorAll('audio')){
    audio.onplay=()=>{
      if(!panel.open||document.hidden||$('#reader')?.open){audio.pause();return;}
      pauseMedia(audio);
      if(playing&&!pauseState)holdPlayback();else Sound.quiet();
      if(rhythm?.taps.length&&!pausedTapClock)pausedTapClock={attempt:rhythm,since:tapClock()};
      if(training)training.touches.clear();
      for(const id of held.keys())release(id);
    };
    audio.onpause=audio.onended=()=>{
      if(Array.from(panel.querySelectorAll('audio')).every(a=>a.paused))resumeTapClock();
    };
  }
}
function refs(l){
  return details('Further reading',l.source_indices.map(i=>{
    const r=C.references[i-1];return '<p>'+ext(r.url,r.title)+'<br><small>'+esc(r.note)+'</small></p>';
  }).join(''));
}
function footer(){
  const a=route==='song'?songList:dest[route],i=route==='song'?a.findIndex(x=>x.number===songNumber(item)):number-1;
  const neighbor=x=>{
    if(route!=='song'||!x)return x;
    const earlier=!item.edition&&preferredSong(item)!==item;
    const edition=earlier?x:preferredSong(x);
    return versionsOf(edition).find(v=>v.version===item.version)||edition;
  };
  const href=x=>route==='song'?songHash(x):'#'+route+'/'+x.number;
  const prev=neighbor(a[i-1]),next=neighbor(a[i+1]),key=route+'/'+number;
  return '<section class="row">'+(prev?'<a class="btn" href="'+href(prev)+'">← Previous</a>':'')+
    '<button id="done" aria-pressed="'+!!progress[key]+'">'+(progress[key]?'✓ Practiced':'Mark as practiced')+'</button>'+
    (next?'<a class="btn primary" href="'+href(next)+'">Next '+route+' →</a>':'<a class="btn" href="#'+routeFor[route]+'">All '+sections[route].toLowerCase()+'</a>')+
    '</section><p class="muted" id="saveNote">'+storageNote()+'</p>';
}
function rowFor(type,x){
  if(type==='song')x=preferredSong(x);
  const versions=type==='song'?versionsOf(x):[x];
  const practiced=versions.some(v=>progress[type+'/'+v.number]);
  const choices=versions.length>1?'  ·  '+(x.version==='bass'||!x.version?versions.length+' versions':versionNames[x.version]):'';
  const grid=type==='song'&&Music.timeline(x);
  const length=grid?'  ·  '+clock(grid.duration*60/grid.qpm)+' at 1×':'';
  return link(type==='song'?songHash(x).slice(1):type+'/'+x.number,(practiced?'✓ ':'')+nn(x.number)+'  '+x.title,
    type==='lesson'?x.goal:type==='checkpoint'?'After lesson '+getLesson(x.after).number:
    [x.language||x.level,x.time.join('/'),x.bars.length+' bars'].join('  ·  ')+length+choices);
}
function overview(){
  const done=C.lessons.filter(l=>progress['lesson/'+l.number]);
  const lastLesson=C.lessons[(progress.last||1)-1]||C.lessons[0];
  const due=done.filter(l=>Date.now()-progress['lesson/'+l.number]>86400000).sort((a,b)=>progress['lesson/'+a.number]-progress['lesson/'+b.number])[0];
  return head('Reading, theory, and performance','Lessons',done.length+' of '+C.lessons.length+' marked as practiced. Revisit a passage on another day and play it from memory.')+
    '<div class="actions"><a class="btn primary" href="#lesson/'+lastLesson.number+'">Resume lesson '+lastLesson.number+'</a>'+
    (C.assessments.length?'<a class="btn" href="#checkpoints">'+C.assessments.length+' checkpoints</a>':'')+
    '<a href="#guide" class="btn">How to practice</a></div>'+
    (due?panel('Try again from memory',rowFor('lesson',due)):'')+
    C.parts.map(p=>'<section class="panel"><div class="kicker">Part '+p.number+'</div><h2>'+esc(p.title)+'</h2><p>'+esc(p.subtitle)+'</p>'+
      p.chapters.map(ch=>details(ch.title,'<p>'+esc(ch.overview)+'</p>'+ch.lesson_ids.map(id=>rowFor('lesson',getLesson(id))).join(''))).join('')+'</section>').join('');
}
function lesson(l){
  lab=LABS[l.number-1];blind=false;
  const t=l.table, ex=l.worked_example;
  const notes=para(l.paragraphs);
  const bridge=C.introduction&&l.number===C.lessons.length?
    '<a href="#studies">Try the two reading studies.</a> Choose one phrase and play it first connected, then detached.':esc(l.bridge);
  const applications=l.studies.map(id=>rowFor('study',byId(C.studies,id))).join('')+
    songList.filter(s=>versionsOf(s).some(v=>v.lessons.includes(number))).map(s=>rowFor('song',s)).join('')+
    C.assessments.filter(a=>a.after===l.id).map(a=>rowFor('checkpoint',a)).join('');
  return head('Lesson '+nn(l.number)+' / '+C.lessons.length+'  ·  '+l.kicker,l.title,l.goal,pageActions(l))+
    '<div id="studio"></div>'+
    '<article class="panel"><h2>'+esc(l.module)+'</h2><div class="prose">'+notes+'</div>'+
    (l.image?img(l.image,l.title+' diagram'):'')+
    (t?'<div class="scroll"><table><thead><tr>'+t.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+t.rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'')+
    (ex?'<div class="call"><h3>'+esc(ex.title)+'</h3>'+para([ex.text])+'</div>':'')+
    '<dl>'+(l.concepts||[]).map(c=>'<dt>'+esc(c.term)+'</dt><dd>'+esc(c.meaning)+'</dd>').join('')+'</dl></article>'+
    (l.number===64?fifthExperiment():'')+panel('At the piano',list(l.practice))+comparisonLink(l.number)+check(l.check)+panel('Apply it',applications)+
    '<div class="call"><strong>Ready to move on?</strong> '+esc(l.readiness)+'<p>'+bridge+'</p></div>'+refs(l)+footer();
}
const comparisons={
  15:{title:'Hear six eighth notes in two meters',goal:'The melody and the speed of each eighth note stay the same. Listen to the low C and decide whether the six notes fall into two groups of three or three groups of two.'},
  19:{title:'Compare two paths from C major to F major',goal:'Start on the same three keys each time. Change only the position of the F major chord. Predict which path lets you keep a finger over the same key.'},
  66:{title:'Coordinate two pulse patterns',goal:'Start the two hands together. Keep the left hand on a steady quarter-note pulse. Listen for the next moment both hands strike together.'}
};
function comparisonLink(n){
  const group=INK.comparisons?.[n];
  return group?link('compare/'+n+'/'+group[0].slug,comparisons[n].title,'Listen, predict and compare at the piano'):'';
}
function comparison(n,selected){
  const group=INK.comparisons[n],info=comparisons[n];
  item=lab=group.find(v=>v.slug===selected)||group[0];
  const choices=group.map(v=>'<a class="btn" href="#compare/'+n+'/'+v.slug+'"'+(v===item?' aria-current="page"':'')+'>'+esc(v.title)+'</a>').join('');
  const voiceLeading=item.topic==='voice-leading';
  return head('Lesson '+n+' · '+(voiceLeading?'Voice leading':'Rhythm comparison'),info.title,info.goal)+
    '<div class="actions" role="group" aria-label="Choose an example">'+choices+'</div><div id="studio"></div>'+
    link('lesson/'+n,'Return to Lesson '+n,C.lessons[n-1].title);
}
function voiceComparison(){
  const paths=Reading.voicePaths(seq);
  const labels=['Lowest','Middle','Highest'];
  const rows=paths.map((p,i)=>'<tr><th scope="row">'+labels[i]+'</th><td>'+esc(fmt(p.from))+'</td><td>'+esc(fmt(p.to))+
    '</td><td>'+p.steps+'</td></tr>').join('');
  const total=paths.reduce((n,p)=>n+Math.abs(p.steps),0);
  const span=Music.pitch(paths[2].to)-Music.pitch(paths[0].to);
  return details('Trace the three voices','<table><caption>Distance traveled by each note</caption><thead><tr><th scope="col">Voice</th>'+
    '<th scope="col">From</th><th scope="col">To</th><th scope="col">Half steps up</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<p>The three distances add up to '+total+' half steps. The opening chord spans seven half steps. The arrival spans '+
    span+', from '+esc(fmt(paths[0].to))+' to '+esc(fmt(paths[2].to))+'. Compare the travel and the stretch, then listen to the bass.</p>','voiceComparison');
}
function rhythmGrid(){
  const cells=Reading.rhythmCells(lab);
  const header=cells.map((_,i)=>'<th scope="col" data-cell="'+i+'">'+(i+1)+'</th>').join('');
  const rows=['R','L'].filter(h=>hand==='both'||hand===h.toLowerCase()+'h').map(h=>{
    const name=h==='R'?'Right':'Left';
    return '<tr><th scope="row">'+name+'</th>'+cells.map((cell,i)=>'<td data-cell="'+i+'"><span aria-hidden="true">'+
      (cell[h]?'●':'–')+'</span><span class="srText">'+(cell[h]?'Play':'Hold')+'</span></td>').join('')+'</tr>';
  }).join('');
  return '<div class="rhythmGrid" id="rhythmGrid" data-length="'+cells.length+'"><table><caption>One bar in '+cells.length+
    ' equal cells</caption><thead><tr><th scope="col">Cell</th>'+header+'</tr></thead><tbody>'+rows+
    '</tbody></table><p>Count the cells evenly from left to right. A dot means strike and a dash means hold.</p></div>';
}
function gridPosition(at){
  const grid=$('#rhythmGrid');
  if(!grid||grid.hidden)return;
  const cell=at==null?'':String(Math.floor((at%lab.beats)*Number(grid.dataset.length)/lab.beats+1e-8)%Number(grid.dataset.length));
  if(grid.dataset.active===cell)return;
  grid.dataset.active=cell;
  for(const entry of grid.querySelectorAll('[data-cell]'))entry.classList.toggle('here',entry.dataset.cell===cell);
}
function studyTip(s){
  if(route!=='study')return '';
  const tip={
    13:'In bar 1, the left hand already plays D3. If the right hand feels stretched, leave out D4 and play F4, A4 and C5 together.',
    16:'At bars 4–5 and 11–12, release the left thumb and move the whole hand to the right. Land on E3 with the little finger. Practice this move at half speed first.',
    17:'Bar 3 asks the right hand to span an octave. If you cannot play it comfortably, use the smaller version below.',
    20:'On beat 1 of bar 3, play B4 again with the right ring finger (4). Release before moving. If a chord feels tight, practice just the bass and guide tones below.'
  }[s.number];
  if(!tip)return '';
  const song=[17,20].includes(s.number)&&C.songs.find(x=>x.studyId===s.id);
  return '<div class="call">'+esc(tip)+(song?link('song/'+song.number,'Smaller version · '+song.title,'Track '+nn(song.number)+' · Practice the same four bars with fewer notes'):'')+'</div>';
}
// Keep the printed reader and the source score untouched. The repeated
// accompaniment has its own engraved lines, note anchors and finger plan.
let everyBeat=true;
const songStudy=[
  null,
  [3,4,'Tap two even melody notes per beat in bar 3. Change the left hand from C to G on beat 3. Keep counting as the melody rests at the end of bar 4.'],
  [1,2,'Sing C–C–G–G, then A–A–G. Hold the last G for two beats. Listen for the left hand to change under it without making the melody louder.'],
  [1,3,'Count 1, 2, 3 before the melody enters on 4. C supports the first two bars. In bar 3 hear the change from G to C on beat 3 as the right hand breathes.'],
  [1,2,'Keep the last right-hand C down as the left hand changes on beat 1 of bar 2. Play B-flat on the “and” of 1 and A on 2. Count 3 and 4 through the right-hand rest.'],
  [1,2,'Sing the first phrase. In bar 2 hold D through the start of beat 3 while you count “three and.” Play E on “and.” Avoid striking D twice.'],
  [9,12,'Say G minor, C minor, F, B-flat. Change on the first beat of each bar. Find the next shape with your eyes before you move. Keep the melody clear above it.']
];
function songCoach(s){
  if(!s.baseSong||s.version==='partner'||!songStudy[s.baseSong]&&!s.coach)return '';
  const [a,b,cue]=s.coach||songStudy[s.baseSong];
  return '<details class="songCoach"><summary>How to practice both hands · bars '+a+'–'+b+'</summary>'+
    '<p>'+esc(cue)+'</p><ol><li>Count the beats evenly. Hum the lead and tap the left-hand entries you hear in this setting.</li>'+
    '<li>Play a short fragment with both hands. If one move breaks the pulse, isolate that change, then join the hands again. Keep the chords quieter than the tune.</li>'+
    '<li>Release before shifting. Keep the wrist free. If a shape feels forced, use the bass version. Stop if it hurts.</li>'+
    '<li>Raise the speed only when the pulse stays even, the lead is clear and the movement feels easy. Try again later from a different bar.</li></ol>'+
    '<button id="setPhrase">Set bars '+a+'–'+b+' · both hands at ½ speed</button>'+
    '<p class="muted">Choose Whole song under Section to restore the full range.</p></details>';
}
function practiceScore(s){
  const drill=INK.pulses?.[s.id];
  if(!everyBeat||!drill)return s;
  const sections=s.sections.map(part=>{
    const row=drill.strikes.slice(part.first-1,part.last)
      .map(chords=>chords.filter((x,i)=>x!==chords[i-1]).join('→')).join('  ·  ');
    return {...part,tip:'LH    '+row+'     /     '+(part.pulseTip||'Play every beat, even while the melody rests.')};
  });
  return {...s,id:drill.id,systems:drill.systems,sections,
    bars:s.bars.map((bar,i)=>({...bar,lh:drill.left[i]}))};
}
function chordControls(){
  if(!INK.pulses?.[item?.id])return '';
  const shortBars=score.bars.flatMap((b,i)=>b.time?.join('/')==='4/8'?[i+1]:[]);
  const local=shortBars.length?'Count “1 and, 2 and” in 4/8 at '+(shortBars.length===1?'bar ':'bars ')+shortBars.join(', ')+'. Keep the eighth notes even. ':'';
  return '<div class="chordChoice" role="group" aria-label="Left-hand rhythm"><strong>Left-hand rhythm</strong>'+
    '<button data-pulse="written" aria-pressed="'+!everyBeat+'">As written</button>'+
    '<button data-pulse="each" aria-pressed="'+everyBeat+'">Every beat</button></div>'+
    '<p class="countHelp">'+(score.baseSong===24?'Count “1 la li, 2 la li.” There are two main beats in 6/8. ':score.baseSong===23?'Count “1 la li, 2 la li, 3 la li, 4 la li.” The refrain enters on “li” of beat 1. ':'')+local+(everyBeat?'Strike a quiet chord on every numbered beat, including repeats. Let the keys rise between strikes. As written restores the original holds and rests.':
      'Count evenly. Play all three keys together on “Play.” Keep them down on “Hold.” Lift on “Rest.”')+'</p>';
}
function countStrip(){
  const beats=INK.pulses?.[item?.id]?.counts[0].length;
  return beats?'<section class="leftCount" style="--beat-count:'+beats+'" aria-label="Left-hand count"></section>':'';
}
function paintCount(bar,beat,at=0,point=Music.position(seq,at)){
  const plan=INK.pulses?.[item?.id];
  if(!plan)return;
  for(const strip of $$('.leftCount')){
    if(strip.dataset.bar!==String(bar)){
      strip.dataset.bar=String(bar);
      const row=(everyBeat?plan.strikes:plan.counts)[bar-1];
      strip.style.setProperty('--beat-count',String(row.length));
      let current='';
      const meter=score.bars[bar-1].time;
      strip.innerHTML='<strong>Left hand'+(hand==='rh'?' muted':'')+' · bar '+bar+(meter?' · '+meter.join('/'):'')+'</strong>'+row.map((token,i)=>{
        if(token!=='hold')current=token;
        const play=token!=='rest'&&token!=='hold';
        const action=play?'Play '+current:token==='rest'?'Rest':'Hold';
        const count='<b>'+(i+1)+'</b>';
        const rhythm=point.subdivisions===1?count:'<small class="subdivision">'+count+
          (point.subdivisions===3?'<i>la</i><i>li</i>':'<i>and</i>')+'</small>';
        return '<span class="'+(play?'strike':'sustain')+'">'+rhythm+' '+esc(action)+'</span>';
      }).join('');
      delete strip.dataset.beat;
      delete strip.dataset.tick;
    }
    if(strip.dataset.beat!==String(beat)){
      strip.dataset.beat=String(beat);
      strip.querySelector('[aria-current]')?.removeAttribute('aria-current');
      if(beat)strip.children[beat].setAttribute('aria-current','step');
    }
    if(point.subdivisions>1){
      const tick=beat?Math.floor(point.offset*point.subdivisions/point.pulse):-1;
      if(strip.dataset.tick!==String(tick)){
        strip.dataset.tick=String(tick);
        strip.querySelector('.onTick')?.classList.remove('onTick');
        if(beat)strip.querySelectorAll('.subdivision > *')[tick]?.classList.add('onTick');
      }
    }
  }
}
function changePulse(each){
  if(everyBeat===each)return;
  versionJump={...arrangementView(location.hash),pattern:true,live:!!playing,paused:!!pauseState,at:playhead};
  everyBeat=each;
  render();
}

function songVersions(s){
  const video=editionSong(s.number,'video'),full=editionSong(s.number,'full');
  const choices=[[video,'Megha video'],[full,video?'Mitjyu album':'Full song'],[dest.song[s.number-1],'Earlier study']];
  const editions=video||full?'<h2 class="versionHeading">Choose the edition</h2><div class="songChoices songEditions" role="group" aria-label="Song edition">'+
    choices.filter(([v])=>v).map(([v,label])=>'<a class="btn" href="'+songHash(v)+'"'+(v===s?' aria-current="page"':'')+'>'+
      esc(v.editionLabel||label)+' · '+v.bars.length+' bars</a>').join('')+'</div>':'';
  if(versionsOf(s).length<2)return editions;
  const links=versionsOf(s).map(v=>'<a class="btn" data-version="'+(v.version||'original')+'" href="'+songHash(v)+'"'+
    (v===s?' aria-current="page"':'')+'>'+esc(versionNames[v.version||'original'])+'</a>');
  return editions+'<h2 class="versionHeading">Choose the piano part</h2><div class="songChoices songVersions" role="group" aria-label="Song version">'+links.join('')+'</div>'+
    '<p class="versionTip">'+esc(s.versionTip||versionTips[s.version||'original'])+'</p>';
}
function scoreView(s,swap){
  score=practiceScore(s);
  if(!swap){first=1;last=s.bars.length;}
  else if(hand!=='both'&&!s.bars.some(b=>b[hand].some(n=>n.midi.length)))hand='both';
  const extra=route==='song'?s.nativeTitle:'';
  const language={Nepali:'ne',Hindi:'hi'}[s.language];
  const key=s.key.tonic+' '+(s.key.mode==='none'?'tonal center':s.key.mode);
  return head((s.language||'Study')+'  ·  '+nn(s.number)+'  /  '+s.time.join('/')+'  ·  '+key,s.title,s.goal,s.digital?'<span class="muted">Player edition</span>':pageActions(s,route==='song'?'songs':'book'))+
    (extra?'<p class="nativeTitle"'+(language?' lang="'+language+'"':'')+'>'+esc(extra)+'</p>':'')+(route==='song'?songVersions(s)+songCoach(s):'')+'<div id="studio"></div>'+(route==='study'&&s.number===12?togetherLink():'')+studyTip(s)+notation(score)+
    panel('Prepare',list(s.prerequisites))+panel('Practice',list(s.practice))+
    panel('Listen closely',para(s.analysis))+check(s.check)+panel('Performance check',list(s.performance_check))+
    panel('Related lessons',(s.lessons||s.lesson_ids?.map(id=>getLesson(id).number)||[]).map(n=>rowFor('lesson',C.lessons[n-1])).join('')+
      (s.studyId?rowFor('study',byId(C.studies,s.studyId)):'')+songList.filter(x=>x.studyId===s.id).map(x=>rowFor('song',x)).join(''))+
    (route==='study'&&!C.introduction?details('Open this study in a music editor','<p>Save and extract the practice pack. In Reading studies, open the file beginning '+esc(s.id)+'. MusicXML includes both staves and the printed finger numbers. MIDI plays the written notes in a sequencer or keyboard that accepts MIDI files.</p><button id="savePack">Save practice pack</button>'):'')+
    (s.credit||s.source?details('Music and source',para([s.credit,s.source].filter(Boolean))+(s.url?ext(s.url,'Open source') : '')):'')+footer();
}
function notation(s){
  return '<section><h2>Read the score'+(s.id.startsWith('pulse-')?' · every beat':'')+'</h2><p class="muted">Tap a score to enlarge it. Select a line to practice those bars.</p>'+
    s.systems.map((src,i)=>{
      const start=i*s.bars_per_system+1,end=Math.min(s.bars.length,start+s.bars_per_system-1);
      const page=route==='song'&&!s.digital?pdf({page:s.systemPages[i]},'songs',(s.id.startsWith('pulse-')?'As written · p. ':'Songbook p. ')+s.systemPages[i]):'';
      const parts=(s.sections||[]).filter(part=>part.first>=start&&part.first<=end);
      const cues=parts.map(part=>'<p><strong>'+esc(part.name)+' · bar '+part.first+'</strong> '+esc(part.tip)+'</p>').join('');
      return '<div class="system" data-from="'+start+'" data-to="'+end+'"><div class="row"><strong>Bars '+start+'–'+end+'</strong>'+page+'<button class="mini" data-section="'+i+'">Practice this line ↑</button></div>'+cues+img(src,'score, bars '+start+' to '+end)+'</div>';
    }).join('')+'</section>';
}
function gate(g){
  score=C.checks.find(s=>s.id===g.scoreId);if(score){first=1;last=score.bars.length;}
  return head('Checkpoint '+g.number+' · After lesson '+getLesson(g.after).number,g.title,g.intro,pageActions(g))+
    (score?notation(score)+'<p>Read it once on your own before comparing with the recording.</p><div id="studio"></div>':'')+
    g.tasks.map(t=>panel(t.label,para([t.question])+details('Compare your answer',para([t.answer])))).join('')+
    panel('What to listen for',list(g.criteria))+footer();
}
const togetherLink=()=>INK.together.length?link('together','Chords with both hands','Play six, seven or eight keys together · smaller version included'):'';
function together(){
  const tabs=INK.together.map((g,i)=>'<a class="btn" href="#together/'+(i+1)+'" '+(i===number-1?'aria-current="page"':'')+'>'+g.size+'</a>').join('');
  return head('Hands together · Extra practice','Chords with both hands','Choose how many keys to play. The left number is for your left hand.')+
    '<div class="chordTabs" aria-label="Notes per hand">'+tabs+'</div><div id="studio" class="together"></div>'+
    panel('At the piano',list([
      'Find middle C (C4). The next C to the left is C3. On both hands, 1 is the thumb and 5 is the little finger.',
      'Choose Left hand and play its notes together. Release. Try Right hand the same way. The numbers on the keys match the fingertips.',
      'Choose Both hands. Rest your fingertips lightly on the keys. Count in, then lower both hands on beat 1. Listen for one clear attack. Hold through beats 2 and 3. Release together on beat 4.',
      'Release and reset between shapes. For a smaller C major sixth, choose 2 + 2. For a smaller C major triad, play C4 with the left hand and E4 and G4 with the right.'
    ]))+'<div class="actions"><a class="btn" href="#atlas/1">C major atlas</a><a class="btn" href="#study/12">Study 12 · bass and chords</a></div>';
}
function atlas(){
  const k=item;
  return head('Scale & chord atlas',k.name,k.signature+' · Relative '+k.relative+(k.mode==='major'?' minor':' major'),pageActions(k))+
    '<div class="inline"><label>Key <select id="tonic">'+options(C.atlas.map((a,i)=>[i+1,a.name]),number)+'</select></label><label>Play <select id="degree">'+options([[0,'One-octave scale'],...k.triads.map(t=>[t.degree,t.roman+' · '+t.name])],degree)+'</select></label></div><div id="studio"></div>'+
    togetherLink()+panel('Seven triads','<p>Choose a chord to compare its three positions. Try one hand at a time. Release and move if a shape feels tight.</p><div class="grid">'+k.triads.map(t=>'<button data-degree="'+t.degree+'">'+esc(t.roman+' · '+t.name)+'</button>').join('')+'</div>')+
    (C.atlas.length>1?'<a href="#atlas" class="btn">All '+C.atlas.length+' keys</a>':'');
}
function library(){
  return head('Library',C.meta.title+' · '+C.meta.subtitle,C.meta.authors.join(' & '))+
    '<section class="panel editions"><h2>Books and practice files</h2><p>Open a book in your PDF reader, or read with sound to follow the notes and fingers here.</p>'+
    '<div class="actions">'+pdf({page:1},'book','Textbook PDF · '+C.pages.length+' pages','openTextbook')+
    pdf({page:1},'songs','Songbook PDF · '+songPages+' pages','openSongbook')+pdf({page:1},'fingers','Fingering guide PDF · 123 pages','openFingers')+'</div>'+
    '<div class="actions">'+readWithSound({page:1},'book','Read textbook with sound')+readWithSound({page:1},'songs','Read songbook with sound')+'</div>'+
    '<div class="pack"><button id="savePack">Save practice pack</button><span>Songbook and 18 tracks in MP3, MIDI and MusicXML. The Reading studies folder has MIDI and editable scores for all 20 textbook studies. Additional song arrangements are in Songs.</span></div>'+
    details('Printing the practice pack',para(C.songPrint))+'</section>'+
    PracticeMarks.panelHTML()+
    '<section class="grid">'+link('guide','How to practice','Preface, reading guide and six practice stages')+link('checkpoints','Eight checkpoints','Sight-reading and self-assessment')+link('glossary','Glossary',C.glossary.length+' musical terms')+link('repertoire','Repertoire projects','Transfer skills to complete works')+link('references','References','Books, editions and online sources')+link('pages','Page index','Every page of the book')+'</section>'+
    '<div class="actions"><button data-sync>Sync sound and lights</button></div>'+
    '<section class="panel"><h2>Watch and practice</h2><div class="grid demos">'+
    '<div><h3>Count through a long note</h3><p>Open the book, listen to Lesson 3, slow the bar down and tap its rhythm.</p>'+
      demoVideo('Lesson-3-Walkthrough.mp4','Lesson 3 walkthrough')+'<a class="btn" href="#lesson/3">Practice Lesson 3</a>'+
      details('Read the walkthrough transcript',para((window.WALKTHROUGH_TEXT||'').split(/\n\s*\n/)))+'</div>'+
    '<div><h3>Chords with both hands</h3><p>Play together on 1, hold through 2 and 3, then release on 4.</p>'+
      demoVideo('Both-Hands.mp4','Chords with both hands')+'<a class="btn" href="#together/1">Practice the chords</a></div>'+
    '<div><h3>Study 15</h3><p>Follow the two moving lines. Keep a note down while the other hand changes.</p>'+
      demoVideo('Study-15-Demo.mp4','Study 15 with moving fingers')+'<a class="btn" href="#study/15">Practice Study 15</a></div></div></section>'+
    panel('How listening works','<p>Use Pause or the space bar to freeze a passage. Drag the slider to another spot. Choose Copy location to share the exact measure, notes and speed. Use Slower to take one step down, or choose a speed from 0.25× to 1.25×. Choose 1× for the written tempo. Choose Ear only for a listening challenge. Answer, then replay with the score and moving keys. In Try the notes, play each group in order. You can tap chord tones separately.</p><p>Try the notes checks pitch order. Tap rhythm compares the time between attacks using your first tap as the start. A chord needs just one tap. Neither exercise measures held lengths, tone, physical comfort or playing on another instrument. Use your ears or a teacher for those. Stop if a movement hurts. These are practice models with simplified dynamics and releases.</p><p>On a computer, use A W S E D F T G Y H U J K to play chromatic steps. Hold Shift for the next octave. Open Computer keys under the keyboard to check the starting pitch and range. Use Space on the rhythm pad. Practice marks stay in this browser or app. Clearing its storage removes them. In the downloaded course or installed Android app, practice works offline. The website loads practice files as you use them.</p><p>Finger numbers run from 1 (thumb) to 5 (little finger) on each hand. The lit fingers identify which to use. Tap the moving hands for a still view. Tap again to animate. Use the motion to identify fingers. Find a comfortable wrist position and spacing at your own keyboard. Printed fingers match the score. Suggested fingers are one option. Release and move instead of holding a reach. For smaller versions of Studies 17 and 20, open tracks 09 and 10 in Songs.</p>')+
    details('Privacy policy',(window.HOSTED_DEMOS ?
      '<p>Your account grants access to this web course. Your browser requests the pages and practice files you open. The player saves your practice marks, last lesson and preferences in this browser. Clearing its site data removes them. It uses no microphone.</p>' :
      '<p>The downloaded Piano Course and the installed Android app work offline. On the website, your browser requests the pages and practice files you open. The course uses no account, microphone, ads or analytics. It saves your practice marks, last lesson and preferences in this browser or app. On Android it also saves your place when you leave an activity. The course keeps this information on your device. Clearing the app’s storage or the browser’s site data removes it.</p>')+
      '<p>Opening a PDF gives your chosen reader access to that book. Export practice marks writes only completed activities and practice dates. Import reads the file you select. Saving the practice pack writes a copy to the destination you choose. Files you save stay there until you remove them. Copy location puts the displayed practice details on your clipboard. External links open outside the course. Your browser, PDF reader and file service use their own privacy settings.</p>'+
      '<p>For privacy inquiries, write to rgrinnovatellc@gmail.com.</p>','privacyPolicy')+
    details('Sound, type & credits','<p>Salamander Grand Piano by Alexander Holm, '+ext('https://sfzinstruments.github.io/pianos/salamander/','instrument source')+', '+ext('https://creativecommons.org/licenses/by/3.0/','CC BY 3.0')+'. MP3 files via '+ext('https://tonejs.github.io/audio/salamander/C4.mp3','Tone.js')+'. Playback adjusts pitch by up to three semitones with fine tuning, volume and releases.</p><p>Gentium Book Plus by SIL International.</p>'+details('3D hand model license','<div style="white-space:pre-wrap">'+esc(window.HAND_LICENSE)+'</div>')+details('Font license','<div style="white-space:pre-wrap">'+esc(window.FONT_LICENSE)+'</div>')+'<p>© '+C.meta.year+' '+esc(C.meta.copyright_holder)+'</p>','assetCredits');
}
function directory(){
  const fm=C.frontmatter;
  switch(route){
    case 'lessons':return overview();
    case 'studies':case 'songs':case 'checkpoints':{
      const type=Object.keys(routeFor).find(k=>routeFor[k]===route);
      return head('Course collection',sections[type],{study:'Twenty original pieces. Listen to both hands, isolate one, or repeat a single bar.',song:'Open any title. In Hand, choose Left chords + right melody to play both together, or practice one hand at a time.',checkpoint:'Try each task before revealing the answer. Check again on another day.'}[type])+
        (type==='song'?details('How to use the companion',para(C.songGuide)+pdf({page:1},'songs','Open companion')):'')+
        '<section class="grid">'+(type==='song'?songList:dest[type]).map(x=>rowFor(type,x)).join('')+'</section>';}
    case 'atlas':return head('24 keys · 504 chord positions','Key atlas','Choose a key to hear its scale, try both hands, and compare inversions.')+togetherLink()+
      '<section class="grid">'+C.atlas.map((k,i)=>link('atlas/'+(i+1),k.name,k.signature)).join('')+'</section>';
    case 'guide':return head('Library','How to practice')+panel('Preface',para(fm.preface))+fm.how_to_use.map(h=>panel(h.heading,para(h.paragraphs)+list(h.steps))).join('')+panel('Practice stages',para([fm.practice_stages_intro,fm.practice_time_note])+C.practice_plan.map(s=>details(s.week,para([s.focus,s.routine,s.ready_when]))).join(''));
    case 'glossary':return head('Library','Glossary')+C.glossary.map((g,i)=>'<article class="panel" id="term'+(i+1)+'"><div class="row"><h2>'+esc(g.term)+'</h2>'+pdf(g)+'</div>'+para([g.meaning])+'</article>').join('');
    case 'references':return head('Library','References')+C.references.map(r=>panel(r.number+' · '+r.title,para([r.note])+ext(r.url,'Visit source'))).join('');
    case 'repertoire':return head('Library','Repertoire projects',C.repertoire.intro)+C.repertoire.entries.map(e=>panel(e.title,'<h3>'+esc(e.focus)+'</h3>'+para([e.prepare,e.work,e.evidence])+ext(e.url,'Find the edition'))).join('');
    case 'pages':return head('Library','Page index')+C.pages.map(p=>'<div class="link"><span>'+esc(p.title)+'</span>'+pdf(p)+'</div>').join('');
    default:return library();
  }
}
function earPitchName(m){
  const name=fmt(Music.name(m));
  const flat={1:'D♭',3:'E♭',6:'G♭',8:'A♭',10:'B♭'}[m%12];
  return flat?name+' or '+flat+(Math.floor(m/12)-1):name;
}
function defaultPitchName(m){
  return (route==='atlas'&&Reading.atlasPitch(item,m))||Music.name(m);
}
function keyboard(){
  const notes=Music.windowKeys(seq.events), whites=notes.filter(m=>!Music.black(m)).length;
  let i=0;
  return notes.map(m=>{
    const note=seq.events.find(e=>e.m===m);
    const black=Music.black(m), label=fmt(note?.label||defaultPitchName(m));
    const spellings=note?[...new Set(seq.events.filter(e=>e.m===m).map(e=>fmt(e.label)))].join(' or '):label;
    const badge=note?.finger&&(route==='together'||route==='atlas'&&degree)
      ?'<span class="keyDigit" aria-hidden="true">'+note.finger+'</span>':'';
    const css=black?'style="width:'+63/whites+'%;left:'+(i-.315)*100/whites+'%"':'';
    if(!black)i++;
    const written=lab?' data-written="'+esc(spellings)+'"':'';
    return '<button class="key '+(black?'black':'')+'" '+css+' data-key="'+m+'"'+written+' aria-label="Play '+esc(spellings)+'">'+
      badge+(black||whites>16&&m%12!==0?'':esc(label))+'</button>';
  }).join('');
}
function labelSelect(title,id,rows,value){
  return '<label>'+title+' <select aria-label="'+title+'" id="'+id+'">'+options(rows,value)+'</select></label>';
}
// A hand choice describes the sound, regardless of which score was opened.
// Keep the current score's local values for the keyboard and practice tools.
function songHands(s){
  const versions=versionsOf(s), current=s.version||'original';
  const find=kind=>versions.find(v=>(v.version||'original')===kind);
  const rows=[];
  function add(kind,side,label){
    if(find(kind))rows.push([kind===current?side:kind+':'+side,label]);
  }
  add('chords','both','Left chords + right melody');
  add('bass','both','Left bass + right melody');
  add('original','both','Both hands · book version');
  add(current==='bass'?'bass':'chords','rh','Right only · melody');
  add('chords','lh','Left only · chords');
  add('bass','lh','Left only · bass');
  add('original','rh','Right only · book version');
  add('original','lh','Left only · book version');
  add('partner','both','Both hands · singer backing');
  add('partner','rh','Right only · singer backing');
  add('partner','lh','Left only · singer backing');
  return labelSelect('Hand','hand',rows,hand);
}
function selectSongHand(value){
  const [kind,side]=value.includes(':')?value.split(':'):[item.version||'original',value];
  const target=versionsOf(item).find(s=>(s.version||'original')===kind);
  if(!target||target.bars.length!==item.bars.length)return;
  const hash=songHash(target);
  versionJump={...arrangementView(hash),side,live:!!playing,paused:!!pauseState,at:playhead};
  if(location.hash!==hash){
    try{history.pushState(null,'',hash);}
    catch{location.hash=hash;return;}
  }
  render();
}
function songSections(s){
  if(route!=='song'||!s.sections?.length)return '';
  const part=s.sections.findIndex(x=>x.first===first&&x.last===last);
  const study=s.studyRange;
  const selected=first===1&&last===s.bars.length?'all':study&&first===study[0]&&last===study[1]?'verse':part<0?'custom':String(part);
  const rows=[['all','Whole song'],...s.sections.map((x,i)=>[i,x.name+' · '+x.first+'–'+x.last])];
  if(study)rows.splice(1,0,['verse','Verse study · '+study.join('–')]);
  if(selected==='custom')rows.push(['custom','Custom bars']);
  return labelSelect('Section','songSection',rows,selected);
}
function showReturns(){
  const row=$('#practiceReturn');
  if(!row)return;
  row.innerHTML=(readerReturn?'<button id="backToPage">← '+esc(readerReturn.label)+'</button>':'')+
    (lineReturn?'<button id="backToLine">Back to bars '+lineReturn.dataset.from+'–'+lineReturn.dataset.to+' ↓</button>':'');
  row.hidden=!row.childElementCount;
}
// Include notes already held when a new one enters. A melodic leap after a
// release is a move to a new position, not a simultaneous stretch.
function widestGrip(events,side){
  let widest=null;
  const own=events.filter(e=>e.hand===side);
  for(const at of new Set(own.map(e=>e.at))){
    const notes=own.filter(e=>e.at<=at&&e.at+e.len>at+1e-7).sort((a,b)=>a.m-b.m);
    if(notes.length<2)continue;
    const span=notes[notes.length-1].m-notes[0].m;
    if(!widest||span>widest.span||span===widest.span&&notes.length>widest.notes.length)widest={notes,at,span};
  }
  return widest;
}
function comfort(){
  const shapes=['L','R'].map(side=>{
    const grip=widestGrip(seq.events,side);
    if(!grip)return '';
    const n=Music.position(seq,grip.at).bar;
    const bar=route==='atlas'||route==='together'?'':' · bar '+n;
    const name=side==='L'?'Left':'Right';
    const isolate=score&&(first!==last||hand==='both')?
      '<button class="mini" data-reach="'+n+'" data-side-choice="'+side.toLowerCase()+'h">Practice '+name.toLowerCase()+' hand slowly · bar '+n+'</button>':'';
    return '<div><strong>'+name+bar+'</strong> '+grip.notes.map(e=>esc(fmt(e.label))+' ('+e.finger+')').join('　')+isolate+'</div>';
  }).join('');
  let alternative='';
  if(route==='together'&&number===1){
    alternative='<p>For a smaller C major chord at your piano, play C4 with the left hand and E4 and G4 with the right. Play the three notes together.</p>';
  }else if(route==='together'&&(number===2||number===3)){
    alternative=(number===3?'<p>Notice how far left fingers 3 and 2 reach from E3 to G3. If this feels tight, release both hands.</p>':'')+link('together/4','Try 2 + 2','Keep C, E, G and A. Share the notes and keep the same attack.');
  }else if(route==='atlas'&&degree&&style==='block'){
    const pitches=seq.events.filter(e=>e.hand===(hand==='lh'?'L':'R')).map(e=>esc(fmt(e.label)));
    alternative='<p>To share one triad at the piano, play '+pitches[0]+' with the left hand and '+pitches.slice(1).join(' and ')+' with the right. Keep the same attack.</p><button id="breakChord">Practice one note at a time</button><p>The broken chord has separate attacks. Return to Together only if you can place the notes comfortably.</p>';
  }else if(route==='study'&&[17,20].includes(number)){
    const song=C.songs.find(x=>x.studyId===score.id);
    if(song)alternative=link('song/'+song.number,'Use fewer notes · Track '+nn(song.number),song.title);
  }else if(route==='study'&&number===13){
    alternative='<p>In bar 1, let the left hand supply D3. Try F4, A4 and C5 together in the right hand, leaving out D4.</p>';
  }
  return '<details id="comfort"><summary>Hand and wrist check</summary>'+
    '<p>Support your feet. Sit close enough to reach the keys with loose shoulders and forearms roughly level. Let your wrists move with your hands.</p>'+
    (shapes?'<p>Check the widest shape for each hand in this selection. Numbers in parentheses are fingers. Include any notes still held.</p>'+shapes+
      '<p>Rest one hand on its keys without pressing. If you need to twist, brace or force the fingers apart, release and use fewer notes. Never stretch to copy the picture.</p>':
      '<p>Release each note when its time is up. Move your forearm with your hand to the next position. You do not need to span a jump.</p>')+
    '<p>Play softly once. Review a short side-view video of yourself or ask a teacher to watch. Can you keep the wrist free, ease off after the attack and release without a jerk? Stop if playing hurts.</p>'+
    alternative+'</details>';
}
const speeds=[.25,.4,.5,.75,1,1.25];
function speedInfo(pulse){
  if(!$('#speed'))return;
  pulse=pulse??Music.position(seq,playhead).pulse;
  $('#slower').disabled=speed===speeds[0];
  const steady=everyBeat&&!!INK.pulses?.[item?.id]&&hand!=='rh';
  $('#pace').hidden=speed>=1&&!steady;
  const bpm=Math.round(seq.qpm/pulse*speed*10)/10;
  $('#pace').dataset.pulse=String(pulse);
  $('#pace').textContent=Math.round(speed*100)+'% speed · '+bpm+' beats per minute'+
    (steady?' · Left chord every '+(60*pulse/seq.qpm/speed).toFixed(3)+' s':'')+
    (speed<=.4&&!blind?' · Keep holding the lit keys even as the piano sound fades.':'');
}
// Work in score time so a spot stays identifiable at any playback speed,
// including a selection that starts midway through a song.
const beatFractions=new Map([[0,''],[1/6,'⅙'],[1/4,'¼'],[1/3,'⅓'],[1/2,'½'],[2/3,'⅔'],[3/4,'¾'],[5/6,'⅚']]);
function playbackLocation(s,at,piece,side='both'){
  const {start,absolute,bar,beat,pulse,offset}=Music.position(s,at);
  const division=s.quarterDivisions||4;
  const perBeat=Number.isInteger(division*pulse)?division*pulse:2*division*pulse;
  // Locate the written subdivision before converting to a beat fraction.
  // Taking the remainder of a recurring decimal beat can lose an exact third.
  const withinBeat=offset-(beat-1)*pulse;
  const tick=Math.min(perBeat-1,Math.floor(withinBeat*perBeat/pulse+1e-9));
  const fraction=tick/perBeat;
  const part=beatFractions.get(fraction)??(' + '+tick+'/'+perBeat);
  const centis=Math.floor(absolute*6000/s.qpm+1e-6);
  const time=clock(centis/100)+'.'+nn(centis%100);
  const position='Bar '+bar+' · Beat '+beat+part+' · '+time+' at 1×';
  const active=s.events.filter(e=>e.at<=at&&at<e.at+e.len);
  const notes=['R','L'].filter(h=>side==='both'||side===h.toLowerCase()+'h').map(h=>{
    const names=active.filter(e=>e.hand===h).map(e=>fmt(e.label||Music.name(e.m)));
    return h+'H '+(names.join(' + ')||'rest');
  }).join(' · ');
  return {position,notes,start};
}

async function copyLocation(text,button,field){
  try{
    await navigator.clipboard.writeText(text);
    button.textContent='Copied';
  }catch{
    // Local files and some Android readers do not expose the Clipboard API.
    field.hidden=false;field.value=text;field.focus({preventScroll:true});field.select?.();
    let copied=false;
    try{copied=document.execCommand?.('copy');}catch{}
    button.textContent=copied?'Copied':'Select & copy';
  }
}
function seekRow(zoom=false){
  return '<span class="seekRow"><input type="range" data-seek aria-label="Playback position" min="0" step="0.01" max="'+seq.duration+'" value="0">'+
    '<span id="'+(zoom?'zoomTime':'time')+'">0:00 / '+clock(total())+'</span></span>';
}
function spotPanel(){
  return '<section class="spotPanel" hidden><strong role="status"></strong><span class="spotNotes"></span>'+
    '<span class="spotActions"><button data-replay>Replay from bar</button><button data-copy-spot>Copy location</button></span>'+
    '<textarea rows="2" readonly hidden aria-label="Location to share"></textarea></section>';
}
function updateSeek(at,bar=Music.position(seq,at).bar){
  const time=clock(at*60/seq.qpm/speed)+' / '+clock(total());
  for(const el of $$('[data-seek]')){
    el.value=String(at);
    el.setAttribute('aria-valuetext',time+' · Bar '+bar);
    el.nextElementSibling.textContent=time;
  }
}
function showPause(){
  const paused=!!pauseState;
  const combined=$('#playCombined');
  if(combined){
    const active=playing&&hand==='both'&&score?.version==='chords';
    combined.disabled=active&&!paused;
    combined.textContent=(active?(paused?'Resume':'Playing'):'Play')+' left chords + right melody';
  }
  for(const b of $$('[data-pause]')){
    b.hidden=!playing;
    b.textContent=paused?'Resume':'Pause';
  }
  $('.transport')?.classList.toggle('inPlay',!!playing);
  $('.songStage')?.classList.toggle('inPlay',!!playing);
  for(const panel of $$('.spotPanel')){
    panel.hidden=!paused||blind;
    if(panel.hidden)continue;
    const point=playbackLocation(seq,playhead,score,hand==='lh'||hand==='rh'?hand:'both');
    const name=route==='song'?'Track '+nn(score.number)+' · '+score.title:score?.title||lab?.title||item?.title||item?.name;
    panel.querySelector('strong').textContent='Paused · '+point.position;
    panel.querySelector('.spotNotes').textContent=point.notes;
    panel.querySelector('[data-copy-spot]').textContent='Copy location';
    const field=panel.querySelector('textarea');
    field.hidden=true;
    field.value=[name,score?.version==='chords'?(everyBeat?'Every beat':'As written'):'',point.position,point.notes,
      'Speed '+speed+'×',location.hash].filter(Boolean).join(' · ');
  }
}
function holdPlayback(){
  if(!playing)return;
  if(pauseState){
    playFrom(playhead,pauseState.carry);
    return;
  }
  pauseState={carry:Sound.held(),speed};
  Sound.quiet();marker(playhead);showPause();
}
function beginListening(keyboardPlay=false){
  const view=rememberPractice();
  view.returnToTapPad=keyboardPlay&&!!rhythm;
  stop();
  if(training)endTry();
  listening=view;
  if(view.wide)setWide(false);
}
function seekPractice(input,commit){
  if(!seq||!seq.events.length)return;
  // Hold the last valid frame at the right edge, never a fictitious next bar.
  const at=Math.max(0,Math.min(seq.duration-.001,+input.value));
  if(!scrub){
    const resume=playing&&!pauseState;
    if(!playing)beginListening();
    scrub={resume};
    Sound.quiet();
    playing=true;
    $('#play').innerHTML='<i></i>Stop';$('#play').classList.add('active');
    pauseState={speed};
  }
  // A seek discards elapsed sample ages from a different passage.
  marker(at);
  if(commit){
    const resume=scrub.resume;scrub=null;
    if(resume){playFrom(at);return;}
  }
  if(!scrub?.resume)showPause();
}

function setSpeed(value){
  if(!speeds.includes(value))return;
  speed=value;
  if(!$('#speed'))return;
  if(+$('#speed').value!==speed)$('#speed').value=String(speed);
  speedInfo();
  if(pauseState){updateSeek(playhead);showPause();}
  else if(playing)restartPlayback();
  else{
    if(rhythm)endRhythm();
    updateSeek(0);
  }
}
function openingTieCue(){
  if(!score||first===1)return '';
  const bar=score.bars[first-1];
  const pitches=['rh','lh'].filter(side=>hand==='both'||hand===side).flatMap(side=>{
    const opening=bar[side][0];
    return opening&&(opening.tie==='stop'||opening.tie==='continue')?opening.p:[];
  });
  if(!pitches.length)return '';
  const names=[...new Set(pitches)].map(fmt).join(' + ');
  return 'Starting at bar '+first+', play '+names+' once to sound the opening tie. When playing through from bar '+(first-1)+', keep holding across the bar line.';
}
function barReading(previous){
  const exercise=lab||(route==='together'?item:null);
  if(!exercise&&!score)return '';
  const from=score?first:1,to=score?last:Math.round(seq.duration/exercise.beats);
  const n=previous>=from&&previous<=to?previous:from;
  const choices=Array.from({length:to-from+1},(_,i)=>[from+i,from+i]);
  const version=score?.id.startsWith('pulse-')?' · every beat':'';
  const cue=openingTieCue();
  return '<details class="barReading" id="barReading"><summary>Read a bar in words'+version+'</summary>'+
    '<p>Read across each hand separately. Notes joined by + sound together. A fraction after a beat number places the entry inside that beat.</p>'+
    (cue?'<p>'+esc(cue)+'</p>':'')+
    labelSelect('Bar to read','readBar',choices,n)+'<div id="barWords">'+Reading.barHTML(score,exercise,n,hand)+'</div></details>';
}
function atlasReading(){
  const example=Reading.atlas(item,degree,pos,seq,hand);
  return '<details id="atlasReading"><summary>'+esc(example.summary)+'</summary>'+
    '<p>'+esc(example.prompt)+'</p>'+details('Compare with this selection',para([example.answer,example.comparison].filter(Boolean)))+'</details>';
}
let atlasPicture;
function atlasDiagram(){
  atlasPicture=Reading.atlasSelection(item,degree,pos,hand,INK);
  const {page,region}=atlasPicture;
  const source=Follow.pageImage('book',page);
  const title=degree?item.triads[degree-1].name+' · '+['root position','first inversion','second inversion'][pos]:item.name+' scale';
  let role=degree&&hand==='both'?'The printed right hand starts on '+fmt(seq.events.find(e=>e.hand==='R').label)+
    '. The left hand starts one octave lower on '+fmt(seq.events.find(e=>e.hand==='L').label)+', the lowest sounding note.':
    {rh:'Right hand',lh:'Left hand',both:'Both hands'}[hand];
  if(degree&&hand==='lh'){
    const shape=item.triads[degree-1].positions[pos];
    if(shape.midi[0]>=72){
      const range=offset=>[shape.midi[0],shape.midi[2]].map(m=>fmt(Reading.atlasPitch(item,m+offset))).join(' to ');
      role='Left hand, '+range(0)+'. On your piano, try the same fingering one octave lower, '+range(-12)+
        '. Try the notes checks the printed octave.';
    }
  }
  const caption='Printed page '+C.pages[page-1].folio+' · '+role;
  const box='width:'+100/region.w+'%;height:'+100/region.h+'%;left:'+(-100*region.left/region.w)+'%;top:'+(-100*region.top/region.h)+'%';
  const ratio=100*region.h/(region.w*INK.atlasWindows.pageRatio);
  const large=progress.largeDiagram===true;
  return '<figure class="atlasDiagram '+(degree?'chord':'scale')+'"><div class="atlasWindow'+(large?' large':'')+
    '" id="atlasWindow" role="region" aria-label="Printed '+esc(title)+' diagram" tabindex="'+(large?'0':'-1')+'"><div class="atlasCanvas"><div class="atlasClip" style="padding-bottom:'+ratio+'%">'+
    '<img src="'+source+'" alt="'+esc(title)+' keyboard diagram and finger numbers" style="'+box+'"><span class="lights" aria-hidden="true"></span></div>'+
    '</div></div><figcaption>'+esc(caption)+' <button id="atlasSize" aria-controls="atlasWindow" aria-pressed="'+large+'">'+
    (large?'Fit diagram':'Larger diagram')+'</button></figcaption></figure>';
}
function studio(){
  listening=null;stop();training=null;
  const isAtlas=route==='atlas';
  let title,desc,tools='';
  const hands=[['rh','Right hand'],['lh','Left hand']];
  if(route==='together'){
    seq=Music.lab(item);
    if(hand!=='both')seq.events=seq.events.filter(e=>e.hand===hand[0].toUpperCase());
    title=item.title;desc=item.tip;
    tools=labelSelect('Hand','hand',[['both','Both hands'],...hands],hand);
  }else if(lab){
    seq=Music.lab(lab);title=lab.title;desc=lab.instruction;
    if(route==='compare'&&lab.topic!=='voice-leading'){
      if(hand!=='both')seq.events=seq.events.filter(e=>e.hand===hand[0].toUpperCase());
      tools=labelSelect('Hand','hand',[['both','Both hands'],...hands],hand);
    }
  }else if(score){
    seq=Music.bars(score,first,last,hand);
    const b=score.bars.map((_,i)=>[i+1,i+1]);
    title='Practice player';
    const local=first===last&&score.bars[first-1].time;
    const pulse=local?Music.position(seq,0).pulse:seq.pulse;
    const tempo=local?Math.round(seq.qpm/pulse*10)/10:score.tempo;
    desc=(local?local.join('/')+' · ':'')+tempo+' '+
      (pulse===1.5?'dotted-quarter':'quarter')+' beats per minute · '+score.bars.length+' bars';
    const part=score.sections?.find(x=>x.first===first&&x.last===last);
    if(part?.tip)desc+=' · '+part.tip;
    const choice=route==='song'?songHands(score):labelSelect('Hand','hand',[['both','Both hands'],...hands.filter(([h])=>score.bars.some(x=>x[h].some(n=>n.midi.length)))],hand);
    tools=songSections(score)+choice+labelSelect('From bar','first',b,first)+labelSelect('To bar','last',b,last);
  }else if(isAtlas){
    const triad=item.triads[degree-1], pick=degree?triad.positions[pos]:item;
    seq=Music.atlas(pick,hand,style);
    title=degree?triad.roman+' · '+triad.name:item.name+' scale';
    const routeNotes=side=>seq.events.filter(e=>e.hand===side).slice(0,degree?3:8).map(e=>fmt(e.label)+' ('+e.finger+')').join('  ');
    desc=hand==='both'?((degree?'Left hand one octave below the printed chord. ':'')+
      'Left · '+routeNotes('L')+'   /   Right · '+routeNotes('R')):
      (hand==='rh'?'Right':'Left')+' hand, low to high · '+routeNotes(hand[0].toUpperCase());
    tools=labelSelect('Hand','hand',[...hands,['both','Both hands']],hand)+(degree?labelSelect('Position','pos',[[0,'Root position'],[1,'1st inversion'],[2,'2nd inversion']],pos):'')+
      labelSelect('Pattern','style',degree?[['block','Together'],['up','Broken chord']]:[['return','Up and down'],['up','Ascending']],style);
  }
  keyBase=Music.keyStart(seq.events);
  const combine=route==='song'&&versionsOf(score).some(v=>v.version==='chords')?'<button id="playCombined" class="playCombined">Play left chords + right melody</button>':'';
  const transport='<div class="controls transport"><button class="play" data-pause hidden>Pause</button><button class="play" id="play"><i></i>Play</button>'+
    '<button id="slower">Slower</button>'+labelSelect('Speed','speed',speeds.map(v=>[v,v+'×']),speed)+
    '<button id="loop" aria-pressed="'+loop+'">Loop</button>'+seekRow()+'</div>'+spotPanel()+'<div id="pace" role="status" hidden></div>';
  const song=route==='song';
  const openReading=$('#barReading')?.open,oldBar=Number($('#readBar')?.value),openAtlas=$('#atlasReading')?.open;
  $('#studio').innerHTML='<div class="player">'+(song?'<div class="songSetup">':'')+'<div class="kicker">'+(lab?'Listen first':isAtlas?'Finger numbers in parentheses':route==='together'?'Press on beat 1 · Hold through 2 and 3 · Release on 4':'Play along')+'</div><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p>'+
    '<div class="controls filters" id="practiceReturn" hidden></div>'+(tools?'<div class="controls filters">'+tools+'</div>':'')+chordControls()+combine+
    (song?'</div><div class="songStage"><div class="stageControls">':'')+transport+
    (song?'</div><div class="stageMusic">':'')+countStrip()+
    (isAtlas?atlasDiagram():score||lab||route==='together'?'<div id="follow" hidden></div>':'')+'<div class="handGuide" id="practiceHands" hidden></div>'+(song?'</div>':'')+'<div id="readout"></div><div id="keyboardWindow"><div id="keys" role="group" aria-label="Piano keyboard">'+keyboard()+'</div></div><div class="row"><small id="legend"><span>Right hand</span><span>Left hand</span></small><div class="inline">'+
    (lab?'<button class="dark" id="reveal"></button>':'')+ '<button id="enlargeKeys" class="dark" aria-pressed="false">Wider keys</button><button id="try" class="dark" aria-pressed="false">Try the notes</button><button class="dark" id="rhythm" aria-pressed="false" hidden>Tap rhythm</button><button id="hint" class="dark" hidden>Show next</button></div></div><button id="pad" class="play" hidden>Tap here</button><div id="response" role="status"></div>'+
    '<details class="shortcuts"><summary>Computer keys</summary><p id="keyRange" role="status"></p><label><input type="checkbox" id="globalKeys" '+(progress.globalKeys!==false?'checked':'')+'> Use letter shortcuts outside the piano keyboard</label><p>Focus a piano key to use the shortcuts when this option is off.</p><p>Play consecutive half steps with A W S E D F T G Y H U J K. Hold Shift for the next octave. Only the keys on screen sound.</p></details>'+(song?'</div>':'')+'</div>'+
    '<div class="practiceAids">'+comfort()+'<button data-sync>Sync sound and lights</button></div>'+
    (route==='compare'?(lab.topic==='voice-leading'?voiceComparison():rhythmGrid()):'')+(isAtlas?atlasReading():barReading(oldBar))+
    (lab?'<div class="quiz"><p><strong>'+esc(lab.question)+'</strong></p><div class="choices">'+lab.choices.map((a,i)=>'<button data-answer="'+i+'">'+esc(a)+'</button>').join('')+'</div><div id="feedback" role="status"></div></div>':'')+
    (isAtlas&&degree?'<div class="actions">'+pageActions(item.triads[degree-1],'book','Chord diagrams PDF')+'</div>':'');
  if(openReading&&$('#barReading'))$('#barReading').open=true;
  if(openAtlas&&$('#atlasReading'))$('#atlasReading').open=true;
  if(progress.wideKeys===true)setWide(true);
  else sizePracticeKeys();
  showReturns();reveal(!blind);fixControls();paintCount(seq.from,0);
}
function keyboardHelp(){
  const range=$('#keyRange');
  if(!range)return;
  const base=Music.keyStart(seq.events);
  const wide=seq.events.some(e=>e.m>base+24);
  range.textContent='A plays '+pitchLabel(keyBase)+'.'+(wide?' Press X to move up an octave and Z to move back down.':'');
}
function fixControls(){
  $('#play').disabled=!seq.events.length;
  $('#studio [data-seek]').disabled=!seq.events.length;
  $('#try').disabled=!seq.events.length;
  if(!seq.events.length)$('#response').textContent='This hand rests throughout these bars. Choose another hand or range.';
}
function clock(t){const s=Math.floor(t+.00001);return Math.floor(s/60)+':'+nn(s%60);}
function total(){return seq.duration*60/seq.qpm/speed;}
function reveal(show){
  blind=!show;speedInfo();
  if(pauseState){marker(playhead);showPause();}
  if($('#reveal'))$('#reveal').textContent=blind?'Show music':'Ear only';
  if($('#try'))$('#try').hidden=blind;
  if($('#rhythm'))$('#rhythm').hidden=blind||Music.groups(seq.events).length<3;
  if($('#legend'))$('#legend').hidden=blind;
  if($('#comfort'))$('#comfort').hidden=blind;
  if($('#barReading'))$('#barReading').hidden=blind;
  if($('#rhythmGrid'))$('#rhythmGrid').hidden=blind;
  if($('#voiceComparison'))$('#voiceComparison').hidden=blind;
  if($('#keys'))$('#keys').classList.toggle('blind',blind);
  for(const key of $$('#keys [data-written]')){
    const m=+key.dataset.key;
    key.setAttribute('aria-label','Play '+(blind?earPitchName(m):key.dataset.written));
    if(!key.classList.contains('black')&&key.textContent){
      key.textContent=blind?fmt(Music.name(m)):key.dataset.written.split(' or ')[0];
    }
  }
  if($('.shortcuts')){$('.shortcuts').hidden=blind;keyboardHelp();}
  if(blind){
    if(listening){listening.training=null;listening.rhythm=null;}
    Hands.hide($('#practiceHands'));
    if($('#follow'))$('#follow').hidden=true;
    Follow.clear();
    // A second listening attempt should not reveal the previous answer,
    // even for one frame while a note is still held.
    for(const key of $$('.key.L,.key.R')){
      key.classList.remove('L','R');delete key.dataset.attack;
    }
    for(const button of $$('.choices button'))button.classList.remove('correct','wrong');
    $('#feedback').textContent=$('#response').textContent='';
    if(playing)$('#readout').textContent='Listen to the piano…';
  }
  if(!playing)idle();
}
function idle(){
  if(route==='together'&&!training&&$('#follow')&&seq){
    marker(0,true);
    return;
  }
  $('#readout').textContent=blind?'Listen first. Choose Show music to reveal the score and keys.':
    $('#keyboardWindow').classList.contains('wide')?'Scroll across the keys, or choose Fit keyboard to see the whole range.':
    'Tap the keys to play. Middle C is C4. Choose Wider keys for larger touch targets.';
}
function marker(at,preview=false){
  if(route==='compare')gridPosition(at);
  if(playing&&!preview)playhead=at;
  const active=seq.events.filter(e=>e.at<=at&&at<e.at+e.len);
  if(route==='atlas'&&atlasPicture){
    const printed=degree&&hand==='both'?active.filter(e=>e.hand==='R'):active;
    const hits=Follow.diagram(atlasPicture.marks,printed,at);
    const stage=$('.atlasClip'),layer=stage.querySelector('.lights'),previous=layer.dataset.frame;
    Follow.paint(layer,hits);
    if(previous!==layer.dataset.frame&&progress.largeDiagram)Follow.center($('#atlasWindow'),stage,hits);
  }
  const zoom=$('#zoom');
  if(route==='together')$('#studio').classList.toggle('preview',preview);
  if((playing||preview)&&!blind&&(!zoom.open||zoom.dataset.follow!=='yes'))
    Hands.show($('#practiceHands'),active,preview ? null : seq,at,speed,!preview&&loop);
  const point=Music.position(seq,at),{bar,beat,absolute}=point;
  if(seq.barStarts&&$('#pace').dataset.pulse!==String(point.pulse))speedInfo(point.pulse);
  paintCount(bar,beat,at,point);
  const follow=$('#follow');
  if(follow&&(playing||preview)&&!blind){
    const engraving=route==='together'?item.line:lab?Follow.labLine(lab.number,at,lab.lines):null;
    const line=score?Math.floor((bar-1)/score.bars_per_system):0;
    const src=score?score.systems[line]:engraving?.src;
    if(src&&(follow.hidden||follow.dataset.src!==src)){
      follow.hidden=false;follow.dataset.src=src;
      follow.innerHTML=img(src,route==='together'?'two-hand chord':lab?'listening example':'current score line '+(line+1));
    }
    if(zoom.open&&zoom.dataset.follow==='yes'&&src){
      if($('#zoom [data-picture]')?.dataset.picture!==src)zoomLine(src);
      Hands.show($('#zoomHands'),active,preview ? null : seq,at,speed,!preview&&loop);
    }
    const hits=Follow.written(engraving?.marks||Follow.musicLine(src),absolute,hand);
    const figure=lab&&item.image?Follow.diagram(INK.diagrams[item.page]||[],active,at):[];
    for(const frame of $$('#main [data-zoom], #zoom [data-picture]')){
      const id=frame.dataset.zoom||frame.dataset.picture;
      const matching=id===src?hits:lab&&id===item.image?figure:[];
      const layer=frame.querySelector('.lights');
      const last=layer?.dataset.frame;
      Follow.paint(layer,matching);
      if(layer&&last!==layer.dataset.frame&&matching.length){
        const scroller=frame.closest('#follow')||frame.closest('#zoom>div');
        if(scroller)Follow.center(scroller,frame.querySelector('.tracked'),matching);
      }
    }
  }
  updateSeek(at,bar);
  const notes=active.map(e=>e.hand+' '+fmt(e.label)+(e.finger?' ('+e.finger+')':'')).join('  ·  ');
  const meter=seq.barTimes?.[bar-1];
  const position=route==='atlas'?'':('Bar '+bar+'  ·  Beat '+beat+(meter?'  ·  '+meter.join('/'):''));
  const text=route==='together'?(preview?'Preview · Match the numbers on the keys to your fingers.':('Beat '+beat+' · '+(beat===1?'Play together':beat===4?'Release':'Hold'))):blind?'Listen to the piano…':[position,notes||'Rest'].filter(Boolean).join('  —  ');
  if($('#readout').textContent!==text)$('#readout').textContent=text;
  for(const key of $$('.key')){
    const note=!blind&&active.find(e=>e.m===+key.dataset.key),h=note?.hand;
    // A repeated pitch can stay lit through two consecutive attacks.
    // Lift the key face between strikes without blanking its pitch label.
    if(note&&key.dataset.attack!==String(note.at)){
      if(key.dataset.attack&&key.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        key.animate([{transform:'scaleY(1)'},{transform:'scaleY(.966)'}],{duration:75,easing:'ease-out'});
      }
      key.dataset.attack=String(note.at);
    }else if(!note&&key.dataset.attack)delete key.dataset.attack;
    key.classList.toggle('R',h==='R');key.classList.toggle('L',h==='L');
  }
  for(const line of $$('.system'))line.classList.toggle('active',bar>=+line.dataset.from&&bar<=+line.dataset.to);
}
function rememberPractice(){
  const keys=$('#keyboardWindow');
  return {seq,hash:location.hash,x:window.scrollX||0,y:window.scrollY||0,
    wide:keys.classList.contains('wide'),left:keys.scrollLeft,training,rhythm,
    response:$('#response').textContent,readout:$('#readout').textContent,
    hints:$$('.key.hint'),speed,time:Date.now()};
}
function restorePractice(view){
  const zoom=$('#zoom');
  if(zoom.open&&zoom.dataset.follow==='yes')zoom.close();
  if(view.wide&&!$('#keyboardWindow').classList.contains('wide'))setWide(true);
  if(view.wide)$('#keyboardWindow').scrollLeft=view.left;
  if(!blind&&view.training){
    view.training.touches.clear();
    if(route==='together')idle();
    startTry(view.training);
    for(const key of view.hints)key.classList.add('hint');
    $('#response').textContent=view.response;
    $('#readout').textContent=view.readout;
  }else if(!blind&&view.rhythm){
    const taps=view.rhythm.taps;
    // The time spent listening is outside the learner's own tap intervals.
    if(view.speed===speed){
      const elapsed=Date.now()-view.time;
      view.rhythm.taps=taps.map(t=>t+elapsed);
    }else{view.rhythm.taps=[];view.rhythm.reanchor=false;}
    startRhythm(view.rhythm);
  }else idle();
  window.scrollTo(view.x,view.y);
  // Keyboard users can continue with Space after listening. Let the restored
  // pad scroll into view when the learner stayed on the transport.
  if(view.returnToTapPad&&rhythm&&document.activeElement===$('#play')&&!$('dialog[open]'))$('#pad').focus();
}
function resetPlayer(){
  const view=listening;listening=null;
  playing=false;pauseState=null;scrub=null;playhead=0;
  $('#zoomTransport').hidden=true;
  showPause();Follow.clear();Hands.hide($('#practiceHands'));Hands.hide($('#zoomHands'));
  if(!$('#play'))return;
  if($('#follow'))$('#follow').hidden=true;
  $('#play').classList.remove('active');$('#play').innerHTML='<i></i>Play';
  updateSeek(0);paintCount(seq.from,0);
  if(route==='compare')gridPosition(null);
  if(seq.barStarts)speedInfo();
  $$('.key').forEach(k=>{k.classList.remove('R','L','held');delete k.dataset.attack;});
  $$('.system.active').forEach(s=>s.classList.remove('active'));
  if(view&&view.seq===seq&&view.hash===location.hash)restorePractice(view);
  else idle();
}
function stop(){
  pauseMedia();
  if(rhythm)endRhythm();
  if(testing)endSyncTest();
  Sound.quiet();
  held.forEach(v=>v.off());held.clear();resetPlayer();
}
function failure(e){
  stop();
  if($('#response'))$('#response').textContent=window.SAMPLE_URLS
    ?'Audio could not start. Check your connection, then press Play again. The downloaded course also works offline.'
    :'Audio could not start. Check media volume and try this file in a current browser.';
  console.error(e);
}
function restartPlayback(){
  playFrom(playhead,Sound.held());
}
function togglePlay(keyboardPlay=false){
  if(playing){stop();return;}
  beginListening(keyboardPlay);
  playFrom(0);
}
function playFrom(from,carry){
  pauseMedia();
  const view=listening;
  playhead=from;playing=true;pauseState=null;scrub=null;showPause();$('#play').innerHTML='<i></i>Stop';$('#play').classList.add('active');
  $('#readout').textContent='Preparing piano…';
  if(!blind){
    Hands.prepare($('#practiceHands'),seq,from);
    const follow=$('#follow');
    const src=score?score.systems[Math.floor((seq.from-1)/score.bars_per_system)]:
      lab?Follow.labLine(lab.number,0,lab.lines)?.src:null;
    if(!from&&follow&&src){
      follow.hidden=false;follow.dataset.src=src;
      follow.innerHTML=img(src,lab?'listening example':'current score line '+(Math.floor((seq.from-1)/score.bars_per_system)+1));
    }
  }
  if(route==='together'){
    $('#studio').classList.remove('preview');
    Follow.clear();
    for(const k of $$('.key'))k.classList.remove('R','L');
  }
  if(from||$('#zoom').open)marker(from);
  if(route==='song'&&!from&&!$('#zoom').open)frameSong();
  Sound.play(seq,speed,loop,marker,()=>{if(view===listening)resetPlayer();},failure,
    t=>{if(!blind)Hands.show($('#practiceHands'),[],seq,t,speed);},from,carry);
}
function frameSong(){
  const stage=$('.songStage');
  if(!stage||!playing||$('#zoom').open)return;
  const top=stage.getBoundingClientRect?.().top;
  if(top>window.innerHeight*.19||top< -8)stage.scrollIntoView({block:'start'});
}
window.addEventListener('resize',()=>{
  if(route==='song'&&playing&&window.PianoAndroid)requestAnimationFrame(frameSong);
  sizePracticeKeys();
});
function endRhythm(){
  const pad=$('#pad'),button=$('#rhythm'),returnFocus=document.activeElement===pad;
  rhythm=null;pad.hidden=true;button.setAttribute('aria-pressed','false');
  button.textContent='Tap rhythm';$('#response').textContent='';
  if(returnFocus)button.focus({preventScroll:true});
}
function beginRhythm(){
  if(rhythm){endRhythm();return;}
  stop();endTry();reveal(true);
  startRhythm({groups:Music.groups(seq.events),taps:[]});
  $('#pad').focus({preventScroll:true});
}
function startRhythm(attempt){
  rhythm=attempt;
  $('#rhythm').setAttribute('aria-pressed','true');$('#rhythm').textContent='End rhythm';
  $('#pad').hidden=false;$('#pad').textContent='Tap here · '+rhythm.taps.length+' / '+rhythm.groups.length;
  $('#response').textContent='Tap each attack once. A chord takes one tap. Tap a repeated note again and keep counting through rests and ties. Your first tap starts the clock. Only the gaps between taps are measured at the selected speed.';
  if(rhythm.reanchor)pauseRhythm();
}
function pauseRhythm(){
  if(!rhythm?.taps.length)return;
  rhythm.reanchor=true;
  const count=rhythm.taps.length;
  $('#pad').textContent='Repeat tap '+count+' to resume';
  $('#response').textContent=count+' of '+rhythm.groups.length+' taps kept. Repeat the last attack once to set the time for tap '+(count+1)+'.';
}
function tap(time){
  if(!rhythm)return;
  pauseMedia();
  const {groups,taps}=rhythm;
  if(rhythm.reanchor){
    // Keep the completed gaps and anchor the next one to this real input.
    const offset=time-taps[taps.length-1];
    rhythm.taps=taps.map(t=>t+offset);rhythm.reanchor=false;
    $('#pad').textContent='Tap here · '+taps.length+' / '+groups.length;
    $('#response').textContent='Timing resumed. Tap each new attack once and keep counting through holds and rests.';
    return;
  }
  taps.push(time);$('#pad').textContent='Tap here · '+taps.length+' / '+groups.length;
  if(taps.length<groups.length)return;
  const {mean,worst:w}=Music.tapResult(groups,taps,seq.qpm,speed);
  endRhythm();
  const tip=Math.abs(w.error)<35?'The spaces were close. Try the rhythm on the piano.':
    'Before tap '+w.index+', your gap was '+Math.round(Math.abs(w.error))+' ms too '+(w.error>0?'long':'short')+'. Count through that gap slowly, then try the selected pace again.';
  $('#response').textContent='Average gap error '+Math.round(mean)+' ms. '+tip+' This compares tap spacing only.';
}
function endTry(){
  training=null;$('#try').setAttribute('aria-pressed','false');$('#try').textContent='Try the notes';
  $('#hint').hidden=true;$('#response').textContent='';
  $$('.key.hint').forEach(k=>k.classList.remove('hint'));
  if(route==='together')idle();
}
function tryNotes(){
  const was=training;
  stop();
  if(was){endTry();return;}
  if(training)return;
  if(rhythm)endRhythm();
  reveal(true);
  const groups=Music.groups(seq.events);
  startTry({groups,index:0,pending:[...groups[0]],touches:new Map()});
  const cue=openingTieCue();
  $('#response').textContent='Play group 1 of '+groups.length+'. Tap chord notes in any order. Only pitch is checked.'+(cue?' '+cue:'');
}
function startTry(attempt){
  training=attempt;
  $('#try').setAttribute('aria-pressed','true');$('#try').textContent='End practice';$('#hint').hidden=false;
  if(route==='together'){
    $('#studio').classList.remove('preview');
    Follow.clear();Hands.hide($('#practiceHands'));
    for(const k of $$('.key'))k.classList.remove('R','L');
    $('#readout').textContent='Find the chord on the keyboard.';
  }
}
function pitchLabel(m){
  if(blind)return earPitchName(m);
  return fmt(training?.pending.find(e=>e.m===m)?.label||seq.events.find(e=>e.m===m)?.label||defaultPitchName(m));
}
function attempt(m){
  if(!training)return;
  const t=training, idx=t.pending.findIndex(e=>e.m===m), msg=$('#response');
  if(idx<0){
    const hint=t.pending.length===1?(m<t.pending[0].m?'Try higher.':'Try lower.'):'Try another pitch in this chord.';
    msg.textContent='You played '+pitchLabel(m)+'. '+hint+' Group '+(t.index+1)+' stays open.';return;
  }
  t.pending.splice(idx,1);
  if(t.pending.length){msg.textContent='That pitch fits. '+t.pending.length+' more in this group.';return;}
  t.index++;
  if(t.index===t.groups.length){
    const result=t.groups.length===1?'Pitch group matched.':'All '+t.groups.length+' pitch groups matched.';
    endTry();msg.textContent=result+' Now play the rhythm on your own piano, keeping your hands relaxed.';return;
  }
  t.pending=[...t.groups[t.index]];
  msg.textContent='Matched. Play group '+(t.index+1)+' of '+t.groups.length+'.';
}
function press(key,id){
  if(held.has(id))return;
  pauseMedia();
  if(playing||rhythm)stop();
  const m=+key.dataset.key;
  key.classList.remove('hint');key.classList.add('held');
  held.set(id,{off:Sound.key(m,failure),key});
  $('#readout').textContent=(route==='together'&&!training?'Preview · Blue shows your key. ':'')+'You played '+pitchLabel(m);
  attempt(m);
}
function release(id){
  const v=held.get(id);if(!v)return;
  v.off();v.key.classList.remove('held');held.delete(id);
  if(!held.size&&route==='together'&&!playing&&!training)idle();
}
// A fresh song link starts a new practice session. Back and Forward restore
// the passage belonging to that particular browser history entry, even
// when the same song appears in the history more than once.
function enterSongVisit(toSong){
  const from=activeSongVisit;
  if(from)Object.assign(from,{first,last,hand,speed,everyBeat,loop,at:playing?playhead:null,y:window.scrollY});
  activeSongVisit=null;
  const history=window.history;
  if(!toSong||!history?.replaceState)return null;
  const existing=songVisits.get(history.state?.pianoSongVisit);
  if(existing?.hash===location.hash){
    activeSongVisit=existing;
    return existing===from?null:existing;
  }
  const key=Math.random().toString(36).slice(2);
  try{history.replaceState({...history.state,pianoSongVisit:key},'');}
  catch{return null;}
  activeSongVisit={hash:location.hash};
  songVisits.set(key,activeSongVisit);
  return null;
}
function render(navigated=false){
  const swap=versionJump?.hash===location.hash?versionJump:null;
  const visit=enterSongVisit(location.hash.startsWith('#song/'));
  versionJump=null;
  listening=null;lineReturn=null;stop();
  if(location.hash==='#main'){$('#main').focus();return;}
  const [r,n,d,inversion,side]=location.hash.slice(1).split('/');
  const keepSettings=swap||route==='together'&&r===route;
  if(swap?.combine)hand='both';
  if(swap?.side)hand=swap.side;
  route=r||(C.introduction?'library':'lesson');number=Number(n||(!r?entryLesson:1))||1;
  if(!swap&&readerReturn?.dest!==route+'/'+number)readerReturn=null;
  $('#finder').close();$('#zoom').close();if(syncPanel.open)syncPanel.close();
  score=lab=seq=item=training=null;playing=blind=false;degree=pos=0;style='return';
  if(!keepSettings){loop=false;hand='both';everyBeat=true;}
  let html;
  if(dest[route]){
    item=route==='song'&&songEditions.has(d)?editionSong(number,d):dest[route][number-1];
    if(!item){location.replace('#lessons');return;}
    if(route==='lesson'){progress.last=number;save();html=lesson(item);}
    else if(route==='checkpoint')html=gate(item);
    else{
      if(visit&&!swap)({first,last,hand,speed,everyBeat,loop}=visit);
      html=scoreView(item,swap||visit);
    }
  }else if(route==='compare'&&INK.comparisons?.[number]){
    html=comparison(number,d);
  }else if(route==='together'&&INK.together.length){
    if(!INK.together[number-1])number=1;
    item=INK.together[number-1];html=together();
  }else if(route==='atlas'&&n){
    item=C.atlas[number-1];if(!item){location.replace('#atlas');return;}
    hand=side==='lh'?'lh':'rh';
    if(item.triads.some(t=>t.degree===Number(d))){
      degree=Number(d);pos=[1,2].includes(+inversion)?+inversion:0;style='block';
    }
    html=atlas();
  }else html=C.introduction?Introduction.directory(route):directory();
  $('#main').innerHTML=html;
  PracticeMarks.bind();
  $('#main').classList.toggle('songPractice',route==='song');
  if(route==='library')loadDemos();
  if(route==='lesson'&&number===64)listenToFifths();
  if(swap?.line)lineReturn=$$('.system').find(el=>+el.dataset.from<=swap.line&&+el.dataset.to>=swap.line);
  if($('#studio'))studio();
  const current=route==='together'?'atlas':route==='compare'?'lessons':routeFor[route]||route;
  for(const a of $$('nav a')){
    const exact=a.hash==='#'+current;
    if(exact||a.hash==='#library'&&!['lessons','songs','studies','atlas'].includes(current))a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  document.title=$('h1').textContent+' · Piano Course';
  if(swap){
    if(swap.wide){setWide(true);$('#keyboardWindow').scrollLeft=swap.left;}
    $('#comfort').open=swap.comfort;
    if(swap.readBar&&$('#barReading')&&swap.readBar>=first&&swap.readBar<=last){
      $('#barReading').open=true;$('#readBar').value=swap.readBar;
      $('#barWords').innerHTML=Reading.barHTML(score,null,swap.readBar,hand);
    }
    $('.songVersions [aria-current]')?.focus({preventScroll:true});
    window.scrollTo(swap.x,swap.y);
    if(swap.pattern||swap.side){
      $(swap.side?'#hand':'[data-pulse][aria-pressed=true]').focus({preventScroll:true});
      if(swap.live&&seq.events.length){
        if(swap.paused)seekPractice({value:swap.at},true);
        else{beginListening();playFrom(swap.at);}
      }
    }else if(swap.combine){
      beginListening();
      playFrom(swap.at);
      $('#studio [data-pause]').focus({preventScroll:true});
    }
  }else if(visit){
    if(visit.at!==null)seekPractice({value:visit.at},true);
    window.scrollTo(0,visit.y);
  }else{
    const term=route==='glossary'&&n&&$('#term'+number);
    if(term)term.scrollIntoView();
    else window.scrollTo(0,0);
    if(navigated){
      const start=term||$('main h1');
      start.tabIndex=-1;start.focus({preventScroll:true});
    }
  }
}
function setDegree(value){
  degree=value;pos=0;style=degree?'block':'return';$('#degree').value=degree;studio();
}
function find(){
  const q=$('#finder input').value.trim().toLowerCase();
  if(!q){$('#results').innerHTML='<p>Search by title, lesson number, musical term, or words on a book page.</p>';return;}
  const pitchSpelling=text=>text.replace(/♯/g,'#').replace(/♭/g,'b')
    .replace(/\b([a-g])(?:\s*[-‐‑–]\s*|\s+)(sharp|flat)\b/g,(_,note,accidental)=>note+(accidental==='sharp'?'#':'b'));
  const spelling=pitchSpelling(q);
  const key=spelling.match(/^([a-g][#b]?)\s+(major|(?:natural\s+)?minor)$/);
  const compareSpelling=Boolean(key)||/^[a-g][#b]$/.test(spelling);
  const has=value=>{
    const text=String(value).toLowerCase();
    return text.includes(q)||(compareSpelling&&pitchSpelling(text).includes(spelling));
  };
  const out=[];
  if(INK.together.length&&has('chords with both hands triads three four six seven eight keys together'))out.push(togetherLink());
  for(const [n,group] of Object.entries(INK.comparisons||{})){
    if(has(comparisons[n].title)||group.some(v=>has(v.title)))out.push(comparisonLink(n));
  }
  const trackNumber=q.match(/^(?:track|song)\s*([0-9]+)$/);
  for(const [type,a] of Object.entries(dest))for(const x of type==='song'?songList:a){
    const matched=(type==='song'?versionsOf(x):[x]).find(v=>{
      if(type==='song'&&trackNumber)return +trackNumber[1]===v.number;
      if(v.version==='chords'&&(has('left hand chords')||has('left-hand chords')))return true;
      if(v.version==='partner'&&has('singer accompaniment'))return true;
      return has(v.title)||has(type+' '+v.number)||has(type+' '+nn(v.number))||has(v.nativeTitle||'')||has(v.aliases||'')||
        has(v.language||'')||has(v.time?.join('/')||'')||type==='song'&&has(versionNames[v.version]||'');
    });
    if(matched)out.push(rowFor(type,matched));
  }
  C.atlas.forEach((x,i)=>{
    const match=key?x.tonic.toLowerCase()===key[1]&&key[2].endsWith(x.mode):has(x.name);
    if(match)out.push(link('atlas/'+(i+1),x.name,'Key atlas'));
  });
  C.glossary.forEach((x,i)=>{if(has(x.term))out.push(link('glossary/'+(i+1),x.term,'Glossary'));});
  for(const p of C.pages)if(has(p.text?.replace(/\s+/g,' '))||String(p.folio)===q||has(p.title))out.push('<div class="link"><span>'+esc(p.title)+'</span>'+pdf(p)+'</div>');
  $('#results').innerHTML=out.length?out.join(''):'<p>No matches. Try a shorter phrase.</p>';
}
window.addEventListener('hashchange',()=>render(true));
// Android saves WebView history, but the selected range and the audio
// position live in the document. Restore only a recreated activity, silently.
const sessionKey='piano.activity.v1';
function saveActivity(reader=null){
  if(!window.PianoAndroid)return;
  const state={hash:location.hash,route,number,hand,speed,first,last,everyBeat,loop,degree,pos,style,blind,
    y:window.scrollY,at:playing?playhead:null,reader};
  const pitches=training||listening?.training, timing=rhythm||listening?.rhythm;
  if(pitches)state.pitchAttempt={index:pitches.index,pending:pitches.pending.map(n=>n.m)};
  if(timing)state.taps=timing.taps.map(t=>t-timing.taps[0]);
  try{localStorage.setItem(sessionKey,JSON.stringify(state));}catch{}
}
function restoreAttempt(state){
  if(blind||(!state.pitchAttempt&&!Array.isArray(state.taps)))return;
  const groups=Music.groups(seq.events),pitch=state.pitchAttempt;
  if(pitch&&Number.isInteger(pitch.index)&&groups[pitch.index]&&Array.isArray(pitch.pending)){
    const pending=groups[pitch.index].filter(n=>pitch.pending.includes(n.m));
    if(pending.length&&pending.length===pitch.pending.length){
      startTry({groups,index:pitch.index,pending,touches:new Map()});
      $('#response').textContent='Group '+(pitch.index+1)+' of '+groups.length+' restored. '+
        pending.length+' '+(pending.length===1?'pitch remains.':'pitches remain.');
    }
  }else if(Array.isArray(state.taps)&&groups.length>=3&&state.taps.length<groups.length&&
           state.taps.every((t,i,a)=>Number.isFinite(t)&&t>=0&&(i?t>=a[i-1]:t===0))){
    startRhythm({groups,taps:state.taps,reanchor:state.taps.length>0});
  }
}
function restoreActivity(){
  let state;
  try{
    if(!window.PianoAndroid?.isRestoring?.())return;
    state=JSON.parse(localStorage.getItem(sessionKey));
    localStorage.removeItem(sessionKey);
  }catch{return;}
  if(!state||state.hash!==location.hash||state.route!==route||state.number!==number)return;
  if(speeds.includes(state.speed))speed=state.speed;
  if($('#studio')){
    if(['lh','rh','both'].includes(state.hand))hand=state.hand;
    loop=!!state.loop;
    if(route==='atlas'&&Number.isInteger(state.degree)&&state.degree>=0&&state.degree<=7){
      degree=state.degree;pos=[0,1,2].includes(state.pos)?state.pos:0;
      style=state.style==='up'?'up':degree?'block':'return';
      $('#degree').value=degree;
    }
    if(score&&Number.isInteger(state.first)&&Number.isInteger(state.last)&&
        state.first>=1&&state.first<=state.last&&state.last<=score.bars.length){
      first=state.first;last=state.last;
      if(route==='song'){
        everyBeat=state.everyBeat!==false;
        score=practiceScore(item);
        $('#main').innerHTML=scoreView(item,state);
      }
    }
    if(lab)blind=!!state.blind;
    studio();
    restoreAttempt(state);
    if(!state.reader&&Number.isFinite(state.at)&&state.at>=0&&state.at<seq.duration)
      seekPractice({value:state.at},true);
  }
  if(Number.isFinite(state.y))window.scrollTo(0,state.y);
  return state.reader;
}
function backgroundPractice(){
  pauseMedia();
  if($('#reader')?.open)return;
  scrub=null;
  if(playing){
    if(!pauseState)holdPlayback();
    if(listening?.rhythm?.taps.length)listening.rhythm.reanchor=true;
  }else if(training||rhythm){
    training?.touches.clear();
    for(const id of held.keys())release(id);
    Sound.quiet();
    pauseRhythm();
  }else stop();
  saveActivity();
}
window.addEventListener('pianopause',backgroundPractice);
window.addEventListener('pagehide',backgroundPractice);
window.addEventListener('blur',()=>{handledContacts.clear();training?.touches.clear();for(const id of held.keys())release(id);});
document.addEventListener('visibilitychange',()=>{if(document.hidden)backgroundPractice();});
// A recreated Android WebView can report detail=0 for a physical touch click.
const handledContacts=new Map();
function markContact(button,e){
  if(Number.isInteger(e.pointerId)&&e.pointerId>=0)handledContacts.set(e.pointerId,{button,down:e.timeStamp});
}
function takeContactClick(button,e){
  if(Number.isInteger(e.pointerId))
    return handledContacts.get(e.pointerId)?.button===button&&handledContacts.delete(e.pointerId);
  // Older providers dispatch a MouseEvent without a pointer ID. Match only an
  // actual timestamp from this contact, leaving independent assistive clicks live.
  if(!Number.isFinite(e.timeStamp))return false;
  for(const [id,c] of handledContacts){
    if(c.button===button&&(e.timeStamp===c.down||e.timeStamp===c.up))return handledContacts.delete(id);
  }
  return false;
}
document.addEventListener('pointerdown',e=>{
  if(listening)listening.returnToTapPad=false;
  handledContacts.delete(e.pointerId);
  if(e.target.id==='pad'&&e.button===0){e.preventDefault();markContact(e.target,e);tap(e.timeStamp);return;}
  const k=e.target.closest('.key');if(!k||e.button!==0)return;
  // Some Android WebViews report an empty pointer type for finger touches.
  const contact=e.pointerType==='touch'||!e.pointerType;
  if(contact&&(playing||$('#keyboardWindow').classList.contains('wide')))return;
  markContact(k,e);
  k.setPointerCapture(e.pointerId);
  // Scrolling cancels the pointer. Wait for a completed tap before grading
  // a key, keeping separate pointers for simultaneous chord fingers.
  if(training&&contact){
    training.touches.set(e.pointerId,{key:k,x:e.clientX,y:e.clientY,scroll:window.scrollY});
    return;
  }
  press(k,e.pointerId);
});
function moved(tap,e){
  return window.scrollY!==tap.scroll||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>12;
}
document.addEventListener('pointermove',e=>{
  const tap=training?.touches.get(e.pointerId);
  if(tap&&moved(tap,e))training.touches.delete(e.pointerId);
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,e=>{
  const contact=handledContacts.get(e.pointerId);
  if(ev==='pointercancel')handledContacts.delete(e.pointerId);
  if(ev==='pointerup'&&contact){
    contact.up=e.timeStamp;
    // A drag may produce no click. Allow legacy delayed clicks to arrive first.
    setTimeout(()=>{if(handledContacts.get(e.pointerId)===contact)handledContacts.delete(e.pointerId);},1000);
  }
  const tap=training?.touches.get(e.pointerId);
  if(tap){
    training.touches.delete(e.pointerId);
    if(ev==='pointerup'&&!moved(tap,e))press(tap.key,e.pointerId);
  }
  release(e.pointerId);
});
document.addEventListener('keydown',e=>{
  if(!seq||e.altKey||e.ctrlKey||e.metaKey||e.repeat||$('dialog[open]')||e.target.isContentEditable||e.target.matches('input,select,textarea,audio,video'))return;
  if(e.key==='Escape'){
    if(listening)listening.returnToTapPad=false;
    stop();
  }
  if(rhythm&&e.code==='Space'){
    if(e.target.id==='pad'||!e.target.closest('button,a,summary')){e.preventDefault();tap(e.timeStamp);}
    return;
  }
  if(playing&&e.code==='Space'&&(!e.target.closest('button,a,summary')||e.target.id==='play'||e.target.hasAttribute('data-pause'))){
    e.preventDefault();holdPlayback();return;
  }
  if(e.code==='Space'&&!e.target.closest('button,a,summary')){e.preventDefault();if(!$('#play').disabled)togglePlay();return;}
  if(progress.globalKeys===false&&!e.target.closest('#keys'))return;
  const letter=e.key.toLowerCase();
  if(letter==='z'||letter==='x'){
    const base=Music.keyStart(seq.events);
    if(letter==='z'&&keyBase>base)keyBase-=12;
    if(letter==='x'&&seq.events.some(e=>e.m>keyBase+24))keyBase+=12;
    keyboardHelp();return;
  }
  const i='awsedftgyhujk'.indexOf(letter);
  if(i<0||e.key.length!==1)return;
  const m=keyBase+i+(e.shiftKey?12:0);
  const k=$('#keys [data-key="'+m+'"]');if(k)press(k,e.code);
});
document.addEventListener('keyup',e=>release(e.code));
$('#finder input').addEventListener('input',find);
document.addEventListener('pointercancel',e=>{
  if(scrub&&e.target.matches('[data-seek]')){
    scrub=null;showPause();
  }
});
document.addEventListener('input',e=>{
  if(e.target.matches('[data-seek]'))seekPractice(e.target,false);
});
document.addEventListener('change',e=>{
  if(e.target.matches('[data-seek]')){seekPractice(e.target,true);return;}
  const id=e.target.id,v=e.target.value;
  if(id==='readBar'){
    $('#barWords').innerHTML=Reading.barHTML(score,lab||(route==='together'?item:null),+v,hand);
    return;
  }
  if(id==='globalKeys'){progress.globalKeys=e.target.checked;save();return;}
  if(id==='tonic'){location.hash='atlas/'+v;return;}
  if(id==='speed'){setSpeed(+v);return;}
  if(id==='degree'){setDegree(+v);return;}
  if(id==='songSection'){
    if(v==='custom')return;
    const part=score.sections[+v];
    if(v==='verse'&&score.studyRange)[first,last]=score.studyRange;
    else{first=part?.first||1;last=part?.last||score.bars.length;}
  }
  else if(id==='first'){first=+v;last=Math.max(first,last);}
  else if(id==='last'){last=+v;first=Math.min(first,last);}
  else if(id==='hand'&&route==='song'){selectSongHand(v);return;}
  else if(id==='hand')hand=v;
  else if(id==='pos')pos=+v;
  else if(id==='style')style=v;
  else return;
  if(['songSection','first','last'].includes(id))lineReturn=null;
  studio();$('#'+id).focus({preventScroll:true});
});
function sizePracticeKeys(){
  const box=$('#keyboardWindow');
  if(!box?.clientWidth||playing||typeof progress.wideKeys==='boolean')return;
  const whiteKeys=$$('#keys .key:not(.black)').length;
  // A black key covers 63% of a white key. Enlarge a crowded keyboard
  // before a learner tries to tap it. Fit keyboard remains an explicit choice.
  const wide=whiteKeys>0&&box.clientWidth*.63/whiteKeys<24;
  if(wide!==box.classList.contains('wide'))setWide(wide);
}
function setWide(wide){
  $('#keyboardWindow').classList.toggle('wide',wide);
  const button=$('#enlargeKeys');
  button.setAttribute('aria-pressed',String(wide));button.textContent=wide?'Fit keyboard':'Wider keys';
  $('#keys').style.minWidth=wide?($$('.key:not(.black)').length*54)+'px':'';
  if(!playing&&!training&&route!=='together')idle();
}
function arrangementView(hash){
  const keys=$('#keyboardWindow');
  return {hash,x:window.scrollX||0,y:window.scrollY||0,
    wide:listening?.wide||keys.classList.contains('wide'),left:listening?.left??keys.scrollLeft,
    line:+lineReturn?.dataset.from,comfort:$('#comfort').open,
    readBar:$('#barReading')?.open?Number($('#readBar').value):null};
}
function playCombined(){
  // This is a direct two-hand action. A previous solo selection must
  // never silence one of the two parts requested here.
  if(score.version==='chords'&&hand==='both'){
    if(pauseState)holdPlayback();
    else if(!playing)togglePlay();
    return;
  }
  const chordPart=versionsOf(score).find(v=>v.version==='chords');
  const hash=songHash(chordPart);
  versionJump={...arrangementView(hash),combine:true,at:playing?playhead:0};
  if(location.hash===hash){render();return;}
  // Keep the audio start within the original button gesture on phones.
  try{history.pushState(null,'',hash);}
  catch{location.hash=hash;return;}
  render();
}
function zoomLine(src){
  $('#zoom>div').innerHTML='<div data-picture="'+esc(src)+'">'+Follow.screen(src,'Enlarged music')+'</div>';
}
$('#zoom').addEventListener('close',()=>{
  Hands.hide($('#zoomHands'));
  $('#zoomTransport').innerHTML='';
  if(pauseState)marker(playhead);
  if(route==='together'&&!playing&&!training)idle();
});
document.addEventListener('click',e=>{
  const a=e.target.closest('a');
  if(a){
    if(a.dataset.pdf){
      backgroundPractice();
      if(window.PianoAndroid){
        e.preventDefault();
        PianoAndroid.openBook(a.dataset.pdf,+a.dataset.page);
      }
      return;
    }
    if(a.classList.contains('skip')){e.preventDefault();$('#main').focus();return;}
    if(a.closest('.songEditions')&&a.hash===location.hash){
      if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)e.preventDefault();
      return;
    }
    if(a.dataset.version&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
      if(a.hash===location.hash){e.preventDefault();return;}
      const next=versionsOf(score).find(v=>a.hash===songHash(v));
      if(next&&next.bars.length===score.bars.length){
        versionJump=arrangementView(a.hash);
      }
    }
    if(a.closest('#finder'))$('#finder').close();
    if(a.hash&&a.hash===location.hash&&a.getAttribute('href').startsWith('#')){e.preventDefault();render(true);}
    return;
  }
  const b=e.target.closest('button');if(!b)return;
  if(takeContactClick(b,e))return;
  const d=b.dataset;
  if(b.id==='atlasSize'){
    const box=$('#atlasWindow'),large=box.classList.toggle('large');
    progress.largeDiagram=large;save();box.tabIndex=large?0:-1;
    b.setAttribute('aria-pressed',String(large));b.textContent=large?'Fit diagram':'Larger diagram';
    return;
  }
  if(b.id==='savePack'){pauseMedia();savePack();return;}
  if(d.pulse!==undefined){changePulse(d.pulse==='each');return;}
  if(d.pause!==undefined){holdPlayback();return;}
  if(d.stopZoom!==undefined){stop();return;}
  if(d.replay!==undefined&&pauseState){playFrom(Music.position(seq,playhead).start);return;}
  if(d.copySpot!==undefined){
    const field=b.closest('.spotPanel').querySelector('textarea');
    copyLocation(field.value,b,field);return;
  }
  if(d.sync!==undefined){
    stop();changeDelay(savedDelay);syncPanel.showModal();return;
  }
  if(d.act==='close'){b.closest('dialog').close();return;}
  if(d.zoom){
    $('#zoom').dataset.follow=(playing||route==='together'&&!training)&&!blind&&$('#follow')?.dataset.src===d.zoom?'yes':'no';
    zoomLine(d.zoom);
    const transport=$('#zoomTransport');
    transport.hidden=!playing||$('#zoom').dataset.follow!=='yes';
    transport.innerHTML=transport.hidden?'':'<button class="primary" data-pause>Pause</button> <button data-stop-zoom>Stop</button>'+seekRow(true)+spotPanel()+countStrip();
    $('#zoom').showModal();
    if(!transport.hidden){showPause();marker(playhead);}
    if(route==='together'&&!playing&&!training)marker(0,true);
    return;
  }
  if(d.key!==undefined){
    const deferred=playing||$('#keyboardWindow').classList.contains('wide');
    if(e.detail===0||deferred&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)){
      press(b,'click');release('click');
    }
    return;
  }
  if(d.answer!==undefined){
    const ok=+d.answer===lab.answer;reveal(true);
    $$('.choices button').forEach(x=>{x.classList.toggle('correct',+x.dataset.answer===lab.answer);x.classList.toggle('wrong',x===b&&!ok);});
    $('#feedback').textContent=(ok?'Correct. ':'Listen again for “'+lab.choices[lab.answer]+'”. ')+lab.why;return;
  }
  if(d.reach!==undefined){
    first=last=+d.reach;hand=d.sideChoice;speed=Math.min(.5,speed);loop=false;
    studio();$('#studio').scrollIntoView();$('#play').focus({preventScroll:true});return;
  }
  if(d.section!==undefined){
    lineReturn=b.closest('.system');
    first=+lineReturn.dataset.from;last=+lineReturn.dataset.to;studio();$('#studio').scrollIntoView();$('#play').focus({preventScroll:true});return;
  }
  if(d.degree!==undefined){setDegree(+d.degree);$('#tonic').scrollIntoView();return;}
  switch(b.id){
    case 'backToPage':readerReturn?.open();break;
    case 'backToLine':
      stop();
      lineReturn.scrollIntoView({block:'center'});
      lineReturn.querySelector('[data-section]').focus({preventScroll:true});break;
    case 'search':stop();$('#finder input').value='';find();$('#finder').showModal();$('#finder input').focus();break;
    case 'syncTest':compareTiming();break;
    case 'earlier':changeDelay(trialDelay-25);break;
    case 'later':changeDelay(trialDelay+25);break;
    case 'resetSync':changeDelay(0);break;
    case 'applySync':
      savedDelay=trialDelay;
      try{localStorage.setItem(syncStorage,String(savedDelay));}
      catch{$('#syncHint').textContent='Timing will last for this session only. Close to keep practicing.';}
      syncPanel.close();break;
    case 'slower':setSpeed(speeds[speeds.indexOf(speed)-1]);break;
    case 'breakChord':style='up';studio();$('#play').focus();break;
    case 'setPhrase':{
      const [a,b]=score.coach||songStudy[score.baseSong];
      first=a;last=b;hand='both';speed=.5;loop=false;lineReturn=null;
      studio();$('#studio').scrollIntoView();$('#play').focus({preventScroll:true});break;}
    case 'playCombined':playCombined();break;
    case 'play':togglePlay(e.detail===0);break;
    case 'loop':loop=!loop;b.setAttribute('aria-pressed',String(loop));if(playing&&!pauseState)restartPlayback();break;
    case 'reveal':if(training)endTry();if(rhythm)endRhythm();reveal(blind);break;
    case 'rhythm':beginRhythm();break;
    case 'pad':if(e.detail===0)tap(e.timeStamp);break;
    case 'try':tryNotes();break;
    case 'enlargeKeys':{
      const wide=!$('#keyboardWindow').classList.contains('wide');
      if(listening){listening.wide=wide;listening.left=$('#keyboardWindow').scrollLeft;}
      setWide(wide);progress.wideKeys=wide;save();
      break;}
    case 'hint':
      if(training){for(const e of training.pending)$('#keys [data-key="'+e.m+'"]').classList.add('hint');
        if($('#keyboardWindow').classList.contains('wide'))$('.key.hint').scrollIntoView({block:'nearest',inline:'center'});
        $('#response').textContent='Find '+training.pending.map(e=>fmt(e.label)).join(' + ')+'.';}break;
    case 'done':{
      const k=route+'/'+number;if(progress[k])delete progress[k];else progress[k]=Date.now();save();
      b.setAttribute('aria-pressed',String(!!progress[k]));b.textContent=progress[k]?'✓ Practiced':'Mark as practiced';
      $('#saveNote').textContent=storageNote();break;}
  }
});
render();
const restoredPage=restoreActivity();
