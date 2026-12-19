// Independent print preview. Never stretch edge pixels; allow explicit experimental export.
const YT_PRINT_MASTERS = {}; // template key -> full bleed image path, relative to index.html
async function ytRender(face,dpi){
 const w=Math.round(60*dpi/25.4),h=Math.round(91*dpi/25.4),c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
 const im=new Image();const svg=scene(face,{square:true}).replace(/width="55mm" height="85mm"/,`width="${Math.round(48*dpi/25.4)}" height="${Math.round(48*dpi/25.4*H/W)}"`);im.src=await niniSvgUrl(svg);await im.decode();
 const photo=!face.template&&face.layers.some(l=>l.type==='photo');
 const rw=Math.round(48*dpi/25.4),rh=Math.round(rw*H/W),x=Math.round((w-rw)/2),y=Math.round((h-rh)/2);
 let ready=!face.template&&face.pattern==='plain'&&!photo, note=ready?'纯色背景：可导出，请检查文字安全区。':'此背景尚无印刷母版；当前为临时补色预览，可能出现色差、空带及圆角缺口，不建议直接正式印刷。';
 ctx.fillStyle=face.bg;ctx.fillRect(0,0,w,h);
 if(face.template){const art=new Image();art.src=await niniInlineAsset(CARD_ART[face.template].src);await art.decode();const t=document.createElement('canvas');t.width=128;t.height=192;const tc=t.getContext('2d');tc.drawImage(art,0,0,128,192);const p=tc.getImageData(0,0,128,192).data;let lo=[255,255,255],hi=[0,0,0],sum=[0,0,0],n=0,opaque=true;for(let j=0;j<192;j++)for(let i=0;i<128;i++){if(i>2&&i<125&&j>2&&j<189)continue;let k=(j*128+i)*4;n++;if(p[k+3]<250)opaque=false;for(let q=0;q<3;q++){lo[q]=Math.min(lo[q],p[k+q]);hi[q]=Math.max(hi[q],p[k+q]);sum[q]+=p[k+q]}}ctx.fillStyle='rgb('+sum.map(v=>Math.round(v/n)).join(',')+')';ctx.fillRect(0,0,w,h);ready=opaque&&hi.every((v,q)=>v-lo[q]<=8);if(ready)note='近纯色边缘：临时补色，仍可能存在色差，请检查后试印。';}
 const master=face.template&&YT_PRINT_MASTERS[face.template];
 if(master){
   const art=new Image();art.src=master;await art.decode();
   if(Math.abs(art.naturalWidth/art.naturalHeight-60/91)>.003)throw Error('印刷母版比例不正确');
   ctx.clearRect(0,0,w,h);ctx.drawImage(art,0,0,w,h);
   const overlay=new Image();const clean={...face,template:null,bg:'transparent',pattern:'plain'};
   const ow=Math.round(54*dpi/25.4),oh=Math.round(ow*H/W);
   overlay.src=await niniSvgUrl(scene(clean,{square:true}).replace(/width="55mm" height="85mm"/,`width="${ow}" height="${oh}"`));await overlay.decode();
   ctx.drawImage(overlay,Math.round((w-ow)/2),Math.round((h-oh)/2),ow,oh);
   return {c,ready:true,note:'已使用独立印刷母版，请检查文字及图案安全区。'};
 }
 ctx.drawImage(im,x,y,rw,rh);return {c,ready,note};
}

