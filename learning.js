/* Shared rules with independent state for each supplied course. */
window.LMSLearning = (() => {
  const courses = window.LMSCourseContent;
  const params = new URLSearchParams(location.search);
  const study = window.LMSStudy;
  const studyScope = study?.scope;
  const previewTask = !study && ['1', '2', '3'].includes(params.get('task')) ? params.get('task') : null;
  const taskNumber = studyScope ? String(studyScope.task) : previewTask;
  let run = study ? studyScope?.id : params.get('run') || (previewTask ? params.get('session') : null);
  if (previewTask && !run) {
    const runKey = `lmsku:existing:run:${taskNumber}`;
    run = sessionStorage.getItem(runKey);
    if (!run) {
      run = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem(runKey, run);
    }
  }
  const session = taskNumber ? run : 'default';
  const task = taskNumber ? `T${taskNumber}` : 'practice';
  // Preserve the established normal-mode key; test runs use an isolated namespace.
  const prefix = study
    ? `lmsku:existing:study:${studyScope?.id ?? 'setup'}`
    : previewTask
      ? `lmsku:existing:test:${taskNumber}:${encodeURIComponent(run)}`
      : 'lmsku:existing:default:practice';
  const readProgress = !study || (studyScope && !study.storageUnavailable);
  const storageKey = (id) => (id === 'pasar-modal-basic' ? `${prefix}:v1` : `${prefix}:${id}:v1`);
  if (previewTask && location.hash !== '#/Dashboard') {
    history.replaceState(null, '', `${location.pathname}${location.search}#/Dashboard`);
  }
  function courseFromHash() {
    const hash = location.hash,
      q = new URLSearchParams(hash.split('?')[1] || '');
    if (courses[q.get('course')]) return q.get('course');
    const topic = hash.startsWith('#/Course/show/11/') ? 'syariah' : 'pasar-modal';
    return `${topic}-${q.get('level') === 'intermediate' ? 'intermediate' : 'basic'}`;
  }
  let activeId = courseFromHash();
  if (previewTask && params.get('reset') === '1') {
    localStorage.removeItem(storageKey(activeId));
    params.delete('reset');
    history.replaceState(null, '', `${location.pathname}?${params}${location.hash}`);
  }
  const controllers = new Map();
  function controller(id) {
    if (controllers.has(id)) return controllers.get(id);
    const course = courses[id],
      ids = ['video', 'pretest', ...course.materials.map((_, i) => `materi-${i}`), 'posttest'],
      key = storageKey(id);
    let state;
    try {
      if (readProgress) state = JSON.parse(localStorage.getItem(key));
    } catch {}
    if (
      !state ||
      state.schema !== 1 ||
      !Array.isArray(state.completed) ||
      (state.moduleId && state.moduleId !== id)
    ) {
      const count =
        id === 'pasar-modal-basic' ? (task === 'T2' ? 5 : task === 'T3' ? ids.length : 0) : 0;
      state = {
        schema: 1,
        moduleId: id,
        completed: ids.slice(0, count),
        started: [],
        lastActivity: null,
        results: {},
      };
    }
    state.moduleId = id;
    const firstMissing = ids.findIndex((activity) => !state.completed.includes(activity));
    state.completed = ids.slice(0, firstMissing < 0 ? ids.length : firstMissing);
    state.started = Array.isArray(state.started)
      ? state.started.filter((activity) => ids.includes(activity))
      : [];
    if (!ids.includes(state.lastActivity)) state.lastActivity = null;
    state.results = state.results || {};
    state.moduleCompleted = state.certificateAvailable = state.completed.length === ids.length;
    // Study seeds are reconstructed until the participant first saves progress.
    if (!study) localStorage.setItem(key, JSON.stringify(state));
    function commit(next) {
      localStorage.setItem(key, JSON.stringify(next));
      state = next;
    }
    function status(activity) {
      const i = ids.indexOf(activity);
      return i < 0
        ? 'Locked'
        : state.completed.includes(activity)
          ? 'Completed'
          : i > 0 && !state.completed.includes(ids[i - 1])
            ? 'Locked'
            : state.started.includes(activity)
              ? 'In Progress'
              : 'Available';
    }
    function start(activity) {
      if (status(activity) === 'Locked') return false;
      const next = structuredClone(state);
      next.lastActivity = activity;
      if (!next.started.includes(activity)) next.started.push(activity);
      commit(next);
      return true;
    }
    const getQuestions = (activity) => (activity === 'posttest' ? course.posttest : course.pretest);
    function complete(activity, answers) {
      if (status(activity) === 'Locked') throw Error('Prasyarat aktivitas belum selesai.');
      if (state.completed.includes(activity) && !['pretest', 'posttest'].includes(activity)) return;
      const next = structuredClone(state);
      if (['pretest', 'posttest'].includes(activity)) {
        const questions = getQuestions(activity);
        if (
          !Array.isArray(answers) ||
          answers.length !== questions.length ||
          answers.some((a, i) => !Number.isInteger(a) || a < 0 || a >= questions[i].options.length)
        )
          throw Error('Jawab seluruh soal terlebih dahulu.');
        const previous = next.results[activity];
        next.results[activity] = {
          answers,
          score: answers.filter((a, i) => a === questions[i].answer).length,
          total: questions.length,
          attempts: (previous?.attempts || (previous ? 1 : 0)) + 1,
        };
      }
      if (!next.completed.includes(activity)) next.completed.push(activity);
      next.lastActivity = activity;
      next.moduleCompleted = next.certificateAvailable = next.completed.length === ids.length;
      commit(next);
      if (id === 'pasar-modal-basic' && study?.tracking) study.onProgress();
    }
    const api = {
      course,
      ids,
      key,
      status,
      start,
      complete,
      getQuestions,
      getState: () => structuredClone(state),
    };
    controllers.set(id, api);
    return api;
  }
  const active = () => controller(activeId);
  return {
    courses,
    task,
    taskNumber,
    run,
    session,
    selectFromHash() {
      activeId = courseFromHash();
      return active().course;
    },
    get course() {
      return active().course;
    },
    get key() {
      return active().key;
    },
    get ids() {
      return active().ids;
    },
    get lessonCount() {
      return active().course.materials.length;
    },
    get content() {
      return active().course.materials.map((m) => m.paragraphs);
    },
    get questions() {
      return active().getQuestions('pretest');
    },
    getQuestions: (id) => active().getQuestions(id),
    status: (id) => active().status(id),
    start: (id) => active().start(id),
    complete: (id, answers) => active().complete(id, answers),
    getState: () => active().getState(),
    getStateFor: (id) => controller(id).getState(),
    isStorageKey: (key) => Object.keys(courses).some((id) => storageKey(id) === key),
  };
})();
