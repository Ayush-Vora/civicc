const dns = require('dns');

console.log("Testing DNS resolution...");
dns.resolveSrv('_mongodb._tcp.cluster0.id8dqsu.mongodb.net', (err, addresses) => {
  if (err) {
    console.error('DNS SRV Error:', err.message);
  } else {
    console.log('SRV Records:', addresses);
  }
});
