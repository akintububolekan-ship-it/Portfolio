const fs = require('fs');

let css = fs.readFileSync('index.css', 'utf8');

// Change .portfolio background-color from #ffffff to transparent
css = css.replace(
  /(\.portfolio\s*\{[\s\S]*?)background-color:\s*#ffffff;/,
  '$1background-color: transparent;'
);

fs.writeFileSync('index.css', css, 'utf8');
console.log('Updated .portfolio to background-color: transparent;');
