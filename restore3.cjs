const fs = require('fs');
const content = fs.readFileSync('pages/ChatsPage.tsx', 'utf8');
const index = content.indexOf('i<a');
const replacement = content.substring(0, index);
console.log("Replacement string length:", replacement.length);
console.log("Replacement string:", replacement);
const restored = content.split(replacement).join('');
fs.writeFileSync('pages/ChatsPage.tsx', restored);
