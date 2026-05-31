import { build } from 'vite';
import { writeFileSync } from 'fs';

let output = '';

const capture = (type, ...args) => {
  const line = args.map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ');
  output += `[${type}] ${line}\n`;
};

// Override console
const orig = { log: console.log, error: console.error, warn: console.warn };
console.log = (...a) => { capture('LOG', ...a); orig.log(...a); };
console.error = (...a) => { capture('ERR', ...a); orig.error(...a); };
console.warn = (...a) => { capture('WARN', ...a); orig.warn(...a); };

try {
  await build({ logLevel: 'warn' });
  output += 'BUILD SUCCESS\n';
} catch(e) {
  output += `\nBUILD FAILED:\n${e.message}\n\n${e.stack || ''}\n`;
  if (e.errors && e.errors.length) {
    e.errors.forEach(err => {
      output += `\nROLLUP ERROR:\n  id: ${err.id}\n  file: ${err.location?.file}\n  line: ${err.location?.line}\n  col: ${err.location?.column}\n  text: ${err.text}\n`;
    });
  }
}

writeFileSync('./build_result.txt', output, 'utf8');
orig.log('Output written to build_result.txt');
