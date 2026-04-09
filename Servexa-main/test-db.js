const fs = require('fs');
const mongoose = require('mongoose');

async function test() {
  const envContent = fs.readFileSync('.env.local', 'utf8');
  let uri = '';
  // Extract URI from file directly to bypass process.env cache
  envContent.split('\n').forEach(line => {
    if (line.startsWith('MONGODB_URI=')) {
      uri = line.split('=')[1].replace(/"/g, '').trim();
    }
  });
  
  console.log("Using URI exactly from .env.local: " + uri);
  
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log("Connected successfully!");
    process.exit(0);
  } catch (err) {
    console.error("Connection failed:", err.message);
    process.exit(1);
  }
}
test();