// Front photo uses the full bleed viewport, preserving the editor's photo position.
async function ytFront(face,dpi){
 const c=document.createElement('canvas');c.width=Math.round(60*dpi/25.4);c.height=Math.round(91*dpi/25.4);
 const f=JSON.parse(JSON.stringify(face)),photo=f.layers.find(l=>l.type==='photo');
 if(!photo)throw Error('请先上传正面照片');
 const a=photo.rot*Math.PI/180,co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a)),bw=600,bh=910;
 const dx=photo.x-W/2,dy=photo.y-H/2;
 photo.scale=Math.max(photo.scale,(bw*co+bh*si+2*Math.abs(dx*Math.cos(a)+dy*Math.sin(a)))/photo.w,(bw*si+bh*co+2*Math.abs(-dx*Math.sin(a)+dy*Math.cos(a)))/photo.h);
 const svg=scene(f,{bleed:true}).replace(/width="61mm" height="91mm" viewBox="[^"]+"/,`width="${c.width}" height="${c.height}" viewBox="-25 -30 600 910"`);
 const im=new Image();im.src=await niniSvgUrl(svg);await im.decode();const ctx=c.getContext('2d');ctx.fillStyle=f.bg;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);return {c,ready:true,note:'正面照片自动铺满出血画布，请核对人物裁切。'};
}
async function ytOpen(){
 const dpi=+$('dpi').value===600?600:300;
 if(!guard(project.back)||!guard(project.front))return;
 const d=document.createElement('dialog');d.className='nini-choice-dialog';d.style.cssText='width:min(960px,calc(100vw - 16px));max-width:calc(100vw - 16px);box-sizing:border-box';
 const el=(tag,txt,parent)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(parent)parent.append(e);return e};
 el('h2','映糖专用印刷',d);const toolbar=el('div','',d),area=el('div','',d),status=el('p','',d),actions=el('div','',d);toolbar.style.cssText=actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:10px 0';
 let mode='bleed',results={},files={},busy=false;const front=JSON.parse(JSON.stringify(project.front));const back=JSON.parse(JSON.stringify(project.back));
 const bleed=el('button','出血预览',toolbar),final=el('button','成品预览',toolbar);
 const both=el('button','保存正反面 PNG',actions),one=el('button','仅保存正面',actions),two=el('button','仅保存反面',actions),close=el('button','关闭',actions);close.onclick=()=>d.close();
 const crop=el('div','',d);crop.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
 const photo=front.layers.find(l=>l.type==='photo');if(photo){el('span','正面裁切调整（仅本次印刷）：',crop);for(const [label,x,y] of [['←',-12,0],['→',12,0],['↑',0,-12],['↓',0,12]]){const b=el('button',label,crop);b.onclick=()=>{if(busy)return;photo.x+=x;photo.y+=y;refresh()}}}
 function draw(){area.replaceChildren();area.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px';for(const [key,label] of [['front','正面'],['back','反面']]){const col=el('div','',area);el('b',label,col);const r=results[key];if(!r){el('p','尚未上传正面照片',col);continue}const pair=el('div','',col);pair.style.cssText=mode==='bleed'?'display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);align-items:stretch':'display:block';const wrap=el('div','',pair);wrap.style.cssText='position:relative;overflow:hidden;width:100%;aspect-ratio:'+(mode==='bleed'?'60/91':'54/85');const img=el('img','',wrap);img.src=r.c.toDataURL('image/png');img.style.cssText=mode==='bleed'?'width:100%;display:block':'position:absolute;width:111.111%;max-width:none;left:-5.5556%;top:-3.5294%';if(mode==='bleed')for(const [mm,color] of [[3,'#d44'],[6,'#388a63']]){const g=el('div','',wrap);g.style.cssText=`position:absolute;inset:${mm/91*100}% ${mm/60*100}%;border:1px dashed ${color};pointer-events:none`;} if(mode==='bleed'){const legend=el('div','',pair);legend.style.cssText='position:relative;font-size:clamp(9px,1.3vw,13px);line-height:1.3';for(const [top,inset,color,t] of [[18,2.5,'#75614e','出血区域：裁切去除'],[43,5,'#b33b3b','红线：成品边缘'],[70,10,'#28764e','绿线：安全区']]){const l=el('div',t,legend);l.style.cssText=`position:absolute;top:${top}%;left:15%;right:0;color:${color};transform:translateY(-50%)`;const line=el('div','',legend);line.style.cssText=`position:absolute;top:${top}%;right:85%;width:${15+inset*1.5}%;border-top:1px solid ${color};pointer-events:none`;const a=el('span','',line);a.style.cssText=`position:absolute;left:0;top:-4px;border-top:3px solid transparent;border-bottom:3px solid transparent;border-right:5px solid ${color}`;}} }
 if(mode==='bleed'){const legend=el('div','',area);legend.style.cssText='grid-column:1/-1;display:flex;gap:12px;flex-wrap:wrap';for(const [color,t] of [['#75614e','出血：红线外，裁切去除'],['#b33b3b','红线：54 × 85 mm 成品'],['#28764e','绿线：48 × 79 mm 安全区']]){const l=el('span',t,legend);l.style.color=color;}}
 status.textContent=`60 × 91 mm · ${dpi} DPI · 辅助线不导出。`+(results.back?.note||'')+(results.front?' '+results.front.note:'');bleed.disabled=mode==='bleed';final.disabled=mode==='final';}
 async function refresh(){busy=true;both.disabled=one.disabled=two.disabled=true;status.textContent='正在生成印刷图片…';try{results={back:await ytRender(back,dpi)};if(photo)results.front=await ytFront(front,dpi);files={};for(const [k,r] of Object.entries(results)){const blob=await new Promise((resolve,reject)=>r.c.toBlob(b=>b?resolve(b):reject(Error('PNG 生成失败')),'image/png'));files[k]=new File([await pngDpi(blob,dpi)],`NINI-${k==='front'?'正面':'反面'}-${dpi}dpi.png`,{type:'image/png'});}draw();both.disabled=one.disabled=!files.front;two.disabled=false;}catch(e){status.textContent='生成失败：'+e.message;}finally{busy=false}}
 bleed.onclick=()=>{mode='bleed';draw()};final.onclick=()=>{mode='final';draw()};
 async function save(keys){if(keys.includes('back')&&!results.back.ready&&!confirm('反面尚未通过印刷验收，确认保存试印图片？'))return;const list=keys.map(k=>files[k]).filter(Boolean);if(!list.length)return;try{if(navigator.canShare?.({files:list})){await navigator.share({files:list});return}}catch(e){if(e.name==='AbortError')return;}for(const f of list)download(f,f.name);}
 both.onclick=()=>save(['front','back']);one.onclick=()=>save(['front']);two.onclick=()=>save(['back']);document.body.append(d);d.onclose=()=>d.remove();d.showModal();await refresh();
}
$('ytPreview').onclick=ytOpen;
