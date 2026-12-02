// Import the supplied package verbatim as content, never as executable instructions.
const fs = require('fs'),
  assert = require('assert/strict');
const markdown = fs
  .readFileSync('assets/content/Konten_Aktivitas_LMSKU.md', 'utf8')
  .replaceAll('\r\n', '\n');
const modules = {};
for (const [name, slug, topic, level] of [
  ['Keuangan Syariah - Basic', 'syariah-basic', 'Keuangan Syariah', 'Basic'],
  ['Keuangan Syariah - Intermediate', 'syariah-intermediate', 'Keuangan Syariah', 'Intermediate'],
  ['Pasar Modal - Basic', 'pasar-modal-basic', 'Pasar Modal', 'Basic'],
  ['Pasar Modal - Intermediate', 'pasar-modal-intermediate', 'Pasar Modal', 'Intermediate'],
]) {
  const section = markdown.split('## ' + name + '\n')[1].split('\n## ')[0];
  const videoSection = section.split('### Video\n')[1].split('### Pre Test')[0];
  const video = {
    title: videoSection.match(/\*\*([^\n]+)\*\*/)[1],
    src: 'assets/content/' + videoSection.match(/\[Video\]\(([^)]+)\)/)[1],
    subtitle: 'assets/content/' + videoSection.match(/\[Subtitle Bahasa Indonesia\]\(([^)]+)\)/)[1],
  };
  function quiz(heading, end) {
    const text = section.split('### ' + heading + '\n')[1].split(end)[0];
    return [...text.matchAll(/^\d+\. \*\*([^\n]+)\*\*\n([\s\S]*?)(?=^\d+\. \*\*|$)/gm)].map(
      (match) => {
        // Match the full question independently to avoid multiline end-of-line ambiguity.
        const start = text.indexOf(match[0]),
          next = text.slice(start + match[0].length).search(/^\d+\. \*\*/m);
        const block =
          next < 0 ? text.slice(start) : text.slice(start, start + match[0].length + next);
        const options = [...block.matchAll(/^\s+([A-C])\. (.+)$/gm)].map((m) => m[2]);
        const answer = block.match(/\*\*Kunci jawaban: ([A-C])\./);
        assert.equal(options.length, 3, name + ' ' + heading);
        assert(answer);
        return { text: match[1], options, answer: answer[1].charCodeAt(0) - 65 };
      }
    );
  }
  const materialText = section.split('### Materi\n')[1].split('### Post Test')[0];
  const materials = materialText
    .split(/^#### Materi /m)
    .slice(1)
    .map((block) => {
      const lines = block
        .trim()
        .replace(/\n---\s*$/, '')
        .split('\n');
      const heading = lines.shift().match(/^(\d+) - (.+)$/);
      return {
        title: heading[2],
        paragraphs: lines
          .join('\n')
          .trim()
          .split(/\n\s*\n/)
          .filter(Boolean),
      };
    });
  assert.equal(materials.length, 9);
  const pretest = quiz('Pre Test', '### Materi'),
    posttest = quiz('Post Test', '\n---');
  assert.equal(pretest.length, 4);
  assert.equal(posttest.length, 4);
  const course = {
    id: slug,
    topic,
    level,
    category: topic === 'Pasar Modal' ? '#/Course/show/8/sgm' : '#/Course/show/11/sgm',
    video,
    materials,
    pretest,
    posttest,
    certificate: `assets/sertifikat-${topic.toLowerCase().replaceAll(' ', '-')}-${level.toLowerCase()}.pdf`,
  };
  const summary =
    slug === 'pasar-modal-basic'
      ? 'assets/assetssummary-testing.png.png'
      : `assets/content/summary-${slug}.svg`;
  course.summary = summary;
  modules[slug] = course;
  if (slug !== 'pasar-modal-basic') {
    const escape = (s) =>
      s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const titles = [
      video.title,
      'Pre Test',
      ...materials.map((m, i) => `${i + 1}. ${m.title}`),
      'Post Test',
    ];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="710" viewBox="0 0 1200 710"><rect width="1200" height="710" fill="white"/><style>text{font-family:Arial,sans-serif;font-size:22px}</style><rect width="1200" height="52" fill="#c00000"/><text x="14" y="35" fill="white" font-weight="bold">KURIKULUM PEMBELAJARAN</text><rect y="52" width="1200" height="52" fill="#5a9bd3"/><text x="14" y="87" fill="white">${escape(topic)} (${level})</text><text x="1040" y="87" fill="white">12 Aktivitas</text>${titles.map((t, i) => `<rect x="0" y="${104 + i * 50}" width="1200" height="50" fill="${i % 2 ? '#f7f7f7' : 'white'}" stroke="#bbb"/><text x="16" y="${137 + i * 50}">${escape(t)}</text>`).join('')}</svg>`;
    fs.writeFileSync(summary, svg);
  }
}
fs.writeFileSync(
  'course-content.js',
  '/* Imported from assets/content/Konten_Aktivitas_LMSKU.md. */\nwindow.LMSCourseContent=' +
    JSON.stringify(modules, null, 2) +
    ';\n'
);
console.log('Imported four courses, 36 lessons, 32 questions, four videos/subtitles.');
