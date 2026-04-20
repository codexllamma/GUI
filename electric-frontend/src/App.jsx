import { useEffect, useState } from "react";

const API = "http://127.0.0.1:3000";

// ─── helpers ────────────────────────────────────────────────────────────────
const api = (path, opts) => fetch(API + path, opts).then(r => r.ok ? r.json().catch(() => r.text()) : r.text().then(t => { throw new Error(t); }));
const post = (path, body) => api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const patch = (path, body) => api(path, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const del = (path) => api(path, { method: "DELETE" });

const PRIORITY_COLOR = { critical: "#ef4444", high: "#f97316", medium: "#eab308", low: "#22c55e" };
const STATUS_COLOR = { open: "#60a5fa", assigned: "#a78bfa", in_progress: "#fb923c", resolved: "#34d399", close: "#6b7280" };

// ─── UI primitives ───────────────────────────────────────────────────────────
const Badge = ({ label, color }) => (
  <span style={{ background: color + "22", color, border: `1px solid ${color}44`, borderRadius: 4, padding: "2px 8px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>{label}</span>
);

const Card = ({ children, style }) => (
  <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, padding: "18px 20px", ...style }}>{children}</div>
);

const Btn = ({ children, onClick, variant = "primary", style, disabled }) => {
  const base = { border: "none", borderRadius: 6, padding: "8px 16px", fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer", fontSize: 13, transition: "all .15s", opacity: disabled ? 0.5 : 1, ...style };
  const variants = {
    primary: { background: "var(--accent)", color: "#fff" },
    ghost: { background: "transparent", color: "var(--fg)", border: "1px solid var(--border)" },
    danger: { background: "#ef444422", color: "#ef4444", border: "1px solid #ef444444" },
    success: { background: "#22c55e22", color: "#22c55e", border: "1px solid #22c55e44" },
  };
  return <button style={{ ...base, ...variants[variant] }} onClick={onClick} disabled={disabled}>{children}</button>;
};

const Input = ({ ...props }) => (
  <input style={{ background: "var(--input)", border: "1px solid var(--border)", borderRadius: 6, padding: "8px 12px", color: "var(--fg)", fontSize: 13, outline: "none", width: "100%", boxSizing: "border-box" }} {...props} />
);

const Select = ({ children, ...props }) => (
  <select style={{ background: "var(--input)", border: "1px solid var(--border)", borderRadius: 6, padding: "8px 12px", color: "var(--fg)", fontSize: 13, outline: "none", width: "100%", boxSizing: "border-box" }} {...props}>{children}</select>
);

const Textarea = ({ ...props }) => (
  <textarea style={{ background: "var(--input)", border: "1px solid var(--border)", borderRadius: 6, padding: "8px 12px", color: "var(--fg)", fontSize: 13, outline: "none", width: "100%", boxSizing: "border-box", resize: "vertical", minHeight: 80 }} {...props} />
);

const Modal = ({ title, onClose, children }) => (
  <div style={{ position: "fixed", inset: 0, background: "#0008", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999 }}>
    <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, padding: 28, width: "min(520px, 95vw)", maxHeight: "85vh", overflowY: "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h3 style={{ margin: 0, color: "var(--fg)", fontSize: 16 }}>{title}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: 20 }}>✕</button>
      </div>
      {children}
    </div>
  </div>
);

const StatCard = ({ label, value, color }) => (
  <Card style={{ textAlign: "center" }}>
    <div style={{ fontSize: 28, fontWeight: 800, color: color || "var(--accent)" }}>{value ?? "—"}</div>
    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{label}</div>
  </Card>
);

// ─── Comment thread ──────────────────────────────────────────────────────────
const CommentThread = ({ ticketId, userId }) => {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const load = () => api(`/ticket/${ticketId}/comments`).then(setComments).catch(() => {});
  useEffect(() => { load(); }, [ticketId]);
  const submit = () => {
    if (!text.trim()) return;
    post(`/ticket/${ticketId}/comment`, { user_id: userId, comment_text: text })
      .then(() => { setText(""); load(); })
      .catch(e => alert(e.message));
  };
  return (
    <div>
      <div style={{ maxHeight: 200, overflowY: "auto", marginBottom: 12 }}>
        {comments.length === 0 && <div style={{ color: "var(--muted)", fontSize: 13 }}>No comments yet.</div>}
        {comments.map(c => (
          <div key={c.cid} style={{ marginBottom: 10, padding: "8px 12px", background: "var(--input)", borderRadius: 8 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)" }}>{c.name}</span>
              <span style={{ fontSize: 11, color: "var(--muted)" }}>{c.user_role}</span>
              <span style={{ fontSize: 11, color: "var(--muted)", marginLeft: "auto" }}>{new Date(c.commented_at).toLocaleString()}</span>
            </div>
            <div style={{ fontSize: 13, color: "var(--fg)" }}>{c.comment_text}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <Input placeholder="Add a comment…" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === "Enter" && submit()} />
        <Btn onClick={submit}>Post</Btn>
      </div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// CUSTOMER VIEW
// ════════════════════════════════════════════════════════════════════════════
const CustomerView = ({ userId }) => {
  const [tickets, setTickets] = useState([]);
  const [bills, setBills] = useState([]);
  const [tab, setTab] = useState("tickets");
  const [modal, setModal] = useState(null); // null | "raise" | { ticketId }
  const [form, setForm] = useState({ priority: "medium", problem_type: "power_cut", ticket_description: "" });
  const [editTicket, setEditTicket] = useState(null);

  const load = () => {
    api(`/customer/${userId}/tickets`).then(setTickets).catch(() => {});
    api(`/customer/${userId}/bills`).then(setBills).catch(() => {});
  };
  useEffect(() => { load(); }, [userId]);

  const raiseTicket = () => {
    post("/customer/ticket", { customer_id: userId, ...form })
      .then(() => { alert("Ticket raised!"); setModal(null); load(); })
      .catch(e => alert(e.message));
  };

  const cancelTicket = (id) => {
    if (!confirm("Are you sure you want to cancel this ticket?")) return;
    api(`/customer/ticket/${id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customer_id: userId }) })
      .then(() => { alert("Ticket canceled"); load(); })
      .catch(e => alert(e.message));
  };

  const saveEdit = () => {
    patch(`/customer/ticket/${editTicket.ticket_id}`, { customer_id: userId, ...editTicket })
      .then(() => { alert("Ticket updated"); setEditTicket(null); load(); })
      .catch(e => alert(e.message));
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 20, alignItems: "center" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {["tickets", "bills"].map(t => (
            <Btn key={t} variant={tab === t ? "primary" : "ghost"} onClick={() => setTab(t)}>{t.charAt(0).toUpperCase() + t.slice(1)}</Btn>
          ))}
        </div>
        {tab === "tickets" && <Btn onClick={() => setModal("raise")} style={{ marginLeft: "auto" }}>+ Raise Ticket</Btn>}
      </div>

      {tab === "tickets" && (
        <div style={{ display: "grid", gap: 12 }}>
          {tickets.length === 0 && <Card><span style={{ color: "var(--muted)" }}>No tickets found.</span></Card>}
          {tickets.map(t => (
            <Card key={t.ticket_id} style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 700, color: "var(--fg)" }}>#{t.ticket_id}</span>
                <Badge label={t.ticket_status} color={STATUS_COLOR[t.ticket_status]} />
                <Badge label={t.priority} color={PRIORITY_COLOR[t.priority]} />
                <Badge label={t.problem_type.replace("_", " ")} color="#60a5fa" />
                <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--muted)" }}>{new Date(t.created_at).toLocaleDateString()}</span>
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>{t.ticket_description || "No description provided."}</div>
              {t.engineer_name && (
                <div style={{ fontSize: 13 }}>
                  <span style={{ color: "var(--muted)" }}>Assigned to: </span>
                  <span style={{ color: "var(--accent)", fontWeight: 600 }}>{t.engineer_name}</span>
                  <span style={{ color: "var(--muted)", marginLeft: 8 }}>({t.engineer_speciality})</span>
                </div>
              )}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <Btn variant="ghost" onClick={() => setModal({ ticketId: t.ticket_id })} style={{ width: "fit-content", fontSize: 12 }}>💬 Comments</Btn>
                {t.ticket_status === "open" && (
                  <>
                    <Btn variant="ghost" onClick={() => setEditTicket({ ...t })} style={{ width: "fit-content", fontSize: 12 }}>✏️ Edit</Btn>
                    <Btn variant="danger" onClick={() => cancelTicket(t.ticket_id)} style={{ width: "fit-content", fontSize: 12 }}>✕ Cancel</Btn>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "bills" && (
        <div style={{ display: "grid", gap: 10 }}>
          {bills.length === 0 && <Card><span style={{ color: "var(--muted)" }}>No bills found.</span></Card>}
          {bills.map(b => (
            <Card key={b.bill_id} style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Bill #{b.bill_id}</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "var(--fg)" }}>₹{b.bill_amount}</div>
              </div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                <div>{b.units_consumed} units</div>
                <div>Due: {b.due_date}</div>
              </div>
              <div style={{ marginLeft: "auto" }}>
                <Badge label={b.bill_status} color={b.bill_status === "paid" ? "#22c55e" : b.bill_status === "overdue" ? "#ef4444" : "#eab308"} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {modal === "raise" && (
        <Modal title="Raise New Ticket" onClose={() => setModal(null)}>
          <div style={{ display: "grid", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Problem Type</label>
              <Select value={form.problem_type} onChange={e => setForm(f => ({ ...f, problem_type: e.target.value }))}>
                <option value="power_cut">Power Cut</option>
                <option value="low_voltage">Low Voltage</option>
                <option value="billing">Billing Issue</option>
                <option value="meter_fault">Meter Fault</option>
                <option value="others">Others</option>
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Priority</label>
              <Select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Description</label>
              <Textarea placeholder="Describe the issue…" value={form.ticket_description} onChange={e => setForm(f => ({ ...f, ticket_description: e.target.value }))} />
            </div>
            <Btn onClick={raiseTicket}>Submit Ticket</Btn>
          </div>
        </Modal>
      )}

      {modal?.ticketId && (
        <Modal title={`Comments — Ticket #${modal.ticketId}`} onClose={() => setModal(null)}>
          <CommentThread ticketId={modal.ticketId} userId={userId} />
        </Modal>
      )}

      {editTicket && (
        <Modal title={`Edit Ticket #${editTicket.ticket_id}`} onClose={() => setEditTicket(null)}>
          <div style={{ display: "grid", gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Problem Type</label>
              <Select value={editTicket.problem_type} onChange={e => setEditTicket(t => ({ ...t, problem_type: e.target.value }))}>
                <option value="power_cut">Power Cut</option>
                <option value="low_voltage">Low Voltage</option>
                <option value="billing">Billing Issue</option>
                <option value="meter_fault">Meter Fault</option>
                <option value="others">Others</option>
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Priority</label>
              <Select value={editTicket.priority} onChange={e => setEditTicket(t => ({ ...t, priority: e.target.value }))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>Description</label>
              <Textarea value={editTicket.ticket_description} onChange={e => setEditTicket(t => ({ ...t, ticket_description: e.target.value }))} />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Btn onClick={saveEdit} style={{ flex: 1 }}>Save Changes</Btn>
              <Btn variant="ghost" onClick={() => setEditTicket(null)} style={{ flex: 1 }}>Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// ENGINEER VIEW
// ════════════════════════════════════════════════════════════════════════════
const EngineerView = ({ userId }) => {
  const [tickets, setTickets] = useState([]);
  const [availability, setAvailability] = useState("available");
  const [modal, setModal] = useState(null);

  const load = () => api(`/engineer/${userId}/tickets`).then(setTickets).catch(() => {});
  useEffect(() => { load(); }, [userId]);

  const updateStatus = (ticketId, status) => {
    patch(`/engineer/ticket/${ticketId}/status`, { status, engineer_id: userId })
      .then(() => { load(); })
      .catch(e => alert(e.message));
  };

  const updateAvailability = (s) => {
    patch(`/engineer/${userId}/availability`, { availability_status: s })
      .then(() => setAvailability(s))
      .catch(e => alert(e.message));
  };

  const stats = {
    total: tickets.length,
    inProgress: tickets.filter(t => t.ticket_status === "in_progress").length,
    resolved: tickets.filter(t => t.ticket_status === "resolved").length,
    critical: tickets.filter(t => t.priority === "critical").length,
  };

  return (
    <div>
      {/* Availability */}
      <Card style={{ marginBottom: 20, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 13, color: "var(--muted)", fontWeight: 600 }}>My Availability:</span>
        {["available", "busy", "offline"].map(s => (
          <Btn key={s} variant={availability === s ? "primary" : "ghost"} onClick={() => updateAvailability(s)} style={{ fontSize: 12 }}>{s}</Btn>
        ))}
      </Card>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 12, marginBottom: 20 }}>
        <StatCard label="Total Assigned" value={stats.total} />
        <StatCard label="In Progress" value={stats.inProgress} color="#fb923c" />
        <StatCard label="Resolved" value={stats.resolved} color="#22c55e" />
        <StatCard label="Critical" value={stats.critical} color="#ef4444" />
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {tickets.length === 0 && <Card><span style={{ color: "var(--muted)" }}>No tickets assigned to you.</span></Card>}
        {tickets.map(t => (
          <Card key={t.ticket_id} style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontWeight: 700, color: "var(--fg)" }}>#{t.ticket_id}</span>
              <Badge label={t.ticket_status} color={STATUS_COLOR[t.ticket_status]} />
              <Badge label={t.priority} color={PRIORITY_COLOR[t.priority]} />
              <Badge label={t.problem_type.replace("_", " ")} color="#60a5fa" />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
              <div><span style={{ color: "var(--muted)" }}>Customer: </span><span style={{ color: "var(--fg)", fontWeight: 600 }}>{t.customer_name}</span></div>
              <div><span style={{ color: "var(--muted)" }}>Meter: </span><span style={{ color: "var(--fg)" }}>#{t.meter_no}</span></div>
              <div style={{ gridColumn: "1/-1" }}><span style={{ color: "var(--muted)" }}>Address: </span><span style={{ color: "var(--fg)" }}>{t.customer_address}</span></div>
            </div>

            {t.ticket_description && <div style={{ fontSize: 13, color: "var(--muted)" }}>{t.ticket_description}</div>}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {t.ticket_status !== "in_progress" && t.ticket_status !== "resolved" && t.ticket_status !== "closed" && (
                <Btn variant="ghost" onClick={() => updateStatus(t.ticket_id, "in_progress")} style={{ fontSize: 12 }}>▶ Start Work</Btn>
              )}
              {t.ticket_status === "in_progress" && (
                <Btn variant="success" onClick={() => updateStatus(t.ticket_id, "resolved")} style={{ fontSize: 12 }}>✓ Mark Resolved</Btn>
              )}
              {t.ticket_status === "resolved" && (
                <Btn variant="ghost" onClick={() => updateStatus(t.ticket_id, "close")} style={{ fontSize: 12 }}>Close Ticket</Btn>
              )}
              <Btn variant="ghost" onClick={() => setModal(t.ticket_id)} style={{ fontSize: 12 }}>💬 Comments</Btn>
            </div>
          </Card>
        ))}
      </div>

      {modal && (
        <Modal title={`Comments — Ticket #${modal}`} onClose={() => setModal(null)}>
          <CommentThread ticketId={modal} userId={userId} />
        </Modal>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// ADMIN VIEW
// ════════════════════════════════════════════════════════════════════════════
const AdminView = () => {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState({});
  const [tickets, setTickets] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [bills, setBills] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [assignForm, setAssignForm] = useState({ ticket_id: "", engineer_id: "" });
  const [ticketStatusForm, setTicketStatusForm] = useState({ ticket_id: "", status: "open" });
  const [modal, setModal] = useState(null);
  const [editModal, setEditModal] = useState(null); // { type: 'ticket'|'customer'|'engineer', data: {} }

  const load = () => {
    console.log("Loading Admin data...");
    api("/admin/stats").then(d => { console.log("Stats loaded:", d); setStats(d); }).catch(e => console.error("Stats fail:", e));
    api("/tickets").then(d => { console.log("Tickets loaded:", d.length); setTickets(d); }).catch(e => console.error("Tickets fail:", e));
    api("/engineers").then(d => { console.log("Engineers loaded:", d.length); setEngineers(d); }).catch(e => console.error("Engineers fail:", e));
    api("/bills").then(d => { console.log("Bills loaded:", d.length); setBills(d); }).catch(e => console.error("Bills fail:", e));
    api("/admin/customers").then(d => { console.log("Customers loaded:", d.length); setCustomers(d); }).catch(e => console.error("Customers fail:", e));
  };
  useEffect(() => { load(); }, []);

  const assignEngineer = () => {
    post("/admin/assign", { ticket_id: +assignForm.ticket_id, engineer_id: +assignForm.engineer_id })
      .then(msg => { alert(msg); load(); })
      .catch(e => alert(e.message));
  };

  const updateTicketStatus = () => {
    patch(`/admin/ticket/${ticketStatusForm.ticket_id}/status`, { status: ticketStatusForm.status })
      .then(() => { load(); })
      .catch(e => alert(e.message));
  };

  const updateBillStatus = (billId, status) => {
    patch(`/admin/bill/${billId}/status`, { status })
      .then(() => load())
      .catch(e => alert(e.message));
  };

  const deleteTicket = (id) => {
    if (!confirm("Are you sure you want to delete this ticket?")) return;
    del(`/admin/ticket/${id}`).then(() => { alert("Deleted"); load(); }).catch(e => alert(e.message));
  };

  const deleteUser = (id) => {
    if (!confirm("Are you sure you want to delete this user and all their related data including tickets and bills?")) return;
    del(`/admin/user/${id}`).then(() => { alert("User deleted"); load(); }).catch(e => alert(e.message));
  };

  const saveEdit = () => {
    const { type, data } = editModal;
    let p = Promise.resolve();
    if (type === "ticket") {
      p = patch(`/admin/ticket/${data.ticket_id}`, data);
    } else if (type === "customer") {
      p = patch(`/admin/user/${data.user_id}`, data)
        .then(() => patch(`/admin/customer/${data.user_id}`, data));
    } else if (type === "engineer") {
      p = patch(`/admin/user/${data.engineer_id || data.user_id}`, data)
        .then(() => patch(`/admin/engineer/${data.engineer_id || data.user_id}`, data));
    }

    p.then(() => { alert("Saved"); setEditModal(null); load(); }).catch(e => alert(e.message));
  };

  const TABS = ["overview", "tickets", "engineers", "bills", "customers"];

  return (
    <div>
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {TABS.map(t => (
          <Btn key={t} variant={tab === t ? "primary" : "ghost"} onClick={() => setTab(t)} style={{ fontSize: 12 }}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </Btn>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {tab === "overview" && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12, marginBottom: 24 }}>
            <StatCard label="Total Tickets" value={stats.totalTickets} />
            <StatCard label="Open Tickets" value={stats.openTickets} color="#60a5fa" />
            <StatCard label="Resolved" value={stats.resolvedTickets} color="#22c55e" />
            <StatCard label="Total Engineers" value={stats.totalEngineers} />
            <StatCard label="Available Engineers" value={stats.availableEngineers} color="#22c55e" />
            <StatCard label="Unpaid Bills" value={stats.unpaidBills} color="#eab308" />
            <StatCard label="Overdue Bills" value={stats.overdueBills} color="#ef4444" />
            <StatCard label="Revenue Collected" value={stats.totalRevenue ? `₹${Number(stats.totalRevenue).toLocaleString("en-IN")}` : "₹0"} color="#34d399" />
          </div>

          {/* Quick actions */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <Card>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: "var(--fg)" }}>Assign Engineer to Ticket</div>
              <div style={{ display: "grid", gap: 8 }}>
                <Input placeholder="Ticket ID" value={assignForm.ticket_id} onChange={e => setAssignForm(f => ({ ...f, ticket_id: e.target.value }))} />
                <Select value={assignForm.engineer_id} onChange={e => setAssignForm(f => ({ ...f, engineer_id: e.target.value }))}>
                  <option value="">Select Engineer</option>
                  {engineers.map(e => (
                    <option key={e.engineer_id} value={e.engineer_id}>{e.name} — {e.speciality} ({e.availability_status})</option>
                  ))}
                </Select>
                <Btn onClick={assignEngineer} disabled={!assignForm.ticket_id || !assignForm.engineer_id}>Assign</Btn>
              </div>
            </Card>
            <Card>
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: "var(--fg)" }}>Update Ticket Status</div>
              <div style={{ display: "grid", gap: 8 }}>
                <Input placeholder="Ticket ID" value={ticketStatusForm.ticket_id} onChange={e => setTicketStatusForm(f => ({ ...f, ticket_id: e.target.value }))} />
                <Select value={ticketStatusForm.status} onChange={e => setTicketStatusForm(f => ({ ...f, status: e.target.value }))}>
                  <option value="open">Open</option>
                  <option value="assigned">Assigned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="close">Closed</option>
                </Select>
                <Btn onClick={updateTicketStatus} disabled={!ticketStatusForm.ticket_id}>Update Status</Btn>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── TICKETS ── */}
      {tab === "tickets" && (
        <div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["ID", "Status", "Priority", "Problem", "Customer", "Engineer", "Created", "Actions"].map(h => (
                    <th key={h} style={{ padding: "10px 12px", textAlign: "left", color: "var(--muted)", fontWeight: 600, fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tickets.map(t => (
                  <tr key={t.ticket_id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px", color: "var(--fg)", fontWeight: 700 }}>#{t.ticket_id}</td>
                    <td style={{ padding: "10px 12px" }}><Badge label={t.ticket_status} color={STATUS_COLOR[t.ticket_status]} /></td>
                    <td style={{ padding: "10px 12px" }}><Badge label={t.priority} color={PRIORITY_COLOR[t.priority]} /></td>
                    <td style={{ padding: "10px 12px", color: "var(--fg)" }}>{t.problem_type.replace("_", " ")}</td>
                    <td style={{ padding: "10px 12px", color: "var(--fg)" }}>{t.customer_name}</td>
                    <td style={{ padding: "10px 12px", color: "var(--fg)" }}>{t.engineer_name || <span style={{ color: "var(--muted)" }}>Unassigned</span>}</td>
                    <td style={{ padding: "10px 12px", color: "var(--muted)", fontSize: 12 }}>{new Date(t.created_at).toLocaleDateString()}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn variant="ghost" onClick={() => setModal(t.ticket_id)} style={{ fontSize: 11, padding: "4px 10px" }}>💬</Btn>
                        <Btn variant="ghost" onClick={() => setEditModal({ type: "ticket", data: { ...t } })} style={{ fontSize: 11, padding: "4px 10px" }}>✏️</Btn>
                        <Btn variant="danger" onClick={() => deleteTicket(t.ticket_id)} style={{ fontSize: 11, padding: "4px 10px" }}>🗑️</Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── ENGINEERS ── */}
      {tab === "engineers" && (
        <div style={{ display: "grid", gap: 10 }}>
          {engineers.map(e => (
            <Card key={e.engineer_id} style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--accent)22", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: "var(--accent)", fontSize: 16 }}>
                {e.name?.[0]}
              </div>
              <div>
                <div style={{ fontWeight: 700, color: "var(--fg)" }}>{e.name}</div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{e.speciality}</div>
              </div>
              <Badge label={e.availability_status} color={e.availability_status === "available" ? "#22c55e" : e.availability_status === "busy" ? "#f97316" : "#6b7280"} />
              <div style={{ marginLeft: "auto", textAlign: "right", display: "flex", alignItems: "center", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "var(--fg)" }}>{e.total_tickets}</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>tickets</div>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <Btn variant="ghost" onClick={() => setEditModal({ type: "engineer", data: { ...e } })} style={{ fontSize: 10, padding: "4px 8px" }}>✏️</Btn>
                  <Btn variant="danger" onClick={() => deleteUser(e.engineer_id)} style={{ fontSize: 10, padding: "4px 8px" }}>🗑️</Btn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── BILLS ── */}
      {tab === "bills" && (
        <div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Bill ID", "Customer", "Units", "Amount", "Due Date", "Status", "Change Status"].map(h => (
                    <th key={h} style={{ padding: "10px 12px", textAlign: "left", color: "var(--muted)", fontWeight: 600, fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bills.map(b => (
                  <tr key={b.bill_id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: "var(--fg)" }}>#{b.bill_id}</td>
                    <td style={{ padding: "10px 12px", color: "var(--fg)" }}>{b.customer_name}</td>
                    <td style={{ padding: "10px 12px", color: "var(--fg)" }}>{b.units_consumed}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: "var(--fg)" }}>₹{b.bill_amount}</td>
                    <td style={{ padding: "10px 12px", color: "var(--muted)", fontSize: 12 }}>{b.due_date}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <Badge label={b.bill_status} color={b.bill_status === "paid" ? "#22c55e" : b.bill_status === "overdue" ? "#ef4444" : "#eab308"} />
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {b.bill_status !== "paid" && <Btn variant="success" onClick={() => updateBillStatus(b.bill_id, "paid")} style={{ fontSize: 11, padding: "4px 10px" }}>Paid</Btn>}
                        {b.bill_status !== "overdue" && <Btn variant="danger" onClick={() => updateBillStatus(b.bill_id, "overdue")} style={{ fontSize: 11, padding: "4px 10px" }}>Overdue</Btn>}
                        {b.bill_status !== "unpaid" && <Btn variant="ghost" onClick={() => updateBillStatus(b.bill_id, "unpaid")} style={{ fontSize: 11, padding: "4px 10px" }}>Unpaid</Btn>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── CUSTOMERS ── */}
      {tab === "customers" && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["ID", "Name", "Email", "Phone", "Meter No", "Address", "Tickets", "Pending (₹)", "Actions"].map(h => (
                  <th key={h} style={{ padding: "10px 12px", textAlign: "left", color: "var(--muted)", fontWeight: 600, fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {customers.map(c => (
                <tr key={c.user_id} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "var(--fg)" }}>{c.user_id}</td>
                  <td style={{ padding: "10px 12px", color: "var(--fg)" }}>{c.name}</td>
                  <td style={{ padding: "10px 12px", color: "var(--muted)" }}>{c.email}</td>
                  <td style={{ padding: "10px 12px", color: "var(--muted)" }}>{c.phone}</td>
                  <td style={{ padding: "10px 12px", color: "var(--fg)" }}>{c.meter_no}</td>
                  <td style={{ padding: "10px 12px", color: "var(--muted)", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.address}</td>
                  <td style={{ padding: "10px 12px", color: "var(--fg)", fontWeight: 700 }}>{c.ticket_count}</td>
                  <td style={{ padding: "10px 12px", color: c.pending_amount > 0 ? "#ef4444" : "#22c55e", fontWeight: 700 }}>₹{Number(c.pending_amount).toLocaleString("en-IN")}</td>
                  <td style={{ padding: "10px 12px" }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Btn variant="ghost" onClick={() => setEditModal({ type: "customer", data: { ...c } })} style={{ fontSize: 11, padding: "4px 10px" }}>✏️</Btn>
                      <Btn variant="danger" onClick={() => deleteUser(c.user_id)} style={{ fontSize: 11, padding: "4px 10px" }}>🗑️</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <Modal title={`Comments — Ticket #${modal}`} onClose={() => setModal(null)}>
          <CommentThread ticketId={modal} userId={1} />
        </Modal>
      )}

      {editModal && (
        <Modal title={`Edit ${editModal.type.charAt(0).toUpperCase() + editModal.type.slice(1)}`} onClose={() => setEditModal(null)}>
          <div style={{ display: "grid", gap: 12 }}>
            {(editModal.type === "customer" || editModal.type === "engineer") && (
              <>
                <div>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Name</label>
                  <Input value={editModal.data.name} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, name: e.target.value } }))} />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Email</label>
                  <Input value={editModal.data.email} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, email: e.target.value } }))} />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Phone</label>
                  <Input value={editModal.data.phone} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, phone: e.target.value } }))} />
                </div>
              </>
            )}

            {editModal.type === "customer" && (
              <>
                <div>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Meter No</label>
                  <Input value={editModal.data.meter_no} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, meter_no: e.target.value } }))} />
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Address</label>
                  <Input value={editModal.data.address} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, address: e.target.value } }))} />
                </div>
              </>
            )}

            {editModal.type === "engineer" && (
              <div>
                <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Speciality</label>
                <Input value={editModal.data.speciality} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, speciality: e.target.value } }))} />
              </div>
            )}

            {editModal.type === "ticket" && (
              <>
                <div>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Problem Type</label>
                  <Select value={editModal.data.problem_type} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, problem_type: e.target.value } }))}>
                    <option value="power_cut">Power Cut</option>
                    <option value="low_voltage">Low Voltage</option>
                    <option value="billing">Billing Issue</option>
                    <option value="meter_fault">Meter Fault</option>
                    <option value="others">Others</option>
                  </Select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Priority</label>
                  <Select value={editModal.data.priority} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, priority: e.target.value } }))}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </Select>
                </div>
                <div>
                  <label style={{ fontSize: 11, color: "var(--muted)", textTransform: "uppercase" }}>Description</label>
                  <Textarea value={editModal.data.ticket_description} onChange={e => setEditModal(m => ({ ...m, data: { ...m.data, ticket_description: e.target.value } }))} />
                </div>
              </>
            )}

            <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
              <Btn onClick={saveEdit} style={{ flex: 1 }}>Save Changes</Btn>
              <Btn variant="ghost" onClick={() => setEditModal(null)}>Cancel</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// ROOT APP + ROLE SELECTOR (dev login simulation)
