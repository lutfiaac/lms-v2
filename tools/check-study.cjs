/* Chrome UI regression against the backend's real HTTP handler and SQL in PGlite. */
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
const backend = path.resolve(process.env.STUDY_BACKEND_DIR || path.join(root, '../lmsku-testing'));
const backendRequire = createRequire(path.join(backend, 'package.json'));
const { require: requireTs } = backendRequire('tsx/cjs/api');
const { PGlite } = backendRequire('@electric-sql/pglite');
const { handleStudyRequest } = requireTs(path.join(backend, 'src/study/http.ts'), __filename);
const { inviteToken } = requireTs(path.join(backend, 'src/study/tokens.ts'), __filename);
const api = 'https://lmsku-testing.vercel.app/api/study/';
const existing = 'https://lmsku-v2.vercel.app';
const key = randomBytes(32);
const adminToken = randomBytes(32).toString('hex');
const database = new PGlite();
const requests = [];
let origin;
const artifacts = path.join(root, 'tmp', 'study-' + Date.now());
const fixtures = {
  success: 'TESTINT' + randomBytes(4).toString('hex').toUpperCase(),
  outcomes: 'TESTINT' + randomBytes(4).toString('hex').toUpperCase(),
};
let dropResponseFor;
let nextPreparationGate;
let shortenDeadlineOnStart = false;
let baseline = false;

const baselineFiles = new Map(['index.html', 'learning.js', 'learning-ui.js'].map(file => [
  '/' + file,
  execFileSync('git', ['show', 'a8442d8:' + file], { cwd: root }).toString('base64'),
]));

async function initializeDatabase() {
  process.env.STUDY_TOKEN_KEY = key.toString('hex');
  process.env.STUDY_ADMIN_TOKEN = adminToken;
  await database.exec('create role anon; create role authenticated; create role service_role bypassrls');
  const migration = path.join(backend, 'supabase/migrations/20261202090000_create_study.sql');
  await database.exec(fs.readFileSync(migration, 'utf8'));
}

async function rpc(name, args) {
  const values = Object.entries(args);
  const parameters = values.map(([arg], index) => `${arg} => $${index + 1}`).join(', ');
  const result = await database.query(`select public.${name}(${parameters}) as value`,
    values.map(([arg, value]) => arg === 'p_payload' ? JSON.stringify(value) : value));
  return result.rows[0].value;
}

async function serveApi(request) {
  const route = request.url.slice(api.length).split('?')[0];
  const segments = route.split('/');
  const headers = new Headers(request.headers);
  headers.set('Origin', existing);
  const body = request.postData;
  const options = { method: request.method, headers, body };
  if (request.method !== 'OPTIONS') requests.push({ route, body });
  if (route === 'attempts' && request.method === 'POST' && nextPreparationGate) {
    const gate = nextPreparationGate;
    nextPreparationGate = undefined;
    await gate;
  }
  let response = await handleStudyRequest(new Request(request.url, options), segments, rpc);
  if (shortenDeadlineOnStart && request.method === 'POST' && segments.at(-1) === 'start' && response.ok) {
    shortenDeadlineOnStart = false;
    await database.query(`
      update study_attempts
      set prepared_at = clock_timestamp() - interval '300 sec',
          started_at = clock_timestamp() - interval '295 sec'
      where id = $1`, [segments[1]]);
    response = await handleStudyRequest(new Request(api + segments.slice(0, 2).join('/'), { headers }),
      segments.slice(0, 2), rpc);
  }
  return response;
}

async function storedAttempts(code) {
  const result = await database.query(`
    select task, status, cohort, variant, started_at, deadline_at, finished_at, duration_ms,
           event_count, evidence, verification_status, study_attempts.id
    from study_attempts join study_participants on participant_id = study_participants.id
    where participant_code = $1 order by task`, [code]);
  return result.rows;
}

function invitation(code, { includeIdentity = true, query = '?study=1' } = {}) {
  const token = inviteToken(key, 'internal', 'existing', code);
  const fragment = new URLSearchParams({ invite: token });
  if (includeIdentity) {
    fragment.set('participantCode', code);
    fragment.set('cohort', 'internal');
  }
  return '/' + query + '#' + fragment;
}

