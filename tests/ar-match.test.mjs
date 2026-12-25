import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMatcher,createTeamMatcher,outfit} from '../ar-match.mjs';

function actor(x=.5,shirt=[48,94,120],pants=[35,41,55],phone=false){
  const points=[[x+.075,.25],[x-.075,.25],[x-.06,.7],[x+.06,.7]].map(([x,y])=>({x,y}));
  const data=new Uint8ClampedArray(100*100*4);
  for(let i=0;i<10000;i++)data.set(i>=7000?pants:phone && i<3400?[0,0,0]:shirt,i*4);
  const knees=[x+.06,x-.06].map(x=>({x,y:.98,visibility:.9}));
  return {points,features:outfit({data,width:100,height:100},points,knees)};
}
const original=actor(), passer=actor(.2,[194,48,51]), other=actor(.5,[194,48,51]);
const frame=(m,t,...actors)=>m.update(actors,actors.length,t);
function register(){
  const m=createMatcher();
  for(let t=0;t<3000;t+=250)assert.equal(frame(m,t,original).reason,'scanning');
  assert.equal(frame(m,3000,original).reason,'confirm');
  assert(m.confirm());
  return m;
}
test('Registration restarts on interruption or outfit change, never confirms early',()=>{
  const m=createMatcher();
  for(let t=0;t<3000;t+=250)frame(m,t,original);
  assert.equal(frame(m,3000,other).progress,0);
  assert.equal(frame(m,3300,other,original).reason,'ambiguous');
  assert.equal(frame(m,3600,original).progress,0);
  assert(!m.confirm());
  assert.equal(frame(m,5800,original).progress,0);
});
test('Tracking follows the expected shirt through small movements independent of detection order',()=>{
  const m=register();
  const p=actor(.54,[58,103,136],undefined,true);
  assert.equal(frame(m,3200,passer,p).points,p.points);
  assert.equal(frame(m,3400,p,passer).reason,'tracked');
  assert.equal(frame(m,3600,other).reason,'mismatch');
  assert.equal(frame(m,3800,actor(.5,undefined,[225,212,197])).reason,'mismatch');
});
test('Conflicting uniforms and overlapping bodies require explicit reconfirmation',()=>{
  const m=register();
  assert.equal(frame(m,3200,original,actor(.15)).reason,'ambiguous');
  assert.equal(frame(m,3400,original,actor(.56,[194,48,51])).reason,'ambiguous');
  assert.equal(frame(m,3600,original).reason,'checking');
  assert.equal(frame(m,3800,original).reason,'checking');
  assert.equal(frame(m,4000,original).reason,'confirm');
  assert(m.confirm());
  assert.equal(frame(m,4200,original).reason,'tracked');
});
test('A brief occlusion recovers automatically, a long one requires confirmation',()=>{
  const m=register();
  assert.equal(frame(m,3200).reason,'missing');
  for(let i=0;i<2;i++)assert(!frame(m,3400+i*200,original).points);
  assert.equal(frame(m,3800,original).reason,'tracked');
  assert.equal(frame(m,6800).reason,'missing');
  for(let i=0;i<2;i++)frame(m,7000+i*200,original);
  assert.equal(frame(m,7400,original).reason,'confirm');
  m.reset();
  assert(!m.confirm());
  assert.equal(frame(m,7600,original).progress,0);
});
test('Position jumps, incomplete detections, and pause invalidate the previous lock',()=>{
  const m=register();
  assert(!frame(m,3100,actor(.91)).points);
  assert(!m.update([original],2,3300).points);
  m.interrupt();
  for(let t=3500;t<=3700;t+=200)assert(!frame(m,t,original).points);
  assert.equal(frame(m,3900,original).reason,'confirm');
});

const shirts=[[25,135,65],[185,40,36],[245,210,18]];
function registerTeam(){
  const m=createTeamMatcher();
  for(let i=0;i<3;i++){
    m.select('seat'+i);
    const body=actor(.5,shirts[i]);
    for(let t=0;t<3000;t+=250)assert.equal(frame(m,i*4000+t,body).reason,'scanning');
    assert.equal(frame(m,i*4000+3000,body).reason,'confirm');
    assert(m.confirm());
  }
  m.begin();return m;
}
test('2v2 blocks an incomplete or duplicate registration and clears profiles on reset',()=>{
  const m=createTeamMatcher();
  m.select('ally');
  assert.equal(frame(m,0,original,original).reason,'ambiguous');
  for(let t=0;t<=3000;t+=250)frame(m,t,original);
  assert(m.confirm());
  m.select('rival');
  assert.equal(frame(m,3400,original).reason,'duplicate');
  assert(!m.confirm());
  assert.throws(()=>m.begin());
  m.reset();m.select('ally');
  assert.equal(frame(m,3600,original).reason,'scanning');
});
test('2v2 matches three people regardless of camera order, then drops a missing player immediately',()=>{
  const m=registerTeam();
  const [a,b,c]=shirts.map((color,i)=>actor(.2+.3*i,color));
  for(const t of [12000,12200])assert.equal(frame(m,t,a,b,c).tracks.length,0);
  const ids=view=>view.tracks.map(row=>row.id);
  assert.deepEqual(ids(frame(m,12400,c,a,b)),['seat2','seat0','seat1']);
  assert.deepEqual(ids(frame(m,12600,c,a)),['seat2','seat0']);
  assert.deepEqual(ids(frame(m,12800,c,a,original)),['seat2','seat0']);
  assert(!frame(m,13000,c,a,b,original).tracks);
  assert.deepEqual(ids(frame(m,13200,a,b,c)),[]);
});
test('2v2 suppresses overlapping bodies, lookalikes and jumps between positions',()=>{
  const m=registerTeam();
  const [a,b,c]=shirts.map((color,i)=>actor(.2+.3*i,color));
  for(let t=12000;t<=12400;t+=200)frame(m,t,a,b,c);
  assert.deepEqual(frame(m,12600,a,b,actor(.8,shirts[1])).tracks.map(x=>x.id),['seat0']);
  assert.deepEqual(frame(m,12800,a,actor(.24,shirts[1])).tracks,[]);
  for(let t=13000;t<=13400;t+=200)frame(m,t,b);
  assert.deepEqual(frame(m,13600,actor(.9,shirts[1])).tracks,[]);
  m.interrupt();
  assert.deepEqual(frame(m,13800,b).tracks,[]);
});
