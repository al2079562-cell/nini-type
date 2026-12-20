// Independent print preview. Never stretch edge pixels; allow explicit experimental export.
const YT_PRINT_MASTERS = {}; // template key -> full bleed image path, relative to index.html
async function ytRender(face,dpi){
 const w=Math.round(60*dpi/25.4),h=Math.round(91*dpi/25.4),c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
 const master=face.template&&YT_PRINT_MASTERS[face.template];
 if(master){
   const art=new Image();art.src=master;await art.decode();
   if(Math.abs(art.naturalWidth/art.naturalHeight-60/91)>.003)throw Error('印刷母版比例不正确');
   ctx.clearRect(0,0,w,h);ctx.drawImage(art,0,0,w,h);
   if(!face.layers.length)return {c,ready:true,note:"已直接使用印刷母版。"};
   const overlay=new Image();const clean={...face,template:null,bg:'transparent',pattern:'plain'};
   const ow=Math.round(54*dpi/25.4),oh=Math.round(85*dpi/25.4);
   overlay.src=await niniSvgUrl(scene(clean,{square:true}).replace(/<rect [^>]*fill="transparent"[^>]*>/,'').replace(/width="55mm" height="85mm"/,`width="${ow}" height="${oh}" preserveAspectRatio="none"`));await overlay.decode();
   ctx.drawImage(overlay,Math.round((w-ow)/2),Math.round((h-oh)/2),ow,oh);
   return {c,ready:true,note:'已使用独立印刷母版，请检查文字及图案安全区。'};
 }
 const im=new Image();const svg=scene(face,{square:true}).replace(/width="55mm" height="85mm"/,`width="${Math.round(48*dpi/25.4)}" height="${Math.round(48*dpi/25.4*H/W)}"`);im.src=await niniSvgUrl(svg);await im.decode();
 const photo=!face.template&&face.layers.some(l=>l.type==='photo');
 const rw=Math.round(48*dpi/25.4),rh=Math.round(rw*H/W),x=Math.round((w-rw)/2),y=Math.round((h-rh)/2);
 let ready=!face.template&&face.pattern==='plain'&&!photo, note=ready?'纯色背景：可导出，请检查文字安全区。':'此背景尚无印刷母版；当前为临时补色预览，可能出现色差、空带及圆角缺口，不建议直接正式印刷。';
 ctx.fillStyle=face.bg;ctx.fillRect(0,0,w,h);
 if(!face.template&&face.pattern==="plain"&&!photo){const flat=new Image();flat.src=await niniSvgUrl(scene(face,{square:true}).replace(/width="55mm" height="85mm"/,`width="${Math.round(54*dpi/25.4)}" height="${Math.round(85*dpi/25.4)}" preserveAspectRatio="none"`));await flat.decode();ctx.drawImage(flat,w*3/60,h*3/91,w*54/60,h*85/91);return {c,ready,note}}
 if(face.template){const art=new Image();art.src=await niniInlineAsset(CARD_ART[face.template].src);await art.decode();const t=document.createElement('canvas');t.width=128;t.height=192;const tc=t.getContext('2d');tc.drawImage(art,0,0,128,192);const p=tc.getImageData(0,0,128,192).data;let lo=[255,255,255],hi=[0,0,0],sum=[0,0,0],n=0,opaque=true;for(let j=0;j<192;j++)for(let i=0;i<128;i++){if(i>2&&i<125&&j>2&&j<189)continue;let k=(j*128+i)*4;n++;if(p[k+3]<250)opaque=false;for(let q=0;q<3;q++){lo[q]=Math.min(lo[q],p[k+q]);hi[q]=Math.max(hi[q],p[k+q]);sum[q]+=p[k+q]}}ctx.fillStyle='rgb('+sum.map(v=>Math.round(v/n)).join(',')+')';ctx.fillRect(0,0,w,h);ready=opaque&&hi.every((v,q)=>v-lo[q]<=8);if(ready)note='近纯色边缘：临时补色，仍可能存在色差，请检查后试印。';}
 ctx.drawImage(im,x,y,rw,rh);return {c,ready,note};
}

