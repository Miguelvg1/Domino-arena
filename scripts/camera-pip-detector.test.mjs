import test from 'node:test';
import assert from 'node:assert/strict';
import {detectPips} from '../camera-pip-detector.mjs';
function fixture(points){const w=400,h=300,a=new Uint8ClampedArray(w*h*4).fill(255);for(const [cx,cy,r] of points)for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++)if((x-cx)**2+(y-cy)**2<=r*r){const i=(y*w+x)*4;a[i]=a[i+1]=a[i+2]=15;}return detectPips(a,w,h);}
test('blank image is not a validated domino reading',()=>{const r=fixture([]);assert.equal(r.points,0);assert.equal(r.validatedTiles,false);assert.equal(r.requiresReview,true);});
test('counts separated synthetic circular pips',()=>{const r=fixture([[40,40,7],[70,70,7],[100,100,7],[140,140,7],[180,180,7],[220,220,7]]);assert.equal(r.points,6);assert.equal(r.requiresReview,true);});
test('rejects malformed image',()=>assert.throws(()=>detectPips(new Uint8Array(4),400,300)));
test('rejects very small image',()=>assert.throws(()=>detectPips(new Uint8Array(400),10,10)));
test('large outlier is excluded and flagged',()=>{const r=fixture([[40,40,7],[70,70,7],[100,100,7],[180,180,15]]);assert.equal(r.points,3);assert.ok(r.uncertain>=1);});
