const fs = require('fs');
const path = require('path');

function getAllFiles(dirPath, arrayOfFiles) {
  const files = fs.readdirSync(dirPath);

  arrayOfFiles = arrayOfFiles || [];

  files.forEach(function(file) {
    if (fs.statSync(dirPath + "/" + file).isDirectory()) {
      arrayOfFiles = getAllFiles(dirPath + "/" + file, arrayOfFiles);
    } else {
      if (file.endsWith('.tsx')) {
        arrayOfFiles.push(path.join(dirPath, "/", file));
      }
    }
  });

  return arrayOfFiles;
}

const files = getAllFiles('pages');
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Replace the long class strings with premium-card
  const regexes = [
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) shadow-sm border border-surface-200 dark:border-surface-800/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) p-(\d+) shadow-sm border border-surface-200 dark:border-surface-800/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) p-(\d+) border border-surface-200 dark:border-surface-800 shadow-sm/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) border border-surface-200 dark:border-surface-800 shadow-sm/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) shadow-2xl w-full max-w-([a-z0-9]+) border border-surface-200 dark:border-surface-(?:700|800)/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) w-full max-w-([a-z0-9]+) shadow-2xl flex flex-col overflow-hidden animate-fade-in-up border border-surface-200 dark:border-surface-800/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) w-full max-w-([a-z0-9]+) border border-surface-200 dark:border-surface-800 shadow-2xl/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) w-full max-w-([a-z0-9]+) shadow-2xl/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) shadow-2xl w-full max-w-([a-z0-9]+) overflow-hidden border border-surface-200 dark:border-surface-800/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) p-(\d+) text-center border border-surface-200 dark:border-surface-800 shadow-sm/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) shadow-\[0_8px_30px_rgba\(0,0,0,0\.06\)\] border border-surface-200 dark:border-surface-800/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) p-(\d+) shadow-sm border border-surface-200 dark:border-surface-800/g,
    /bg-white dark:bg-surface-900 rounded-(?:2xl|3xl|\[2rem\]) p-(\d+) border-dashed border-2/g
  ];

  content = content.replace(regexes[0], 'premium-card');
  content = content.replace(regexes[1], 'premium-card p-$1');
  content = content.replace(regexes[2], 'premium-card p-$1');
  content = content.replace(regexes[3], 'premium-card');
  content = content.replace(regexes[4], 'premium-card shadow-2xl w-full max-w-$1');
  content = content.replace(regexes[5], 'premium-card w-full max-w-$1 shadow-2xl flex flex-col overflow-hidden animate-fade-in-up');
  content = content.replace(regexes[6], 'premium-card w-full max-w-$1 shadow-2xl');
  content = content.replace(regexes[7], 'premium-card w-full max-w-$1 shadow-2xl');
  content = content.replace(regexes[8], 'premium-card shadow-2xl w-full max-w-$1 overflow-hidden');
  content = content.replace(regexes[9], 'premium-card p-$1 text-center');
  content = content.replace(regexes[10], 'premium-card');
  content = content.replace(regexes[11], 'premium-card p-$1');
  content = content.replace(regexes[12], 'premium-card p-$1 border-dashed border-2');

  fs.writeFileSync(file, content);
});
console.log('Done');
