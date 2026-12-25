// A camera-only controller. No network transport, image storage or identity matching.
import {createMatcher,createTeamMatcher,outfit} from './ar-match.mjs?v=3';
const clock = () => performance.now();
const abort = () => new DOMException('Stopped','AbortError');

function deadline(task, ms, signal) {
  return new Promise((resolve,reject)=>{
    const stop=()=>reject(abort());
    const timer=setTimeout(()=>reject(Error('Timeout')),ms);
    if (signal.aborted) stop();
    signal.addEventListener('abort',stop,{once:true});
    task.then(resolve,reject).finally(()=>{
      clearTimeout(timer);
      signal.removeEventListener('abort',stop);
    });
  });
}

async function detector(signal,numPoses) {
  if (typeof Worker!=='undefined' && typeof OffscreenCanvas!=='undefined' && typeof createImageBitmap==='function') {
    let worker;
    try {
      worker=new Worker(new URL('./ar-pose.mjs?v=3',import.meta.url),{type:'module'});
      const request=(data,transfer=[])=>new Promise((resolve,reject)=>{
        worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data);
        worker.onerror=e=>reject(Error(e.message));
        worker.postMessage(data,transfer);
      });
      await deadline(request({numPoses}),60000,signal);
      return {
        async detect(canvas,time) {
          const frame=await createImageBitmap(canvas);
          if(signal.aborted){frame.close();throw abort();}
          return (await request({frame,time},[frame])).people;
        },
        close:()=>worker.terminate()
      };
    } catch {
      worker?.terminate();
      if(signal.aborted) throw abort();
    }
  }
  // Some mobile browsers support WebGL only on the main thread.
  const {openPose}=await import('./ar-pose.mjs?v=3');
  if(signal.aborted) throw abort();
  const model=await openPose(numPoses);
  if(signal.aborted){model.close();throw abort();}
  return model;
}

export function torso(people) {
  if(people.length!==1) return null;
  const p=people[0];
  if(p.length!==4 || p.some(v=>!(v.visibility>=.55 && v.x>=0 && v.x<=1 && v.y>=0 && v.y<=1))) return null;
  const [a,b,c,d]=p;
  if(Math.abs(a.x-b.x)<.036 || (c.y+d.y-a.y-b.y)<.16) return null;
  return p;
}

// Convert landmarks to the centered object-fit:cover crop, including aim zoom.
export function projectTorso(points, vw, vh, width, height, zoom) {
  const scale=Math.max(width/vw,height/vh)*zoom;
  return points.map(({x,y})=>[width/2+(x-.5)*vw*scale,height/2+(y-.5)*vh*scale]);
}
export function contains(points,x,y) {
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,ay]=points[i], [bx,by]=points[j];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
  }
  return inside;
}

