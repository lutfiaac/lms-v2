const originalAssets = {
  logo: 'assets/original/gambar_dc22b11e1a537c3e.png',
  banner: 'assets/original/gambar_1640cfd404e4596b.png',
  greeting: 'assets/original/gambar_41ae16c23e955275.png',
  points: 'assets/original/gambar_bafef81737dc93d2.png',
  avatar: 'assets/original/gambar_2f32cb8cfbd79a3e.png',
  knowledge: 'assets/original/gambar_33c85370dd510452.png',
  'activity-mini': 'assets/original/gambar_a5b109061a8e5076.png',
  document: 'assets/original/gambar_8593800292631d19.png',
  video: 'assets/original/gambar_016e2fe0155eda4d.svg',
  test: 'assets/original/gambar_aef53b3469c51628.svg',
  edit: 'assets/original/gambar_22181c748b7b28e0.svg',
  chart: 'assets/original/gambar_25a42a82bdbdab73.svg',
  'rank-star': 'assets/original/gambar_0ce2a1354882712c.svg',
  'metric-star': 'assets/original/gambar_fae8c926b02319b6.svg',
  merchandise: 'assets/original/gambar_46606f815f283904.svg',
  heart: 'assets/original/gambar_0cddc36df6762bac.svg',
  learning: 'assets/original/gambar_ae43bf860ae9f0bb.svg',
  forum: 'assets/original/gambar_a26abec564d41944.svg',
  calendar: 'assets/original/gambar_6e4432914d590ad8.svg',
  'module-0': 'assets/original/gambar_b6de84e1600a2886.jpg',
  'module-1': 'assets/original/gambar_23ba9d56b43bd21a.png',
  'module-2': 'assets/original/gambar_8e92a54262bc095d.jpg',
  'module-3': 'assets/original/gambar_8f8b12a6eaae9bbb.png',
  'module-4': 'assets/original/gambar_ece0aec5c45e7daf.png',
  'module-5': 'assets/original/gambar_f856ac1a49c0938a.png',
  'module-6': 'assets/original/gambar_f3f2035cbcf9cafe.png',
  'module-7': 'assets/original/gambar_aa183c17af922104.jpg',
  'module-8': 'assets/original/gambar_eeb9284b70ca9d77.jpg',
  'module-9': 'assets/original/gambar_8ac90d3365ee61a1.jpg',
  'module-10': 'assets/original/gambar_2421076eb810a663.jpg',
  'module-11': 'assets/original/gambar_69766aee4eea016c.png',
  'module-12': 'assets/original/gambar_24e9810bf33788fa.jpg',
  'module-13': 'assets/original/gambar_aa9ef588af3428a9.png',
  'module-14': 'assets/original/gambar_d98e553eb0d683d5.jpg',
  'module-15': 'assets/original/gambar_92b9169ab57dc89b.png',
  'academy-0': 'assets/original/gambar_5b94f2d6166aeea5.png',
  'academy-1': 'assets/original/gambar_ecf208e4c9aca774.png',
  'academy-2': 'assets/original/gambar_12af2ce955b9be5e.jpg',
  'academy-3': 'assets/original/gambar_7faba895c823f46d.jpg',
  'academy-4': 'assets/original/gambar_533a0162f58247d6.jpg',
  'academy-5': 'assets/original/gambar_5cdba005f4ff6720.jpg',
  'academy-6': 'assets/original/gambar_164aecbb2b2b8b12.jpg',
  'academy-7': 'assets/original/gambar_b92ab880c9a81e0b.jpg',
  'medal-0': 'assets/original/gambar_9b4ce39a49e1a3bd.png',
  'medal-1': 'assets/original/gambar_27d509e41e619275.png',
  'medal-2': 'assets/original/gambar_268e8e3521a455c2.png',
  'medal-3': 'assets/original/gambar_9d3a98241af8e6f9.png',
  'medal-4': 'assets/original/gambar_7c3883b754090274.png',
};
const originalImage = (name, cls = '') =>
  `<img class="ui-icon original-icon ${cls}" src="${originalAssets[name]}" alt="" aria-hidden="true">`;
