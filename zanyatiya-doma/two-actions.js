(() => {
 const $=id=>document.getElementById(id), board=$('sc-board'), req=$('sc-prompt'), msg=$('sc-status'), next=$('sc-next');
 const items={bed:'Кровать',apple:'Яблоко',car:'Машинка',doll:'Кукла',bear:'Мишка',cat:'Кот'};
 const objects=['bed','apple','car'], actors=['doll','bear','cat'];
 const trials=[
  {prompt:'Кукла спит на кровати, а мишка ест яблоко.', pairs:[['doll','bed'],['bear','apple']]},
  {prompt:'Кот едет на машине, а кукла ест яблоко.', pairs:[['cat','car'],['doll','apple']]},
  {prompt:'Мишка спит на кровати, а кот ест яблоко.', pairs:[['bear','bed'],['cat','apple']]},
  {prompt:'Кукла едет на машине, а кот спит на кровати.', pairs:[['doll','car'],['cat','bed']]}
 ];
 let deck=[],i=0,played=false,solved=0,selected=null,gesture=null,ghost=null,skipClickUntil=0,objectsBefore=[],actorsBefore=[];
 const art=k=>'media/sc-'+k+'.webp';
 function mix(xs){xs=[...xs];for(let n=xs.length-1;n>0;n--){let k=Math.floor(Math.random()*(n+1));[xs[n],xs[k]]=[xs[k],xs[n]]}return xs}
 function changed(xs,before){let r=mix(xs);if(r.join()===before.join())r.push(r.shift());return r}
 function image(k,cls=''){let img=document.createElement('img');img.src=art(k);img.alt='';img.draggable=false;img.className=cls;return img}
 function tile(k){
  const b=document.createElement('button');b.type='button';b.className='scene-tile';
  b.dataset.item=k;b.setAttribute('aria-label',items[k]);b.setAttribute('aria-pressed','false');b.append(image(k));return b;
 }
 function clear(){if(selected){selected.classList.remove('selected');selected.setAttribute('aria-pressed','false')}selected=null}
 function open(force=false){const shown=force||req.hidden;req.hidden=!shown;$('sc-text').setAttribute('aria-expanded',String(shown));if(shown)played=true}
 function draw(){GameVoice.stop();
  solved=0;played=false;clear();msg.textContent='';next.hidden=true;req.hidden=true;
  $('sc-text').setAttribute('aria-expanded','false');
  req.textContent=deck[i].prompt;$('sc-count').textContent=(i+1)+' из '+deck.length;
  objectsBefore=changed(objects,objectsBefore);actorsBefore=changed(actors,actorsBefore);
  $('sc-objects').replaceChildren(...objectsBefore.map(tile));$('sc-actors').replaceChildren(...actorsBefore.map(tile));
  const cells=Array.from({length:2},()=>{const s=document.createElement('div');s.className='scene-result empty';s.textContent='Место для сценки';return s});
  $('sc-results').replaceChildren(...cells);
 }
 function reset(first=false){const prev=deck.map(r=>r.prompt).join('|');deck=first?[trials[0],...mix(trials.slice(1))]:mix(trials);if(deck.map(r=>r.prompt).join('|')===prev)deck.push(deck.shift());i=0;draw()}
 function present(person,obj){
  const n=$('sc-results').children[solved];
  n.className='scene-result complete';
  const label=items[person]+': '+({bed:'спит на кровати',apple:'ест яблоко',car:'едет на машине'}[obj]);
  const scene=document.createElement('img');
  scene.src='media/scene-'+person+'-'+obj+'.webp';scene.alt=label;scene.draggable=false;
  n.replaceChildren(scene);
 }
 function choose(b){
  if(b.disabled||solved===2)return;
  if(!played){msg.textContent='Сначала послушай просьбу.';return}
  const prev=selected;
  board.querySelectorAll('.bad').forEach(x=>x.classList.remove('bad'));
  if(!prev||prev===b||objects.includes(prev.dataset.item)===objects.includes(b.dataset.item)){
   clear();if(prev!==b){selected=b;b.classList.add('selected');b.setAttribute('aria-pressed','true')}return;
  }
  connect(prev,b);
 }
 function connect(x,y){
  if(!played){msg.textContent='Сначала послушай просьбу.';return}
  if(!x||!y||x.disabled||y.disabled||solved===2||x===y)return;
  const xObj=objects.includes(x.dataset.item),yObj=objects.includes(y.dataset.item);
  if(xObj===yObj){msg.textContent='Соедини предмет и героя.';return}
  const [ob,ac]=xObj?[x,y]:[y,x],obKey=ob.dataset.item,acKey=ac.dataset.item;
  board.querySelectorAll('.bad').forEach(b=>b.classList.remove('bad'));
  if(!deck[i].pairs.some(([a,o])=>a===acKey&&o===obKey)){
   x.classList.add('bad');y.classList.add('bad');msg.textContent='Этой пары нет в просьбе. Попробуй ещё.';clear();return;
  }
  present(acKey,obKey);solved++;clear();
  for(const b of [ob,ac]){b.disabled=true;b.classList.add('matched')}
  if(solved===2){
   board.querySelectorAll('button').forEach(b=>b.disabled=true);
   const last=i===deck.length-1;msg.textContent=last?'Готово! Все сценки собраны.':'Обе сценки готовы!';
   next.textContent=last?'Сыграть ещё раз':'Следующая просьба';next.hidden=false;
  }else msg.textContent='Теперь собери вторую сценку.';
 }
 board.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.scene-tile');
  if(!b||b.disabled||e.button!==0||gesture)return;
  e.preventDefault();gesture={b,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  try{board.setPointerCapture(e.pointerId)}catch{}
 });
 board.addEventListener('pointermove',e=>{
  if(gesture?.id!==e.pointerId)return;
  gesture.moved ||= Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>7;
  if(!gesture.moved||!played)return;
  if(!ghost){ghost=image(gesture.b.dataset.item,'scene-ghost');(document.getElementById('gm-dialog')||document.body).append(ghost)}
  ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
 });
 function end(e){
  if(gesture?.id!==e.pointerId)return;
  const g=gesture;gesture=null;ghost?.remove();ghost=null;
  if(e.type!=='pointerup')return;
  skipClickUntil=performance.now()+450;
  if(!g.moved){choose(g.b);return}
  if(!played){msg.textContent='Сначала послушай просьбу.';return}
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.scene-tile');
  if(target)connect(g.b,target);
 }
 for(const kind of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(kind,end);
 board.addEventListener('click',e=>{
  const b=e.target.closest('.scene-tile');
  if(b&&(e.detail===0||performance.now()>=skipClickUntil))choose(b);
 });
 $('sc-text').onclick=()=>open();
 $('sc-hear').onclick=()=>{
  if(solved===2)return;
  played=true;GameVoice.play(deck[i].pairs[0].join('-'),()=>open(true));
 };
 next.onclick=()=>{if(i+1===deck.length)reset();else{i++;draw()}$('sc-hear').focus({preventScroll:true});if(window.GameModal?.isOpen())$('sc-hear').click();};
 for(const trial of trials)for(const [person,obj] of trial.pairs){
  const pic=new Image();pic.src='media/scene-'+person+'-'+obj+'.webp';
 }
 reset(true);
})();
