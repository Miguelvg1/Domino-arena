// Experimental local pip detector. Not approved for live scoring.
// Assumes dark circular pips on light tiles, diffuse lighting and no overlap.
export function detectPips(rgba,width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<100||height<100||width*height>2000000||rgba.length!==width*height*4)throw new Error('Imagen no válida');
 const n=width*height,mask=new Uint8Array(n),seen=new Uint8Array(n),queue=new Int32Array(n);
 for(let i=0;i<n;i++){const k=i*4;mask[i]=(rgba[k]*.299+rgba[k+1]*.587+rgba[k+2]*.114<85)?1:0;}
 const candidates=[],uncertain=[];
 for(let i=0;i<n;i++){if(!mask[i]||seen[i])continue;let head=0,tail=1;queue[0]=i;seen[i]=1;let minX=width,minY=height,maxX=0,maxY=0;
 while(head<tail){const p=queue[head++],x=p%width,y=Math.floor(p/width);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
 for(const v of [x>0?p-1:-1,x<width-1?p+1:-1,y>0?p-width:-1,y<height-1?p+width:-1])if(v>=0&&mask[v]&&!seen[v]){seen[v]=1;queue[tail++]=v;}}
 const w=maxX-minX+1,h=maxY-minY+1,fill=tail/(w*h),ratio=w/h;
 if(tail<12)continue;
 if(minX===0||minY===0||maxX===width-1||maxY===height-1)continue;
 if(w>=4&&h>=4&&w<=width*.12&&h<=height*.12&&ratio>=.72&&ratio<=1.39&&fill>=.55&&fill<=.93)candidates.push({x:(minX+maxX)/2,y:(minY+maxY)/2,w,h,area:tail});
 else if(ratio>.45&&ratio<2.2&&w<width*.12&&h<height*.12)uncertain.push({x:minX,y:minY,w,h});
 }
 const areas=candidates.map(c=>c.area).sort((a,b)=>a-b),median=areas[Math.floor(areas.length/2)]||0;
 const pips=candidates.filter(c=>c.area>=median*.55&&c.area<=median*1.8);
 return {points:pips.length,pips,uncertain:uncertain.length+candidates.length-pips.length,requiresReview:true,validatedTiles:false};
}
