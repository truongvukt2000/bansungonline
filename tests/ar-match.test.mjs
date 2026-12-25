import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMatcher,outfit} from '../ar-match.mjs';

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
