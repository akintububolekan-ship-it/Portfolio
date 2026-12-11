const fs = require('fs');
const emailIndex = fs.readFileSync('c:/Users/HP/Downloads/Email templates portfolio/index.html', 'utf8');

console.log('--- LINES 145-300 ---');
console.log(emailIndex.split('\n').slice(145, 300).join('\n'));
