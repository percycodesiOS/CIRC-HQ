// Dates are always evaluated at the school, even on a device in another time zone.
const schoolDateFormatter = new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const days = [...document.querySelectorAll('details[data-date]')];
const weeks = [...document.querySelectorAll('details.script-week')];
const status = document.getElementById('script-date-status');
const jump = document.getElementById('today-jump');
const dayLabels = new Map(days.map(day => [day, day.querySelector('summary').textContent.trim()]));
let lastSchoolDate = '';
let initialized = false;

function schoolDateKey(now = new Date()) {
  const parts = Object.fromEntries(schoolDateFormatter.formatToParts(now).map(part => [part.type, part.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
}
const requestedDay = () => days.find(day => '#' + day.id === window.location.hash);
function openDay(selected) {
  if (!selected) return;
  days.forEach(day => { day.open = day === selected; });
  const week = selected.closest('.script-week');
  if (week) week.open = true;
}
function refreshScriptDates(now = new Date()) {
  const today = schoolDateKey(now);
  const changedDate = today !== lastSchoolDate;
  const current = days.find(day => day.dataset.date === today);
  for (const day of days) {
    const state = day.dataset.date < today ? 'past' : day.dataset.date === today ? 'today' : 'future';
    day.dataset.dateState = state;
    day.classList.toggle('is-past', state === 'past');
    day.classList.toggle('is-today', state === 'today');
    const summary = day.querySelector('summary');
    let badge = summary.querySelector('.day-date-state');
    if (!badge) { badge = document.createElement('span'); badge.className = 'day-date-state'; summary.append(badge); }
    badge.textContent = state === 'past' ? 'Past date' : state === 'today' ? 'Today' : '';
  }
  for (const week of weeks) {
    const isCurrent = week.dataset.weekStart <= today && today <= week.dataset.weekEnd;
    week.classList.toggle('is-current-week', isCurrent);
    week.classList.toggle('is-past-week', week.dataset.weekEnd < today);
    if (!initialized || changedDate) week.open = isCurrent;
  }
  jump.hidden = !current;
  if (current) {
    jump.href = '#' + current.id;
    status.textContent = 'Today: ' + dayLabels.get(current) + '. Past dates are gray and remain available.';
  } else {
    status.textContent = 'No script is published for today. Choose a date below. Past scripts remain available for reference.';
  }
  if (!initialized || changedDate) {
    const requested = requestedDay();
    const selected = !initialized || (requested && requested.dataset.date !== lastSchoolDate) ? requested || current : current;
    if (selected) openDay(selected);
  }
  lastSchoolDate = today;
  initialized = true;
}
// Native details remain usable without JavaScript; only one individual day opens at once.
days.forEach(day => day.addEventListener('toggle', () => {
  if (day.open) {
    days.forEach(other => { if (other !== day) other.open = false; });
    const week = day.closest('.script-week');
    if (week) week.open = true;
  }
}));
jump.addEventListener('click', () => openDay(days.find(day => day.dataset.date === schoolDateKey())));
window.addEventListener('hashchange', () => openDay(requestedDay()));
window.addEventListener('focus', () => refreshScriptDates());
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshScriptDates(); });
refreshScriptDates();
// An overnight studio tab updates within a minute of midnight, including daylight-saving changes.
setInterval(() => refreshScriptDates(), 60_000);

// Anchor View (kids, spoken lines only) vs Producer / Teacher View (shows yellow cues).
(() => {
  const STORAGE_KEY = 'ectv-script-view-mode';
  const anchorBtn = document.getElementById('btn-view-anchor');
  const producerBtn = document.getElementById('btn-view-producer');
  const note = document.getElementById('ectv-view-note');
  if (!document.body || !anchorBtn || !producerBtn || anchorBtn === status || note === status) return;

  function applyViewMode(mode, persist) {
    const isProducer = mode === 'producer';
    document.body?.classList?.toggle('ectv-anchor-view', !isProducer);
    anchorBtn?.classList?.toggle('is-active', !isProducer);
    producerBtn?.classList?.toggle('is-active', isProducer);
    anchorBtn?.setAttribute?.('aria-pressed', String(!isProducer));
    producerBtn?.setAttribute?.('aria-pressed', String(isProducer));
    if (note) {
      note.textContent = isProducer
        ? 'Producer / Teacher View is ON: yellow camera, ATEM, and setup cues are visible.'
        : 'Anchor View is ON: all yellow producer notes are hidden so anchors only read their spoken lines.';
    }
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, isProducer ? 'producer' : 'anchor'); } catch {}
    }
  }

  let initial = 'anchor';
  try {
    const param = new URLSearchParams(window.location.search).get('view');
    if (param === 'producer' || param === 'anchor') initial = param;
    else if (localStorage.getItem(STORAGE_KEY) === 'producer') initial = 'producer';
  } catch {}
  applyViewMode(initial, false);

  anchorBtn?.addEventListener?.('click', () => applyViewMode('anchor', true));
  producerBtn?.addEventListener?.('click', () => applyViewMode('producer', true));
})();

