import fs from 'fs';
const envFile = fs.readFileSync('.env', 'utf-8');
const key = envFile.split('=')[1].trim();

const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
const res = await fetch(url, {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({contents: [{parts: [{text: "Hi"}]}]})
});
const data = await res.json();
console.log(JSON.stringify(data, null, 2));