// ════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [role, setRole] = useState(null); // "customer" | "engineer" | "admin"
  const [userId, setUserId] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const ROLE_COLOR = { customer: "#60a5fa", engineer: "#a78bfa", admin: "#f97316" };

  if (!confirmed) {
    return (
      <>
        <style>{`
          :root {
            --bg: #0f1117;
            --card: #1a1d27;
            --input: #12151e;
            --border: #2a2d3a;
            --fg: #e8eaf0;
            --muted: #6b7280;
            --accent: #6366f1;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: var(--bg); color: var(--fg); font-family: 'Segoe UI', system-ui, sans-serif; }
        `}</style>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ width: "min(400px, 100%)", textAlign: "center" }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>⚡</div>
            <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Electric Company</h1>
            <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 28 }}>Select your role to continue</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
              {["customer", "engineer", "admin"].map(r => (
                <button key={r} onClick={() => setRole(r)} style={{
                  padding: "14px 0", borderRadius: 10, border: `2px solid ${role === r ? ROLE_COLOR[r] : "var(--border)"}`,
                  background: role === r ? ROLE_COLOR[r] + "22" : "var(--card)", color: role === r ? ROLE_COLOR[r] : "var(--muted)",
                  fontWeight: 700, fontSize: 12, cursor: "pointer", textTransform: "uppercase", letterSpacing: 1,
                  transition: "all .15s"
                }}>
                  {r === "customer" ? "👤" : r === "engineer" ? "🔧" : "🛡️"}<br />{r}
                </button>
              ))}
            </div>
            {role !== "admin" && (
              <div style={{ marginBottom: 16 }}>
                <Input placeholder={`Enter your ${role || "user"} ID`} value={userId} onChange={e => setUserId(e.target.value)} style={{ textAlign: "center" }} />
              </div>
            )}
            <Btn onClick={() => { if (role) setConfirmed(true); }} disabled={!role || (role !== "admin" && !userId)} style={{ width: "100%", padding: "12px 0", fontSize: 14 }}>
              Enter Dashboard →
            </Btn>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{`
        :root {
          --bg: #0f1117;
          --card: #1a1d27;
          --input: #12151e;
          --border: #2a2d3a;
          --fg: #e8eaf0;
          --muted: #6b7280;
          --accent: ${ROLE_COLOR[role]};
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: var(--bg); color: var(--fg); font-family: 'Segoe UI', system-ui, sans-serif; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: var(--bg); }
        ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
      `}</style>
      <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
        {/* Header */}
        <div style={{ background: "var(--card)", borderBottom: "1px solid var(--border)", padding: "0 24px" }}>
          <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", height: 56, gap: 16 }}>
            <span style={{ fontSize: 20 }}>⚡</span>
            <span style={{ fontWeight: 800, fontSize: 15 }}>Electric Company</span>
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
              <Badge label={role} color={ROLE_COLOR[role]} />
              {role !== "admin" && <span style={{ fontSize: 12, color: "var(--muted)" }}>ID: {userId}</span>}
              <Btn variant="ghost" onClick={() => { setConfirmed(false); setRole(null); setUserId(""); }} style={{ fontSize: 12, padding: "4px 10px" }}>Switch</Btn>
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px" }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 20, color: "var(--fg)" }}>
            {role === "customer" ? "My Portal" : role === "engineer" ? "Engineer Dashboard" : "Admin Console"}
          </h2>
          {role === "customer" && <CustomerView userId={+userId} />}
          {role === "engineer" && <EngineerView userId={+userId} />}
          {role === "admin" && <AdminView />}
        </div>
      </div>
    </>
  );
}