// Front photo uses the full bleed viewport, preserving the editor's photo position.
async function ytFront(face,dpi){
 const c=document.createElement('canvas');c.width=Math.round(60*dpi/25.4);c.height=Math.round(91*dpi/25.4);
 const f=JSON.parse(JSON.stringify(face)),photo=f.layers.find(l=>l.type==='photo');
 if(!photo)throw Error('请先上传正面照片');
 const a=photo.rot*Math.PI/180,co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a)),bw=550*60/54,bh=910;
 const dx=photo.x-W/2,dy=photo.y-H/2;
 photo.scale=Math.max(photo.scale,(bw*co+bh*si+2*Math.abs(dx*Math.cos(a)+dy*Math.sin(a)))/photo.w,(bw*si+bh*co+2*Math.abs(-dx*Math.sin(a)+dy*Math.cos(a)))/photo.h);
 const svg=scene(f,{bleed:true}).replace(/width="61mm" height="91mm" viewBox="[^"]+"/,`width="${c.width}" height="${c.height}" preserveAspectRatio="none" viewBox="-30.555556 -30 611.111112 910"`);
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
 const both=el('button','下载正反面 PNG',actions),one=el('button','仅下载正面',actions),two=el('button','仅下载反面',actions),close=el('button','关闭',actions);close.onclick=()=>d.close();
 const crop=el('div','',d);crop.style.cssText='display:flex;gap:6px;flex-wrap:wrap';
 const photo=front.layers.find(l=>l.type==='photo');if(photo){el('span','正面裁切调整（仅本次印刷）：',crop);for(const [label,x,y] of [['←',-12,0],['→',12,0],['↑',0,-12],['↓',0,12]]){const b=el('button',label,crop);b.onclick=()=>{if(busy)return;photo.x+=x;photo.y+=y;refresh()}}}

 const options=el('label','',toolbar),safe=document.createElement('input');
 safe.type='checkbox';options.append(safe,' 显示安全区');safe.onchange=draw;
 function draw(){
 area.replaceChildren();const full=mode==='bleed';options.hidden=!full;
 area.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px';
 for(const [key,title] of [['front','正面'],['back','反面']]){
 const col=el('div','',area);el('b',title,col);const r=results[key];
 if(!r){el('p','尚未上传正面照片',col);continue}
 const wrap=el('div','',col);wrap.style.cssText='position:relative;overflow:hidden;width:100%;margin-top:6px;aspect-ratio:'+(full?'60/91':'54/85;border-radius:4.62963% / 2.94118%');
 const img=el('img','',wrap);img.alt=title;img.src=r.c.toDataURL('image/png');
 img.style.cssText='display:block;position:absolute;height:auto;max-width:none;'+(full?'width:100%;inset:0':'width:111.111111%;left:-5.555556%;top:-3.529412%');
 if(full){
 const layer=el('div','',wrap),id='red'+key;layer.style.cssText='position:absolute;inset:0;pointer-events:none';
 layer.innerHTML='<svg width="100%" height="100%" viewBox="0 0 60 91" preserveAspectRatio="none"><defs><pattern id="'+id+'" patternUnits="userSpaceOnUse" width="2.3" height="2.3"><path d="M0 2.3L2.3 0" stroke="#ef345b" stroke-width=".24"/></pattern></defs><path fill="url(#'+id+')" fill-rule="evenodd" d="M0 0H60V91H0Z M5.5 3H54.5Q57 3 57 5.5V85.5Q57 88 54.5 88H5.5Q3 88 3 85.5V5.5Q3 3 5.5 3Z"/><rect x="3" y="3" width="54" height="85" rx="2.5" fill="none" stroke="#ef345b" stroke-width=".18" stroke-dasharray="1 .6"/>'+(safe.checked?'<rect x="6" y="6" width="48" height="79" fill="none" stroke="#18764e" stroke-width=".22" stroke-dasharray="1 .6"/>':'')+'</svg>';
 }}
 const legend=el('div',full?'红色斜线为四周 3 mm 出血，裁后保留 54 × 85 mm。'+(safe.checked?'绿线内为建议安全区 48 × 79 mm，绿线外到红线之间正常保留。':''):'模拟成品 54 × 85 mm · 圆角 2.5 mm',area);legend.style.gridColumn='1/-1';
 status.textContent=`下载尺寸 60 × 91 mm · ${dpi} DPI · 辅助线不导出。`+(results.back?.note||'')+(results.front?' '+results.front.note:'');bleed.disabled=mode==='bleed';final.disabled=mode==='final';}
 async function refresh(){busy=true;both.disabled=one.disabled=two.disabled=true;status.textContent='正在生成印刷图片…';try{results={back:await ytRender(back,dpi)};if(photo)results.front=await ytFront(front,dpi);files={};for(const [k,r] of Object.entries(results)){const blob=await new Promise((resolve,reject)=>r.c.toBlob(b=>b?resolve(b):reject(Error('PNG 生成失败')),'image/png'));files[k]=new File([await pngDpi(blob,dpi)],`NINI-${k==='front'?'正面':'反面'}-${dpi}dpi.png`,{type:'image/png'});}draw();both.disabled=one.disabled=!files.front;two.disabled=false;}catch(e){status.textContent='生成失败：'+e.message;}finally{busy=false}}
 bleed.onclick=()=>{mode='bleed';draw()};final.onclick=()=>{mode='final';draw()};
 async function save(keys){if(keys.includes('back')&&!results.back.ready&&!confirm('反面尚未通过印刷验收，确认保存试印图片？'))return;const list=keys.map(k=>files[k]).filter(Boolean);if(!list.length)return;for(const f of list)download(f,f.name);}
 both.onclick=()=>save(['front','back']);one.onclick=()=>save(['front']);two.onclick=()=>save(['back']);document.body.append(d);d.onclose=()=>d.remove();d.showModal();await refresh();
}
$('ytPreview').onclick=ytOpen;

