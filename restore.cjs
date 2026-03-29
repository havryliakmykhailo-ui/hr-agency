const fs = require('fs');
const content = fs.readFileSync('pages/ChatsPage.tsx', 'utf8');
const replacement = `<a href={m.attachmentUrl || m.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 bg-black\\/10 dark:bg-white\\/10 p-2 rounded-lg hover:bg-black\\/20 transition-colors text-xs font-bold" onClick={(e) => { e.preventDefault(); const url = m.attachmentUrl || m.fileUrl || ""; const isPdf = m.fileType === "application\\/pdf" || m.fileName?.toLowerCase().endsWith(".pdf"); const isAudio = m.fileType?.startsWith("audio\\/") || m.fileName?.toLowerCase().match(/\\.(mp3|wav|ogg|m4a)$/); if (isAudio) { toggleAudio(m.id, url); } else { setViewingAttachment({ url, type: isPdf ? "pdf" : "other", name: m.fileName || "Файл" }); } }}>`;
const restored = content.split(replacement).join('');
fs.writeFileSync('pages/ChatsPage.tsx', restored);
