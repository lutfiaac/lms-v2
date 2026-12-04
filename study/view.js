import { tasks } from './tasks.js';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(label, action) {
  const control = element('button', label, 'study-button');
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

export function createStudyView(dialog, surrender, retrySync) {
  const loadingHeading = dialog.querySelector('#study-title');
  const controls = element('div', '', 'study-controls');
  controls.hidden = true;
  const message = element('span', '', 'study-sync-message');
  message.setAttribute('role', 'status');
  const retry = button('Coba lagi', retrySync);
  retry.hidden = true;
  const giveUp = button('Menyerah', surrender);
  controls.append(message, retry, giveUp);
  document.body.append(controls);

  function show(title, ...contents) {
    const heading = element('h2', title);
    heading.id = 'study-title';
    heading.tabIndex = -1;
    dialog.replaceChildren(heading, ...contents.filter(Boolean));
    if (!dialog.open) dialog.showModal();
    heading.focus();
  }

  function details(text) {
    return text && element('p', text);
  }

  function instruction(text) {
    const paragraph = element('p');
    const parts = text.split(/\*\*([^*]+)\*\*/g);
    paragraph.append(...parts.map((part, index) => index % 2 ? element('strong', part) : part));
    return paragraph;
  }

  function error(text) {
    const paragraph = element('p', text, 'study-error');
    paragraph.setAttribute('role', 'alert');
    return paragraph;
  }

  return {
    loading() {
      controls.hidden = true;
      if (dialog.firstElementChild !== loadingHeading) dialog.replaceChildren(loadingHeading);
      if (!dialog.open) dialog.showModal();
      loadingHeading.focus();
    },
    message(title, text, onRetry) {
      show(title, details(text), onRetry && button('Coba lagi', onRetry));
    },
    identity(credentials, submit, feedback) {
      const form = document.createElement('form');
      const code = element('label', 'Kode peserta');
      const input = document.createElement('input');
      input.name = 'participantCode';
      input.value = credentials.participantCode;
      input.autocomplete = 'off';
      input.maxLength = 32;
      input.required = true;
      code.append(input);

      const group = element('label', 'Cohort');
      const select = document.createElement('select');
      select.name = 'cohort';
      select.append(new Option('Research', 'research'), new Option('Internal', 'internal'));
      select.value = credentials.cohort === 'internal' ? 'internal' : 'research';
      group.append(select);

      const next = element('button', 'Lanjutkan', 'study-button study-primary');
      next.type = 'submit';
      form.append(code, group, feedback ? error(feedback) : '', next);
      form.addEventListener('submit', event => {
        event.preventDefault();
        submit({ participantCode: input.value, cohort: select.value });
      });
      show('Identifikasi peserta', form);
    },
    instructions(attempt, notice, start, feedback) {
      const task = tasks[attempt.task];
      const startButton = button('Mulai Tugas', () => {
        startButton.disabled = true;
        start();
      });
      startButton.classList.add('study-primary');
      show(`Tugas ${attempt.task} · ${task.title}`, details(notice), instruction(task.instruction),
        details(`Batas waktu ${attempt.limitMs / 60000} menit.`), feedback && error(feedback), startButton);
    },
    confirmSurrender(confirm) {
      const actions = element('div', '', 'study-actions');
      const cancel = button('Lanjutkan tugas', () => {
        dialog.close();
        giveUp.focus();
      });
      actions.append(cancel, button('Ya, menyerah', confirm));
      show('Menyerah pada tugas ini?', details('Hasil tugas ini akan dicatat, lalu Anda akan '
        + 'melanjutkan ke tahap berikutnya.'), actions);
      cancel.focus();
    },
    running() {
      dialog.close();
      controls.hidden = false;
    },
    syncError(text = '') {
      message.textContent = text;
      retry.hidden = !text;
    },
    taskCompleted(task, continueStudy, feedback) {
      controls.hidden = true;
      const next = button('Lanjutkan', () => {
        next.disabled = true;
        next.textContent = 'Menyiapkan…';
        continueStudy();
      });
      next.classList.add('study-primary');
      show(`Tugas ${task} selesai`, details('Hasil tugas sudah tersimpan.'), feedback && error(feedback), next);
    },
    finished(notice) {
      controls.hidden = true;
      show('Pengujian selesai', details(notice), details('Hasil pengujian Anda sudah tersimpan. '
        + 'Silakan isi kuesioner SUS secara terpisah sesuai arahan peneliti.'));
    },
  };
}
