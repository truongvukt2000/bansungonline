// Short-lived visual matching only. Never update a confirmed template from passers-by.
const mix=(a,b,t)=>a+(b-a)*t;
const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
const clamp=(x,n)=>Math.max(0,Math.min(n-1,Math.floor(x*n)));
const between=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});

// Average small patches inside the shirt, avoiding the phone and hands near
// the collar. Keep left/right colour, brightness and local contrast per band.
export function outfit({data,width,height},points,knees=[]) {
  const [a,b,c,d]=points;
  const patch=(sample)=>{
    const rgb=[0,0,0];
    let light=0,square=0;
    for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++){
      const {x,y}=sample(i,j);
      if(x<0||y<0||x>=1||y>=1)return null;
      const k=4*(clamp(y,height)*width+clamp(x,width));
      const lum=(data[k]+2*data[k+1]+data[k+2])/4;
      light+=lum; square+=lum*lum;
      for(let ch=0;ch<3;ch++)rgb[ch]+=data[k+ch];
    }
    light/=25;
    return [...rgb.map(sum=>sum/25-light),light,Math.sqrt(Math.max(0,square/25-light*light))];
  };
  const zones=[];
  for(const row of [.32,.56,.81]) for(const col of [.28,.72]){
    zones.push(patch((i,j)=>{
      const t=row+j*.045;
      return between(between(a,d,t),between(b,c,t),col+i*.075);
    }));
  }
  // Upper thighs are optional when the camera is held high or very close.
  for(const [i,hip] of [d,c].entries()){
    const knee=knees[i];
    zones.push(knee?.visibility>=.55 && knee.y>hip.y ? patch((x,y)=>{
      const p=between(hip,knee,.27+y*.035);
      return {x:p.x+(a.x-b.x)*.04*x,y:p.y};
    }):null);
  }
  return zones.slice(0,6).every(Boolean)?zones:null;
}

function distance(a,b){
  const scores=a.map((v,i)=>{
    const u=b[i];
    if(!v||!u)return null;
    const delta=v.map((x,j)=>Math.abs(x-u[j]));
    return Math.hypot(...delta.slice(0,3))+.52*delta[3]+.32*delta[4];
  });
  const shirt=mean(scores.slice(0,6)), lower=scores.slice(6).filter(x=>x!==null);
  // Do not let matching trousers compensate for an entirely different shirt.
  return lower.length?Math.max(shirt,.6*shirt+.4*mean(lower)):shirt;
}

function median(values){
  return values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
}
function template(samples){
  return samples[0].map((_,i)=>{
    const band=samples.map(x=>x[i]).filter(Boolean);
    return band.length<samples.length/2?null:band[0].map((_,j)=>median(band.map(v=>v[j])));
  });
}

function locate({points,features}){
  const [a,b,c,d]=points;
  return {points,features,x:(a.x+b.x+c.x+d.x)/4,y:(a.y+b.y+c.y+d.y)/4,
    w:Math.abs(a.x-b.x),h:(c.y+d.y-a.y-b.y)/2};
}
function offset(p,last,dt){
  const lead=Math.min(dt,220);
  return Math.hypot((p.x-last.x-last.vx*lead)/last.w,(p.y-last.y-last.vy*lead)/last.h);
}

export function createMatcher(){
  let profile, first, last, count, samples, confirmed, verify;
  function interrupt(){
    samples=[]; last=null; count=0;
    if(confirmed)verify=true;
  }
  function reset(){
    profile=null; confirmed=false; verify=false; interrupt();
  }
  reset();
  function miss(reason,now){
    count=0;
    if(!profile)samples=[];
    if(confirmed && (reason==='ambiguous'||(last && now-last.time>2200))) verify=true;
    return {reason,progress:profile?1:0};
  }
  function update(candidates,total,time){
    const people=candidates.map(locate);
    const dt=last?time-last.time:Infinity;
    const multiple=total>1;
    if(!people.length || people.length!==total)
      return miss(multiple?'ambiguous':'missing',time);
    if(!profile){
      if(multiple)return miss('ambiguous',time);
      const p=people[0];
      if(Math.abs(p.x-.5)>p.w*.72 || Math.abs(p.y-.5)>p.h*.65)
        return miss('center',time);
      if(!samples.length || dt>1100 || offset(p,last,0)>.65 ||
         distance(samples[0],p.features)>30){
        samples=[]; first=time;
      }
      samples.push(p.features);
      last={...p,time,vx:0,vy:0};
      const progress=Math.min(1,(time-first)/3000,samples.length/7);
      if(progress<1)return {points:p.points,progress,reason:'scanning'};
      profile=template(samples); samples=[]; count=3;
    }
    // Match the registered outfit first. Motion can reject a jump, but cannot
    // override conflicting clothing or disambiguate lookalikes by itself.
    const ranked=people.map(p=>({...p,score:distance(profile,p.features)})).sort((a,b)=>a.score-b.score);
    const [p,other]=ranked;
    if(other && (other.score<34 || other.score-p.score<13 ||
      (Math.abs(other.x-p.x)<(p.w+other.w)*.65 && Math.abs(other.y-p.y)<(p.h+other.h)*.55)))
      return miss('ambiguous',time);
    const continuous=last && dt<=1100 && offset(p,last,dt)<.85+Math.min(dt,600)*.001 &&
      Math.abs(Math.log(p.h/last.h))<.48;
    if(p.score>(continuous && count>=2 ? 29 : 21))return miss('mismatch',time);
    if(confirmed && (dt>2200 || (last && dt<=600 && offset(p,last,dt)>2.4)))verify=true;
    if(!continuous)count=0;
    const velocity=axis=>continuous && dt>0?mix(last['v'+axis],(p[axis]-last[axis])/dt,.55):0;
    last={...p,time,vx:velocity('x'),vy:velocity('y')};
    count++;
    if(count<3)return {reason:'checking',progress:1};
    return {points:p.points,progress:1,reason:!confirmed||verify?'confirm':'tracked'};
  }
  function confirm(){
    if(!profile || count<3)return false;
    confirmed=true;verify=false;return true;
  }
  return {update,confirm,reset,interrupt,descriptor:()=>profile};
}