// Producer Live Show Board: Bows raised dollar readout + SV3 Store Student Shout-Out card (local browser storage only; zero student PII in repo).
(() => {
  const BOWS_KEY = 'ectv-bows-live-v1';
  const SHOUT_KEY = 'ectv-shoutout-live-v1';
  const board = document.getElementById('ectv-live-board');
  if (!document.body || !board || board === status) return;

  const dollarsIn = document.getElementById('live-bows-dollars');
  const guessesIn = document.getElementById('live-bows-guesses');
  const bowsSave = document.getElementById('live-bows-save');
  const bowsClear = document.getElementById('live-bows-clear');
  const bowsStatus = document.getElementById('live-bows-status');

  const teacherIn = document.getElementById('live-shout-teacher');
  const studentIn = document.getElementById('live-shout-student');
  const modeIn = document.getElementById('live-shout-mode');
  const questionIn = document.getElementById('live-shout-question');
  const questionWrap = document.getElementById('live-shout-question-wrap');
  const shoutSave = document.getElementById('live-shout-save');
  const shoutClear = document.getElementById('live-shout-clear');
  const shoutCard = document.getElementById('ectv-live-shoutout-banner');
  const shoutLine = document.getElementById('ectv-live-shoutout-line');
  const shoutTip = document.getElementById('ectv-live-shoutout-tip');

  function formatMoney(raw) {
    const num = Number(String(raw || '').replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(num) || num <= 0) return '';
    return Number.isInteger(num) ? '$' + num.toLocaleString('en-US') : '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function applyBows(data) {
    const money = formatMoney(data && data.dollars);
    const guesses = Number(String((data && data.guesses) || '').replace(/[^0-9]/g, ''));
    const guessPart = Number.isFinite(guesses) && guesses > 0 ? ` with ${guesses.toLocaleString('en-US')} guesses entered` : '';
    const spoken = money
      ? `How Many Bows update! So far, Ehrman Crest has raised ${money}${guessPart}! Bring $1 for one guess or $5 for seven guesses for a chance to win a Grinch plushie and a free bundtlet.`
      : `Don't forget our How Many Bows contest! Bring $1 for one guess or $5 for seven guesses for a chance to win a Grinch plushie and a free bundtlet.`;
    document.querySelectorAll('[data-ectv-bows-spoken="true"]').forEach(el => {
      el.textContent = spoken;
    });
    if (bowsStatus) {
      bowsStatus.textContent = money
        ? `Live on script: ${money}${guessPart}. Punch ATEM 2 (U) to show the Bows graphic while anchors read.`
        : 'Enter today\'s running total from the Bows Excel sheet to update every anchor script automatically.';
    }
  }

  function applyShoutout(data) {
    const teacher = (data && data.teacher || '').trim();
    const student = (data && data.student || '').trim();
    const mode = (data && data.mode) || 'move';
    const question = (data && data.question) || 'Pizza or tacos?';
    if (questionWrap) questionWrap.hidden = mode !== 'question';
    if (!shoutCard || !shoutLine) return;
    if (!student) {
      shoutCard.hidden = true;
      return;
    }
    const room = teacher ? `From ${teacher}'s homeroom, it's ${student}! ` : `Welcome to ${student}! `;
    let ending = '';
    let tip = '';
    if (mode === 'move') {
      ending = `${student}, thank you for your purchase of a shout-out! Hit us with your signature move on camera!`;
      tip = 'PRODUCER: No talking needed for the student. Hold Camera 1 for 3 seconds while they do a peace sign, flex, dab, or thumbs-up, then cheer!';
    } else if (mode === 'question') {
      ending = `${student}, thank you for your purchase of a shout-out! Quick 1-word question before you go: ${question}`;
      tip = 'PRODUCER: Hold Camera 1 and mic for a quick 1-word answer, then Anchor 2 says "Awesome choice, thanks for stopping by!"';
    } else {
      ending = `${student}, thank you for your purchase of a shout-out! Help us out: on three, give us a big "Go Raiders!" One, two, three... GO RAIDERS!`;
      tip = 'PRODUCER: Anchors and guest shout "Go Raiders!" together on three so nobody feels put on the spot alone.';
    }
    shoutLine.textContent = room + ending;
    if (shoutTip) shoutTip.textContent = tip;
    shoutCard.hidden = false;
  }

  try {
    const savedBows = JSON.parse(localStorage.getItem(BOWS_KEY) || 'null');
    if (savedBows) {
      if (dollarsIn) dollarsIn.value = savedBows.dollars || '';
      if (guessesIn) guessesIn.value = savedBows.guesses || '';
    }
    applyBows(savedBows);
  } catch { applyBows(null); }

  try {
    const savedShout = JSON.parse(localStorage.getItem(SHOUT_KEY) || 'null');
    if (savedShout) {
      if (teacherIn) teacherIn.value = savedShout.teacher || '';
      if (studentIn) studentIn.value = savedShout.student || '';
      if (modeIn) modeIn.value = savedShout.mode || 'move';
      if (questionIn) questionIn.value = savedShout.question || 'Pizza or tacos?';
    }
    applyShoutout(savedShout);
  } catch { applyShoutout(null); }

  bowsSave?.addEventListener?.('click', () => {
    const payload = { dollars: dollarsIn?.value || '', guesses: guessesIn?.value || '' };
    try { localStorage.setItem(BOWS_KEY, JSON.stringify(payload)); } catch {}
    applyBows(payload);
  });
  bowsClear?.addEventListener?.('click', () => {
    if (dollarsIn) dollarsIn.value = '';
    if (guessesIn) guessesIn.value = '';
    try { localStorage.removeItem(BOWS_KEY); } catch {}
    applyBows(null);
  });

  modeIn?.addEventListener?.('change', () => {
    if (questionWrap) questionWrap.hidden = modeIn.value !== 'question';
  });
  shoutSave?.addEventListener?.('click', () => {
    const payload = {
      teacher: teacherIn?.value || '',
      student: studentIn?.value || '',
      mode: modeIn?.value || 'move',
      question: questionIn?.value || 'Pizza or tacos?'
    };
    try { localStorage.setItem(SHOUT_KEY, JSON.stringify(payload)); } catch {}
    applyShoutout(payload);
  });
  shoutClear?.addEventListener?.('click', () => {
    if (teacherIn) teacherIn.value = '';
    if (studentIn) studentIn.value = '';
    try { localStorage.removeItem(SHOUT_KEY); } catch {}
    applyShoutout(null);
  });
})();
