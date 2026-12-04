export const tasks = {
  1: {
    title: 'Memulai Pembelajaran',
    instruction: 'Temukan kategori modul **Pasar Modal**, kemudian pilih modul tingkat **Basic**. '
      + 'Mulai pembelajaran dengan menyelesaikan lima aktivitas pertama secara berurutan, yaitu '
      + '**Video ILM, Pre Test, Materi 1, Materi 2, dan Materi 3**. Pastikan kelima aktivitas tersebut telah selesai.',
    activities: ['video', 'pretest', 'materi-0', 'materi-1', 'materi-2'],
  },
  2: {
    title: 'Melanjutkan Pembelajaran',
    instruction: 'Anda sebelumnya telah menyelesaikan lima aktivitas pertama pada modul **Pasar Modal tingkat Basic**. '
      + 'Temukan kembali modul tersebut, kemudian lanjutkan pembelajaran dengan menyelesaikan '
      + '**Materi 4, Materi 5, Materi 6, Materi 7, Materi 8, Materi 9, dan Post Test** '
      + 'hingga seluruh aktivitas pada modul selesai.',
    activities: ['materi-3', 'materi-4', 'materi-5', 'materi-6', 'materi-7', 'materi-8', 'posttest'],
  },
  3: {
    title: 'Mengakses Sertifikat',
    instruction: 'Anda telah menyelesaikan seluruh aktivitas pada modul **Pasar Modal tingkat Basic**. '
      + 'Temukan sertifikat penyelesaian modul tersebut, kemudian **buka sertifikat atau unduh dalam format PDF**.',
    activities: [],
  },
};

export function activityEvidence(id) {
  if (id === 'video') return 'video_ilm';
  if (id === 'pretest') return 'pre_test';
  if (id === 'posttest') return 'post_test';
  return 'materi_' + (Number(id.slice('materi-'.length)) + 1);
}
