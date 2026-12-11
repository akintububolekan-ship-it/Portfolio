const fs = require('fs');
const html = fs.readFileSync('c:/Users/HP/Downloads/Email templates portfolio/index.html', 'utf8');
const lines = html.split('\n');

console.log('Lines count:', lines.length);
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (
    line.includes('class="bio') ||
    line.includes('class="tabs') ||
    line.includes('class="project-card') ||
    line.includes('<section') ||
    line.includes('<h2>') ||
    line.includes('<h1>') ||
    line.includes('<title>') ||
    line.includes('data-tab')
  ) {
    console.log(`${i + 1}: ${line.trim()}`);
  }
}
