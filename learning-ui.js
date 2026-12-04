/* Extend existing presentation without replacing the route structure. */
const learning = window.LMSLearning;
function currentActivity() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  if (q.has('type'))
    return ['video', 'pretest', 'posttest'].includes(q.get('type')) ? q.get('type') : null;
  const raw = q.get('materi');
  return raw !== null && /^(0|[1-9]\d*)$/.test(raw) && Number(raw) < learning.lessonCount
    ? `materi-${Number(raw)}`
    : null;
}
function activityTitle(id) {
  return id === 'video'
    ? learning.course.video.title
    : id === 'pretest'
      ? 'Pre Test'
      : id === 'posttest'
        ? 'Post Test'
        : `${Number(id.split('-')[1]) + 1}. ${learning.course.materials[Number(id.split('-')[1])].title}`;
}
function courseURL(path, id, params = {}) {
  const q = new URLSearchParams(params);
  if (id !== 'pasar-modal-basic') q.set('course', id);
  return path + (q.size ? '?' + q : '');
}
const courseModuleURL = (id) => courseURL('#/Activity/show/27', id);
function activityURL(params) {
  return courseURL(routes.detail, learning.course.id, params);
}
function category() {
  const course = learning.course;
  return `<div class="layout"><section class="panel category-panel"><h1>Kategori Modul ${course.topic}</h1><div class="category-grid">${[
    'Basic',
    'Intermediate',
  ]
    .map((level) => {
      const id = Object.values(learning.courses).find(
        (c) => c.topic === course.topic && c.level === level
      ).id;
      return `<a href="${courseModuleURL(id)}" class="category-card">${doc}<span>Modul ${course.topic}<br>(${level})</span></a>`;
    })
    .join('')}</div>${back(routes.dashboard)}</section>${profile()}</div>`;
}
function modulePage() {
  const course = learning.course;
  return `<div class="layout"><section class="panel"><h1>Modul ${course.topic} (${course.level})</h1><div class="module-body"><h2 class="section-title">Summary</h2><div class="summary"><img class="curriculum-image" src="${course.summary}" alt="Kurikulum ${course.topic} (${course.level}): video, Pre Test, 9 materi, dan Post Test."></div><h2 class="section-title">Video ILM (Iklan Layanan Masyarakat)</h2><div class="tiles" style="display:block">${tile(course.video.title, originalImage('video', 'video-icon'), activityURL({ type: 'video' }), 'single-tile video-tile')}</div><h2 class="section-title">Pre Test</h2>${tile('Pre Test', originalImage('test', 'test-icon'), activityURL({ type: 'pretest' }), 'single-tile')}<h2 class="section-title" style="margin-top:30px">Materi Modul ${course.topic} (${course.level})</h2><div class="tiles">${course.materials.map((m, i) => tile(`${i + 1}. ${m.title}`, doc, activityURL({ materi: i }))).join('')}</div><h2 class="section-title">Post Test</h2>${tile('Post Test', originalImage('test', 'test-icon'), activityURL({ type: 'posttest' }), 'single-tile')}${back(course.category)}</div></section>${profile()}</div>`;
}

