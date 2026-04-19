const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Shivam@123",
  database: "electric_company"
});

db.connect(err => {
  if (err) throw err;
  console.log("MySQL Connected");
});

// helper
const error = (res, err) => res.status(500).json({ error: err.sqlMessage || err.message });
const bad = (res, msg) => res.status(400).json({ error: msg });

// ─────────────────────────────────────────────
// SHARED
// ─────────────────────────────────────────────

app.get("/tickets", (req, res) => {
  const query = `SELECT 
      t.ticket_id, t.ticket_status, t.priority, t.problem_type,
      t.ticket_description, t.created_at, t.updated_at,
      c.user_id AS customer_id,
      cu.first_name AS customer_name,
      e.user_id AS engineer_id,
      eu.first_name AS engineer_name
    FROM ticket t
    JOIN customer c ON t.customer_id = c.user_id
    JOIN main_user cu ON c.user_id = cu.user_id
    LEFT JOIN engineer e ON t.engineer_id = e.user_id
    LEFT JOIN main_user eu ON e.user_id = eu.user_id`;

  db.query(query, (err, result) => {
    if (err) return error(res, err);
    res.json(result);
  });
});

app.get("/engineers", (req, res) => {
  const query = `SELECT 
      e.user_id AS engineer_id,
      mu.first_name,
      e.speciality,
      e.availability_status,
      COUNT(t.ticket_id) AS total_tickets
    FROM engineer e
    JOIN main_user mu ON e.user_id = mu.user_id
    LEFT JOIN ticket t ON e.user_id = t.engineer_id
    GROUP BY e.user_id`;

  db.query(query, (err, result) => {
    if (err) return error(res, err);
    res.json(result);
  });
});

app.post("/assign", (req, res) => {
  const { ticket_id, engineer_id } = req.body;

  db.query(
    "UPDATE ticket SET engineer_id=?, ticket_status='assigned' WHERE ticket_id=?",
    [engineer_id, ticket_id],
    (err, result) => {
      if (err) return error(res, err);
      if (result.affectedRows === 0)
        return bad(res, "No ticket updated (check IDs)");

      res.json({ message: "Assigned successfully" });
    }
  );
});

app.get("/comments", (req, res) => {
  db.query("SELECT * FROM ticket_comment ORDER BY commented_at DESC", (err, result) => {
    if (err) return error(res, err);
    res.json(result);
  });
});

app.get("/bills", (req, res) => {
  db.query(`
    SELECT b.*, mu.first_name AS customer_name
    FROM bill b
    JOIN main_user mu ON b.customer_id = mu.user_id
    ORDER BY b.bill_id DESC
  `, (err, result) => {
    if (err) return error(res, err);
    res.json(result);
  });
});

// ─────────────────────────────────────────────
// CUSTOMER
// ─────────────────────────────────────────────

app.get("/customer/:id/tickets", (req, res) => {
  db.query(`SELECT 
      t.ticket_id, t.ticket_status, t.priority, t.problem_type,
      t.ticket_description, t.created_at, t.updated_at,
      eu.first_name AS engineer_name,
      e.speciality AS engineer_speciality,
      e.availability_status
    FROM ticket t
    LEFT JOIN engineer e ON t.engineer_id = e.user_id
    LEFT JOIN main_user eu ON e.user_id = eu.user_id
    WHERE t.customer_id = ?
    ORDER BY t.created_at DESC`,
    [req.params.id],
    (err, result) => {
      if (err) return error(res, err);
      res.json(result);
    });
});

app.post("/customer/ticket", (req, res) => {
  const { customer_id, ticket_description, priority, problem_type } = req.body;

  if (!customer_id || !priority || !problem_type)
    return bad(res, "customer_id, priority, problem_type required");

  db.query(
    `INSERT INTO ticket (customer_id, ticket_description, priority, problem_type, ticket_status)
     VALUES (?, ?, ?, ?, 'open')`,
    [customer_id, ticket_description || null, priority, problem_type],
    (err, result) => {
      if (err) return error(res, err);
      res.json({
        message: "Ticket raised successfully",
        ticket_id: result.insertId
      });
    }
  );
});

app.get("/customer/:id/bills", (req, res) => {
  db.query(
    "SELECT * FROM bill WHERE customer_id=? ORDER BY reading_date DESC",
    [req.params.id],
    (err, result) => {
      if (err) return error(res, err);
      res.json(result);
    }
  );
});

// ─────────────────────────────────────────────
// COMMENTS
// ─────────────────────────────────────────────

app.get("/ticket/:id/comments", (req, res) => {
  db.query(`SELECT tc.*, mu.first_name, mu.user_role
    FROM ticket_comment tc
    JOIN main_user mu ON tc.user_id = mu.user_id
    WHERE tc.ticket_id=?
    ORDER BY tc.commented_at ASC`,
    [req.params.id],
    (err, result) => {
      if (err) return error(res, err);
      res.json(result);
    });
});

