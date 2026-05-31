const fs = require('fs');
const path = require('path');

const dirPath = path.join('c:/laragon/www/udberdua/resources/js');

const mappings = {
    'bg-gray-900': 'bg-white dark:bg-gray-900',
    'bg-gray-800': 'bg-gray-50 dark:bg-gray-800',
    'bg-gray-700': 'bg-gray-100 dark:bg-gray-700',
    'bg-gray-600': 'bg-gray-200 dark:bg-gray-600',
    'bg-black/90': 'bg-white/90 dark:bg-black/90',
    'bg-black/70': 'bg-gray-900/50 dark:bg-black/70',
    'bg-black/60': 'bg-gray-900/40 dark:bg-black/60',
    'border-gray-800': 'border-gray-200 dark:border-gray-800',
    'border-gray-700': 'border-gray-300 dark:border-gray-700',
    'border-gray-600': 'border-gray-400 dark:border-gray-600',
    'text-white': 'text-gray-900 dark:text-white',
    // Text colors (swap for readability)
    'text-gray-500': 'text-gray-400 dark:text-gray-500',
    'text-gray-400': 'text-gray-500 dark:text-gray-400',
    'text-gray-300': 'text-gray-700 dark:text-gray-300',
    'text-gray-200': 'text-gray-800 dark:text-gray-200',
    // Scrollbars
    'scrollbar-thumb-gray-700': 'scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-700',
};

function processDir(directory) {
    const files = fs.readdirSync(directory);
    for (const file of files) {
        const fullPath = path.join(directory, file);
        if (fs.statSync(fullPath).isDirectory() && !fullPath.includes('node_modules')) {
            processDir(fullPath);
        } else if (fullPath.endsWith('.jsx')) {
            processFile(fullPath);
        }
    }
}

function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Sort keys by length descending to match longest first (so bg-black/90 matches before bg-black)
    const keys = Object.keys(mappings).sort((a, b) => b.length - a.length);
    const escapedKeys = keys.map(k => k.replace(/\//g, '\\/'));
    
    // Create regex that avoids double-replacement or replacing inside other characters
    const regex = new RegExp(`(?<!dark:)(?<![A-Za-z0-9\\-])(${escapedKeys.join('|')})(?![A-Za-z0-9\\-])`, 'g');

    const newContent = content.replace(regex, (match) => {
        return mappings[match] || match;
    });

    if (newContent !== content) {
        fs.writeFileSync(filePath, newContent, 'utf8');
        console.log('Migrated classes in:', path.basename(filePath));
    }
}

processDir(dirPath);
console.log('Migration Complete!');
