const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

function printCards(id) {
  const start = html.indexOf(`id="${id}"`);
  if (start === -1) return;
  const end = html.indexOf('</section>', start);
  const content = html.slice(start, end);
  console.log(`=== CARDS IN ${id} ===`);
  const cardBlocks = [...content.matchAll(/<a[^>]*class="project-card"[\s\S]*?<\/a>/g)].map(m => m[0]);
  cardBlocks.forEach((card, i) => {
    const title = card.match(/<h3 class="project-card__title">([\s\S]*?)<\/h3>/)?.[1].trim();
    const href = card.match(/href="([^"]+)"/)?.[1];
    const media = card.match(/<(img|video)[^>]*src="([^"]+)"/);
    const mediaTag = media ? `${media[1]}: ${media[2]}` : 'no media';
    console.log(`[${i+1}] ${title} -> ${href} (${mediaTag})`);
  });
}

printCards('content-motion-design');
printCards('content-illustrations-character-animation');