const iconBodies = {
  calendar: '<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M4 11h16M8 3v6m8-6v6"/>',
  edit: '<path d="m15 4 5 5-11 11H4v-5L15 4Z"/><path d="m12 7 5 5M3 22h18"/>',
  bell: '<path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4l-2 4Z" fill="currentColor"/><path d="M10 20h4M12 2v2"/>',
  clock:
    '<circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M12 6v6l4 2" stroke="#054f98"/>',
  user: '<circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21v-3c0-7 16-7 16 0v3Z" fill="currentColor"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  library: '<path d="M3 7h7l2-3h9v17H3Z"/><path d="M3 9h18"/>',
  chart:
    '<rect x="2" y="2" width="20" height="20" rx="5" fill="currentColor" stroke="none"/><path d="m6 15 4-5 4 2 4-6" stroke="white"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1Z" fill="currentColor" stroke="none"/>',
  document:
    '<path d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z" fill="#ffda98" stroke="none"/><path d="M14 2v6h6" stroke="white" stroke-width="2"/><path d="M8 13h5m-5 4h7" stroke="#ffa300" stroke-linecap="round"/>',
  chat: '<path d="M12 2a10 10 0 0 0-8 16l-2 4 5-2A10 10 0 1 0 12 2Z" fill="#9dbed8" stroke="none"/><circle cx="7" cy="12" r="1.4" fill="#145aa6" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="#145aa6" stroke="none"/><circle cx="17" cy="12" r="1.4" fill="#145aa6" stroke="none"/>',
};
Object.assign(iconBodies, {
  ticket:
    '<path d="M5 3h14a3 3 0 0 1 3 3v3a3 3 0 0 0 0 6v3a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-3a3 3 0 0 0 0-6V6a3 3 0 0 1 3-3Z" fill="#ffda9f" stroke="none"/><path d="m12 6 2 4 4 .5-3 3 .8 4.5-3.8-2-3.8 2 .8-4.5-3-3 4-.5Z" fill="#ff9f08" stroke="none"/>',
  heart:
    '<path d="M12 21S1 15 1 8C1 1 9 0 12 6c3-6 11-5 11 2 0 7-11 13-11 13Z" fill="#c72931" stroke="none"/><path d="M15 3c5-2 8 1 8 5 0 4-3 8-8 11Z" fill="#e99a9e" stroke="none"/>',
  copies:
    '<path d="M8 3h10l3 3v15H8Z" fill="currentColor" stroke="none"/><path d="M5 17H2V1h12v2M15 3v5h6"/>',
  checkbox:
    '<rect x="3" y="3" width="18" height="18" fill="#fff" stroke="#999" stroke-width="2.5" stroke-dasharray="5 2"/><path class="checkbox-check" d="m5 12 5 5 9-10" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>',
  archive:
    '<path d="M3 5h18v16H3Z" fill="#e5a52a" stroke="#b77919"/><path d="M2 2h20v5H2Z" fill="#ffc85b" stroke="#b77919"/><path d="M10 3h4v11l-2-2-2 2Z" fill="#e4821b" stroke="#a56b21"/>',
});
const icon = (name, cls = '') =>
  ({ edit: 1, chart: 1, heart: 1, chat: 1 })[name]
    ? originalImage(name === 'chat' ? 'forum' : name, cls)
    : `<svg class="ui-icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${iconBodies[name] || ''}</svg>`;
const modules = [
  'Perbankan',
  'Pengenalan OJK dan Waspada Investasi',
  'Perencanaan Keuangan',
  'Pasar Modal',
  'Pergadaian',
  'Perusahaan Pembiayaan',
  'Asuransi',
  'Dana Pensiun',
  'Fintech',
  'Digital Financial Literacy',
  'Keuangan Syariah',
  'Bulion',
  'Aset Kripto',
  'Lembaga Keuangan Mikro',
  'Lembaga Penjaminan',
  'Perusahaan Modal Ventura',
];

