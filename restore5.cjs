const fs = require('fs');
const content = fs.readFileSync('pages/ChatsPage.tsx', 'utf8');
const replacement = ', name: m.fileName || "Файл" }); } }}>';
const restored = content.split(replacement).join('');
fs.writeFileSync('pages/ChatsPage.tsx', restored);
