import fs from 'fs';
const key = 'AIzaSyB_pwpVMnte_vn95tkqtY3LpdHw8ijNYgE';
const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`;
fetch(url, {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({contents: [{parts: [{text: "Test"}]}]})
})
.then(r => r.json())
.then(d => console.log(JSON.stringify(d, null, 2)));