const app = document.querySelector('#app');
const doc = originalImage('document', 'doc-icon');
const routes = {
  dashboard: '#/Dashboard',
  category: '#/Course/show/8/sgm',
  module: '#/Activity/show/27',
  detail: '#/Activity/detail',
  certificates: '#/Dashboard/sertifikat',
};
const back = (url) => `<div class="actions"><a class="red" href="${url}">Kembali</a></div>`;
const profile = () =>
  `<aside class="profile"><h2>ACTIVITY</h2><img class="avatar" src="${originalAssets['avatar']}" alt="Foto profil User"><h3>User</h3><p>lutfia260310@gmail.com</p><button class="outline" data-toast="Perubahan foto tidak tersedia pada prototipe frontend.">${icon('edit')} Ubah Foto</button><section class="points"><div class="points-title"><img src="${originalAssets['points']}" alt=""><div><strong>Riwayat</strong><br>Poin Saya</div></div><div class="point-row"><div><b>Riwayat Poin Saya</b><small>Jumlah poin tahun<br>berjalan</small></div><em>410 ${icon('chart')}</em></div><div class="point-row"><div><b>Peringkat Saya</b><small>Peringkat saya dari<br>seluruh peserta</small></div><em>18565 ${originalImage('rank-star')}</em></div><div class="point-row"><b>Merchandise ditukar</b><em>0 ${originalImage('merchandise')}</em></div><div class="point-row"><b>Merchandise<br>Tersedia</b><em>${icon('heart')}</em></div><div class="point-row"><b>Keterangan Learning<br>Poin</b><em class="learning-icon">${originalImage('learning')}</em></div></section></aside>`;

