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
async function ytOpen(){if(!guard(current()))return;try{const dpi=+$('dpi').value===600?600:300;const {c,ready,note}=await ytRender(current(),dpi);const d=document.createElement('dialog');d.className='nini-choice-dialog';const title=document.createElement('h2');title.textContent='映糖裁切预览';const wrap=document.createElement('div');wrap.style.cssText='position:relative;width:min(100%,300px);margin:auto';const img=document.createElement('img');img.src=c.toDataURL();img.style.cssText='width:100%;display:block';wrap.append(img);for(const [mm,color] of [[3,'#d44'],[6,'#388a63']]){const g=document.createElement('div');g.style.cssText=`position:absolute;inset:${mm/91*100}% ${mm/60*100}%;border:1px dashed ${color};pointer-events:none;`;wrap.append(g)}const layout=document.createElement('div');layout.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px';wrap.style.margin='0';wrap.style.flex='0 1 300px';layout.append(wrap);const legend=document.createElement('div');legend.className='yt-legend';legend.style.cssText='flex:0 1 180px;display:grid;gap:14px;font-size:13px;line-height:1.5';legend.innerHTML='<div style="color:#75614e"><b>出血区域</b><br>红线外侧，背景需铺满，裁切时可能去除。</div><div style="color:#b33b3b"><b>红线 · 裁切线</b><br>成品边缘 54 × 85 mm。</div><div style="color:#28764e"><b>绿线 · 安全线</b><br>48 × 79 mm，重要文字和图案建议放在线内。</div>';layout.append(legend);const info=document.createElement('p');info.textContent='60 × 91 mm · 红线54 × 85 mm · 绿线48 × 79 mm。辅助线不导出。'+note;const save=document.createElement('button');save.textContent='下载印刷 PNG';save.textContent=ready?'下载印刷 PNG':'下载试印 PNG';save.onclick=async()=>{if(!ready&&!confirm('当前背景未经印刷验收，可能有接缝或色差。确认下载试印 PNG？'))return;try{const b=await new Promise(r=>c.toBlob(r,'image/png'));download(await pngDpi(b,dpi),'NINI-'+side+'-yingtang-'+dpi+'dpi.png')}catch(e){toast('导出失败：'+e.message)}};const close=document.createElement('button');close.textContent='关闭';close.onclick=()=>d.close();d.append(title,layout,info,save,close);document.body.append(d);d.onclose=()=>d.remove();d.showModal()}catch(e){toast('印刷预览失败：'+e.message)}}
$('ytPreview').onclick=ytOpen;
