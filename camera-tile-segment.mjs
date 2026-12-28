
// Split end-to-end components only when an actual dark seam is visible.
// Never infer a split solely from the aspect ratio.
function splitJoined(rgba,w,h,x,y,c,s,lo,hi,lv,hv,fill){
 const length=hi-lo+1,width=hv-lv+1,count=Math.round(length/(2*width));
 if(count<2||count>4||width<20||fill<.65||length/count/width<1.75||length/count/width>2.25)return null;
 const lum=(u,v)=>{const px=Math.round(x+u*c-v*s),py=Math.round(y+u*s+v*c);if(px<0||py<0||px>=w||py>=h)return null;const k=(py*w+px)*4;return .299*rgba[k]+.587*rgba[k+1]+.114*rgba[k+2];};
 const cuts=[lo];
 for(let j=1;j<count;j++){
  const expected=lo+j*length/count;let best=null,bestScore=0;
  for(let u=Math.round(expected-width*.12);u<=expected+width*.12;u++){
   let hits=0,total=0;for(let v=lv+width*.12;v<hv-width*.12;v+=2){
    const a=lum(u,v),b=lum(u-width*.09,v),d=lum(u+width*.09,v);
    if(a===null||b===null||d===null)continue;total++;if(Math.min(b,d)-a>=22)hits++;
   }
   if(total&&hits/total>bestScore){bestScore=hits/total;best=u;}
  }
  if(best===null||bestScore<.72)return null;cuts.push(best);
 }
 cuts.push(hi+1);const regions=[],v=(lv+hv)/2;
 for(let j=0;j<count;j++){const len=cuts[j+1]-cuts[j];if(len/width<1.6||len/width>2.5)return null;const u=(cuts[j]+cuts[j+1]-1)/2;regions.push({x:x+u*c-v*s,y:y+u*s+v*c,length:len,width,angle:Math.atan2(s,c)});}
 return regions;
}
// Experimental segmentation: light tiles on a dark matte background.
function segment(rgba,w,h,mode){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<100||h<100||w*h>2000000||rgba.length!==w*h*4)throw Error('Imagen inválida');
 const n=w*h,seen=new Uint8Array(n),q=new Int32Array(n),regions=[];let rejected=0;
 const light=i=>{const k=i*4;const r=rgba[k],g=rgba[k+1],b=rgba[k+2];return mode==='cream'?r>145&&g>145&&r-b>9&&g-b>7:r*.299+g*.587+b*.114>170};
 for(let i=0;i<n;i++){if(seen[i]||!light(i))continue;let head=0,tail=1,sx=0,sy=0,sxx=0,syy=0,sxy=0;seen[i]=1;q[0]=i;
 while(head<tail){const p=q[head++],x=p%w,y=Math.floor(p/w);sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;for(const v of [x?p-1:-1,x<w-1?p+1:-1,y?p-w:-1,y<h-1?p+w:-1])if(v>=0&&!seen[v]&&light(v)){seen[v]=1;q[tail++]=v;}}
 if(tail<Math.max(300,n*.001))continue;
 const x=sx/tail,y=sy/tail,angle=.5*Math.atan2(2*(sxy/tail-x*y),sxx/tail-x*x-(syy/tail-y*y)),c=Math.cos(angle),s=Math.sin(angle);let lo=Infinity,hi=-Infinity,lv=Infinity,hv=-Infinity,edge=false;
 for(let j=0;j<tail;j++){const p=q[j],px=p%w,py=Math.floor(p/w),dx=px-x,dy=py-y,u=dx*c+dy*s,v=-dx*s+dy*c;lo=Math.min(lo,u);hi=Math.max(hi,u);lv=Math.min(lv,v);hv=Math.max(hv,v);if(px<2||py<2||px>=w-2||py>=h-2)edge=true;}
 const length=hi-lo+1,width=hv-lv+1,fill=tail/(length*width);
 if(!edge&&length/width>2.5){const split=splitJoined(rgba,w,h,x,y,c,s,lo,hi,lv,hv,fill);if(split){regions.push(...split);continue;}}
 if(edge||length/width<1.6||length/width>2.5||fill<.65||width<20){rejected++;continue;}
 const u=(lo+hi)/2,v=(lv+hv)/2;regions.push({x:x+u*c-v*s,y:y+u*s+v*c,length,width,angle});
 }
 return {regions,rejected,requiresReview:true};
}

