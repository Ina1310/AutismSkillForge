(() => {
  const host = 'autismskillforge.ru', id = 'G-F56R4SXLYP';
  if (location.hostname !== host || !location.pathname.startsWith('/zanyatiya-doma/')) return;
  const notice = document.querySelector('[data-analytics-notice]');
  const settings = document.querySelector('[data-analytics-settings]');
  const key = 'skillforge-analytics', disabled = 'ga-disable-' + id;
  const page = document.querySelector('[data-article]')?.dataset.article || 'catalog';
  const games = {
    'reading-words': '#replay',
    'reading-phrases': '#finished',
    'ask-for-help': '#next',
    'two-step-pour': '#wsummary',
    'two-toys': '#cups-next',
    'two-actions': '#sc-next',
    'yes-no': '#yn-next'
  };
  const slug = Object.hasOwn(games, page) ? page : 'catalog';
  const params = new URLSearchParams(location.search);
  const safe = new URL(location.pathname, location.origin);
  if (params.get('utm_source') === 'instagram' && params.get('utm_medium') === 'social' &&
      params.get('utm_campaign') === 'home_practice_week1') {
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) safe.searchParams.set(k, params.get(k));
    const content = params.get('utm_content');
    if (['help_reel', 'words_reel', 'phrases_reel', 'water_reel'].includes(content)) safe.searchParams.set('utm_content', content);
  }
  let enabled = false, configured = false, seen = false, started = false, sentVote = false;
  window[disabled] = true;
  function emit(name, data={}) {
    if (enabled && typeof window.gtag === 'function')
      window.gtag('event', name, {page_location: safe.href, article_slug:slug, ...data});
  }
  function apply(choice) {
    enabled = choice === 'on';
    window[disabled] = !enabled;
    if (!enabled) {started=false;return}
    if (!configured) {
      configured = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function(){window.dataLayer.push(arguments)};
      window.gtag('js',new Date());
      window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
        page_location:safe.href,page_referrer:document.referrer ? new URL(document.referrer).origin : ''});
      const tag=document.createElement('script');
      tag.async=true;
      tag.src='https://www.googletagmanager.com/gtag/js?id='+id;
      document.head.append(tag);
    }
    if (!seen) {seen=true;emit('page_view')}
  }
  function start() {if(enabled&&!started){started=true;emit('home_demo_start')}}
  function complete() {if(enabled&&started){emit('home_demo_complete');started=false}}
  let choice;
  try {choice=localStorage.getItem(key)} catch {}
  apply(choice);
  notice.hidden=choice==='on'||choice==='off';
  settings.hidden=false;
  settings.addEventListener('click',()=>{notice.hidden=false;notice.querySelector('button').focus()});
  notice.querySelectorAll('[data-analytics-choice]').forEach(button=>button.addEventListener('click',()=>{
    const value=button.dataset.analyticsChoice;
    try{localStorage.setItem(key,value)}catch{}
    apply(value);notice.hidden=true;
  }));
  if (games[slug]) {
    const game = document.querySelector('#mini-game');
    game?.addEventListener('click', e => {
      const launch=e.target.closest('#gm-start,#yn-start');
      const reset=e.target.closest('#replay,#again,#wrepeat,#next,#cups-next,#sc-next,#yn-next');
      if(launch || (reset && (['replay','again','wrepeat'].includes(reset.id) || reset.textContent.trim()==='Сыграть ещё раз'))) start();
    },true);
    const marker=document.querySelector(games[slug]);
    const dialog=game?.querySelector('dialog');
    if(marker) new MutationObserver(()=>{
      if(!dialog?.open || marker.hidden)return;
      if(['next','cups-next','sc-next','yn-next'].includes(marker.id) && marker.textContent.trim()!=='Сыграть ещё раз')return;
      complete();
    }).observe(marker,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:true});
    dialog?.addEventListener('close',()=>{started=false});
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a && a.hostname==='apps.apple.com')emit('home_app_store_click');
    if(a && a.hostname===host && (a.classList.contains('app-more') || (slug==='catalog' && a.classList.contains('art-action') && a.pathname==='/' && a.hash==='#about')))emit('home_project_click');
    const button=e.target.closest('[data-vote]');
    if(button&&enabled&&!sentVote){
      const useful=button.dataset.vote;
      if(useful==='yes'||useful==='no'){sentVote=true;emit('home_article_vote',{useful});}
    }
  },true);
})();