function card(name, i, available = false) {
  const markup = `<div class="module-card ${available ? 'available' : ''}" data-module="${name}">${available ? '<img class="knowledge-icon" src="assets/original/gambar_33c85370dd510452.png" alt="">' : `<img src="${originalAssets['module-' + i]}" alt="Modul ${name}" loading="lazy">`}<p>Modul ${name}</p><a class="enter" href="${routes.category}" ${i === 3 ? '' : 'data-toast="Prototipe ini mencakup halaman Modul Pasar Modal. Pilih Modul Pasar Modal untuk melanjutkan."'}>Masuk</a></div>`;
  if (i !== 3 && i !== 10) return markup;
  const categoryURL = i === 10 ? '#/Course/show/11/sgm' : '#/Course/show/8/sgm';
  return markup.replace(/href="[^"]*"/, `href="${categoryURL}"`).replace(/ data-toast="[^"]*"/, '');
}
const academyData = [
  {
    title:
      'OJK PEDULI Cerdas (Capacity Building Duta Edukasi dan Literasi Keuangan Se-Indonesia) Seri #10 Tahun 2026',
    meta: [
      '1941',
      'Prof. Dr. Ratna Candra Sari M.Si. CA. CFP. IFP. CSRS',
      'Friday, 09 October 2026 09:00 - 11:30 WIB',
    ],
  },
  {
    title:
      'OJK PEDULI Cerdas (Capacity Building Duta Edukasi dan Literasi Keuangan Se-Indonesia) Seri ke-9 Tahun 2026',
    meta: ['451', 'asdasda', 'Thursday, 10 September 2026 09:30 - 11:30 WIB'],
  },
  {
    title:
      'OJK PEDULI Cerdas (Capacity Building Duta Edukasi dan Literasi Keuangan Se-Indonesia) Seri ke-8',
    meta: ['546', 'Chrisma Albandjar', 'Monday, 10 August 2026 09:00 - 11:00 WIB'],
  },
  {
    title: 'OJK PEDULI CERDAS Seri #7 2026',
    meta: ['558', 'KADEK EVA SUPUTRA', 'Thursday, 16 July 2026 09:30 - 11:30 WIB'],
  },
  {
    title:
      'OJK PEDULI Cerdas (Capacity Building Edukasi dan Literasi Keuangan Duta Se-Indonesia) Seri #6 Tahun 2026',
    meta: ['657', 'OJK Indonesia', 'Wednesday, 10 June 2026 09:00 - 11:00 WIB'],
  },
  {
    title:
      'OJK PEDULI Cerdas (Capacity Building Edukasi dan Literasi Keuangan Duta Se-Indonesia) Seri #5 Tahun 2026',
    meta: ['923', 'Yusuf Adi Pradana', 'Friday, 08 May 2026 09:00 - 11:00 WIB'],
  },
  {
    title: 'Webinar Perayaan Hari Kartini',
    meta: ['116', 'Berbagai Narasumber Menarik', 'Tuesday, 21 April 2026 13:30 - 15:30 WIB'],
  },
  {
    title:
      'OJK PEDULI Cerdas (Capacity Building Edukasi dan Literasi Keuangan Duta Se-Indonesia) Seri #4 Tahun 2026',
    meta: [
      '388',
      'M. Yusuf Musa - Head of Strategic Advocacy Asosiasi Blockchain Indonesia',
      'Friday, 10 April 2026 09:00 - 11:00 WIB',
    ],
  },
];
const academyTitles = academyData.map((x) => x.title);
const bannerSlides = [
  {
    src: 'assets/original/gambar_1c232c1b49c2d687.png',
    alt: 'Belajar Seru di LMS Edukasi Keuangan',
  },
  {
    src: 'assets/original/gambar_1101df0b7323c3f2.png',
    alt: 'Punya pertanyaan mengenai LMS Edukasi Keuangan? Hubungi Kontak 157',
  },
  {
    src: 'assets/original/gambar_1640cfd404e4596b.png',
    alt: 'Follow Media Sosial SikapiUangmu @sikapiuangmu',
  },
  {
    src: 'assets/original/gambar_d64238eec61d2039.png',
    alt: 'Ayo, tukarkan poinmu dengan merchandise yang tersedia',
  },
];
function bannerCarousel() {
  return `<section class="banner-carousel" aria-roledescription="carousel" aria-label="Informasi LMSKU"><div class="banner-slides">${bannerSlides.map((slide, i) => `<img class="banner banner-slide ${i === 0 ? 'is-active' : ''}" src="${slide.src}" alt="${slide.alt}" width="1500" height="394" aria-hidden="${i !== 0}" data-banner-index="${i}">`).join('')}</div><div class="banner-controls"><button type="button" class="banner-prev" aria-label="Banner sebelumnya">‹</button><button type="button" class="banner-next" aria-label="Banner berikutnya">›</button></div></section>`;
}
let bannerCleanup = () => {};
function initBannerCarousel() {
  const carousel = document.querySelector('.banner-carousel');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.banner-slide')];
  let index = 0,
    timer = null,
    hovered = false,
    focused = false;
  const paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function advance(direction = 1) {
    const previous = index;
    index = (index + direction + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === index);
      slide.classList.toggle('is-previous', i === previous);
      slide.setAttribute('aria-hidden', String(i !== index));
    });
  }
  function sync() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    if (!paused && !hovered && !focused && !document.hidden)
      timer = setInterval(() => advance(1), 5000);
  }
  carousel.querySelector('.banner-prev').addEventListener('click', () => {
    advance(-1);
    sync();
  });
  carousel.querySelector('.banner-next').addEventListener('click', () => {
    advance(1);
    sync();
  });
  carousel.addEventListener('mouseenter', () => {
    hovered = true;
    sync();
  });
  carousel.addEventListener('mouseleave', () => {
    hovered = false;
    sync();
  });
  carousel.addEventListener('focusin', () => {
    focused = true;
    sync();
  });
  carousel.addEventListener('focusout', (event) => {
    focused = carousel.contains(event.relatedTarget);
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  bannerCleanup = () => {
    if (timer !== null) clearInterval(timer);
    document.removeEventListener('visibilitychange', sync);
  };
  sync();
}
function dashboard() {
  return `<div class="dashboard"><div class="greeting"><img src="${originalAssets['greeting']}" alt=""><div><h1><strong>Halloo,</strong> User ! 👋</h1><small>lutfia260310@gmail.com</small></div><button class="outline" style="margin-left:auto" data-toast="Profil ditampilkan sebagai contoh pada prototipe ini." aria-label="Edit profil">${icon('edit')}</button></div>${bannerCarousel()}<div class="metrics"><div class="metric"><span class="metric-icon metric-blue">${icon('chart')}</span><div><b>410 Poin</b><small>Jumlah Poin Tahun berjalan</small></div></div><div class="metric"><span class="metric-icon metric-gold">${originalImage('metric-star')}</span><div><b>18565</b><small>Peringkat Saya dari Seluruh<br>Peserta</small></div></div><a class="metric metric-certificates" href="${routes.certificates}" aria-label="Lihat 2 sertifikat saya"><span class="metric-icon metric-red">${originalImage('merchandise')}</span><div><b>2</b><small>Jumlah Sertifikat</small></div></a><div class="metric"><img class="activity-mini" src="${originalAssets['activity-mini']}" alt=""><div><b>-</b><small>Kegiatan Saya</small></div></div></div><div class="dashboard-wrap"><section class="rank"><div class="rank-head"><h3>5 User Peringkat Tertinggi</h3><span>${icon('calendar')} September 2026</span></div><div class="leaders">${['radityasm', 'devaputra', '3wulan17', 'adeliarahma', 'joeyy'].map((name, i) => `<div class="leader"><img class="leader-photo" src="${i === 3 ? 'assets/leader-3.png' : originalAssets.avatar}" alt=""><div class="leader-caption"><img class="leader-medal" src="${originalAssets['medal-' + i]}" alt="Peringkat ${i + 1}"><span>${name}</span></div></div>`).join('')}</div></section><h2>Modul yang telah diakses</h2><div class="module-grid">${modules.map((n, i) => card(n, i)).join('')}</div><div class="search-head"><h2>Modul yang tersedia</h2><div class="search-controls"><select id="sort" aria-label="Urutkan modul"><option value="az">A–Z</option><option value="za">Z–A</option></select><input id="search" placeholder="Cari modul..." aria-label="Cari modul"></div></div><div class="module-grid" id="available">${modules.map((n, i) => card(n, i, true)).join('')}</div></div><section class="academy"><div class="academy-title"><div><h2>LMSKU ACADEMY</h2><h3>Kelas Online Edukasi Keuangan</h3></div><a href="#academy" data-toast="Seluruh kelas contoh ditampilkan di bagian ini.">Lihat Selengkapnya</a></div><div class="academy-grid" id="academy">${academyTitles.map((t, i) => `<article class="academy-card"><img src="${originalAssets['academy-' + i]}" alt="${t}" loading="lazy"><p>${t}</p><small>${icon('eye')} ${academyData[i].meta[0]}<br>${icon('user')} ${academyData[i].meta[1]}<br>${icon('calendar')} ${academyData[i].meta[2]}</small><span class="ended">Sesi Telah Berakhir</span></article>`).join('')}</div></section><section class="bottom-link"><div><h3>${icon('library')} e-library</h3><p>Akses e-library OJK</p></div><button class="red" data-toast="Tautan e-library berada di luar empat halaman prototipe ini.">Lihat disini</button></section><section class="bottom-link"><div><h3>${icon('library')} Minisite Sikapi Uangmu</h3><p>Materi literasi dan edukasi keuangan serta buku panduan Learning Management System dapat<br>diakses melalui minisite <b>SikapiUangmu</b></p></div><button class="red" data-toast="Minisite berada di luar empat halaman prototipe ini.">Masuk</button></section></div>`;
}

function certificatesPage() {
  return `<div class="certificates-page"><section class="greeting certificate-greeting"><div class="certificate-photo"><img src="${originalAssets.greeting}" alt="Foto pengguna"><button class="outline" aria-label="Edit profil" data-toast="Perubahan profil belum tersedia pada prototipe frontend.">${icon('edit')}</button></div><div><h1><strong>Halloo,</strong> User ! 👋</h1><small>lutfia260310@gmail.com</small></div></section><section class="certificates-section" aria-labelledby="certificates-heading"><h2 id="certificates-heading">Sertifikat Saya</h2><div class="certificate-toolbar"><label for="certificate-search">Cari : <input id="certificate-search" type="search" autocomplete="off" aria-label="Cari sertifikat"></label><button class="certificate-view-toggle" type="button" aria-label="Tampilkan sebagai daftar" aria-pressed="false"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="#808080"/><path d="M3 8h26M3 16h26M3 24h26" stroke="white" stroke-width="2"/></svg></button></div><div class="certificate-grid" id="certificate-results">${certificateCards()}</div></section></div>`;
}
function initCertificatePage() {
  const search = document.querySelector('#certificate-search'),
    results = document.querySelector('#certificate-results'),
    toggle = document.querySelector('.certificate-view-toggle');
  search.addEventListener('input', () => {
    results.innerHTML = certificateCards(search.value);
  });
  toggle.addEventListener('click', () => {
    const list = toggle.getAttribute('aria-pressed') !== 'true';
    results.classList.toggle('is-list', list);
    toggle.setAttribute('aria-pressed', String(list));
    toggle.setAttribute(
      'aria-label',
      list ? 'Tampilkan sebagai kartu' : 'Tampilkan sebagai daftar'
    );
  });
}
function renderPage() {
  bannerCleanup();
  const hash = location.hash || routes.dashboard;
  const page = hash.startsWith(routes.certificates)
    ? 'certificates'
    : hash.startsWith('#/Course/show/')
      ? 'category'
      : hash.startsWith('#/Activity/show/')
        ? 'module'
        : hash.startsWith(routes.detail)
          ? 'detail'
          : 'dashboard';
  const views = { dashboard, category, module: modulePage, detail, certificates: certificatesPage };
  const titles = {
    dashboard: 'Dashboard',
    category: 'Kategori Modul Pasar Modal',
    module: 'Modul Pasar Modal (Basic)',
    detail: 'Detail Materi',
    certificates: 'Sertifikat Saya',
  };
  document.body.dataset.page = page;
  app.className =
    page === 'dashboard' ? 'dashboard-main' : page === 'certificates' ? 'certificates-main' : '';
  app.innerHTML = views[page]();
  const activityType = new URLSearchParams(hash.split('?')[1] || '').get('type');
  document.title =
    (page === 'detail' && activityType === 'video'
      ? 'Video Edukasi Keuangan Sektor Pasar Modal'
      : page === 'detail' && activityType === 'pretest'
        ? 'Pre Test'
        : titles[page]) + ' | LMSKU';
  closeHeaderDropdown();
  window.scrollTo(0, 0);
  const search = document.querySelector('#search');
  if (search) {
    search.addEventListener('input', filter);
    document.querySelector('#sort').addEventListener('change', filter);
  }
  if (page === 'dashboard') initBannerCarousel();
  if (page === 'certificates') initCertificatePage();
}
function filter() {
  const q = document.querySelector('#search').value.toLowerCase();
  let list = modules
    .map((n, i) => ({ n, i }))
    .filter((o) => o.n.toLowerCase().includes(q))
    .sort((a, b) => a.n.localeCompare(b.n, 'id'));
  if (document.querySelector('#sort').value === 'za') list.reverse();
  document.querySelector('#available').innerHTML =
    list.map((o) => card(o.n, o.i, true)).join('') || '<p class="empty">Modul tidak ditemukan.</p>';
}
let timeout;
function toast(text) {
  const el = document.querySelector('#toast');
  el.textContent = text;
  el.style.display = 'block';
  clearTimeout(timeout);
  timeout = setTimeout(() => (el.style.display = 'none'), 3800);
}
const accountIcon =
  '<svg class="account-symbol" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><rect x="5" y="14" width="14" height="7" rx="3.5"/></svg>';
const homeIcon =
  '<svg class="home-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-8H9v8H5a2 2 0 0 1-2-2Z"/></svg>';
function headerDropdownContent(type) {
  if (type === 'notice')
    return `<div class="notification-items">${['Intermediate', 'Basic'].map((level) => `<article class="notification-item"><h2>Penyelesaian Course</h2><p>Selamat! Anda telah mendapatkan Sertifikat untuk<br>penyelesaian Course Keuangan Syariah ${level}</p></article>`).join('')}</div><button type="button" class="all-notifications" data-toast="Dua notifikasi penyelesaian course ditampilkan pada prototipe ini.">Lihat Semua</button>`;
  return `<div class="account-summary"><span class="account-avatar">${accountIcon}</span><div><strong>User</strong><p>lutfia260310@gmail.com</p></div></div><nav class="account-navigation" aria-label="Navigasi akun"><a href="${routes.dashboard}" data-close-header><span class="account-home">${homeIcon}</span>Beranda</a><button type="button" data-toast="Halaman Profil Saya belum termasuk dalam empat halaman frontend ini."><span class="account-avatar">${accountIcon}</span>Profil Saya</button></nav><div class="account-footer"><button type="button" class="account-logout" data-toast="Tombol Keluar hanya simulasi pada frontend ini.">Keluar</button></div>`;
}
function closeHeaderDropdown() {
  const box = document.querySelector('#header-pop');
  box.hidden = true;
  delete box.dataset.kind;
  document
    .querySelectorAll('[data-pop]')
    .forEach((button) => button.setAttribute('aria-expanded', 'false'));
}
function toggleHeaderDropdown(button) {
  const box = document.querySelector('#header-pop'),
    kind = button.dataset.pop;
  const wasOpen = !box.hidden && box.dataset.kind === kind;
  closeHeaderDropdown();
  if (wasOpen) return;
  box.dataset.kind = kind;
  box.innerHTML = headerDropdownContent(kind);
  box.setAttribute('aria-label', kind === 'notice' ? 'Notifikasi' : 'Menu profil');
  box.hidden = false;
  button.setAttribute('aria-expanded', 'true');
}
document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-pop]');
  if (trigger) {
    toggleHeaderDropdown(trigger);
    return;
  }
  const action = e.target.closest('[data-toast]');
  if (action) {
    e.preventDefault();
    toast(action.dataset.toast);
  }
  if (!e.target.closest('#header-pop') || action || e.target.closest('[data-close-header]'))
    closeHeaderDropdown();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const active = document.querySelector('[data-pop][aria-expanded="true"]');
  closeHeaderDropdown();
  if (active) active.focus();
});
document
  .querySelector('#forum')
  .addEventListener('click', () =>
    toast('Forum Diskusi — tampilan demo. Percakapan belum terhubung.')
  );
