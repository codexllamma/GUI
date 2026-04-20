const mysql = require('mysql2');
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Hipra@1025",
  database: "electric_company"
});

db.connect(err => {
  if (err) {
    console.error("DB connection failed:", err.message);
    process.exit(1);
  }
  
  const tables = ['main_user', 'customer', 'engineer', 'ticket', 'bill'];
  let count = 0;
  
  tables.forEach(t => {
    db.query(`SELECT COUNT(*) as count FROM ${t}`, (err, res) => {
      if (err) {
        console.error(`Error querying ${t}:`, err.message);
      } else {
        console.log(`${t}: ${res[0].count} rows`);
      }
      count++;
      if (count === tables.length) process.exit(0);
    });
  });
});
