'use strict';
(()=>{
 const modal=document.getElementById('gm-dialog'), start=document.getElementById('gm-start');
 if(!modal||!start)return;
 const frame=document.getElementById('gm-fit'), body=document.getElementById('gm-body');
 const root=document.documentElement;
 let job=0,last=1,fitW=0,sizing=false;
 function fit(){
  if(!modal.open||!frame.clientWidth||!frame.clientHeight)return;
  const width=Math.min(frame.clientWidth,parseInt(getComputedStyle(modal).getPropertyValue('--game-max'))||860);
  if(width!==fitW){fitW=width;body.style.width=width+'px'}
  const natural=body.scrollHeight;
  const k=Math.min(1,(frame.clientHeight-2)/Math.max(1,natural),(frame.clientWidth-1)/Math.max(1,body.scrollWidth));
  const q=Math.max(.05,Math.floor(k*1000)/1000);
  if(q!==last){last=q;body.style.zoom=String(q)}
 }
 function requestFit(){
  if(!modal.open||sizing)return;
  sizing=true;job=requestAnimationFrame(()=>{sizing=false;fit()});
 }
 const open=()=>{
  if(modal.open)return;
  modal.showModal();root.classList.add('gm-playing');
  last=1;fitW=0;body.style.zoom='1';fit();requestFit();
  const intro=modal.dataset.intro, prompt=modal.dataset.prompt;
  if(intro)GameVoice.play(intro);
  else if(prompt)document.getElementById(prompt)?.click();
 };
 start.addEventListener('click',open);
 modal.addEventListener('close',()=>{
  cancelAnimationFrame(job);sizing=false;GameVoice.stop();root.classList.remove('gm-playing');
  start.focus({preventScroll:true});
 });
 window.GameModal={isOpen:()=>modal.open};
 if(window.ResizeObserver){const ro=new ResizeObserver(requestFit);ro.observe(frame);ro.observe(body)}
 const mo=new MutationObserver(requestFit);mo.observe(body,{childList:true,attributes:true,characterData:true,subtree:true});
 window.addEventListener('resize',requestFit);window.visualViewport?.addEventListener('resize',requestFit);
 document.fonts?.ready.then(requestFit);
})();
