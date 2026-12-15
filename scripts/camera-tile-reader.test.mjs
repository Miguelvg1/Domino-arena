import test from 'node:test';
import assert from 'node:assert/strict';
import {readTileRegions} from '../camera-tile-reader.mjs';
const r={x:100,y:100,length:100,width:50,angle:0};
test('reads both faces',()=>{const v=readTileRegions([r],[{x:70,y:90},{x:70,y:110},{x:130,y:100}]);assert.equal(v.valid,true);assert.equal(v.points,3);assert.deepEqual(v.tiles,[{a:2,b:1}]);});
test('reads rotated tile',()=>{const v=readTileRegions([{...r,angle:Math.PI/2}],[{x:100,y:70},{x:100,y:130}]);assert.equal(v.points,2);});
test('rejects center ambiguity',()=>assert.equal(readTileRegions([r],[{x:100,y:100}]).valid,false));
test('rejects outside pip',()=>assert.equal(readTileRegions([r],[{x:300,y:300}]).valid,false));
test('rejects duplicate tiles',()=>assert.equal(readTileRegions([r,{...r,x:300}],[]).valid,false));