window.addEventListener('hashchange', () => render());

// Header dates use WIB consistently, including when the browser uses another zone.
const headerDateFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
function updateHeaderDate() {
  const date = document.querySelector('.date');
  if (date?.firstChild)
    date.firstChild.textContent =
      headerDateFormat.format(new Date()).toLocaleUpperCase('id-ID') + ' ';
}
updateHeaderDate();
setInterval(updateHeaderDate, 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateHeaderDate();
});

// There is no authentication: Last Login represents the start of this demo session.
let demoSessionStarted = new Date().toISOString();
try {
  const saved = sessionStorage.getItem('lmsku:demo-session-start');
  if (saved && !Number.isNaN(Date.parse(saved))) demoSessionStarted = saved;
  else sessionStorage.setItem('lmsku:demo-session-start', demoSessionStarted);
} catch {
  /* The header still works when session storage is unavailable. */
}
const loginParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
}).formatToParts(new Date(demoSessionStarted));
const loginValue = Object.fromEntries(loginParts.map((part) => [part.type, part.value]));
const lastLogin = document.querySelector('.last');
if (lastLogin) {
  lastLogin.lastChild.textContent = `Last Login : ${loginValue.year}-${loginValue.month}-${loginValue.day} ${loginValue.hour}:${loginValue.minute}:${loginValue.second}`;
  lastLogin.title = 'Waktu mulai sesi prototipe (WIB)';
}
