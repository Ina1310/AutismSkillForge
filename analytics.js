(() => {
  const measurementId = 'G-F56R4SXLYP';
  const disabledKey = 'ga-disable-' + measurementId;
  const storageKey = 'skillforge-analytics';
  const notice = document.querySelector('[data-analytics-notice]');
  const settings = document.querySelector('[data-analytics-settings]');
  const production = location.hostname === 'autismskillforge.ru';
  let enabled = false;
  let initialized = false;
  let openedFromSettings = false;

  function enable() {
    if (!production) return;
    enabled = true;
    window[disabledKey] = false;
    if (initialized) return;
    initialized = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);
  }

  window.trackLandingEvent = (name, parameters) => {
    if (enabled) window.gtag('event', name, parameters || {});
  };

  let choice;
  try { choice = localStorage.getItem(storageKey); } catch { /* Session-only choice. */ }
  if (choice === 'on') enable();
  else if (choice !== 'off') notice.hidden = false;
  settings.hidden = false;

  settings.addEventListener('click', () => {
    openedFromSettings = true;
    notice.hidden = false;
    notice.querySelector('button').focus();
  });

  notice.querySelectorAll('[data-analytics-choice]').forEach(button => {
    button.addEventListener('click', () => {
      const value = button.dataset.analyticsChoice;
      try { localStorage.setItem(storageKey, value); } catch { /* Session-only choice. */ }
      if (value === 'on') enable();
      else {
        enabled = false;
        window[disabledKey] = true;
      }
      notice.hidden = true;
      if (openedFromSettings) settings.focus({ preventScroll: true });
      openedFromSettings = false;
    });
  });
})();
