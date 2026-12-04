import { attemptAction, isTerminal, prepareAttempt } from './api.js';
import { observeCertificateActions } from './certificate.js';
import { evidenceQueue } from './evidence.js';
import {
  claimSession, credentialsFor, readSessionValue, resumeSession, saveSessionValue,
  validIdentity, validInvitation,
} from './session.js';
import { createStudyView } from './view.js';

const checkInterval = 15000;
const clockRetryInterval = 5000;
const retryMessage = 'Hasil belum dapat dikonfirmasi. Periksa koneksi Anda dan coba lagi.';
const successNoticeKey = attempt => 'lmsku:study:pending-success:' + attempt.attemptId;

class StudyController {
  constructor(study) {
    this.study = study;
    this.keys = study.keys;
    this.lifecycle = new AbortController();
    this.view = createStudyView(study.dialog, () => this.askSurrender(), () => this.wake(true));
  }

  initialize() {
    const { signal } = this.lifecycle;
    this.study.onProgress = () => queueMicrotask(() => this.wake());
    observeCertificateActions(
      () => this.attempt?.task === 3 && this.canTrack(),
      () => this.recordCertificate(),
      signal,
    );
    window.addEventListener('online', () => this.wake(true), { signal });
    window.addEventListener('focus', () => this.wake(true), { signal });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.wake(true);
    }, { signal });
    window.addEventListener('hashchange', () => {
      if (this.attempt?.status === 'prepared') this.ensureDashboard();
    }, { signal });
    window.addEventListener('pagehide', () => {
      this.study.tracking = false;
      clearTimeout(this.timer);
      this.lifecycle.abort();
    }, { once: true, signal });
    this.boot();
  }

  run(operation, onError) {
    if (this.busy || this.lifecycle.signal.aborted) return;
    this.busy = true;
    void Promise.resolve().then(operation).catch(error => {
      if (!this.lifecycle.signal.aborted) onError(error);
    }).finally(() => {
      this.busy = false;
      if (this.lifecycle.signal.aborted) return;
      this.schedule();
      this.drain();
    });
  }

  boot(identity) {
    this.run(async () => {
      this.view.loading();
      if (this.study.storageUnavailable) {
        this.view.message('Pengujian belum dapat dimulai',
          'Izinkan penyimpanan situs di browser, lalu buka kembali tautan undangan Anda.');
        return;
      }
      const credentials = credentialsFor(this.keys, identity);
      if (!credentials) {
        this.view.message('Undangan diperlukan', 'Buka tautan undangan yang diberikan oleh peneliti.');
        return;
      }
      const invitation = readSessionValue(this.keys.invite);
      if (invitation && !validInvitation(credentials.token)) {
        this.view.message('Undangan tidak valid', 'Buka kembali tautan undangan dari peneliti.');
        return;
      }
      if (!validIdentity(credentials)) {
        this.requestIdentity(credentials, identity && 'Periksa kembali kode peserta dan cohort undangan.');
        return;
      }
      const session = await resumeSession(this.keys, credentials, this.lifecycle.signal);
      if (this.lifecycle.signal.aborted) return;
      if (this.sessionId !== session.sessionId) {
        if (!await claimSession(session.sessionId, this.lifecycle.signal)) {
          this.view.message('Sesi aktif di tab lain',
            'Kembali ke tab tersebut atau tutup tab itu, lalu coba lagi.', () => this.boot());
          return;
        }
        this.sessionId = session.sessionId;
      }
      this.sessionToken = session.sessionToken;
      const last = session.attempts.at(-1);
      if (last?.status === 'success' && this.handleTerminal(last)) return;
      const open = session.attempts.find(attempt => !isTerminal(attempt));
      // A session snapshot can show a timeout before the database row is finalized.
      // Preparing that attempt (or its successor) persists the terminal result.
      const next = open?.task ?? (last ? last.task + Number(last.status !== 'timeout') : 1);
      const previous = session.attempts.find(attempt => attempt.task === next - 1);
      if (previous?.status === 'timeout' && open?.status !== 'running') this.saveNotice(previous);
      await this.advance(next);
    }, error => this.setupError(error, identity));
  }

  requestIdentity(credentials, feedback) {
    this.view.identity(credentials, identity => this.boot(identity), feedback);
  }

  setupError(error, identity) {
    if (error.status === 401) {
      const invitation = readSessionValue(this.keys.invite);
      if (invitation) {
        this.requestIdentity(credentialsFor(this.keys, identity),
          'Undangan belum dapat digunakan. Periksa kode dan cohort yang menyertai undangan.');
      } else {
        this.view.message('Sesi tidak dapat dipulihkan', 'Buka kembali tautan undangan dari peneliti.');
      }
      return;
    }
    this.view.message('Pengujian belum dapat dilanjutkan', retryMessage, () => this.boot(identity));
  }

  ensureDashboard() {
    if (location.hash === this.study.dashboard) return;
    history.replaceState(null, '', this.study.dashboard);
    render();
  }

  async advance(task) {
    while (task <= 3) {
      const { attempt, attemptToken } = await prepareAttempt(this.sessionToken, task, this.lifecycle.signal);
      if (this.lifecycle.signal.aborted) return;
      if (isTerminal(attempt)) {
        if (this.handleTerminal(attempt)) return;
        task += 1;
        continue;
      }
      if (this.study.scope?.id !== attempt.attemptId || this.study.scope?.task !== task) {
        saveSessionValue(this.keys.scope, { id: attempt.attemptId, task });
        history.replaceState(null, '', this.study.dashboard);
        location.reload();
        return;
      }
      this.attempt = attempt;
      this.attemptToken = attemptToken;
      this.queue = evidenceQueue(attempt.attemptId);
      // Keep the success notice recoverable even if the final API response is lost.
      localStorage.setItem(successNoticeKey(attempt), '1');
      if (attempt.status === 'prepared') {
        this.ensureDashboard();
        this.instructions();
      } else if (this.queue.hasSurrender()) {
        this.stop('complete');
      } else {
        this.activate();
        render();
      }
      return;
    }
    this.view.finished(readSessionValue(this.keys.notice));
    clearTimeout(this.timer);
    this.lifecycle.abort();
  }

  instructions(feedback) {
    this.view.instructions(this.attempt, readSessionValue(this.keys.notice), () => this.start(), feedback);
  }

  start() {
    this.run(async () => {
      this.ensureDashboard();
      const attempt = await this.action('start');
      if (!await this.updateAttempt(attempt)) return;
      if (attempt.status !== 'running') throw new Error('attempt_not_running');
      sessionStorage.removeItem(this.keys.notice);
      this.activate();
    }, () => this.instructions('Tugas belum dapat dimulai. Periksa koneksi Anda, lalu coba lagi.'));
  }

  activate() {
    this.study.tracking = true;
    this.view.running();
    this.needsSync = true;
  }

  action(name, body) {
    return attemptAction(this.attempt, this.attemptToken, name, body, this.lifecycle.signal);
  }

  saveNotice(attempt) {
    if (attempt.status === 'timeout') {
      saveSessionValue(this.keys.notice, `Waktu Tugas ${attempt.task} habis. Hasil sudah tersimpan.`);
    } else {
      sessionStorage.removeItem(this.keys.notice);
    }
  }

  handleTerminal(attempt) {
    evidenceQueue(attempt.attemptId).clear();
    this.saveNotice(attempt);
    const key = successNoticeKey(attempt);
    if (attempt.status !== 'success') {
      localStorage.removeItem(key);
      return false;
    }
    if (localStorage.getItem(key) !== '1') return false;

    this.showSuccess(attempt);
    return true;
  }

  showSuccess(attempt, feedback) {
    this.view.taskCompleted(attempt.task, () => this.run(async () => {
      localStorage.removeItem(successNoticeKey(attempt));
      await this.advance(attempt.task + 1);
    }, () => this.showSuccess(attempt, 'Tugas berikutnya belum dapat disiapkan. Silakan coba lagi.')), feedback);
  }

  async updateAttempt(attempt) {
    if (this.lifecycle.signal.aborted) return false;
    this.attempt = attempt;
    if (!isTerminal(attempt)) return true;

    this.study.tracking = false;
    this.terminalAction = null;
    this.needsSync = this.needsStatus = false;
    clearTimeout(this.timer);
    this.view.syncError();
    this.attempt = null;
    try {
      if (!this.handleTerminal(attempt)) {
        if (attempt.task < 3) this.view.loading();
        await this.advance(attempt.task + 1);
      }
    } catch (error) {
      this.setupError(error);
    }
    return false;
  }

  deadline() {
    return Math.max(Date.parse(this.attempt.deadlineAt), this.clockRetryAt ?? 0);
  }

  canTrack() {
    if (!this.study.tracking) return false;
    if (Date.now() >= this.deadline()) {
      this.stop('timeout');
      return false;
    }
    return true;
  }

  wake(checkStatus = false) {
    if (!this.canTrack()) return;
    this.needsSync = true;
    this.needsStatus ||= checkStatus;
    this.drain();
  }

  schedule() {
    clearTimeout(this.timer);
    if (!this.study.tracking) return;
    const delay = Math.max(0, Math.min(checkInterval, this.deadline() - Date.now()));
    this.timer = setTimeout(() => this.wake(true), delay);
  }

  recordCertificate() {
    try {
      this.queue.enqueueCertificate();
      this.wake();
    } catch {
      this.view.syncError('Bukti sertifikat belum tersimpan. Silakan ulangi tindakan sertifikat.');
    }
  }

  askSurrender() {
    if (this.canTrack()) this.view.confirmSurrender(() => {
      if (!this.canTrack()) return;
      try {
        this.queue.saveSurrender();
        this.stop('complete');
      } catch {
        this.view.message('Permintaan belum tersimpan', retryMessage, () => this.askSurrender());
      }
    });
  }

  stop(action) {
    this.study.tracking = false;
    this.terminalAction = action;
    this.finalizationFailed = false;
    this.view.loading();
    this.drain();
  }

  finalize() {
    const action = this.terminalAction;
    const body = action === 'complete' ? { status: 'failed' } : undefined;
    this.run(async () => {
      const attempt = await this.action(action, body);
      if (!await this.updateAttempt(attempt)) return;
      if (action !== 'timeout' || attempt.status !== 'running') {
        throw new Error('unexpected_terminal_response');
      }
      // Only the backend can decide whether the local clock reached the deadline early.
      this.clockRetryAt = Date.now() + clockRetryInterval;
      this.terminalAction = null;
      this.activate();
      render();
    }, () => {
      this.finalizationFailed = true;
      this.view.message('Hasil tugas belum terkonfirmasi', retryMessage, () => this.stop(action));
    });
  }

  drain() {
    if (this.busy || this.lifecycle.signal.aborted) return;
    if (this.terminalAction && !this.finalizationFailed) {
      this.finalize();
      return;
    }
    if (!this.needsSync || !this.canTrack()) return;

    const checkStatus = this.needsStatus;
    this.needsSync = this.needsStatus = false;
    this.run(async () => {
      if (checkStatus && !await this.updateAttempt(await this.action(''))) return;
      await this.flushEvidence();
      if (this.study.tracking) this.view.syncError();
    }, () => {
      this.needsSync = this.needsStatus = false;
      if (this.study.tracking) this.view.syncError('Hasil belum tersinkron.');
    });
  }

  async flushEvidence() {
    while (this.canTrack()) {
      const event = this.queue.next(this.attempt, window.LMSLearning.getStateFor('pasar-modal-basic'));
      if (!event) return;
      try {
        const attempt = await this.action('events', event);
        if (this.lifecycle.signal.aborted) return;
        this.queue.accepted();
        if (!await this.updateAttempt(attempt)) return;
      } catch (error) {
        if (error.code === 'unexpected_sequence' && Number.isInteger(error.expectedSequence)
          && error.expectedSequence > 0 && error.expectedSequence <= 200
          && error.expectedSequence !== event.sequence) {
          // The backend checks the event ID before rejecting its sequence.
          this.queue.resequence(event, error.expectedSequence);
        } else if (error.code === 'activity_already_recorded') {
          const attempt = await this.action('');
          if (!await this.updateAttempt(attempt)) return;
          if (!Object.hasOwn(attempt.evidence, event.data.activity)) throw error;
          this.queue.accepted();
        } else {
          throw error;
        }
      }
    }
  }
}

export function startStudy(study) {
  new StudyController(study).initialize();
}
