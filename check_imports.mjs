import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// Try to find what's being imported
import { readFileSync } from 'fs';

const files = [
  './resources/js/Pages/Purchases/Index.jsx',
  './resources/js/Pages/History/Index.jsx',
];

for (const file of files) {
  try {
    const content = readFileSync(file, 'utf-8');
    const imports = content.match(/^import .+ from '.+'/gm) || [];
    console.log(`\n=== ${file} ===`);
    imports.forEach(i => console.log(' ', i));
  } catch(e) {
    console.log(`Error reading ${file}: ${e.message}`);
  }
}
