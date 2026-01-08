const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
pkg.packageManager = 'npm@10.2.0';
fs.writeFileSync('./package.json', JSON.stringify(pkg, null, 2));
console.log('Added packageManager field');
