const http = require('http');

const endpoints = [
  '/admin/stats',
  '/tickets',
  '/engineers',
  '/bills',
  '/admin/customers'
];

async function test() {
  for (const path of endpoints) {
    try {
      console.log(`Testing ${path}...`);
      const res = await new Promise((resolve, reject) => {
        http.get(`http://localhost:3000${path}`, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => resolve({ status: res.statusCode, data }));
          res.on('error', reject);
        });
      });
      console.log(`Status: ${res.status}`);
      if (res.status !== 200) {
        console.error(`Error Data: ${res.data}`);
      }
    } catch (e) {
      console.error(`Request failed: ${e.message}`);
    }
    console.log('---');
  }
}

test();
