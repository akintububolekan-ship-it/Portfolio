const fs = require('fs');
const path = require('path');

const emailDir = 'c:/Users/HP/Downloads/Email templates portfolio';
const emailIndex = fs.readFileSync(path.join(emailDir, 'index.html'), 'utf8');

console.log('=== EMAIL PORTFOLIO INDEX.HTML ===');
console.log('Title:', emailIndex.match(/<title>(.*?)<\/title>/)?.[1]);

// Bio
const bioMatch = emailIndex.match(/<section class="bio"[^>]*>([\s\S]*?)<\/section>/);
console.log('\nBio content:\n', bioMatch ? bioMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : 'none');

// Tabs
const tabsMatch = emailIndex.match(/<nav class="tabs"[^>]*>([\s\S]*?)<\/nav>/);
console.log('\nTabs:\n', tabsMatch ? tabsMatch[1] : 'none');

// Projects in email portfolio
const cardMatches = [...emailIndex.matchAll(/<h3 class="project-card__title">([\s\S]*?)<\/h3>/g)].map(m => m[1].trim());
console.log('\nProject card titles:', cardMatches);
