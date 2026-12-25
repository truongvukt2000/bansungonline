import test from 'node:test';
import assert from 'node:assert/strict';
import {torso, projectTorso, contains} from '../ar-camera.mjs';

const body = [[.6,.35],[.4,.35],[.44,.68],[.56,.68]]
  .map(([x,y])=>({x,y,visibility:.9}));

test('Only one clearly visible torso can be targeted', ()=>{
  assert.equal(torso([body]), body);
  assert.equal(torso([]), null);
  assert.equal(torso([body,body]), null);
  for(const invalid of [{visibility:.4},{x:NaN},{y:1.1},{x:.41}]){
    assert.equal(torso([[{...body[0],...invalid},...body.slice(1)]]),null);
  }
  assert.equal(torso([body.map(p=>({...p,y:p.y*.1}))]),null);
});

test('The hit area follows the torso edges, excluding head and empty corners', ()=>{
  const p=projectTorso(body,100,100,100,100,1);
  assert(contains(p,50,50));
  assert(!contains(p,50,25));
  assert(!contains(p,41,64));
  assert(!contains(p,50,76));
  assert(contains(p.reverse(),50,50));
});

test('Centered cover crop and sight zoom match portrait and landscape video', ()=>{
  for(const [vw,vh,w,h] of [[960,540,390,844],[540,960,844,390]]){
    const p=projectTorso(body,vw,vh,w,h,1);
    const zoom=projectTorso(body,vw,vh,w,h,1.5);
    assert(contains(zoom,w/2,h/2));
    assert(Math.abs(p[0][0]-w/2-.1*Math.max(w,h*vw/vh))<1e-6);
    assert(Math.abs(zoom[0][1]-h/2+.225*Math.max(h,w*vh/vw))<1e-6);
    const shifted=body.map(v=>({...v,x:v.x+.18}));
    assert(!contains(projectTorso(shifted,vw,vh,w,h,1.5),w/2,h/2));
  }
});
