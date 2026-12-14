// Validate candidate tile readings; localization must be supplied by a detector.
// This module does not itself recognize tiles in photographs.
export function validateTiles(tiles,{maxPip=6,maxTiles=28}={}){
 if(!Array.isArray(tiles)||!tiles.length||tiles.length>maxTiles)return {valid:false,reason:'Cantidad de fichas no válida'};
 const seen=new Set();let points=0;
 for(const tile of tiles){
 const {a,b}=tile||{};
 if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>maxPip||b>maxPip)return {valid:false,reason:'Cara fuera del rango permitido'};
 const key=[Math.min(a,b),Math.max(a,b)].join('-');
 if(seen.has(key))return {valid:false,reason:'Ficha duplicada: '+key};
 seen.add(key);points+=a+b;
 }
 return {valid:true,points,tileCount:tiles.length,requiresReview:true};
}
