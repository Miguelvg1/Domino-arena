import {segmentTiles} from './camera-tile-segment.mjs';
import {detectPips} from './camera-pip-detector.mjs';
import {readTileRegions} from './camera-tile-reader.mjs';
export function analyzeDominoPhoto(rgba,w,h){
 const {regions,rejected,clipped=0}=segmentTiles(rgba,w,h);
 if(!regions.length||rejected)return {valid:false,reason:'Separa las fichas y repite la foto',regions,requiresReview:true};
 // Mask the dark background before pip detection, retaining only tile interiors.
 const image=new Uint8ClampedArray(rgba.length).fill(255);
 for(const r of regions){const c=Math.cos(r.angle),s=Math.sin(r.angle),radius=Math.ceil(Math.hypot(r.length,r.width)/2);
 for(let y=Math.max(0,Math.floor(r.y-radius));y<Math.min(h,Math.ceil(r.y+radius));y++)for(let x=Math.max(0,Math.floor(r.x-radius));x<Math.min(w,Math.ceil(r.x+radius));x++){
 const dx=x-r.x,dy=y-r.y,u=dx*c+dy*s,v=-dx*s+dy*c;
 if(Math.abs(u)<r.length*.46&&Math.abs(v)<r.width*.43){const i=(y*w+x)*4;image.set(rgba.subarray(i,i+4),i);}
 }}
 const detected=detectPips(image,w,h);
 if(detected.uncertain)return {valid:false,reason:'Puntos dudosos: repite la foto',regions,pips:detected.pips,requiresReview:true};
 const reading=readTileRegions(regions,detected.pips);
 return {...reading,regions,clippedTiles:clipped,pips:detected.pips,requiresReview:true,experimental:true};
}

