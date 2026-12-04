import { openSession } from './api.js';

const participantPattern = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;
const cohorts = ['research', 'internal'];

export function readSessionValue(key) {
  return JSON.parse(sessionStorage.getItem(key));
}

export function saveSessionValue(key, value) {
  sessionStorage.setItem(key, JSON.stringify(value));
}

export function credentialsFor(keys, identity) {
  const invite = readSessionValue(keys.invite);
  if (!invite) return readSessionValue(keys.session);
  const participantCode = (identity?.participantCode ?? invite.participantCode ?? '')
    .trim().toUpperCase();
  const cohort = identity?.cohort ?? invite.cohort ?? 'research';
  return { ...invite, participantCode, cohort };
}

export function validIdentity(credentials) {
  return participantPattern.test(credentials.participantCode) && cohorts.includes(credentials.cohort);
}

export function validInvitation(token) {
  return typeof token === 'string' && /^invite\.[A-Za-z0-9_-]{43}$/.test(token);
}

export async function resumeSession(keys, credentials, signal) {
  const { token, participantCode, cohort } = credentials;
  if (validInvitation(token)) {
    // Keep the invitation and supplied identity until enrollment has been confirmed.
    saveSessionValue(keys.invite, credentials);
  }
  const session = await openSession(token, participantCode, cohort, signal);
  signal.throwIfAborted();
  saveSessionValue(keys.session, { token: session.sessionToken, participantCode, cohort });
  sessionStorage.removeItem(keys.invite);
  return session;
}

export function claimSession(sessionId, signal) {
  if (!navigator.locks) return Promise.resolve(true);
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve, reject) => {
    navigator.locks.request('lmsku-study:' + sessionId, { ifAvailable: true }, lock => {
      resolve(Boolean(lock));
      if (lock && !signal.aborted) {
        return new Promise(release => signal.addEventListener('abort', release, { once: true }));
      }
    }).catch(reject);
  });
}
