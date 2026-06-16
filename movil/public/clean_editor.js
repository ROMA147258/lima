const fs = require('fs');

const filePath = 'c:\\Users\\leonr\\Desktop\\backup\\cercadolima\\movil\\public\\index.html';

try {
  const content = fs.readFileSync(filePath, 'utf8');
  
  // Find where '<div id="admin-editor"' starts
  const startPattern = '<div id="admin-editor"';
  const startIndex = content.indexOf(startPattern);
  if (startIndex === -1) {
    console.log('admin-editor already removed or not found');
    process.exit(0);
  }

  // Find the closing </div> of this section. 
  // It is right before '<!-- PANTALLA 6: REGISTROS -->' which is '<div id="admin-records"'
  const endPattern = '<div id="admin-records"';
  const endIndex = content.indexOf(endPattern);
  if (endIndex === -1) {
    console.error('Could not find next section admin-records');
    process.exit(1);
  }

  // Find the last </div> before endIndex
  const sectionBetween = content.substring(startIndex, endIndex);
  const lastDivIndex = sectionBetween.lastIndexOf('</div>');
  if (lastDivIndex === -1) {
    console.error('Could not find closing div for admin-editor');
    process.exit(1);
  }

  const finalEndIndex = startIndex + lastDivIndex + 6; // '</div>'.length is 6

  const newContent = content.substring(0, startIndex) + content.substring(finalEndIndex);
  fs.writeFileSync(filePath, newContent, 'utf8');
  console.log('admin-editor section successfully removed!');
} catch (err) {
  console.error('Error during admin-editor removal:', err);
  process.exit(1);
}
