const fs = require('fs');
const css = fs.readFileSync('index.css', 'utf8');
const lines = css.split('\n');
console.log(lines.slice(418, 445).join('\n'));
