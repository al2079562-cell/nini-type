(()=>{
const id=x=>document.getElementById(x)
const share=document.createElement('button');share.textContent='分享 / 存图';share.className='primary';share.id='toPhone';id('previewShowcase').before(share)
share.onclick=()=>exportShowcase(previewProject,share,true)
window.phonePic=(blob,name)=>{
const d=document.createElement('dialog');d.className='photoDialog'
d.innerHTML='<b>双面展示图</b><img><p>长按图片可尝试存入相册</p><button class="primary">系统分享</button> <button>下载 PNG</button> <button>关闭</button>'
document.body.append(d)
let file=new File([blob],name,{type:'image/png'}),url=URL.createObjectURL(blob),[send,dl,close]=d.querySelectorAll('button'),msg=d.querySelector('p')
d.querySelector('img').src=url
let ok=false;try{ok=!!navigator.share&&!!navigator.canShare?.({files:[file]})}catch{}
if(!ok){send.hidden=true;msg.textContent='当前浏览器不支持直接分享图片，可长按存图或下载 PNG。'}
else msg.textContent='点系统分享，选择微信或存储图像。也可以长按图片。'
send.onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')msg.textContent='分享未完成，请长按图片存图或下载 PNG。'}}
dl.onclick=()=>download(blob,name);close.onclick=()=>d.close();d.onclose=()=>{URL.revokeObjectURL(url);d.remove()};d.showModal()
}
})()
