const fs = require('fs');
const configPath = './apps/api/tsconfig.json';
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
config.compilerOptions.noImplicitAny = false;
config.compilerOptions.strictNullChecks = false;
fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
console.log('Updated tsconfig.json');
