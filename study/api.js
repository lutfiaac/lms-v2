const base = 'https://lmsku-testing.vercel.app/api/study';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const dates = ['preparedAt', 'startedAt', 'deadlineAt', 'finishedAt'];
const statuses = ['prepared', 'running', 'success', 'failed', 'timeout'];

export function isTerminal(attempt) {
  return ['success', 'failed', 'timeout'].includes(attempt?.status);
}

function isAttempt(value) {
  return value && uuid.test(value.attemptId) && [1, 2, 3].includes(value.task)
    && statuses.includes(value.status) && Number.isInteger(value.eventCount)
    && value.eventCount >= 0 && value.eventCount <= 200
    && value.evidence && typeof value.evidence === 'object' && !Array.isArray(value.evidence)
    && value.limitMs === (value.task === 3 ? 180000 : 300000)
    && dates.every(key => value[key] === null || Number.isFinite(Date.parse(value[key])))
    && value.preparedAt !== null
    && (value.status === 'prepared' || (value.startedAt !== null && value.deadlineAt !== null))
    && (!isTerminal(value) || (value.finishedAt !== null && Number.isInteger(value.durationMs)
      && value.durationMs >= 0));
}

function hasToken(value, id) {
  return typeof value === 'string' && value.startsWith(id + '.')
    && /^[A-Za-z0-9_-]{43}$/.test(value.slice(id.length + 1));
}

export class StudyApiError extends Error {
  constructor(code, status, attempt, expectedSequence) {
    super(code);
    this.code = code;
    this.status = status;
    this.attempt = attempt;
    this.expectedSequence = expectedSequence;
  }
}

async function request(path, token, { body, method = 'POST', signal }) {
  const headers = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  });
  const value = await response.json();
  if (!response.ok) {
    throw new StudyApiError(value?.error || 'request_failed', response.status,
      value?.attempt, value?.expectedSequence);
  }
  return value;
}

export async function openSession(token, participantCode, cohort, signal) {
  const result = await request('/sessions', token, {
    body: { participantCode, variant: 'existing', cohort },
    signal,
  });
  if (!result || !uuid.test(result.sessionId) || !hasToken(result.sessionToken, result.sessionId)
    || !Array.isArray(result.attempts) || !result.attempts.every(isAttempt)) {
    throw new Error('invalid_session_response');
  }
  return result;
}

export async function prepareAttempt(sessionToken, task, signal) {
  const result = await request('/attempts', sessionToken, { body: { task }, signal });
  if (!isAttempt(result?.attempt) || result.attempt.task !== task
    || !hasToken(result.attemptToken, result.attempt.attemptId)) {
    throw new Error('invalid_prepare_response');
  }
  return result;
}

export async function attemptAction(attempt, attemptToken, action, body, signal) {
  const path = '/attempts/' + attempt.attemptId;
  const matches = value => isAttempt(value)
    && value.attemptId === attempt.attemptId && value.task === attempt.task;
  try {
    const result = await request(path + (action ? '/' + action : ''), attemptToken, {
      body,
      method: action ? 'POST' : 'GET',
      signal,
    });
    if (!matches(result?.attempt) || (action === 'events' && result.eventAccepted !== true)) {
      throw new Error('invalid_attempt_response');
    }
    return result.attempt;
  } catch (error) {
    if (matches(error.attempt) && (isTerminal(error.attempt)
      || (action === 'timeout' && error.code === 'deadline_not_reached'))) {
      return error.attempt;
    }
    throw error;
  }
}
