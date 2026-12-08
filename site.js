const media = file => 'media/' + file;
const reading = [
  { prompt: 'Синий мяч', audio: 'demo-ball.mp3', choices: [['Синяя рыба', 'demo-ball-2.webp'], ['Синий мяч', 'demo-ball-1.webp'], ['Чёрный мяч', 'demo-ball-3.webp']], correct: 1 },
  { prompt: 'Жёлтая рыба', audio: 'reading-yellow-fish.mp3', choices: [['Жёлтая рыба', 'reading-yellow-fish-correct.webp'], ['Жёлтый дом', 'reading-yellow-fish-other-1.webp'], ['Чёрная рыба', 'reading-yellow-fish-other-2.webp']], correct: 0 },
  { prompt: 'Толстый кот', audio: 'reading-cat.mp3', choices: [['Толстая мышка', 'reading-cat-other-1.webp'], ['Худой кот', 'reading-cat-other-2.webp'], ['Толстый кот', 'reading-cat-correct.webp']], correct: 2 },
  { prompt: 'Дедушка читает', audio: 'reading-grandpa.mp3', choices: [['Кузнечик читает', 'reading-grandpa-other-2.webp'], ['Дедушка читает', 'reading-grandpa-correct.webp'], ['Дедушка пьёт', 'reading-grandpa-other-1.webp']], correct: 1 }
];
const yesNo = [
  { prompt: 'Голубь умеет летать в небе?', picture: 'Голубь в небе', id: 2, correct: 0 },
  { prompt: 'Костёр холодный?', picture: 'Горящий костёр', id: 11, correct: 1 },
  { prompt: 'Это фрукт?', picture: 'Персик', id: 24, correct: 0 },
  { prompt: 'Доктор выращивает морковь?', picture: 'Доктор', id: 53, correct: 1 }
];
const categories = [
  ['Фрукты', 'demo-fruit-box.webp'], ['Домашние животные', 'sort-farm-slot.webp'], ['Одежда', 'sort-clothes-slot.webp']
];
const sorting = [
  { picture: ['Бананы', 'demo-banana.webp'], correct: 0 },
  { picture: ['Лошадь', 'sort-horse.webp'], correct: 1 },
  { picture: ['Джинсы', 'sort-jeans.webp'], correct: 2 },
  { picture: ['Груша', 'sort-pear.webp'], correct: 0 }
];
const modes = {
  reading: { instruction: 'Прочитай и выбери картинку', rounds: reading },
  'yes-no': { instruction: 'Послушай или прочитай вопрос и выбери ответ', rounds: yesNo },
  sorting: { instruction: 'Перетащи карточку в подходящий слот', rounds: sorting }
};
const modeOrder = Object.keys(modes);

const exercise = document.querySelector('[data-exercise]');
const body = exercise.querySelector('[data-body]');
const finish = exercise.querySelector('[data-finish]');
const modeButtons = [...exercise.querySelectorAll('[data-game]')];
const step = exercise.querySelector('[data-step]');
const prompt = exercise.querySelector('[data-prompt]');
const instruction = exercise.querySelector('.instruction');
const answers = exercise.querySelector('[data-answers]');
const feedback = exercise.querySelector('[data-feedback]');
const listen = exercise.querySelector('[data-listen]');
const tray = exercise.querySelector('[data-tray]');
const progress = exercise.querySelector('[data-progress]');
const audio = new Audio();
audio.preload = 'none';

let mode = 'reading';
let solved = false;
let pendingAdvance;
let demoStarted = false;
const completed = Object.fromEntries(modeOrder.map(id => [id, 0]));
const finishedModes = new Set();

function startDemo() {
  if (demoStarted) return;
  demoStarted = true;
  window.trackLandingEvent?.('demo_start', { demo_section: mode });
}

function image(file, alt = '') {
  const img = document.createElement('img');
  img.src = media(file);
  img.alt = alt;
  img.draggable = false;
  return img;
}

function button(label, file, className) {
  const option = document.createElement('button');
  option.type = 'button';
  option.className = className;
  option.setAttribute('aria-label', label);
  option.append(image(file));
  return option;
}

function answer(option, correct) {
  if (solved) return false;
  startDemo();
  answers.querySelectorAll('[data-result]').forEach(choice => choice.removeAttribute('data-result'));
  if (!correct) {
    option.dataset.result = 'retry';
    feedback.textContent = 'Попробуй ещё раз';
    return false;
  }
  option.dataset.result = 'correct';
  feedback.textContent = 'Верно!';
  solved = true;
  completed[mode] += 1;
  if (completed[mode] === modes[mode].rounds.length && !finishedModes.has(mode)) {
    finishedModes.add(mode);
    window.trackLandingEvent?.('demo_section_complete', { demo_section: mode });
    if (finishedModes.size === modeOrder.length) window.trackLandingEvent?.('demo_complete');
  }
  progress.value = completed[mode];
  answers.querySelectorAll('button').forEach(choice => { choice.disabled = true; });
  pendingAdvance = window.setTimeout(advance, 700);
  return true;
}

