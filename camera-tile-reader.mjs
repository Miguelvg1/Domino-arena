import {validateTiles} from './camera-tile-validation.mjs';
// Reads pips within supplied oriented tile rectangles. Rectangles must be
// independently localized; this is not an automatic photo segmentation engine.
export function readTileRegions(regions,pips){
 if(!Array.isArray(regions)||!Array.isArray(pips)||!regions.length)return {valid:false,reason:'No se identificaron fichas'};
 const assigned=new Set(),tiles=[];
 for(const r of regions){
 const {x,y,length,width,angle}=r;
 if(![x,y,length,width,angle].every(Number.isFinite)||width<=0||length/width<1.6||length/width>2.5)return {valid:false,reason:'Contorno de ficha dudoso'};
 const c=Math.cos(angle),s=Math.sin(angle);let a=0,b=0;
 for(let i=0;i<pips.length;i++){
 const p=pips[i],dx=p.x-x,dy=p.y-y,u=dx*c+dy*s,v=-dx*s+dy*c;
 if(Math.abs(u)>=length/2||Math.abs(v)>=width/2)continue;
 if(assigned.has(i)||Math.abs(u)<length*.035)return {valid:false,reason:'Punto ambiguo entre fichas o caras'};
 assigned.add(i);if(u<0)a++;else b++;
 }
 tiles.push({a,b});
 }
 if(assigned.size!==pips.length)return {valid:false,reason:'Hay puntos fuera de las fichas'};
 return {...validateTiles(tiles),tiles};
}
