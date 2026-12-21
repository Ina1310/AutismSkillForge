'use strict';
(()=>{
const $=s=>document.getElementById('yn-'+s), dialog=$('dialog'), launch=$('start');
const stage=$('stage'), next=$('next'), status=$('status'), yes=$('yes'), no=$('no'), track=new Audio();
const root=document.documentElement;track.preload='auto';
const names={apple:'Красное яблоко',ball:'Футбольный мяч',house:'Синий домик'};
const keys=Object.keys(names);let deck=[],i=0,j=0,timer=0,locked=true,previous='',run=0;
const mix=arr=>{const a=[...arr];for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
function newDeck(first){
 const order=first?['apple',...mix(['ball','house'])]:mix(keys), yesFirst=first?1:Math.floor(Math.random()*3);
 return order.map((k,index)=>[k,index===yesFirst?[k]:[mix(keys.filter(x=>x!==k))[0],k]]);
}
function quiet(){track.onended=null;track.onerror=null;track.pause()}
function say(key,finished){
 quiet();
 let once=false;const finish=()=>{if(!once){once=true;if(finished)finished()}};
 track.onended=finish;track.onerror=finish;
 track.src='media/voice/'+key+'.mp3';track.play().catch(finish);
}
function setImage(el,k,side){el.src='media/puzzle-'+k+'.webp';el.alt=side+': '+names[k].toLowerCase()}
function show(){
 const [a,offers]=deck[i],b=offers[j];stage.className='yn-stage';
 setImage($('left'),a,'Левая половинка');setImage($('right'),b,'Правая половинка');
 $('count').textContent=(deck.slice(0,i).reduce((n,d)=>n+d[1].length,0)+j+1)+' из 5';
 $('intro').hidden=true;$('pair').hidden=false;
 yes.hidden=no.hidden=false;yes.disabled=no.disabled=false;locked=false;next.hidden=true;status.textContent='';
 say('yes-question');
}
function start(first,withIntro=false){
 clearTimeout(timer);const token=++run;quiet();
 for(let k=0;k<9;k++){deck=newDeck(first);if(JSON.stringify(deck)!==previous)break}
 previous=JSON.stringify(deck);i=j=0;
 if(!withIntro){show();return}
 locked=true;stage.className='yn-stage';$('intro').hidden=false;$('pair').hidden=true;
 $('count').textContent='';status.textContent='';yes.hidden=no.hidden=next.hidden=true;
 say('yes-intro',()=>{if(token===run&&dialog.open)show()});
}
function answer(choice){
 if(locked||!dialog.open)return;
 const [a,offers]=deck[i],same=a===offers[j];
 if(choice!==same){status.textContent='Посмотри ещё раз на обе половинки.';return}
 locked=true;yes.disabled=no.disabled=true;quiet();
 if(same){
  stage.classList.add('join');status.textContent='Да, подходит!';
  next.textContent=i===deck.length-1?'Сыграть ещё раз':'Продолжить';
  next.hidden=false;next.focus({preventScroll:true});
 }else{
  stage.classList.add('reject');status.textContent='Нет, не подходит.';
  const token=run;timer=setTimeout(()=>{if(token===run&&dialog.open){j++;show();maybeFocus(false)}},650);
 }
}
function maybeFocus(choice){if(!matchMedia('(pointer:coarse)').matches)(choice?yes:no).focus({preventScroll:true})}
launch.onclick=()=>{dialog.showModal();root.classList.add('yn-playing');start(!previous,true)};
dialog.addEventListener('close',()=>{run++;locked=true;clearTimeout(timer);quiet();root.classList.remove('yn-playing');launch.focus({preventScroll:true})});
yes.onclick=()=>answer(true);no.onclick=()=>answer(false);
next.onclick=()=>{if(i===deck.length-1)start(false);else{i++;j=0;show()}maybeFocus(true)};
for(const k of keys){const a=new Image();a.src='media/puzzle-'+k+'.webp'}
})();
