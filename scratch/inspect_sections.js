const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

function inspectSection(id) {
  const start = html.indexOf(`id="${id}"`);
  if (start === -1) return;
  const end = html.indexOf('</section>', start);
  const sectionContent = html.slice(start, end);
  console.log(`\n=== SECTION ${id} ===`);
  const cards = [...sectionContent.matchAll(/<h3 class="project-card__title">([\s\S]*?)<\/h3>/g)].map(m => m[1].trim());
  const descs = [...sectionContent.matchAll(/<p class="project-card__desc">([\s\S]*?)<\/p>/g)].map(m => m[1].trim());
  cards.forEach((c, i) => console.log(`  - ${c}: ${descs[i] || ''}`));
}

inspectSection('content-illustrations-character-animation');
