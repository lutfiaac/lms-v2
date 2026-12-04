(() => {
  if (new URLSearchParams(location.search).get('study') !== '1') return;

  const keys = {
    invite: 'lmsku:study:invite',
    session: 'lmsku:study:session',
    scope: 'lmsku:study:scope',
    notice: 'lmsku:study:notice',
  };
  const dashboard = '#/Dashboard';
  let scope;
  let storageUnavailable = false;
  function captureInvitation() {
    const fragment = new URLSearchParams(location.hash.slice(1));
    if (!fragment.has('invite')) return false;
    history.replaceState(null, '', dashboard);
    try {
      sessionStorage.setItem(keys.invite, JSON.stringify({
        token: fragment.get('invite'),
        participantCode: fragment.get('participantCode'),
        cohort: fragment.get('cohort'),
      }));
      sessionStorage.removeItem(keys.scope);
      sessionStorage.removeItem(keys.notice);
    } catch {
      storageUnavailable = true;
    }
    return true;
  }

  captureInvitation();
  try {
    localStorage.getItem(keys.scope);
    const stored = JSON.parse(sessionStorage.getItem(keys.scope));
    if ([1, 2, 3].includes(stored?.task)
      && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(stored.id)) {
      scope = stored;
    }
  } catch {
    storageUnavailable = true;
  }
  if (!scope && location.hash !== dashboard) history.replaceState(null, '', dashboard);

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('study.css', document.currentScript.src);
  document.head.append(css);

  const dialog = document.createElement('dialog');
  dialog.className = 'study-dialog';
  dialog.setAttribute('aria-labelledby', 'study-title');
  dialog.setAttribute('closedby', 'none');
  dialog.innerHTML = '<h2 id="study-title" tabindex="-1" autofocus>Menyiapkan pengujian</h2>';
  dialog.addEventListener('cancel', event => event.preventDefault());
  document.body.append(dialog);
  dialog.showModal();

  const study = { dashboard, dialog, keys, scope, storageUnavailable, tracking: false };
  window.LMSStudy = study;
  window.addEventListener('hashchange', () => {
    if (captureInvitation()) location.reload();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });

  async function start() {
    try {
      const { startStudy } = await import('./controller.js');
      startStudy(study);
    } catch {
      const message = document.createElement('p');
      message.textContent = 'Pengujian belum dapat dimuat. Silakan muat ulang halaman.';
      dialog.append(message);
    }
  }

  document.addEventListener('DOMContentLoaded', start, { once: true });
})();
