const dns = require('dns');
const fs = require('fs');

dns.setServers(['8.8.8.8']);
dns.resolveSrv('_mongodb._tcp.cluster0.id8dqsu.mongodb.net', (err, addresses) => {
  if (err) return console.error(err);
  
  dns.resolveTxt('cluster0.id8dqsu.mongodb.net', (err2, txt) => {
    if (err2) return console.error(err2);
    
    // Create connection string
    const hosts = addresses.map(a => `${a.name}:${a.port}`).join(',');
    const options = txt[0].join('');
    const classicUri = `mongodb://manpatel03022007_db_user:CivicPulse2026@${hosts}/ServexaDB?ssl=true&${options}&retryWrites=true&w=majority`;
    
    // Save to .env.local
    fs.writeFileSync('.env.local', `MONGODB_URI="${classicUri}"\n`);
    console.log("Successfully patched .env.local with classic connection string!");
  });
});
