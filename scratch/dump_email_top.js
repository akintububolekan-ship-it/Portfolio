const fs = require('fs');
const emailIndex = fs.readFileSync('c:/Users/HP/Downloads/Email templates portfolio/index.html', 'utf8');

// Let's print the top 150 lines and lines around project cards
console.log('--- FIRST 150 LINES ---');
console.log(emailIndex.split('\n').slice(0, 150).join('\n'));
