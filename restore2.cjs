const fs = require('fs');
const content = fs.readFileSync('pages/ChatsPage.tsx', 'utf8');
const replacement = content.substring(0, 608); // The length of the string is 608
console.log("Replacement string:", replacement);
const restored = content.split(replacement).join('');
fs.writeFileSync('pages/ChatsPage.tsx', restored);
