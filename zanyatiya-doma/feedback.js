(() => {
  const root = document.querySelector('[data-article]');
  if (!root) return;
  const key = 'asf-article-preview-v1:' + root.dataset.article;
  const votes = [...root.querySelectorAll('[data-vote]')];
  const voteStatus = root.querySelector('[data-vote-status]');
  let vote;
  try { vote = JSON.parse(localStorage.getItem(key) || '{}')?.vote; } catch {}
  const paint = () => votes.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.vote === vote)));
  paint();
  if (votes.some(btn => btn.dataset.vote === vote)) voteStatus.textContent = 'Вы уже оценили статью. Оценку можно изменить.';
  for (const btn of votes) btn.addEventListener('click', () => {
    vote = btn.dataset.vote;
    let stored = false;
    try { localStorage.setItem(key, JSON.stringify({vote})); stored = true; } catch {}
    paint();
    voteStatus.textContent = stored ? 'Спасибо! Оценка сохранена в этом браузере.' : 'Спасибо! Оценка отмечена до закрытия страницы.';
  });

  const game = root.querySelector('#mini-game');
  const header = document.querySelector('.site-header');
  if (!game || !header) return;
  const scene = game.querySelector('.room,.w-board,.choices,.demo-stage');
  let frame;
  function fit() {
    const headerHeight = header.getBoundingClientRect().height;
    const viewport = Math.min(window.innerHeight, window.visualViewport?.height || window.innerHeight);
    game.style.setProperty('--site-head', Math.ceil(headerHeight) + 'px');
    if (!scene || !scene.getClientRects().length) return;
    // Collapse just the stage temporarily to measure the remaining in-flow controls.
    game.style.setProperty('--art-scene-height', '0px');
    const shell = game.getBoundingClientRect().height - scene.getBoundingClientRect().height;
    // Reserve space for the next round's prompt/feedback without shrinking mid-tap.
    const reserve = root.dataset.article === 'reading-phrases' ? 78 :
      root.dataset.article === 'two-step-pour' ? 23 : root.dataset.article === 'reading-words' ? 0 : 5;
    game.style.setProperty('--art-scene-height', Math.max(0, Math.floor(viewport-headerHeight-13-shell-reserve)) + 'px');
  }
  function queue(){ cancelAnimationFrame(frame); frame=requestAnimationFrame(fit); }
  window.addEventListener('resize',queue);
  window.visualViewport?.addEventListener('resize',queue);
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(header);
  queue();
  root.querySelectorAll('a[href="#mini-game"]').forEach(link => link.addEventListener('click', e => {
    e.preventDefault();
    fit();
    if (location.hash !== '#mini-game') history.pushState(null,'','#mini-game');
    game.focus({preventScroll:true});
    game.scrollIntoView({block:'start'});
  }));
  if(location.hash === '#mini-game') window.addEventListener('load', () => { fit(); game.scrollIntoView({block:'start'}); }, {once:true});
})();