function advance() {
  if (completed[mode] < modes[mode].rounds.length) {
    showTrial();
    return;
  }
  const start = modeOrder.indexOf(mode) + 1;
  const upcoming = [...modeOrder.slice(start), ...modeOrder.slice(0, start)]
    .find(id => !finishedModes.has(id));
  if (upcoming) {
    selectMode(upcoming);
    return;
  }
  audio.pause();
  body.hidden = true;
  finish.hidden = false;
  finish.querySelector('[data-finish-title]').focus({ preventScroll: true });
}

function renderReading(round) {
  round.choices.forEach(([label, file], index) => {
    const option = button(label, file, 'answer');
    option.addEventListener('click', () => answer(option, index === round.correct));
    answers.append(option);
  });
}

function renderYesNo(round) {
  const options = [['Да', 'demo-yes.webp'], ['Нет', 'demo-no.webp']];
  options.forEach(([label, file], index) => {
    const option = button(label, file, 'answer');
    option.addEventListener('click', () => answer(option, index === round.correct));
    answers.append(option);
    if (index === 0) answers.append(image('yes-no-' + round.id + '.webp', round.picture));
  });
}

function enableDragging(card, drop) {
  let active = null;
  let moved = false;

  function reset() {
    active = null;
    card.classList.remove('dragging');
    card.style.removeProperty('--drag-x');
    card.style.removeProperty('--drag-y');
    answers.querySelector('.over')?.classList.remove('over');
  }

  card.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || solved) return;
    moved = false;
    active = { id: event.pointerId, x: event.clientX, y: event.clientY };
    card.setPointerCapture(event.pointerId);
  });
  card.addEventListener('pointermove', event => {
    if (active?.id !== event.pointerId) return;
    const x = event.clientX - active.x;
    const y = event.clientY - active.y;
    if (!moved && Math.hypot(x, y) < 6) return;
    moved = true;
    card.classList.add('dragging');
    card.style.setProperty('--drag-x', x + 'px');
    card.style.setProperty('--drag-y', y + 'px');
    const slot = document.elementFromPoint(event.clientX, event.clientY)?.closest('.sort-slot');
    answers.querySelector('.over')?.classList.remove('over');
    slot?.classList.add('over');
  });
  card.addEventListener('pointerup', event => {
    if (active?.id !== event.pointerId) return;
    const slot = moved ? document.elementFromPoint(event.clientX, event.clientY)?.closest('.sort-slot') : null;
    reset();
    if (slot) drop(slot);
  });
  card.addEventListener('lostpointercapture', reset);
  card.addEventListener('pointercancel', reset);
  card.addEventListener('click', () => {
    if (moved) {
      moved = false;
      return;
    }
    if (solved) return;
    card.setAttribute('aria-pressed', 'true');
    answers.querySelector('button')?.focus({ preventScroll: true });
  });
}

function renderSorting(round) {
  const [label, file] = round.picture;
  const card = button('Выбрать карточку: ' + label, file, 'sort-card');
  card.setAttribute('aria-pressed', 'false');
  tray.append(card);

  const drop = slot => {
    if (answer(slot, Number(slot.dataset.slot) === round.correct)) {
      card.hidden = true;
      slot.querySelector('.slot-result').append(image(file));
    }
  };
  categories.forEach(([category, art], index) => {
    const slot = button(category, art, 'sort-slot');
    slot.dataset.slot = index;
    const placed = document.createElement('span');
    placed.className = 'slot-result';
    slot.append(placed);
    slot.addEventListener('click', event => {
      if (event.detail === 0 || card.getAttribute('aria-pressed') === 'true') drop(slot);
      else feedback.textContent = 'Перетащи карточку или выбери её, чтобы указать слот.';
    });
    answers.append(slot);
  });
  enableDragging(card, drop);
}

