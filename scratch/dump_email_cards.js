const fs = require('fs');
const emailIndex = fs.readFileSync('c:/Users/HP/Downloads/Email templates portfolio/index.html', 'utf8');

console.log('--- LINES 300-510 ---');
console.log(emailIndex.split('\n').slice(300, 510).join('\n'));
