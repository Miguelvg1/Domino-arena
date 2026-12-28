import {segmentTiles} from './camera-tile-segment.mjs';
import {detectPips} from './camera-pip-detector.mjs';
import {readTileRegions} from './camera-tile-reader.mjs';
function analyzeOnce(rgba,w,h){
 const {regions,rejected,clipped=0}=segmentTiles(rgba,w,h);
 if(!regions.length||rejected)return {valid:false,reason:'No se pudieron distinguir todos los contornos. Mejora la iluminación o revisa si hay fichas superpuestas.',regions,requiresReview:true};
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


 // Conservative low-light retry: preserve the original successful reading.
 // Percentile stretch is bounded to avoid amplifying noise in nearly flat images.
 export function analyzeDominoPhoto(rgba,w,h){
   const first=analyzeOnce(rgba,w,h);
   if(first.valid)return first;
   const hist=new Uint32Array(256),n=w*h;
   for(let i=0;i<rgba.length;i+=4)hist[Math.round(.299*rgba[i]+.587*rgba[i+1]+.114*rgba[i+2])]++;
   function percentile(p){let sum=0;for(let i=0;i<256;i++){sum+=hist[i];if(sum>=n*p)return i;}return 255;}
   const lo=percentile(.05),hi=percentile(.95);
   if(hi>=180||hi-lo<35)return first;
   const gain=Math.min(2.2,220/Math.max(1,hi-lo)),adjusted=new Uint8ClampedArray(rgba.length);
   for(let i=0;i<rgba.length;i+=4){for(let c=0;c<3;c++)adjusted[i+c]=(rgba[i+c]-lo)*gain+15;adjusted[i+3]=rgba[i+3];}
   const retry=analyzeOnce(adjusted,w,h);
   return retry.valid?{...retry,lowLightRetry:true,requiresReview:true}:first;
 }