function showTrial(focus = true) {
  const current = modes[mode];
  const trial = Math.min(completed[mode], current.rounds.length - 1);
  const round = current.rounds[trial];
  solved = false;
  exercise.dataset.theme = mode;
  instruction.textContent = current.instruction;
  step.textContent = (trial + 1) + ' из ' + current.rounds.length;
  prompt.textContent = round.prompt || current.instruction;
  progress.value = trial;
  feedback.textContent = '';
  audio.pause();
  const audioFile = mode === 'yes-no' ? 'yes-no-' + round.id + '.mp3' : round.audio;
  listen.hidden = !audioFile;
  if (audioFile) audio.src = media(audioFile);
  tray.hidden = mode !== 'sorting';
  tray.replaceChildren();
  answers.replaceChildren();

  if (mode === 'reading') renderReading(round);
  else if (mode === 'yes-no') renderYesNo(round);
  else renderSorting(round);

  if (focus) {
    const target = mode === 'sorting' ? tray.querySelector('button') : prompt;
    target.focus({ preventScroll: true });
  }
}

function selectMode(id, focus = true) {
  window.clearTimeout(pendingAdvance);
  mode = id;
  if (completed[id] === modes[id].rounds.length) completed[id] = 0;
  modeButtons.forEach(option => option.setAttribute('aria-pressed', String(option.dataset.game === id)));
  body.hidden = false;
  finish.hidden = true;
  showTrial(focus);
}

modeButtons.forEach(option => option.addEventListener('click', () => {
  if (body.hidden || mode !== option.dataset.game) selectMode(option.dataset.game);
}));
exercise.querySelector('[data-back]').addEventListener('click', () => {
  window.clearTimeout(pendingAdvance);
  audio.pause();
  modeButtons.find(option => option.dataset.game === mode).focus({ preventScroll: true });
  if (solved) advance();
});
listen.addEventListener('click', () => {
  startDemo();
  audio.currentTime = 0;
  audio.play().catch(() => { feedback.textContent = 'Не удалось воспроизвести звук.'; });
});
exercise.querySelector('[data-reset]').addEventListener('click', () => {
  modeOrder.forEach(id => { completed[id] = 0; });
  finishedModes.clear();
  demoStarted = false;
  selectMode(modeOrder[0]);
});
exercise.hidden = false;
selectMode('reading', false);

const videoStart = document.querySelector('.video-start');
const video = document.querySelector('.overview video');
video.addEventListener('playing', () => window.trackLandingEvent?.('tim_video_start'), { once: true });
video.hidden = true;
videoStart.hidden = false;
videoStart.addEventListener('click', () => {
  videoStart.hidden = true;
  video.hidden = false;
  video.focus({ preventScroll: true });
  video.play().catch(() => {});
});

function trackOutbound(event) {
  if (event.type === 'auxclick' && event.button !== 1) return;
  const link = event.target.closest('[data-store], [data-advent-entry], [data-academy-entry]');
  if (!link) return;
  if (link.hasAttribute('data-store')) {
    window.trackLandingEvent?.('store_click', {
      store_name: link.dataset.store,
      app_edition: link.dataset.edition,
      click_context: finish.hidden ? 'download_section' : 'after_demo'
    });
  } else {
    window.trackLandingEvent?.(link.hasAttribute('data-advent-entry') ? 'advent_click' : 'academy_click');
  }
}

document.addEventListener('click', trackOutbound);
document.addEventListener('auxclick', trackOutbound);

const menuToggle = document.querySelector('.menu-toggle');
const header = menuToggle.closest('.header');
const headerNav = header.querySelector('.header-nav');
menuToggle.hidden = false;

function setMenu(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  header.classList.toggle('menu-open', open);
}

menuToggle.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
headerNav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('menu-open')) {
    setMenu(false);
    menuToggle.focus();
  }
});
window.matchMedia('(min-width: 901px)').addEventListener('change', () => setMenu(false));

document.querySelectorAll('[data-carousel]').forEach(section => {
  const strip = section.querySelector('[data-carousel-strip]');
  const controls = section.querySelector('[data-carousel-controls]');
  const prev = section.querySelector('[data-carousel-prev]');
  const next = section.querySelector('[data-carousel-next]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function update() {
    const overflow = strip.scrollWidth - strip.clientWidth;
    controls.hidden = overflow <= 2;
    if (overflow > 2) strip.tabIndex = 0;
    else strip.removeAttribute('tabindex');
    prev.disabled = strip.scrollLeft <= 2;
    next.disabled = strip.scrollLeft >= overflow - 2;
  }

  function move(direction) {
    const first = strip.firstElementChild;
    const step = first.nextElementSibling.offsetLeft - first.offsetLeft;
    strip.scrollBy({ left: direction * step, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }

  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  strip.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      strip.scrollTo({ left: event.key === 'Home' ? 0 : strip.scrollWidth });
    }
  });
  strip.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(strip);
  update();
});
