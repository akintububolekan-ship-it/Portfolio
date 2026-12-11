const fs = require('fs');
const emailIndex = fs.readFileSync('c:/Users/HP/Downloads/Email templates portfolio/index.html', 'utf8');
const srcs = [...emailIndex.matchAll(/src="([^"]+)"/g)].map(m => m[1]);
console.log('Image srcs in email portfolio:');
srcs.forEach(s => {
  console.log(s, fs.existsSync(s) ? 'EXISTS' : 'MISSING');
});
