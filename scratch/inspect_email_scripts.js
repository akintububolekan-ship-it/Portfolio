const fs = require('fs');
const html = fs.readFileSync('c:/Users/HP/Downloads/Email templates portfolio/index.html', 'utf8');

console.log('--- HEAD STYLES ---');
const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
if (styleMatch) console.log(styleMatch[1]);

console.log('--- BODY SCRIPTS ---');
const scripts = [...html.matchAll(/<script[\s\S]*?<\/script>/gi)].map(m => m[0]);
scripts.forEach((s, i) => console.log(`Script ${i}:`, s.slice(0, 300)));