// 2v2 registration binds each local template to one room player. None of the
// descriptors are sent with the room snapshots. A detection must win in both
// directions: one player per body, and only one body for a player.
export function createTeamMatcher(){
  const profiles=new Map(), registration=createMatcher();
  let selected=null, playing=false, history=new Map();
  const overlaps=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)*.58 && Math.abs(a.y-b.y)<(a.h+b.h)*.52;
  function interrupt(){history.clear();registration.interrupt();}
  function reset(){profiles.clear();history.clear();playing=false;selected=null;registration.reset();}
  function select(id){
    if(playing || profiles.has(id) || profiles.size>=3)return;
    selected=id;registration.reset();
  }
  function similar(features){
    return [...profiles.values()].some(ref=>distance(ref,features)<36);
  }
  function enroll(people,time){
    if(!selected)return {reason:'waiting'};
    const center=people.filter(p=>Math.abs(p.x-.5)<p.w*.65 && Math.abs(p.y-.5)<p.h*.6);
    const p=center[0];
    if(!p || center.length>1 || people.some(q=>q!==p && overlaps(q,p))){
      registration.reset();
      return {reason:!people.length?'missing':!p?'center':'ambiguous'};
    }
    if(similar(p.features)){
      registration.reset();return {reason:'duplicate'};
    }
    const result=registration.update([p],1,time);
    if(result.reason==='confirm' && similar(registration.descriptor())){
      registration.reset();return {reason:'duplicate'};
    }
    return result;
  }
  function confirm(){
    if(!selected || playing || !registration.confirm())return false;
    profiles.set(selected,registration.descriptor());
    selected=null;registration.reset();return true;
  }
  function update(candidates,total,time){
    if(total>3 || total!==candidates.length){
      interrupt();return {reason:'ambiguous'};
    }
    const people=candidates.map(locate);
    if(!playing)return enroll(people,time);
    const tracks=[], next=new Map();
    let reason=total?'mismatch':'missing';
    const ranked=people.map(p=>[...profiles].map(([id,ref])=>({id,score:distance(ref,p.features)}))
      .sort((a,b)=>a.score-b.score));
    for(const [i,p] of people.entries()){
      const [best,second]=ranked[i];
      if(!best || best.score>29)continue;
      const {id,score}=best;
      if(second.score-score<15 || people.some((q,j)=>i!==j &&
        (overlaps(p,q) || ranked[j].some(match=>match.id===id && match.score<34)))){
        reason='ambiguous';continue;
      }
      const last=history.get(id),dt=last?time-last.time:Infinity;
      const continuous=last && dt>0 && dt<1100 && offset(p,last,dt)<.85+Math.min(dt,600)*.001 &&
        Math.abs(Math.log(p.h/last.h))<.48;
      if(score>(continuous && last.count>=3?29:21))continue;
      const velocity=axis=>continuous?mix(last['v'+axis],(p[axis]-last[axis])/dt,.55):0;
      const count=continuous?last.count+1:1;
      next.set(id,{...p,time,count,vx:velocity('x'),vy:velocity('y')});
      if(count>=3)tracks.push({id,points:p.points});
      else if(reason!=='ambiguous')reason='checking';
    }
    history=next;
    return {tracks,reason:tracks.length?'tracked':reason};
  }
  return {update,confirm,reset,interrupt,select,
    retry:()=>registration.reset(),
    begin(){if(profiles.size!==3)throw Error('Incomplete team scan');playing=true;history.clear();}
  };
}