// A visit keeps its original indicator even if learning state changes meanwhile.
let displayedActivity = null;
let retryQuizHash = null;
function tile(title, image, url, extra = '') {
  const q = new URLSearchParams(url.split('?')[1] || '');
  const id = q.get('type') || `materi-${q.get('materi')}`;
  const status = learning.status(id);
  return `<a data-status="${status}" class="tile ${extra}" href="${url}">${image}<span>${title}</span></a>`;
}
function detail() {
  const id = currentActivity();
  if (!id)
    return `<section class="panel detail"><h1>Aktivitas tidak ditemukan</h1>${back(routes.module)}</section>`;
  const title = activityTitle(id),
    locked = learning.status(id) === 'Locked';
  if (!locked && canLearn()) learning.start(id);
  const actualDone = learning.status(id) === 'Completed';
  if (!displayedActivity || displayedActivity.hash !== location.hash)
    displayedActivity = { hash: location.hash, done: actualDone };
  const done = id === 'pretest' || id === 'posttest' ? actualDone : displayedActivity.done;
  let body;
  if (locked) {
    const previous = learning.ids[learning.ids.indexOf(id) - 1];
    body = `<div class="locked">${icon('archive')} ${title}<br>Tidak tersedia, kecuali: Aktivitas <b>${activityTitle(previous)}</b> ditandai selesai</div>`;
  } else if (id === 'pretest' || id === 'posttest') {
    const result = learning.getState().results[id];
    body =
      done && retryQuizHash !== location.hash
        ? `<div class="simulation-content"><h2>${title}</h2><p>${result ? `Hasil terakhir: ${result.score} dari ${result.total} jawaban benar.` : 'Kuis telah selesai.'}</p><button class="pretest-start" id="retry-quiz" type="button">Kerjakan ulang</button></div>`
        : `<div class="simulation-content"><h2>${title}</h2><p>Kuis dapat dikerjakan ulang. Semua jawaban harus diisi; nilai tidak menentukan penyelesaian.</p><form id="learning-quiz">${learning
            .getQuestions(id)
            .map(
              (q, i) =>
                `<fieldset><legend>${i + 1}. ${q.text}</legend>${q.options.map((option, j) => `<label><input type="radio" name="q${i}" value="${j}" required> ${option}</label>`).join('')}</fieldset>`
            )
            .join(
              ''
            )}<button class="pretest-start" type="submit">Kirim jawaban</button></form></div>`;
  } else if (id === 'video') {
    const video = learning.course.video;
    body = `<div class="education-scroll"><div class="education-content"><h2>${title}</h2><video id="learning-video" controls playsinline preload="auto" aria-label="${video.title}"><source src="${video.src}" type="${video.src.endsWith('.mp4') ? 'video/mp4' : 'video/webm'}"><track kind="subtitles" src="${video.subtitle}" srclang="id" label="Bahasa Indonesia" default></video></div></div>`;
  } else {
    body = `<div class="simulation-content" id="lesson-reading" tabindex="0"><h2>${title}</h2>${learning.content[Number(id.split('-')[1])].map((paragraph, i, all) => `<p${i === all.length - 1 ? ' id="lesson-end"' : ''}>${paragraph}</p>`).join('')}</div>`;
  }
  return `<section class="panel detail"><h1>${doc}${icon('checkbox', `checkbox-icon${done ? ' is-checked' : ''}`)}${title}</h1><div class="status${done ? ' is-completed' : ''}">${icon('copies')} ${done ? 'Anda Telah Menyelesaikan Aktivitas Ini' : 'Anda Belum Menyelesaikan Aktivitas Ini'}</div>${body}${back(routes.module)}</section>`;
}
function availableCourseCertificates() {
  // The two existing Syariah certificates are prior awards from the original profile.
  const ids = new Set(['syariah-basic', 'syariah-intermediate']);
  Object.keys(learning.courses).forEach((id) => {
    if (learning.getStateFor(id).certificateAvailable) ids.add(id);
  });
  return [...ids].map((id) => learning.courses[id]);
}
function certificateCards(query = '') {
  const search = query.trim().toLocaleLowerCase('id');
  const certificates = availableCourseCertificates();
  if (learning.taskNumber === '3') {
    const index = certificates.findIndex((course) => course.id === 'pasar-modal-basic');
    if (index > 0) certificates.unshift(...certificates.splice(index, 1));
  }
  return (
    certificates
      .filter((c) => `${c.topic} ${c.level}`.toLocaleLowerCase('id').includes(search))
      .map(
        (c) =>
          `<a class="certificate-card" href="${c.certificate}" target="_blank" rel="noopener" id="${c.id === 'pasar-modal-basic' ? 'open-certificate' : 'open-certificate-' + c.id}"><img src="assets/certificate-cover.png" alt="Sertifikat ${c.topic} ${c.level}" width="371" height="239"><h3>${c.topic} ${c.level}</h3></a>`
      )
      .join('') || '<p class="certificate-empty" role="status">Sertifikat tidak ditemukan.</p>'
  );
}
function learningAction(action) {
  if (!canLearn()) return false;
  try {
    action();
  } catch (error) {
    toast(`Perubahan belum tersimpan: ${error.message}`);
    return false;
  }
  return true;
}
function canLearn() {
  return !window.LMSStudy || window.LMSStudy.tracking;
}
function observeManualReadingScroll(reading, id) {
  const page = document.querySelector('.detail'),
    root = document.scrollingElement;
  let gesture = null,
    distance = 0,
    disposed = false,
    visibleMs = 0,
    visibleSince = document.hidden ? null : performance.now(),
    dwellTimer = null;
  const sources = [];
  for (let element = reading; element; element = element.parentElement) {
    if (
      element === root ||
      (/auto|scroll/.test(getComputedStyle(element).overflowY) &&
        element.scrollHeight > element.clientHeight)
    )
      sources.push(element);
  }
  if (!sources.includes(root)) sources.push(root);
  const positions = new Map(sources.map((source) => [source, source.scrollTop]));
  function scheduleDwellCompletion() {
    if (dwellTimer !== null) clearTimeout(dwellTimer);
    dwellTimer = null;
    if (disposed || document.hidden || learning.status(id) === 'Completed') return;
    const elapsed = visibleMs + (visibleSince === null ? 0 : performance.now() - visibleSince);
    const remaining = Math.max(0, 6000 - elapsed);
    dwellTimer = setTimeout(() => {
      dwellTimer = null;
      if (!disposed && !document.hidden && learningAction(() => learning.complete(id))) cleanup();
    }, remaining);
  }
  const visibility = () => {
    if (document.hidden) {
      if (visibleSince !== null) visibleMs += performance.now() - visibleSince;
      visibleSince = null;
    } else {
      visibleSince = performance.now();
    }
    scheduleDwellCompletion();
  };
  document.addEventListener('visibilitychange', visibility);
  scheduleDwellCompletion();
  function sourceFor(target) {
    return sources.find((source) => source === root || source.contains(target));
  }
  function arm(event, direction, budget = Infinity) {
    if (!event.isTrusted || document.hidden || !page.contains(event.target) || !direction) return;
    const source = sourceFor(event.target);
    // Passive wheel delivery can happen after the compositor moved scrollTop.
    gesture = {
      source,
      last: positions.get(source),
      direction: Math.sign(direction),
      remaining: budget,
      until: performance.now() + 700,
    };
  }
  const wheel = (event) => {
    const unit =
      event.deltaMode === 1
        ? parseFloat(getComputedStyle(reading).lineHeight) || 16
        : event.deltaMode === 2
          ? innerHeight
          : 1;
    arm(event, event.deltaY, Math.abs(event.deltaY) * unit);
  };
  const key = (event) => {
    if (
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.target.closest('input,textarea,select,button,[contenteditable="true"]')
    )
      return;
    const direction = {
      ArrowDown: 1,
      PageDown: 1,
      End: 1,
      ArrowUp: -1,
      PageUp: -1,
      Home: -1,
      ' ': event.shiftKey ? -1 : 1,
    }[event.key];
    arm(event, direction);
  };
  let touchY = null;
  const touchstart = (event) => {
    touchY = event.touches[0]?.clientY ?? null;
  };
  const touchmove = (event) => {
    const next = event.touches[0]?.clientY;
    if (touchY !== null && next !== undefined) arm(event, touchY - next, Math.abs(touchY - next));
    touchY = next ?? null;
  };
  // Native scrollbar dragging is also manual input. Only accept its gutter.
  let scrollbar = null;
  const pointerdown = (event) => {
    if (!event.isTrusted) return;
    const source = sourceFor(event.target),
      rect =
        source === root
          ? { right: innerWidth, top: 0, bottom: innerHeight }
          : source.getBoundingClientRect();
    const gutter =
      source === root ? innerWidth - root.clientWidth : source.offsetWidth - source.clientWidth;
    if (
      gutter > 0 &&
      event.clientX >= rect.right - gutter &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom
    ) {
      scrollbar = source;
      gesture = {
        source,
        last: source.scrollTop,
        direction: 0,
        remaining: Infinity,
        until: Infinity,
      };
    }
  };
  const pointerup = () => {
    scrollbar = null;
    gesture = null;
  };
  const scroll = (event) => {
    const source = event.target === document ? root : event.target;
    if (positions.has(source)) positions.set(source, source.scrollTop);
    if (
      disposed ||
      !gesture ||
      source !== gesture.source ||
      performance.now() > gesture.until ||
      document.hidden ||
      learning.status(id) === 'Completed'
    )
      return;
    const delta = source.scrollTop - gesture.last;
    gesture.last = source.scrollTop;
    if (!delta || (!scrollbar && Math.sign(delta) !== gesture.direction)) return;
    const manualDistance = Math.min(Math.abs(delta), gesture.remaining);
    distance += manualDistance;
    gesture.remaining -= manualDistance;
    if (distance >= 30 && learningAction(() => learning.complete(id))) cleanup();
  };
  const listeners = [
    ['wheel', wheel],
    ['keydown', key],
    ['touchstart', touchstart],
    ['touchmove', touchmove],
    ['pointerdown', pointerdown],
    ['pointerup', pointerup],
    ['scroll', scroll],
  ];
  listeners.forEach(([type, handler]) =>
    document.addEventListener(type, handler, { capture: true, passive: true })
  );
  function cleanup() {
    disposed = true;
    if (dwellTimer !== null) clearTimeout(dwellTimer);
    document.removeEventListener('visibilitychange', visibility);
    listeners.forEach(([type, handler]) => document.removeEventListener(type, handler, true));
  }
  return cleanup;
}
function initLearningPage() {
  const id = currentActivity();
  const reading = document.querySelector('#lesson-reading');
  if (reading && canLearn() && learning.status(id) !== 'Completed')
    learningPageCleanup = observeManualReadingScroll(reading, id);
  document.querySelector('#retry-quiz')?.addEventListener('click', () => {
    retryQuizHash = location.hash;
    render();
  });
  document.querySelector('#learning-quiz')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const answers = learning
      .getQuestions(id)
      .map((_, i) => (data.has(`q${i}`) ? Number(data.get(`q${i}`)) : null));
    if (learningAction(() => learning.complete(id, answers))) {
      retryQuizHash = null;
      render();
    }
  });
  const video = document.querySelector('#learning-video');
  const videoCourseId = learning.course.id;
  video?.addEventListener('ended', () => {
    if (document.querySelector('#learning-video') !== video || learning.course.id !== videoCourseId)
      return;
    if (!video.ended || !Number.isFinite(video.duration)) return;
    let watchedUntil = 0;
    for (let i = 0; i < video.played.length; i++) {
      if (video.played.start(i) > watchedUntil + 0.15) return;
      watchedUntil = video.played.end(i);
    }
    if (watchedUntil < video.duration - 0.15) return;
    learningAction(() => learning.complete('video'));
  });
  const metric = document.querySelector('.metric-certificates');
  if (metric) {
    metric.querySelector('b').textContent = String(availableCourseCertificates().length);
    metric.setAttribute('aria-label', 'Lihat sertifikat saya');
  }
  if (['category', 'module'].includes(document.body.dataset.page))
    document.title = `${document.body.dataset.page === 'category' ? 'Kategori Modul' : 'Modul'} ${learning.course.topic} (${learning.course.level}) | LMSKU`;
  document.title =
    document.body.dataset.page === 'detail' && id ? `${activityTitle(id)} | LMSKU` : document.title;
}

let learningPageCleanup = () => {};
function render() {
  learningPageCleanup();
  learningPageCleanup = () => {};
  learning.selectFromHash();
  routes.category = learning.course.category;
  routes.module = courseModuleURL(learning.course.id);
  if (retryQuizHash !== location.hash) retryQuizHash = null;
  if (!location.hash.startsWith(routes.detail)) displayedActivity = null;
  renderPage();
  initLearningPage();
}
window.addEventListener('storage', (event) => {
  if (!window.LMSStudy && learning.isStorageKey(event.key)) location.reload();
});
render();