app.post("/ticket/:id/comment", (req, res) => {
  const { user_id, comment_text } = req.body;

  if (!user_id || !comment_text)
    return bad(res, "user_id and comment_text required");

  db.query(
    "INSERT INTO ticket_comment (ticket_id, user_id, comment_text) VALUES (?, ?, ?)",
    [req.params.id, user_id, comment_text],
    (err, result) => {
      if (err) return error(res, err);
      res.json({ message: "Comment added", cid: result.insertId });
    }
  );
});

// ─────────────────────────────────────────────
// ENGINEER
// ─────────────────────────────────────────────

app.patch("/engineer/ticket/:id/status", (req, res) => {
  const { status, engineer_id } = req.body;

  const allowed = ['in_progress', 'resolved', 'closed'];
  if (!allowed.includes(status)) return bad(res, "Invalid status");

  db.query(
    "UPDATE ticket SET ticket_status=? WHERE ticket_id=? AND engineer_id=?",
    [status, req.params.id, engineer_id],
    (err, result) => {
      if (err) return error(res, err);
      if (result.affectedRows === 0)
        return res.status(403).json({ error: "Not authorized or ticket not found" });

      res.json({ message: "Status updated" });
    }
  );
});

app.patch("/engineer/:id/availability", (req, res) => {
  const { availability_status } = req.body;

  const allowed = ['available', 'busy', 'offline'];
  if (!allowed.includes(availability_status)) return bad(res, "Invalid status");

  db.query(
    "UPDATE engineer SET availability_status=? WHERE user_id=?",
    [availability_status, req.params.id],
    (err) => {
      if (err) return error(res, err);
      res.json({ message: "Availability updated" });
    }
  );
});

// ─────────────────────────────────────────────
// ADMIN
// ─────────────────────────────────────────────

app.post("/admin/assign", (req, res) => {
  const { ticket_id, engineer_id } = req.body;

  db.query(
    "UPDATE ticket SET engineer_id=?, ticket_status='assigned' WHERE ticket_id=?",
    [engineer_id, ticket_id],
    (err, result) => {
      if (err) return error(res, err);
      if (result.affectedRows === 0)
        return bad(res, "No ticket updated");

      res.json({ message: "Assigned successfully" });
    }
  );
});

app.patch("/admin/ticket/:id/status", (req, res) => {
  const { status } = req.body;

  const allowed = ['open', 'assigned', 'in_progress', 'resolved', 'closed'];
  if (!allowed.includes(status)) return bad(res, "Invalid status");

  db.query(
    "UPDATE ticket SET ticket_status=? WHERE ticket_id=?",
    [status, req.params.id],
    (err) => {
      if (err) return error(res, err);
      res.json({ message: "Ticket status updated" });
    }
  );
});

app.patch("/admin/bill/:id/status", (req, res) => {
  const { status } = req.body;

  const allowed = ['paid', 'unpaid', 'overdue'];
  if (!allowed.includes(status)) return bad(res, "Invalid bill status");

  const extra = status === 'paid' ? ", paid_at = NOW()" : "";

  db.query(
    `UPDATE bill SET bill_status=? ${extra} WHERE bill_id=?`,
    [status, req.params.id],
    (err) => {
      if (err) return error(res, err);
      res.json({ message: "Bill status updated" });
    }
  );
});

app.get("/admin/stats", (req, res) => {
  const queries = {
    totalTickets: "SELECT COUNT(*) as count FROM ticket",
    openTickets: "SELECT COUNT(*) as count FROM ticket WHERE ticket_status='open'",
    resolvedTickets: "SELECT COUNT(*) as count FROM ticket WHERE ticket_status='resolved'",
    totalEngineers: "SELECT COUNT(*) as count FROM engineer",
    availableEngineers: "SELECT COUNT(*) as count FROM engineer WHERE availability_status='available'",
    unpaidBills: "SELECT COUNT(*) as count FROM bill WHERE bill_status='unpaid'",
    overdueBills: "SELECT COUNT(*) as count FROM bill WHERE bill_status='overdue'",
    totalRevenue: "SELECT COALESCE(SUM(bill_amount),0) as total FROM bill WHERE bill_status='paid'",
  };

  const results = {};
  let pending = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, sql]) => {
    db.query(sql, (err, rows) => {
      if (!err) results[key] = rows[0].count ?? rows[0].total;
      if (--pending === 0) res.json(results);
    });
  });
});


app.get("/engineer/:id/tickets", (req, res) => {
  const query = `
    SELECT 
      t.ticket_id, t.ticket_status, t.priority, t.problem_type,
      t.ticket_description, t.created_at, t.updated_at,
      cu.first_name AS customer_name,
      c.address AS customer_address,
      c.meter_no
    FROM ticket t
    JOIN customer c ON t.customer_id = c.user_id
    JOIN main_user cu ON c.user_id = cu.user_id
    WHERE t.engineer_id = ?
    ORDER BY 
      FIELD(t.priority, 'critical', 'high', 'medium', 'low'),
      t.created_at ASC
  `;

  db.query(query, [req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.sqlMessage });
    res.json(result);
  });
});

app.listen(3000, () => console.log("Backend running on port 3000"));