export function createTracker(video, tr, fatal, team=false) {
  const ctl=new AbortController(), signal=ctl.signal;
  const canvas=document.createElement('canvas'), context=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  const matcher=team?createTeamMatcher():createMatcher();
  let stream, ai, timer, lastFrame=-1, lastChange=0, sample, playing=false, waiting=false;
  // On slow devices the result may arrive late. Recheck the current image
  // before using it; never extend a hit across camera motion or a stalled feed.
  const check=document.createElement('canvas');
  check.width=32;check.height=24;
  const probe=check.getContext('2d',{willReadFrequently:true});
  function signature(source){
    probe.drawImage(source,0,0,32,24);
    return probe.getImageData(0,0,32,24).data;
  }
  function changed(first,second) {
    let delta=0, changed=0;
    for(let j=0;j<first.length;j+=4) {
      const diff=Math.abs(first[j+1]-second[j+1]);
      delta+=diff;
      if(diff>32) changed++;
    }
    return delta>768*10 || changed>40;
  }
  let generation=0;
  const clear=()=>{sample=null;matcher.interrupt();generation++;};
  function close(){
    if(signal.aborted) return;
    ctl.abort(); clearTimeout(timer); clear(); matcher.reset();
    ai?.close(); stream?.getTracks().forEach(t=>t.stop());
    if(video.srcObject===stream){video.srcObject=null;video.hidden=true;}
    canvas.width=canvas.height=check.width=check.height=1;
  }
  const lost=()=>{if(!signal.aborted)fatal(tr('Camera đã ngắt. Hãy vào lại phòng.','Camera disconnected. Rejoin the room.'));};
  async function capture(){
    const vw=video.videoWidth, vh=video.videoHeight;
    if(signal.aborted || !vw || !vh || video.readyState<2 || video.currentTime===lastFrame) return;
    lastFrame=video.currentTime;lastChange=clock();
    // A confirmed seat needs no further inference until the next pairing.
    if(waiting)return;
    const k=Math.min(1,448/Math.max(vw,vh));
    const w=Math.round(vw*k), h=Math.round(vh*k);
    if(canvas.width!==w || canvas.height!==h){clear();canvas.width=w;canvas.height=h;}
    context.drawImage(video,0,0,w,h);
    const time=clock(), base=signature(video), epoch=generation;
    const people=await deadline(Promise.resolve(ai.detect(canvas,time)),10000,signal);
    if(signal.aborted || generation!==epoch) return;
    const done=clock(), candidates=[];
    const pixels=people.length && context.getImageData(0,0,w,h);
    for(const person of people){
      const points=torso([person.slice(0,4)]);
      if(!points)continue;
      const features=outfit(pixels,points,person.slice(4));
      if(features)candidates.push({points,features});
    }
    const scanning=team && !playing;
    const result=done-time>(scanning?2200:1450) || (done-time>180 && changed(base,signature(video)))
      ? matcher.update([],0,time) : matcher.update(candidates,people.length,time);
    sample={time,base,done,checked:0,...result,vw,vh};
  }
  async function loop(){
    if(signal.aborted) return;
    const start=clock();
    try {
      if(document.hidden){clear();lastChange=start;}
      else {
        if(video.paused || !stream.active || (video.currentTime===lastFrame && start-lastChange>5500)) return lost();
        await capture();
      }
    } catch {return lost();}
    if(!signal.aborted) timer=setTimeout(loop,Math.max(10,100-(clock()-start)));
  }
  async function start(status){
    if(!navigator.mediaDevices?.getUserMedia) throw Error(tr('Cần HTTPS và trình duyệt có camera.','Use HTTPS and a camera-enabled browser.'));
    status(tr('Cho phép camera sau để chơi AR…','Allow the rear camera to play AR…'));
    try {
      const request=navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:960},frameRate:{ideal:30}}});
      stream=await deadline(request.then(s=>{
        if(signal.aborted){s.getTracks().forEach(t=>t.stop());throw abort();}
        return s;
      }),60000,signal);
      const track=stream.getVideoTracks()[0];
      if(track.getSettings?.().facingMode==='user') throw Error('Front camera');
      video.srcObject=stream;video.hidden=false;
      await deadline(video.play(),12000,signal);
    } catch {
      throw Error(tr('Không mở được camera sau. Hãy cấp quyền camera và thử lại.','Rear camera unavailable. Allow camera access and retry.'));
    }
    status(tr('Đang tải AI trên máy (lần đầu khoảng 20 MB)…','Loading on-device AI (about 20 MB the first time)…'));
    try {
      ai=await detector(signal,team?4:2);
      if(signal.aborted){ai.close();throw abort();}
      await capture();
      if(!sample) throw Error('No frame');
    } catch {
      throw Error(tr('Chưa khởi động được AI. Kiểm tra mạng và cập nhật Safari hoặc Chrome.','Could not start AI. Check your connection and update Safari or Chrome.'));
    }
    stream.getVideoTracks()[0].addEventListener('ended',lost,{signal});
    lastChange=clock();
    timer=setTimeout(loop,50);
  }
  function read(width,height,zoom) {
    if(!sample || signal.aborted || video.paused || document.hidden || video.readyState<2 ||
       !stream.active || sample.vw!==video.videoWidth || sample.vh!==video.videoHeight) return {};
    const t=clock();
    // Allow extra time to tap only for a stable registration frame. Check it
    // against the live feed again at confirmation, even on a slow phone.
    const confirming=team && !playing && sample.reason==='confirm';
    if(t-sample.time>(confirming?2200:1450) || t-sample.done>(confirming?1500:650) ||
       t-lastChange>(confirming?2000:1250)) return {slow:true};
    if(t-sample.time>180 && t-sample.checked>60) {
      sample.checked=t;
      if(changed(sample.base,signature(video))) { sample=null; return {}; }
    }
    const {reason,progress}=sample;
    if(team && playing){
      const tracks=(sample.tracks||[]).map(({id,points})=>{
        const projected=projectTorso(points,sample.vw,sample.vh,width,height,zoom);
        return {id,points:projected,inside:contains(projected,width/2,height/2)};
      });
      const centered=tracks.filter(x=>x.inside);
      return {reason,tracks,focus:centered.length===1?centered[0].id:null};
    }
    if(!sample.points)return {reason,progress};
    const points=projectTorso(sample.points,sample.vw,sample.vh,width,height,zoom);
    const inside=contains(points,width/2,height/2);
    return {points,reason,progress,inside,hit:playing && reason==='tracked' && inside};
  }
  function confirm(width,height,zoom){
    if(team && !playing && sample)sample.checked=0;
    const view=read(width,height,zoom);
    if(view.reason!=='confirm' || !view.inside || !matcher.confirm())return false;
    if(team && !playing)waiting=true;
    sample.reason='tracked';
    return true;
  }
  return {start,read,clear,close,confirm,
    select(id){waiting=false;clear();matcher.select(id);},
    begin(){if(team){waiting=false;clear();matcher.begin();}playing=true;},
    reset(){if(!playing){clear();if(team)matcher.retry();else matcher.reset();}}
  };
}
