// Articulate the finger bones of a skinned 3D hand. The left hand mirrors
// the right. The cue identifies finger use, not absolute wrist placement.
const Motion=(()=>{
  const tips=[4,9,14,19,24], bases=[1,6,11,16,21];
  const width=392,height=180;
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  function depths(events,at,seconds,period=0){
    const result={L:[0,0,0,0,0],R:[0,0,0,0,0]};
    for(let i=0;i<events.length;i++){
      const n=events[i];
      if(!n.finger)continue;
      const t=(at-n.at)*seconds,duration=n.len*seconds;
      if(t<-.105||t>duration+.13)continue;
      const side=result[n.hand],j=n.finger-1;
      // One key also has to rise between attacks when the new finger differs.
      const reuse=e=>(e.hand===n.hand&&e.finger===n.finger)||(n.m!=null&&e.m===n.m);
      const near=events.find(e=>e.at>=n.at+n.len-1e-6&&reuse(e));
      const next=near||(period?events.find(reuse):null);
      const gap=next?(next.at+(near?0:period)-n.at-n.len)*seconds:Infinity;
      const repeat=gap<.18;
      // A second attack needs the key to rise. A tie is a single event and
      // never causes a release at the written bar line.
      const shift=repeat&&next.hand===n.hand&&Math.abs(next.m-n.m)>=7;
      const lift=repeat?Math.min(duration*.46,shift?.156:.101):0;
      const down=Math.min(.078,duration*.25);
      const release=repeat?Math.max(.028,Math.min(.068,lift*.5+gap*.3)):.073;
      const press=smooth((t+down*.69)/down);
      const up=smooth((t-duration+lift)/release);
      side[j]=Math.max(side[j],press*(1-up));
    }
    // Prepare the first note of a loop while the last finger releases.
    if(period&&at>=0&&(period-at)*seconds<.10){
      const opening=depths(events,at-period,seconds);
      for(const h of ['L','R'])for(let j=0;j<5;j++)result[h][j]=Math.max(result[h][j],opening[h][j]);
    }
    return result;
  }
  // A large change of position makes a small, curved reset gesture. The
  // amount is illustrative. Never slide a hand away from a sustained note.
  function travel(events,at,seconds,period=0){
    const shifts={L:[0,0],R:[0,0]};
    for(const h of ['L','R']){
      const own=events.filter(e=>e.hand===h);
      if(!own.length)continue;
      const next=own.find(e=>e.at>at)||(period?own[0]:null);
      if(!next)continue;
      const when=next.at+(next.at>at?0:period);
      if((when-at)*seconds>.19)continue;
      const prior=own.filter(e=>e.at<=at);
      if(!prior.length||prior.some(e=>e.at+e.len>when+1e-7))continue;
      const prev=prior[prior.length-1];
      const center=(set,t)=>{
        const g=set.filter(e=>e.at===t);
        return g.reduce((sum,e)=>sum+e.m-(h==='R'?1:-1)*(e.finger-3)*1.8,0)/g.length;
      };
      const move=center(own,next.at)-center(prior,prev.at);
      if(!Number.isFinite(move)||Math.abs(move)<4)continue;
      const span=Math.min(.19,(when-prev.at)*seconds*.42);
      const phase=smooth(1-(when-at)*seconds/span);
      const amount=Math.min(1,Math.abs(move)/10);
      shifts[h]=[-Math.sign(move)*Math.sin(2*Math.PI*phase)*4*amount,Math.sin(Math.PI*phase)*6*amount];
    }
    return shifts;
  }
  let mesh;
  function load(){
    if(mesh)return mesh;
    const bytes=Uint8Array.from(atob(window.HAND_MESH),c=>c.charCodeAt(0));
    const file=new DataView(bytes.buffer),len=file.getUint32(12,true);
    const gltf=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)));
    const data=(index,Type)=>{
      const a=gltf.accessors[index],v=gltf.bufferViews[a.bufferView];
      return new Type(bytes.buffer,28+len+(v.byteOffset||0)+(a.byteOffset||0),v.byteLength/Type.BYTES_PER_ELEMENT);
    };
    const points=data(0,Float32Array),normals=data(1,Float32Array);
    const joints=data(3,Uint8Array),weights=data(4,Float32Array),tri=data(5,Uint16Array);
    const ref=gltf.nodes.slice(0,25).map(n=>n.translation.map(x=>x*1000));
    if(tips.some(i=>!gltf.nodes[i].name.endsWith('tip')))throw Error('Unexpected hand skeleton');
    mesh={points,normals,joints,weights,tri,ref,n:points.length/3};
    return mesh;
  }
  // Original axes in mm: X height, Y towards wrist, Z across the keys.
  // Use a separate rotation at each knuckle with less travel at the tip.
  function pose(ref,id,q){
    const base=bases[id],tip=tips[id];
    const direction=id===0?2:1;
    function chain(a){
      const transforms=[];
      let angle=0,dx=0,dy=0;
      for(let k=base;k<=tip;k++){
        const amount=k===tip?0:(id===0?[.68,.23,.09]:[.50,.35,.15])[k-base];
        const x=ref[k][0],y=ref[k][direction];
        const ox=dx+Math.cos(angle)*x+Math.sin(angle)*y,oy=dy-Math.sin(angle)*x+Math.cos(angle)*y;
        angle+=a*amount;
        const c=Math.cos(angle),s=Math.sin(angle);
        dx=ox-c*x-s*y;dy=oy+s*x-c*y;
        transforms.push({c,s,dx,dy,direction});
      }
      return transforms;
    }
    const desired=(id===0?4:9)-q*(id===0?13:18);
    let lo=-.65,hi=1.25;
    for(let j=0;j<12;j++){
      const mid=(lo+hi)/2,last=chain(mid)[tip-base];
      const h=last.c*ref[tip][0]+last.s*ref[tip][direction]+last.dx;
      if(h>desired)lo=mid;else hi=mid;
    }
    return chain((lo+hi)/2);
  }
  function surface(canvas){
    const ctx=canvas.getContext('2d',{alpha:true});
    if(!ctx)return null;
    const m=load(),scale=2,cols=width*scale,rows=height*scale;
    canvas.width=cols;canvas.height=rows;
    const frame=ctx.createImageData(cols,rows),depth=new Float32Array(cols*rows);
    const vx=new Float32Array(m.n),vy=new Float32Array(m.n),vz=new Float32Array(m.n);
    const light=new Float32Array(m.n),warm=new Float32Array(m.n);
    const rgba=frame.data;
    // Prepared frames stay off screen until the transport requests them.
    // Only the resting hand and three stages of one opening stroke are kept.
    const cache=new Map();
    const neutral={L:[0,0],R:[0,0]};
    const restKey=Array(14).fill(0).join(',');
    function render(values,shifts=neutral,prime=false){
      const key=[...values.L,...values.R,...shifts.L,...shifts.R].join(',');
      if(cache.has(key)){
        const stored=cache.get(key);
        if(!prime)ctx.putImageData(stored.frame,0,0);
        return stored.out;
      }
      depth.fill(-1000);rgba.fill(0);
      const out={L:[],R:[]};
      for(const side of ['L','R']){
        const dir=side==='R'?1:-1,pressure=values[side];
        const lean=pressure.reduce((sum,t,i)=>sum+(i-2)*t,0)*.009;
        const offset=width/2+dir*99+shifts[side][0],baseY=151-shifts[side][1];
        const bones=Array(25).fill(null);
        for(let f=0;f<5;f++){
          const chain=pose(m.ref,f,pressure[f]);
          for(let j=0;j<chain.length;j++)bones[bases[f]+j]=chain[j];
        }
        // The oblique camera exposes travel towards the keys during a press.
        for(let i=0;i<m.n;i++){
          const j=i*3,x=m.points[j]*1000,y=m.points[j+1]*1000,z=m.points[j+2]*1000;
          const nx=m.normals[j],ny=m.normals[j+1],nz=m.normals[j+2];
          let a=0,b=0,c=0,l=0,u=0,v=0;
          for(let k=4*i;k<4*i+4;k++){
            const w=m.weights[k];if(!w)continue;
            const bone=bones[m.joints[k]];
            if(!bone){
              a+=w*x;b+=w*y;c+=w*z;l+=w*nx;u+=w*ny;v+=w*nz;continue;
            }
            const h=bone.direction===1;
            a+=w*(bone.c*x+bone.s*(h?y:z)+bone.dx);
            const r=-bone.s*x+bone.c*(h?y:z)+bone.dy;
            b+=w*(h?r:y);c+=w*(h?z:r);
            l+=w*(bone.c*nx+bone.s*(h?ny:nz));
            const nr=-bone.s*nx+bone.c*(h?ny:nz);
            u+=w*(h?nr:ny);v+=w*(h?nz:nr);
          }
          a+=lean*c;
          vx[i]=(offset+dir*(c-1)*1.1)*scale;
          vy[i]=(baseY+(b*.83-a*.56)*1.23)*scale;
          vz[i]=a*.83+b*.56;
          const lambert=Math.max(0,l*.89-u*.26-v*.34*dir);
          const rim=Math.max(0,l*.84+u*.54);
          light[i]=.57+.39*lambert+.055*rim+.105*Math.max(0,l*.98+u*.17-v*.11*dir)**14;
          warm[i]=(1-lambert)*10;
        }
        for(let i=0;i<m.tri.length;i+=3){
          const A=m.tri[i],B=m.tri[i+1],C=m.tri[i+2];
          const x=vx[A],y=vy[A],dx=vx[B]-x,dy=vy[B]-y,ex=vx[C]-x,ey=vy[C]-y;
          const determinant=dx*ey-dy*ex;
          if(Math.abs(determinant)<.005)continue;
          const minX=Math.max(0,Math.floor(Math.min(x,vx[B],vx[C]))),maxX=Math.min(cols-1,Math.ceil(Math.max(x,vx[B],vx[C])));
          const minY=Math.max(0,Math.floor(Math.min(y,vy[B],vy[C]))),maxY=Math.min(rows-1,Math.ceil(Math.max(y,vy[B],vy[C])));
          const ux=ey/determinant,uy=-ex/determinant,vx0=-dy/determinant,vy0=dx/determinant;
          for(let py=minY;py<=maxY;py++)for(let px=minX;px<=maxX;px++){
            const b=ux*(px-x)+uy*(py-y),c=vx0*(px-x)+vy0*(py-y),a=1-b-c;
            if(a<0||b<0||c<0)continue;
            const z=a*vz[A]+b*vz[B]+c*vz[C],i=py*cols+px;
            if(z<depth[i])continue;
            depth[i]=z;
            const n=a*light[A]+b*light[B]+c*light[C],heat=warm[A]*a+warm[B]*b+warm[C]*c;
            rgba[i*4]=225*n+heat;rgba[i*4+1]=163*n-heat*.8;rgba[i*4+2]=128*n-heat;rgba[i*4+3]=255;
          }
        }
        for(const tip of tips){
          const [x,y,z]=m.ref[tip],bone=bones[tip],h=bone.direction===1;
          const u=bone.c*x+bone.s*(h?y:z)+bone.dx;
          const v=-bone.s*x+bone.c*(h?y:z)+bone.dy;
          const across=h?z:v;
          out[side].push([100*(offset+dir*(across-1)*1.1)/width,
            100*(baseY+((h?v:y)*.83-(u+lean*across)*.56)*1.23)/height]);
        }
      }
      if(prime||cache.size===0){
        if(cache.size>=4){
          for(const old of cache.keys())if(old!==restKey){cache.delete(old);break;}
        }
        const copy=ctx.createImageData(cols,rows);copy.data.set(rgba);
        cache.set(key,{frame:copy,out});
      }
      if(!prime)ctx.putImageData(frame,0,0);
      return out;
    }
    render.clearPrepared=()=>{
      for(const key of cache.keys())if(key!==restKey)cache.delete(key);
    };
    return render;
  }
  const renderers=new WeakMap(),openings=new WeakMap();
  function prime(guide,events,at){
    const canvas=guide.querySelector('canvas'),render=renderers.get(canvas);
    if(!render)return;
    const pose={L:[0,0,0,0,0],R:[0,0,0,0,0]};
    for(const e of events){
      if(e.finger&&e.at<=at&&at<e.at+e.len)pose[e.hand][e.finger-1]=1;
    }
    const key=pose.L.join('')+pose.R.join('');
    const previous=openings.get(canvas);
    if(at===0&&previous?.events===events&&previous.key===key)return;
    render.clearPrepared();openings.delete(canvas);
    const fingers=[];
    for(const hand of ['L','R'])for(let i=0;i<5;i++)if(pose[hand][i])fingers.push([hand,i]);
    if(at===0&&fingers.length){
      openings.set(canvas,{events,key,pose,fingers});
      for(const stage of [0,1/3,2/3]){
        render({L:pose.L.map(x=>x*stage),R:pose.R.map(x=>x*stage)},undefined,true);
      }
    }
    render(pose,undefined,true);
  }
  function openingFrame(opening,values,shifts){
    if(shifts.L.some(Boolean)||shifts.R.some(Boolean))return;
    const [hand,finger]=opening.fingers[0],pressure=values[hand][finger];
    // An unequal attack, early release or extra note needs its own drawing.
    for(const side of ['L','R'])for(let i=0;i<5;i++){
      if(Math.abs(values[side][i]-opening.pose[side][i]*pressure)>.02)return;
    }
    const stage=Math.round(pressure*3)/3;
    for(const [side,i] of opening.fingers)values[side][i]=stage;
  }
  function draw(guide,events,at,seconds,period=0){
    const canvas=guide.querySelector('canvas');
    if(!canvas||!canvas.getContext||!window.HAND_MESH)return;
    if(!renderers.has(canvas))renderers.set(canvas,surface(canvas));
    const render=renderers.get(canvas);if(!render)return;
    const values=depths(events,at,seconds,period),shifts=travel(events,at,seconds,period);
    const opening=openings.get(canvas);
    if(opening?.events===events&&at*seconds>=-.09&&at*seconds<.04){
      openingFrame(opening,values,shifts);
    }
    const key=[...values.L,...values.R,...shifts.L,...shifts.R].map(x=>Math.round(x*40)).join(',');
    if(key===canvas.dataset.pose)return true;
    canvas.dataset.pose=key;
    const positions=render(values,shifts);
    for(const dot of guide.querySelectorAll('.digit')){
      const [side,f]=dot.dataset.digit,[x,y]=positions[side][+f-1];
      dot.style.left=x+'%';dot.style.top=y+'%';
    }
    return true;
  }
  return {draw,depths,surface,travel,prime};
})();
if(typeof module!=='undefined')module.exports=Motion;
