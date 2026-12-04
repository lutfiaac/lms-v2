import { activityEvidence, tasks } from './tasks.js';

export function evidenceQueue(attemptId) {
  const key = 'lmsku:study:evidence:' + attemptId;
  const read = () => JSON.parse(localStorage.getItem(key)) ?? {};
  const write = state => localStorage.setItem(key, JSON.stringify(state));

  return {
    enqueueCertificate() {
      const state = read();
      if (state.certificate) return;
      state.certificate = {
        eventId: crypto.randomUUID(),
        type: 'certificate_download',
        data: { stage: 'link_opened' },
      };
      write(state);
    },
    next(attempt, progress) {
      const state = read();
      if (state.pending) return state.pending;
      const activity = tasks[attempt.task].activities.find(id =>
        progress.completed.includes(id) && !Object.hasOwn(attempt.evidence, activityEvidence(id)));
      let candidate;
      if (activity) {
        candidate = {
          eventId: crypto.randomUUID(),
          type: 'activity_completed',
          data: { activity: activityEvidence(activity) },
        };
      } else if (attempt.task === 2 && progress.moduleCompleted
        && !Object.hasOwn(attempt.evidence, 'module_completed')) {
        candidate = {
          eventId: crypto.randomUUID(),
          type: 'module_completed',
          data: { status: 'completed' },
        };
      } else if (attempt.task === 3 && !Object.hasOwn(attempt.evidence, 'certificate_download')) {
        candidate = state.certificate;
      }
      if (!candidate) return null;
      state.pending = { ...candidate, sequence: attempt.eventCount + 1 };
      write(state);
      return state.pending;
    },
    accepted() {
      const state = read();
      if (state.pending?.type === 'certificate_download') delete state.certificate;
      delete state.pending;
      write(state);
    },
    resequence(event, sequence) {
      const state = read();
      state.pending = { ...event, sequence };
      write(state);
    },
    hasSurrender() {
      return read().surrender === true;
    },
    saveSurrender() {
      write({ ...read(), surrender: true });
    },
    clear() {
      localStorage.removeItem(key);
    },
  };
}