// Close thin gaps caused by the central divider, glare and pips. A separable
// binary closing is independent of tile orientation and works without a CV library.
function morph(src,w,h,r,dilate){
 let tmp=new Uint8Array(src.length),dst=new Uint8Array(src.length);
 for(let y=0;y<h;y++){const row=y*w;let sum=0;for(let x=0;x<=r&&x<w;x++)sum+=src[row+x];for(let x=0;x<w;x++){tmp[row+x]=dilate?Number(sum>0):Number(sum===Math.min(w-1,x+r)-Math.max(0,x-r)+1);if(x-r>=0)sum-=src[row+x-r];if(x+r+1<w)sum+=src[row+x+r+1];}}
 for(let x=0;x<w;x++){let sum=0;for(let y=0;y<=r&&y<h;y++)sum+=tmp[y*w+x];for(let y=0;y<h;y++){dst[y*w+x]=dilate?Number(sum>0):Number(sum===Math.min(h-1,y+r)-Math.max(0,y-r)+1);if(y-r>=0)sum-=tmp[(y-r)*w+x];if(y+r+1<h)sum+=tmp[(y+r+1)*w+x];}}
 return dst;
}
function creamRegions(rgba,w,h,radius,lowContrast=false){
 const n=w*h,raw=new Uint8Array(n),seen=new Uint8Array(n),q=new Int32Array(n),regions=[];let rejected=0,clipped=0;
 for(let i=0;i<n;i++){const k=i*4,r=rgba[k],g=rgba[k+1],b=rgba[k+2];raw[i]=Number(r>95&&g>90&&r-b>(lowContrast?15:19)&&g-b>(lowContrast?12:16)&&r-g<45);}
 const closed=morph(morph(raw,w,h,radius,true),w,h,radius,false);
 for(let i=0;i<n;i++){if(!closed[i]||seen[i])continue;let head=0,tail=1,sx=0,sy=0,sxx=0,syy=0,sxy=0,rawCount=0;seen[i]=1;q[0]=i;
  while(head<tail){const p=q[head++],x=p%w,y=Math.floor(p/w);sx+=x;sy+=y;sxx+=x*x;syy+=y*y;sxy+=x*y;rawCount+=raw[p];for(const v of [x?p-1:-1,x<w-1?p+1:-1,y?p-w:-1,y<h-1?p+w:-1])if(v>=0&&!seen[v]&&closed[v]){seen[v]=1;q[tail++]=v;}}
  if(tail<Math.max(240,n*.0007))continue;
  const x=sx/tail,y=sy/tail,angle=.5*Math.atan2(2*(sxy/tail-x*y),sxx/tail-x*x-(syy/tail-y*y)),c=Math.cos(angle),s=Math.sin(angle);let lo=Infinity,hi=-Infinity,lv=Infinity,hv=-Infinity,edge=false;
  for(let j=0;j<tail;j++){const p=q[j],px=p%w,py=Math.floor(p/w),dx=px-x,dy=py-y,u=dx*c+dy*s,v=-dx*s+dy*c;lo=Math.min(lo,u);hi=Math.max(hi,u);lv=Math.min(lv,v);hv=Math.max(hv,v);if(px<2||py<2||px>=w-2||py>=h-2)edge=true;}
  const length=hi-lo+1,width=hv-lv+1,fill=tail/(length*width);
  if(edge){clipped++;continue;}
  if(length/width>2.5&&rawCount/tail>=.53){const split=splitJoined(rgba,w,h,x,y,c,s,lo,hi,lv,hv,fill);if(split){regions.push(...split);continue;}}
  if(length/width<1.6||length/width>2.5||fill<.56||width<20||rawCount/tail<.53){rejected++;continue;}
  const u=(lo+hi)/2,v=(lv+hv)/2;regions.push({x:x+u*c-v*s,y:y+u*s+v*c,length,width,angle});
 }
 return {regions,rejected,clipped,requiresReview:true};
}
export function segmentTiles(rgba,w,h){
 const primary=segment(rgba,w,h,'light');
 if(primary.regions.length&&!primary.rejected)return primary;
 const radii=[.004,.007,.011].map(f=>Math.max(2,Math.round(Math.min(w,h)*f)));
 const alternatives=radii.map(r=>creamRegions(rgba,w,h,r));
 const compare=(a,b)=>(b.regions.length-a.regions.length)||(a.rejected-b.rejected)||(b.clipped-a.clipped);
 alternatives.sort(compare);
 let cream=alternatives[0];
 if(!cream.regions.length||cream.rejected){
   const lower=radii.map(r=>creamRegions(rgba,w,h,r,true));
   alternatives.push(...lower);alternatives.sort(compare);cream=alternatives[0];
 }
 if(cream.regions.length&&(!cream.rejected||cream.regions.length>primary.regions.length))return cream;
 const alternate=segment(rgba,w,h,'cream');if(alternate.regions.length&&!alternate.rejected)return alternate;
 return primary;
}
