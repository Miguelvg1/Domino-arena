import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeDominoPhoto} from '../camera-score-engine.mjs';
function fixture(tiles){const w=600,h=400,a=new Uint8ClampedArray(w*h*4);for(let i=3;i<a.length;i+=4)a[i]=255;function pixel(x,y,v){const i=(y*w+x)*4;a[i]=a[i+1]=a[i+2]=v;}for(const {x,y,pips} of tiles){for(let j=y;j<y+80;j++)for(let i=x;i<x+160;i++)pixel(i,j,240);for(const [dx,dy] of pips)for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++)if(i*i+j*j<=49)pixel(x+dx+i,y+dy+j,10);}return analyzeDominoPhoto(a,w,h);}
test('two separated tiles yield five points',()=>{const r=fixture([{x:30,y:40,pips:[[40,40],[110,25],[130,55]]},{x:280,y:200,pips:[[110,25],[130,55]]}]);assert.equal(r.valid,true,JSON.stringify(r));assert.equal(r.points,5);assert.equal(r.tiles.length,2);assert.equal(r.requiresReview,true);});
test('empty background rejected',()=>assert.equal(fixture([]).valid,false));
test('duplicate blank tiles rejected',()=>assert.equal(fixture([{x:30,y:40,pips:[]},{x:280,y:200,pips:[]}]).valid,false));
test('single blank tile requires review',()=>{const r=fixture([{x:30,y:40,pips:[]}]);assert.equal(r.valid,true);assert.equal(r.points,0);assert.equal(r.requiresReview,true);});

test('cream tiles on white background',()=>{const w=600,h=400,a=new Uint8ClampedArray(w*h*4).fill(255);for(let y=40;y<120;y++)for(let x=30;x<190;x++){const i=(y*w+x)*4;a[i]=245;a[i+1]=242;a[i+2]=210;}for(let y=73;y<=87;y++)for(let x=63;x<=77;x++)if((x-70)**2+(y-80)**2<=49){const i=(y*w+x)*4;a[i]=a[i+1]=a[i+2]=10;}const r=analyzeDominoPhoto(a,w,h);assert.equal(r.valid,true,JSON.stringify(r));assert.equal(r.points,1);});
