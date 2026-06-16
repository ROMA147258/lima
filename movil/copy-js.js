const fs = require('fs');
const path = require('path');

function copyFolderSync(from, to) {
  if (!fs.existsSync(to)) {
    fs.mkdirSync(to, { recursive: true });
  }
  fs.readdirSync(from).forEach(element => {
    const fromPath = path.join(from, element);
    const toPath = path.join(to, element);
    if (fs.lstatSync(fromPath).isDirectory()) {
      copyFolderSync(fromPath, toPath);
    } else {
      fs.copyFileSync(fromPath, toPath);
    }
  });
}

const source = path.join(__dirname, 'public', 'js');
const destination = path.join(__dirname, 'dist', 'js');

console.log('Copying JS assets...');
try {
  copyFolderSync(source, destination);
  console.log('JS assets copied successfully!');
} catch (err) {
  console.error('Error copying JS assets:', err);
  process.exit(1);
}
