import fs from 'fs';
fetch('https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyB_pwpVMnte_vn95tkqtY3LpdHw8ijNYgE')
  .then(r => r.json())
  .then(d => {
    const names = d.models ? d.models.map(m => m.name).join('\n') : JSON.stringify(d);
    fs.writeFileSync('models.txt', names);
  });
