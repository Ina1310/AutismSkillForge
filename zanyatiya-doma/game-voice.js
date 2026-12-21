'use strict';
window.GameVoice=(()=>{
  const voice=new Audio();voice.preload='auto';
  let token=0;
  function stop(){token++;voice.onended=null;voice.onerror=null;voice.pause()}
  function play(name,fallback){
    stop();
    const current=token;
    let notified=false;
    const error=()=>{if(!notified&&current===token){notified=true;if(fallback)fallback()}};
    voice.onerror=error;voice.src='media/voice/'+name+'.mp3';voice.play().catch(error);
    return voice;
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-game-voice]');
    if(b)play(b.dataset.gameVoice);
  });
  window.addEventListener('pagehide',stop);
  return {play,stop};
})();