;(()=>{
const cards={"card01":{"name":"黑底银雕花","src":"assets/images/98ab01.webp","thumb":"assets/images/98ac01.webp"},"card02":{"name":"薄荷复古雕花","src":"assets/images/98ab02.webp","thumb":"assets/images/98ac02.webp"},"card03":{"name":"身份认证","src":"assets/images/98ab03.webp","thumb":"assets/images/98ac03.webp"},"card04":{"name":"学员档案","src":"assets/images/98ab04.webp","thumb":"assets/images/98ac04.webp"},"card05":{"name":"Christmas Kai","src":"assets/images/98ab05.webp","thumb":"assets/images/98ac05.webp"},"card06":{"name":"圣诞雪夜","src":"assets/images/98ab06.webp","thumb":"assets/images/98ac06.webp"},"card07":{"name":"许愿柳 · 奶白","src":"assets/images/98ab07.webp","thumb":"assets/images/98ac07.webp"},"card08":{"name":"许愿柳 · 黄色","src":"assets/images/98ab08.webp","thumb":"assets/images/98ac08.webp"},"card09":{"name":"故障像素","src":"assets/images/98ab09.webp","thumb":"assets/images/98ac09.webp"},"card10":{"name":"WAKING UP THE CITY","src":"assets/images/98ab10.webp","thumb":"assets/images/98ac10.webp"},"card11":{"name":"Kaion","src":"assets/images/98ab11.webp","thumb":"assets/images/98ac11.webp"},"card12":{"name":"ONLY-KAI","src":"assets/images/98ab12.webp","thumb":"assets/images/98ac12.webp"},"card13":{"name":"妮妮小票","src":"assets/images/98ab13.webp","thumb":"assets/images/98ac13.webp"},"card14":{"name":"小熊头蝴蝶结","src":"assets/images/98ab14.webp","thumb":"assets/images/98ac14.webp"},"card15":{"name":"粉格樱桃蛋糕","src":"assets/images/98ab15.webp","thumb":"assets/images/98ac15.webp"},"card16":{"name":"星星留白","src":"assets/images/98ab16.webp","thumb":"assets/images/98ac16.webp"},"card17":{"name":"蓝色手绘布丁","src":"assets/images/98ab17.webp","thumb":"assets/images/98ac17.webp"},"card18":{"name":"Starry Skies","src":"assets/images/98ab18.webp","thumb":"assets/images/98ac18.webp"},"card19":{"name":"樱桃蝴蝶结","src":"assets/images/98ab19.webp","thumb":"assets/images/98ac19.webp"},"card20":{"name":"小熊麦克风","src":"assets/images/98ab20.webp","thumb":"assets/images/98ac20.webp"},"card21":{"name":"蓝印妮妮","src":"assets/images/98ab21.webp","thumb":"assets/images/98ac21.webp"},"card22":{"name":"草莓格纹","src":"assets/images/98ab22.webp","thumb":"assets/images/98ac22.webp"},"card23":{"name":"星星 1","src":"assets/images/98ab23.webp","thumb":"assets/images/98ac23.webp"},"card24":{"name":"星星 2","src":"assets/images/98ab24.webp","thumb":"assets/images/98ac24.webp"},"card25":{"name":"星星 3","src":"assets/images/98ab25.webp","thumb":"assets/images/98ac25.webp"},"card26":{"name":"星星 4","src":"assets/images/98ab26.webp","thumb":"assets/images/98ac26.webp"},"card27":{"name":"星星 5","src":"assets/images/98ab27.webp","thumb":"assets/images/98ac27.webp"},"card28":{"name":"星星 6","src":"assets/images/98ab28.webp","thumb":"assets/images/98ac28.webp"},"card29":{"name":"星星 7","src":"assets/images/98ab29.webp","thumb":"assets/images/98ac29.webp"},"card30":{"name":"星星 8","src":"assets/images/98ab30.webp","thumb":"assets/images/98ac30.webp"},"card31":{"name":"星星 9","src":"assets/images/98ab31.webp","thumb":"assets/images/98ac31.webp"},"card32":{"name":"KAI黑桃","src":"assets/images/98ab32.webp","thumb":"assets/images/98ac32.webp"},"card33":{"name":"妮妮邮票","src":"assets/images/98ab33.webp","thumb":"assets/images/98ac33.webp"},"card34":{"name":"粉格小熊松饼","src":"assets/images/98ab34.webp","thumb":"assets/images/98ac34.webp"},"card35":{"name":"浅蓝跃兔","src":"assets/images/98ab35.webp","thumb":"assets/images/98ac35.webp"},"card36":{"name":"My Soft Daydreams","src":"assets/images/98ab36.webp","thumb":"assets/images/98ac36.webp"},"card37":{"name":"复古蓝星月","src":"assets/images/98ab37.webp","thumb":"assets/images/98ac37.webp"}};
cards.card38={name:'The Bear',src:'assets/images/98ab38.webp',thumb:'assets/images/98ac38.webp'};
const extras=[
 ['#fafafa','#696969',false],['#fcebd0','#476b93',true],['#fce0e6','#387668',true],['#e0eefb','#916943',true],['#fbf1f4','#4c7971',true],['#617798','#ffdb9d',true],['#ef921e','#573019',false]
];
for(const [key,meta] of Object.entries(cards)){
 const n=Number(key.slice(4));
 if(n<=31)Object.assign(CARD_ART[key],{src:meta.src,thumb:meta.thumb});
 else{
 const [bg,ink,logo]=extras[n-32];
 CARD_ART[key]={...meta,bg,fill:ink,outline:ink,logo,bottom:6,colors:[bg,ink,'#ffffff','#262123']};
 }
 YT_PRINT_MASTERS[key]='assets/print98/'+key.slice(4)+'.png';
}
CARD_GROUPS[0][1].push('card32','card33','card35','card36','card37','card38');
CARD_GROUPS[2][1].push('card34');
const original=makeTemplate;
makeTemplate=function(key){
 const face=original(key);
 const move={card02:[665,1],card06:[795,.72],card10:[766,.64],card15:[787,.78],card22:[791,.66]}[key];if(move){const logo=face.layers.find(t=>t.key==='exol');if(logo)[logo.y,logo.scale]=move;}
 if(['card33','card34','card35','card36','card37'].includes(key)){
 const l=face.layers.find(v=>v.key==='exol');
 if(l){l.scale=key==='card34'?.66:.79;
 if(key==='card34')l.y=788;
 if(key==='card36')l.y=703;}
 }
 return face;
};
drawTemplates();
})();