async function run() {
  await initializeDatabase();
  fs.mkdirSync(artifacts, { recursive: true });
  const chromePath = process.env.CHROME_PATH
    || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const server = spawn(process.execPath, [path.join(__dirname, 'serve.cjs')], {
    env: { ...process.env, PORT: '0' },
    windowsHide: true, stdio: 'pipe',
  });
  const serverReady = new Promise((resolve, reject) => {
    server.stdout.once('data', data => resolve(data.toString().trim()));
    server.once('error', reject);
    server.once('exit', () => reject(new Error('Local server exited during startup')));
  });
  const profile = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'lmsku-study-'));
  const chrome = spawn(chromePath, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0',
    '--window-size=1440,960', `--user-data-dir=${profile}`, 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  const chromeClosed = new Promise(resolve => chrome.once('close', resolve));

  let socket;
  let session;
  let nextCommand = 0;
  const pending = new Map();
  const errors = [];

  function send(method, params = {}, sessionId = session) {
    return new Promise((resolve, reject) => {
      const id = ++nextCommand;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, ...(sessionId && { sessionId }) }));
    });
  }

  async function respond({ requestId, request }, requestSession) {
    if (request.url.startsWith(origin)) {
      const pathname = new URL(request.url).pathname;
      const file = pathname === '/' ? '/index.html' : pathname;
      const body = baseline && baselineFiles.get(file);
      if (!body) {
        await send('Fetch.continueRequest', { requestId }, requestSession);
        return;
      }
      await send('Fetch.fulfillRequest', {
        requestId, responseCode: 200, body,
        responseHeaders: [{
          name: 'Content-Type',
          value: file.endsWith('.js') ? 'application/javascript; charset=utf-8' : 'text/html; charset=utf-8',
        }],
      }, requestSession);
      return;
    }
    const response = await serveApi(request);
    if (request.method !== 'OPTIONS' && request.url.endsWith('/' + dropResponseFor)) {
      assert(response.ok);
      dropResponseFor = undefined;
      await send('Fetch.failRequest', { requestId, errorReason: 'ConnectionReset' }, requestSession);
      return;
    }
    const headers = new Headers(response.headers);
    if (headers.get('access-control-allow-origin') === existing) {
      headers.set('Access-Control-Allow-Origin', origin);
    }
    await send('Fetch.fulfillRequest', {
      requestId,
      responseCode: response.status,
      responseHeaders: [...headers].map(([name, value]) => ({ name, value })),
      body: Buffer.from(await response.arrayBuffer()).toString('base64'),
    }, requestSession);
  }

  async function evaluate(expression, label = expression) {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error('Browser evaluation failed: ' + label);
    return result.result.value;
  }

  async function until(expression, timeout = 15000) {
    const limit = Date.now() + timeout;
    while (Date.now() < limit) {
      if (errors.length) throw new Error(errors[0]);
      try {
        if (await evaluate(expression)) return;
      } catch (error) {
        if (!/Cannot find context|Execution context was destroyed|Inspected target navigated/.test(error.message)) {
          throw error;
        }
      }
      await delay(100);
    }
    const page = await evaluate(`({
      search: location.search,
      route: location.hash.startsWith('#/') ? location.hash : '',
      state: document.readyState,
      open: document.querySelector('.study-dialog')?.open,
      dialog: document.querySelector('.study-dialog')?.innerText,
      tracking: window.LMSStudy?.tracking,
      progress: window.LMSLearning?.getStateFor('pasar-modal-basic').completed,
    })`);
    throw new Error('Timed out: ' + expression + '\n' + JSON.stringify(page)
      + '\nAPI routes: ' + requests.map(({ route }) => route.replace(/attempts\/[^/]+/, 'attempts/{id}')).join(', '));
  }

  async function click(selector) {
    const locate = `(async () => {
      const element = document.querySelector(${JSON.stringify(selector)});
      if (!element) return null;
      element.scrollIntoView({ block: 'center', behavior: 'instant' });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (!element.isConnected) return null;
      const rect = element.getBoundingClientRect();
      const point = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      return element.contains(document.elementFromPoint(point.x, point.y)) ? point : null;
    })()`;
    let point;
    for (let wait = 0; !point && wait < 30; wait += 1) {
      point = await evaluate(locate);
      if (!point) await delay(50);
    }
    assert(point, 'Control cannot receive a click: ' + selector);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
  }

  async function open(route) {
    const url = new URL(route, origin);
    await send('Page.navigate', { url: url.href });
    if (!url.searchParams.has('study') && url.searchParams.get('reset') === '1') {
      url.searchParams.delete('reset');
    }
    await until('document.readyState === "complete" && !!window.LMSLearning'
      + ' && location.search === ' + JSON.stringify(url.search)
      + ' && !location.hash.startsWith("#invite=")');
  }

  async function followLink(selector) {
    const link = 'document.querySelector(' + JSON.stringify(selector) + ')';
    await until('!!' + link);
    const hash = await evaluate(`(() => {
      const link = ${link};
      link.focus();
      return link.hash;
    })()`);
    const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...enter });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...enter });
    await until('location.hash === ' + JSON.stringify(hash));
  }

  async function reload() {
    await send('Page.reload');
    await until('document.readyState === "complete" && !!window.LMSLearning');
  }

  async function task(number, progress) {
    await until(`document.querySelector('.study-dialog[open] h2')?.textContent.startsWith('Tugas ${number} ·')`);
    assert.equal(await evaluate('location.hash'), '#/Dashboard');
    assert.equal(await evaluate('LMSLearning.getStateFor("pasar-modal-basic").completed.length'), progress);
    assert.equal(await evaluate('document.querySelector(".study-controls").hidden'), true);
    assert.equal(await evaluate('document.activeElement.id'), 'study-title');
    const minutes = number === 3 ? 3 : 5;
    const copy = await evaluate('document.querySelector(".study-dialog").textContent');
    assert(copy.includes(`Batas waktu ${minutes} menit.`));
    assert(!copy.includes('**'));
    assert.equal(await evaluate('document.querySelectorAll(".study-dialog p strong").length'), number === 1 ? 3 : 2);
  }

  async function startTask() {
    await click('.study-primary');
    await until('window.LMSStudy?.tracking && !document.querySelector(".study-dialog[open]")');
    assert.equal(await evaluate('document.querySelector(".study-controls").innerText'), 'Menyerah');
  }

  async function taskCompleted(number, participantCode) {
    await until(`document.querySelector('.study-dialog[open] h2')?.textContent === 'Tugas ${number} selesai'`);
    assert.equal(await evaluate('document.querySelector(".study-dialog button").textContent'), 'Lanjutkan');
    assert.equal(await evaluate('LMSStudy.tracking'), false);
    assert.equal(await evaluate('document.querySelector(".study-controls").hidden'), true);
    const attempts = await storedAttempts(participantCode);
    assert.equal(attempts.length, number);
    assert.equal(attempts.at(-1).status, 'success');
    return attempts;
  }

  async function quiz() {
    await until('!!document.querySelector("#learning-quiz")');
    const count = await evaluate('document.querySelectorAll("#learning-quiz fieldset").length');
    for (let question = 0; question < count; question += 1) {
      await click(`#learning-quiz input[name="q${question}"][value="0"]`);
    }
    await click('#learning-quiz button[type="submit"]');
  }

  async function completeMaterial(index) {
    await followLink(`.tile[href$="?materi=${index}"]`);
    await until('!!document.querySelector("#lesson-reading")');
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 520, y: 330, deltaX: 0, deltaY: 280 });
    await until(`window.LMSLearning?.status('materi-${index}') === 'Completed'`);
  }

  async function marketBasic(module = true) {
    await followLink('#available [data-module="Pasar Modal"] .enter');
    await until('document.body.dataset.page === "category"');
    if (!module) return;
    await followLink('.category-card[href="#/Activity/show/27"]');
    await until('document.body.dataset.page === "module"');
  }

  async function backToModule() {
    await followLink('.detail .actions a');
    await until('document.body.dataset.page === "module"');
  }

  async function playVideo() {
    await until('document.querySelector("#learning-video")?.readyState >= 2');
    await evaluate('document.querySelector("#learning-video").focus()');
    const space = { key: ' ', code: 'Space', windowsVirtualKeyCode: 32 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...space });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...space });
    await until('!document.querySelector("#learning-video")?.paused || LMSLearning.status("video") === "Completed"');
    await until('LMSLearning.status("video") === "Completed"', 45000);
  }

  async function screenshot() {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
    await evaluate(`Promise.all([document.fonts.ready, ...Array.from(document.images)
      .filter(image => image.loading !== 'lazy' || image.getBoundingClientRect().top < innerHeight)
      .map(image => image.decode().catch(() => {}))]).then(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))))`);
    return (await send('Page.captureScreenshot')).data;
  }

  async function compareScreenshot(expected, name) {
    const actual = await screenshot();
    if (actual === expected) return;
    // Chrome can round a handful of antialiased edge pixels by one channel value.
    const equivalent = await evaluate(`(async () => {
      async function pixels(png) {
        const image = new Image();
        image.src = 'data:image/png;base64,' + png;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      }
      const [a, b] = await Promise.all([pixels('${actual}'), pixels('${expected}')]);
      if (a.width !== b.width || a.height !== b.height) return false;
      let changed = 0;
      for (let i = 0; i < a.data.length; i += 4) {
        let maxDifference = 0;
        for (let channel = 0; channel < 4; channel++) {
          maxDifference = Math.max(maxDifference, Math.abs(a.data[i + channel] - b.data[i + channel]));
        }
        if (maxDifference > 1 || (maxDifference > 0 && ++changed > 64)) return false;
      }
      return true;
    })()`, 'compare screenshot pixels');
    if (equivalent) return;
    fs.writeFileSync(path.join(artifacts, name + '-baseline.png'), Buffer.from(expected, 'base64'));
    fs.writeFileSync(path.join(artifacts, name + '-current.png'), Buffer.from(actual, 'base64'));
    assert.fail('Visual regression: ' + name + ' (see ' + artifacts + ')');
  }

  try {
    origin = await serverReady;
    const debuggerUrl = await new Promise((resolve, reject) => {
      let output = '';
      chrome.stderr.on('data', chunk => {
        output += chunk;
        const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
        if (match) resolve(match[1]);
      });
      chrome.on('error', reject);
      setTimeout(() => reject(new Error('Chrome startup timed out')), 15000).unref();
    });
    socket = new globalThis.WebSocket(debuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    socket.addEventListener('message', ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) {
        const command = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) command.reject(new Error(message.error.message));
        else command.resolve(message.result);
      }
      if (message.method === 'Fetch.requestPaused') {
        void respond(message.params, message.sessionId).catch(error => errors.push(error.message));
      }
      if (message.method === 'Runtime.exceptionThrown') {
        errors.push(message.params.exceptionDetails.exception?.description || 'Browser exception');
      }
    });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' }, null);
    session = (await send('Target.attachToTarget', { targetId, flatten: true }, null)).sessionId;
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Fetch.enable', { patterns: [{ urlPattern: api + '*' }, { urlPattern: origin + '/*' }] });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `
      if (location.search.includes('study=1')) {
        new MutationObserver(() => {
          const title = document.querySelector('.study-dialog[open] h2')?.textContent;
          const recorded = sessionStorage.getItem('test:study-dialogs');
          if (!title || !recorded) return;
          const titles = JSON.parse(recorded);
          if (titles.at(-1) === title) return;
          titles.push(title);
          sessionStorage.setItem('test:study-dialogs', JSON.stringify(titles));
        }).observe(document, { childList: true, subtree: true });
      }` });

    for (const [number, progress] of [[0, 0], [1, 0], [2, 5], [3, 12]]) {
      const route = number ? '/?task=' + number + '&run=study-visual' : '/';
      baseline = true;
      await open(route);
      const dashboard = await screenshot();
      await marketBasic();
      const module = await screenshot();
      baseline = false;
      await send('Page.navigate', { url: 'about:blank' });
      await open(route);
      await compareScreenshot(dashboard, 'dashboard-' + number);
      await marketBasic();
      await compareScreenshot(module, 'module-' + number);
      assert.equal(await evaluate('!!window.LMSStudy || !!document.querySelector(".study-dialog")'), false);
      assert.equal(await evaluate('LMSLearning.getState().completed.length'), progress);
    }
    assert.equal(requests.length, 0);
    console.log('PASS baseline screenshots for Dashboard and module in normal mode and all three previews');
    await open('/');
    const normalKey = await evaluate('LMSLearning.key');
    await marketBasic();
    await followLink('.tile[href$="?type=pretest"]');
    await until('!!document.querySelector(".locked")');
    await backToModule();
    await followLink('.tile[href$="?type=video"]');
    await playVideo();
    await backToModule();
    await followLink('.tile[href$="?type=pretest"]');
    await quiz();
    await until('!!document.querySelector("#retry-quiz")');
    await click('#retry-quiz');
    await quiz();
    await backToModule();
    await completeMaterial(0);
    await backToModule();
    await reload();
    await until('document.body.dataset.page === "module"');
    assert.equal(await evaluate('LMSLearning.getState().completed.length'), 3);
    assert.equal(await evaluate('LMSLearning.getState().results.pretest.attempts'), 2);
    const normalData = await evaluate('localStorage.getItem(LMSLearning.key)');
    await followLink('.brand');
    await followLink('.metric-certificates');
    await until('document.body.dataset.page === "certificates"');
    assert.equal(await evaluate('document.querySelector("#certificate-results .certificate-card").id'),
      'open-certificate-syariah-basic');
    await open('/?task=2&session=study-regression&run=study-priority');
    assert.equal(await evaluate('LMSLearning.run'), 'study-priority');
    await marketBasic();
    await completeMaterial(3);
    assert.equal(await evaluate('LMSLearning.getState().completed.length'), 6);
    await open('/?task=2&run=study-priority&reset=1');
    assert.equal(await evaluate('LMSLearning.getState().completed.length'), 5);
    await open('/?task=3&session=study-regression');
    assert.equal(await evaluate('LMSLearning.run'), 'study-regression');
    await click('.metric-certificates');
    await until('!!document.querySelector("#open-certificate")');
    assert.equal(await evaluate('document.querySelector("#certificate-results .certificate-card").id'),
      'open-certificate');
    await click('#open-certificate');
    await send('Page.bringToFront');
    await until('document.body.dataset.page === "certificates"');
    const previewPdf = (await send('Target.getTargets', {}, null)).targetInfos.find(target =>
      target.url.endsWith('/assets/sertifikat-pasar-modal-basic.pdf'));
    assert(previewPdf);
    await send('Target.closeTarget', { targetId: previewPdf.targetId }, null);
    console.log('PASS normal prerequisites, video, quiz retry, reading, reload, preview reset and native PDF tab');

    await open('/?study=1');
    await until('document.querySelector("#study-title")?.textContent === "Undangan diperlukan"');
    assert.equal(requests.length, 0);

    await open(invitation(fixtures.success, { query: '?study=1&task=3&reset=1&run=study-priority' }));
    await task(1, 0);
    assert.equal(await evaluate('location.href.includes("invite")'), false);
    assert.equal((await storedAttempts(fixtures.success))[0].started_at, null);
    const firstId = (await storedAttempts(fixtures.success))[0].id;
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await task(1, 0);
    await reload();
    await task(1, 0);
    assert.equal((await storedAttempts(fixtures.success))[0].id, firstId);
    assert.equal(requests.some(({ route }) => route.endsWith('/start')), false);
    const primarySession = session;
    const otherTab = await send('Target.createTarget', { url: 'about:blank' }, null);
    try {
      session = (await send('Target.attachToTarget', { targetId: otherTab.targetId, flatten: true }, null)).sessionId;
      await send('Fetch.enable', { patterns: [{ urlPattern: api + '*' }] });
      await open(invitation(fixtures.success));
      await until('document.querySelector("#study-title")?.textContent === "Sesi aktif di tab lain"');
      assert.equal((await storedAttempts(fixtures.success)).length, 1);
    } finally {
      await send('Target.closeTarget', { targetId: otherTab.targetId }, null);
      session = primarySession;
      await send('Page.bringToFront');
    }

    dropResponseFor = 'start';
    await click('.study-primary');
    await until('!!document.querySelector(".study-error")');
    const started = (await storedAttempts(fixtures.success))[0];
    await startTask();
    assert.deepEqual((await storedAttempts(fixtures.success))[0], started);
    assert.equal(await evaluate('LMSLearning.key'), 'lmsku:existing:study:' + firstId + ':v1');
    await marketBasic(false);
    await followLink('.category-card[href$="course=pasar-modal-intermediate"]');
    await followLink('.tile[href*="type=video"]');
    await playVideo();
    assert.equal((await storedAttempts(fixtures.success))[0].event_count, 0);
    assert.equal(await evaluate('LMSLearning.getStateFor("pasar-modal-basic").completed.length'), 0);
    await followLink('.brand');
    await marketBasic();
    await followLink('.tile[href$="?type=video"]');
    dropResponseFor = 'events';
    await playVideo();
    await until('document.querySelector(".study-sync-message").textContent.includes("belum tersinkron")');
    assert.equal(await evaluate('LMSLearning.status("video")'), 'Completed');
    const firstEvent = requests.find(({ route }) => route.endsWith('/events'));
    await reload();
    await until('window.LMSStudy?.tracking && !document.querySelector(".study-dialog[open]")');
    await until(`!JSON.parse(localStorage.getItem('lmsku:study:evidence:${firstId}'))?.pending`);
    assert.equal(await evaluate('location.hash'), '#/Activity/detail?type=video');
    const retry = requests.filter(({ route }) => route.endsWith('/events')).at(-1);
    assert.deepEqual(JSON.parse(retry.body), JSON.parse(firstEvent.body));
    assert.equal((await storedAttempts(fixtures.success))[0].event_count, 1);
    assert.deepEqual((await storedAttempts(fixtures.success))[0].deadline_at, started.deadline_at);
    await backToModule();
    await followLink('.tile[href$="?type=pretest"]');
    await quiz();
    await until('!!document.querySelector("#retry-quiz")');
    await click('#retry-quiz');
    await quiz();
    await backToModule();
    for (let index = 0; index < 3; index += 1) {
      await completeMaterial(index);
      if (index < 2) await backToModule();
    }
    const acknowledgedLater = await taskCompleted(1, fixtures.success);
    await reload();
    assert.deepEqual(await taskCompleted(1, fixtures.success), acknowledgedLater);
    await evaluate(`sessionStorage.setItem('test:study-dialogs', JSON.stringify(['Tugas 1 selesai']))`);
    const preparation = Promise.withResolvers();
    nextPreparationGate = preparation.promise;
    await click('.study-primary');
    await until('document.querySelector(".study-dialog button")?.disabled');
    assert.equal(await evaluate('document.querySelector("#study-title").textContent'), 'Tugas 1 selesai');
    assert.equal(await evaluate('document.querySelector(".study-dialog button").textContent'), 'Menyiapkan…');
    assert.equal((await storedAttempts(fixtures.success)).length, 1);
    preparation.resolve();
    await task(2, 5);
    assert.deepEqual(await evaluate('JSON.parse(sessionStorage.getItem("test:study-dialogs"))'),
      ['Tugas 1 selesai', 'Menyiapkan pengujian', 'Tugas 2 · Melanjutkan Pembelajaran']);
    console.log('PASS T1 actual UI, prepared/running reload, idempotent replay, and success notice before T2');

    await startTask();
    await marketBasic();
    for (let index = 3; index < 9; index += 1) {
      await completeMaterial(index);
      await backToModule();
    }
    await followLink('.tile[href$="?type=posttest"]');
    await quiz();
    await taskCompleted(2, fixtures.success);
    dropResponseFor = 'attempts';
    await click('.study-primary');
    await until('document.querySelector(".study-error")?.textContent.includes("belum dapat disiapkan")');
    assert.equal(await evaluate('document.querySelector("#study-title").textContent'), 'Tugas 2 selesai');
    const preparedThird = (await storedAttempts(fixtures.success))[2];
    await reload();
    await task(3, 12);
    assert.deepEqual((await storedAttempts(fixtures.success))[2], preparedThird);
    const expectedT2 = ['materi_4', 'materi_5', 'materi_6', 'materi_7', 'materi_8', 'materi_9',
      'post_test', 'module_completed'];
    assert.deepEqual(Object.keys((await storedAttempts(fixtures.success))[1].evidence).sort(),
      [...expectedT2].sort());
    console.log('PASS T2 original catalog and activities, 5/12 seed and only new activity/module evidence');

    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    assert.equal(await evaluate(`(() => {
      const bounds = document.querySelector('.study-dialog').getBoundingClientRect();
      return bounds.left >= 0 && bounds.right <= innerWidth && bounds.bottom <= innerHeight;
    })()`), true);
    fs.writeFileSync(path.join(artifacts, 'instructions-mobile.png'), Buffer.from(await screenshot(), 'base64'));
    await send('Emulation.clearDeviceMetricsOverride');
    await startTask();
    await click('.metric-certificates');
    await until('!!document.querySelector("#open-certificate")');
    assert.equal(await evaluate('document.querySelector("#certificate-results .certificate-card").id'),
      'open-certificate');
    assert.equal((await storedAttempts(fixtures.success))[2].event_count, 0);
    await click('#open-certificate-syariah-basic');
    await send('Page.bringToFront');
    assert.equal((await storedAttempts(fixtures.success))[2].event_count, 0);
    await evaluate('window.originalOpen = window.open; window.open = () => null');
    await click('#open-certificate');
    await evaluate('window.open = window.originalOpen');
    assert.equal((await storedAttempts(fixtures.success))[2].event_count, 0);
    assert.equal(await evaluate('LMSStudy.tracking'), true);
    dropResponseFor = 'events';
    await click('#open-certificate');
    await send('Page.bringToFront');
    await until('document.querySelector(".study-sync-message")?.textContent.includes("belum tersinkron")');
    await click('.study-controls button:first-of-type');
    await taskCompleted(3, fixtures.success);
    const pdf = await fetch(origin + '/assets/sertifikat-pasar-modal-basic.pdf');
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers.get('content-type'), 'application/pdf');
    assert.equal((await pdf.text()).slice(0, 5), '%PDF-');
    await click('.study-primary');
    await until('document.querySelector("#study-title")?.textContent === "Pengujian selesai"');
    assert((await evaluate('document.querySelector(".study-dialog").textContent')).includes('SUS'));
    const successful = await storedAttempts(fixtures.success);
    assert.deepEqual(successful.map(row => row.status), ['success', 'success', 'success']);
    assert.deepEqual(successful.map(row => row.event_count), [5, 8, 1]);
    assert(successful.every(row => row.cohort === 'internal' && row.variant === 'existing'
      && row.started_at && row.finished_at && Number.isInteger(row.duration_ms) && row.duration_ms >= 0));
    assert.equal(successful[2].verification_status, 'link_opened');
    assert.deepEqual(successful[2].evidence.pdf, { stage: 'link_opened' });
    const storedEvents = await database.query(`
      select a.task, e.sequence, e.event_type, e.payload, e.id
      from study_events e join study_attempts a on a.id = e.attempt_id
      join study_participants p on p.id = a.participant_id
      where p.participant_code = $1 order by a.task, e.sequence`, [fixtures.success]);
    assert.deepEqual(storedEvents.rows.map(row => [row.task, row.sequence,
      row.payload.activity ?? row.event_type]), [
      ...['video_ilm', 'pre_test', 'materi_1', 'materi_2', 'materi_3']
        .map((event, index) => [1, index + 1, event]),
      ...expectedT2.map((event, index) => [2, index + 1, event]),
      [3, 1, 'certificate_download'],
    ]);
    assert.equal(new Set(storedEvents.rows.map(row => row.id)).size, 14);
    assert((await send('Target.getTargets', {}, null)).targetInfos.some(target =>
      target.url.endsWith('/assets/sertifikat-pasar-modal-basic.pdf')));
    await reload();
    await until('document.querySelector("#study-title")?.textContent === "Pengujian selesai"');
    await open(invitation(fixtures.success));
    await until('document.querySelector("#study-title")?.textContent === "Pengujian selesai"');
    assert.deepEqual(await storedAttempts(fixtures.success), successful);
    console.log('PASS T3 valid PDF tab, ignored other certificate and blocked popup, final screen and invitation reuse');

    await open(invitation(fixtures.outcomes, { includeIdentity: false }));
    await until('document.querySelector("#study-title")?.textContent === "Identifikasi peserta"');
    await evaluate(`document.querySelector('[name="participantCode"]').value = '${fixtures.outcomes}X';
      document.querySelector('[name="cohort"]').value = 'internal'`);
    await click('.study-primary');
    await until('!!document.querySelector(".study-error")');
    assert.equal((await storedAttempts(fixtures.outcomes + 'X')).length, 0);
    await evaluate(`document.querySelector('[name="participantCode"]').value = '${fixtures.outcomes.toLowerCase()}'`);
    await click('.study-primary');
    await task(1, 0);
    await startTask();
    await click('.study-controls button:last-child');
    await click('.study-actions button:first-child');
    assert.equal(await evaluate('LMSStudy.tracking'), true);
    await click('.study-controls button:last-child');
    dropResponseFor = 'complete';
    await click('.study-actions button:last-child');
    await until('document.querySelector("#study-title")?.textContent === "Hasil tugas belum terkonfirmasi"');
    await reload();
    await task(2, 5);
    assert.equal((await storedAttempts(fixtures.outcomes))[0].status, 'failed');
    shortenDeadlineOnStart = true;
    await startTask();
    await click('.study-controls button:last-child');
    await evaluate(`window.realNow = Date.now;
      Date.now = () => window.realNow() + 7000;
      window.dispatchEvent(new Event('focus'))`);
    await until('LMSStudy.tracking && !document.querySelector(".study-dialog[open]")');
    assert.equal((await storedAttempts(fixtures.outcomes))[1].status, 'running');
    await evaluate('Date.now = window.realNow');
    await task(3, 12);
    assert.equal(await evaluate('document.querySelector(".study-dialog").textContent.includes("Waktu Tugas 2 habis")'), true);
    assert.equal((await storedAttempts(fixtures.outcomes))[1].duration_ms, 300000);
    assert(requests.some(({ route }) => route.endsWith('/timeout')));
    await reload();
    await task(3, 12);
    await startTask();
    await click('.study-controls button:last-child');
    await click('.study-actions button:last-child');
    await until('document.querySelector("#study-title")?.textContent === "Pengujian selesai"');
    const outcomes = await storedAttempts(fixtures.outcomes);
    assert.deepEqual(outcomes.map(row => row.status), ['failed', 'timeout', 'failed']);
    assert.deepEqual(outcomes.map(row => row.event_count), [0, 0, 0]);
    console.log('PASS token-only invitation, wrong identity, surrender/reload, early timeout retry and task seeds');

    const participants = await database.query('select cohort, variant, count(*)::int as count'
      + ' from study_participants group by cohort, variant');
    assert.deepEqual(participants.rows, [{ cohort: 'internal', variant: 'existing', count: 2 }]);
    for (const cohort of ['research', 'internal']) {
      const response = await handleStudyRequest(new Request(api + 'admin/export?cohort=' + cohort, {
        headers: { Authorization: 'Bearer ' + adminToken },
      }), ['admin', 'export'], rpc);
      assert.equal(response.status, 200);
      const csv = await response.text();
      assert.equal(csv.includes(fixtures.success), cohort === 'internal');
      assert.equal(csv.includes(fixtures.outcomes), cohort === 'internal');
    }
    await open('/');
    assert.equal(await evaluate('LMSLearning.key'), normalKey);
    assert.equal(await evaluate('localStorage.getItem(LMSLearning.key)'), normalData);
    assert.deepEqual(errors, []);
    console.log('PASS internal/research export separation and normal progress isolation');
    console.log('Artifacts: ' + artifacts);
  } finally {
    if (socket?.readyState === globalThis.WebSocket.OPEN) {
      await send('Browser.close', {}, null).catch(() => {});
      socket.close();
    }
    chrome.kill();
    server.kill();
    await chromeClosed;
    const resolvedProfile = fs.realpathSync(profile);
    if (path.dirname(resolvedProfile) === fs.realpathSync(os.tmpdir())
      && path.basename(resolvedProfile).startsWith('lmsku-study-')) {
      fs.rmSync(resolvedProfile, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    }
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => database.close());
