const fs = require('fs');

// Patch Patients.tsx
let p = fs.readFileSync('src/pages/Patients.tsx', 'utf8');

// Replace state
p = p.replace('mrn: "",\r\n  });', 'mrn: "",\r\n    contact: "",\r\n  });');
p = p.replace('mrn: "",\n  });', 'mrn: "",\n    contact: "",\n  });');

// Replace validation
p = p.replace('!newPatient.name || !newPatient.age', '!newPatient.name || !newPatient.age || !newPatient.contact');

// Replace object creation
p = p.replace(
  'mrn: newPatient.mrn || `MRN-${Math.floor(Math.random() * 10000)}`,\r\n      doctorId: "default"',
  'mrn: newPatient.mrn || `MRN-${Math.floor(Math.random() * 10000)}`,\r\n      contact: newPatient.contact,\r\n      doctorId: "default"'
);
p = p.replace(
  'mrn: newPatient.mrn || `MRN-${Math.floor(Math.random() * 10000)}`,\n      doctorId: "default"',
  'mrn: newPatient.mrn || `MRN-${Math.floor(Math.random() * 10000)}`,\n      contact: newPatient.contact,\n      doctorId: "default"'
);

// Replace state reset
p = p.replace(
  'setNewPatient({ name: "", age: "", gender: "Male", mrn: "" });',
  'setNewPatient({ name: "", age: "", gender: "Male", mrn: "", contact: "" });'
);

// Add to UI
const t1 = '                  placeholder="Auto-generated if blank"\r\n                />\r\n              </div>';
const r1 = t1 + '\r\n              <div className="space-y-2">\r\n                <label className="text-sm font-medium text-slate-700">Contact Number</label>\r\n                <Input required value={newPatient.contact} onChange={(e) => setNewPatient({ ...newPatient, contact: e.target.value })} placeholder="e.g. +91 9876543210" />\r\n              </div>';
p = p.replace(t1, r1);

const t2 = '                  placeholder="Auto-generated if blank"\n                />\n              </div>';
const r2 = t2 + '\n              <div className="space-y-2">\n                <label className="text-sm font-medium text-slate-700">Contact Number</label>\n                <Input required value={newPatient.contact} onChange={(e) => setNewPatient({ ...newPatient, contact: e.target.value })} placeholder="e.g. +91 9876543210" />\n              </div>';
p = p.replace(t2, r2);

fs.writeFileSync('src/pages/Patients.tsx', p);
console.log('Patients.tsx patched successfully');

// Patch firestore.rules
let r = fs.readFileSync('firestore.rules', 'utf8');
r = r.replace(
  "['id', 'doctorId', 'name', 'age', 'gender', 'mrn', 'chiefComplaints', 'medicalHistory', 'allergies']",
  "['id', 'doctorId', 'name', 'age', 'gender', 'mrn', 'contact', 'chiefComplaints', 'medicalHistory', 'allergies']"
);

r = r.replace(
  "data.mrn is string && data.mrn.size() < 50 &&",
  "data.mrn is string && data.mrn.size() < 50 &&\n             (!('contact' in data) || (data.contact is string && data.contact.size() < 50)) &&"
);

fs.writeFileSync('firestore.rules', r);
console.log('firestore.rules patched successfully');
