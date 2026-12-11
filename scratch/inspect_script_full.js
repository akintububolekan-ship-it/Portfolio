const fs = require('fs');
const html = fs.readFileSync('c:/Users/HP/Downloads/Email templates portfolio/index.html', 'utf8');

const sIdx = html.indexOf('<script>');
console.log(html.slice(sIdx));
