const express = require("express");
const fs = require("fs");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = 5000;

const ticketsFile = path.join(__dirname,"tickets.json");
const contactsFile = path.join(__dirname,"contacts.json");
const kbFile = path.join(__dirname,"kb.json");
const responsesFile = path.join(__dirname,"responses.json");

app.use(cors());
app.use(express.json());

const read = f => {
  if(!fs.existsSync(f)) fs.writeFileSync(f,"[]");
  return JSON.parse(fs.readFileSync(f));
};
const write = (f,d)=>fs.writeFileSync(f,JSON.stringify(d,null,2));

/* CONTACTS */
app.get("/api/contacts",(req,res)=>res.json(read(contactsFile)));

app.post("/api/contacts",(req,res)=>{
  const data = read(contactsFile);
  data.push({ id:Date.now(), ...req.body });
  write(contactsFile,data);
  res.json({success:true});
});

app.delete("/api/contacts/:id",(req,res)=>{
  write(contactsFile, read(contactsFile).filter(c=>c.id!=req.params.id));
  res.json({success:true});
});

/* TICKETS */
app.get("/api/tickets",(req,res)=>{
  const q = req.query;
  let tickets = read(ticketsFile);

  // If agent query present and true, return all tickets
  if(q.agent === 'true'){
    if(q.status) tickets = tickets.filter(t=>(t.status||'Open')===q.status);
    if(q.priority) tickets = tickets.filter(t=>(t.priority||'Low')===q.priority);
    if(q.assignee) tickets = tickets.filter(t=>t.assignee===q.assignee);
    return res.json(tickets);
  }

  // If userEmail provided, return only that user's tickets
  if(q.userEmail){
    tickets = tickets.filter(t=>t.email===q.userEmail);
    if(q.status) tickets = tickets.filter(t=>(t.status||'Open')===q.status);
    return res.json(tickets);
  }

  // Default: return all (backward compatibility)
  return res.json(tickets);
});

app.get("/api/tickets/:id",(req,res)=>{
  res.json(read(ticketsFile).find(t=>t.id==req.params.id));
});

app.post("/api/tickets",(req,res)=>{
  try{
    console.log('Create ticket payload:', req.body);
    const { email, subject } = req.body;
    if(!email || !subject) return res.status(400).json({ error: 'Missing required fields: email and subject' });

    const data = read(ticketsFile);
    data.push({
      id:Date.now(),
      createdAt:new Date(),
      updatedAt:new Date(),
      status:"Open",
      priority:"Low",
      messages: [],
      assignee: req.body.assignee || null,
      ...req.body
    });
    write(ticketsFile,data);
    res.json({success:true});
  }catch(err){
    console.error('Error creating ticket:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.put("/api/tickets/:id",(req,res)=>{
  const data = read(ticketsFile);
  const i = data.findIndex(t=>t.id==req.params.id);
  data[i]={...data[i],...req.body,updatedAt:new Date()};
  write(ticketsFile,data);
  res.json({success:true});
});

// Reply to a ticket (agents or users can add messages)
app.post('/api/tickets/:id/reply', (req, res) => {
  const { from, message } = req.body;
  const data = read(ticketsFile);
  const i = data.findIndex(t => t.id == req.params.id);
  if(i === -1) return res.status(404).json({ error: 'Ticket not found' });

  if(!data[i].messages) data[i].messages = [];
  data[i].messages.push({ from, message, createdAt: new Date() });
  data[i].updatedAt = new Date();
  write(ticketsFile, data);
  res.json({ success: true });
});

// Close a ticket (agent action)
app.put('/api/tickets/:id/close', (req, res) => {
  const data = read(ticketsFile);
  const i = data.findIndex(t => t.id == req.params.id);
  if(i === -1) return res.status(404).json({ error: 'Ticket not found' });

  data[i].status = 'Closed';
  data[i].updatedAt = new Date();
  write(ticketsFile, data);
  res.json({ success: true });
});

// Assign ticket to agent
app.put('/api/tickets/:id/assign', (req, res) => {
  const data = read(ticketsFile);
  const i = data.findIndex(t => t.id == req.params.id);
  if(i === -1) return res.status(404).json({ error: 'Ticket not found' });

  data[i].assignee = req.body.assignee || null;
  data[i].updatedAt = new Date();
  write(ticketsFile, data);
  res.json({ success: true });
});

app.delete("/api/tickets/:id",(req,res)=>{
  write(ticketsFile, read(ticketsFile).filter(t=>t.id!=req.params.id));
  res.json({success:true});
});

/* KNOWLEDGE BASE */
app.get('/api/kb', (req, res) => {
  const q = req.query.q;
  const kb = read(kbFile);
  if (q) {
    const ql = q.toLowerCase();
    return res.json(kb.filter(a => (a.title||'').toLowerCase().includes(ql) || (a.content||'').toLowerCase().includes(ql)));
  }
  res.json(kb);
});

app.get('/api/kb/:id', (req, res) => {
  const kb = read(kbFile);
  res.json(kb.find(a => a.id == req.params.id));
});

app.post('/api/kb', (req, res) => {
  const data = read(kbFile);
  data.push({ id: Date.now(), title: req.body.title, content: req.body.content, author: req.body.author || 'Admin', createdAt: new Date(), updatedAt: new Date() });
  write(kbFile, data);
  res.json({ success: true });
});

app.put('/api/kb/:id', (req, res) => {
  const data = read(kbFile);
  const i = data.findIndex(a => a.id == req.params.id);
  if (i === -1) return res.status(404).json({ error: 'Article not found' });
  data[i] = { ...data[i], title: req.body.title, content: req.body.content, updatedAt: new Date() };
  write(kbFile, data);
  res.json({ success: true });
});

app.delete('/api/kb/:id', (req, res) => {
  write(kbFile, read(kbFile).filter(a => a.id != req.params.id));
  res.json({ success: true });
});

/* CANNED RESPONSES */
app.get('/api/responses', (req, res) => {
  res.json(read(responsesFile));
});

app.post('/api/responses', (req, res) => {
  const data = read(responsesFile);
  data.push({ id: Date.now(), title: req.body.title, content: req.body.content, createdAt: new Date() });
  write(responsesFile, data);
  res.json({ success: true });
});

app.delete('/api/responses/:id', (req, res) => {
  write(responsesFile, read(responsesFile).filter(r => r.id != req.params.id));
  res.json({ success: true });
});

/* ANALYTICS */
app.get('/api/analytics', (req, res) => {
  const tickets = read(ticketsFile);
  const users = read(usersFile);

  const totalTickets = tickets.length;
  const openTickets = tickets.filter(t => (t.status||'Open') !== 'Closed').length;
  const closedTickets = tickets.filter(t => (t.status||'Open') === 'Closed').length;

  const byPriority = tickets.reduce((acc, t) => {
    const p = t.priority || 'Low';
    acc[p] = (acc[p] || 0) + 1;
    return acc;
  }, {});

  const messagesTotal = tickets.reduce((s, t) => s + ((t.messages && t.messages.length) || 0), 0);
  const avgMessagesPerTicket = totalTickets ? (messagesTotal / totalTickets) : 0;

  // Top agents by message count (match message.from to agent users by email or name)
  const agents = users.filter(u => u.role === 'agent');
  const agentCounts = {};
  agents.forEach(a => agentCounts[a.email] = 0);

  tickets.forEach(t => {
    (t.messages || []).forEach(m => {
      const from = (m.from || '').toString();
      const agent = agents.find(a => (a.email === from) || (a.name === from));
      if (agent) agentCounts[agent.email] = (agentCounts[agent.email] || 0) + 1;
    });
  });

  const topAgents = Object.keys(agentCounts).map(email => ({ email, name: (users.find(u=>u.email===email)||{}).name || email, count: agentCounts[email] })).sort((a,b)=>b.count-a.count).slice(0,5);

  // Tickets per day (last 7 days)
  const days = {};
  for(let i=6;i>=0;i--){
    const d = new Date(); d.setDate(d.getDate()-i);
    const key = d.toISOString().slice(0,10);
    days[key]=0;
  }
  tickets.forEach(t => {
    const d = new Date(t.createdAt);
    const key = isNaN(d.getTime()) ? null : d.toISOString().slice(0,10);
    if(key && days.hasOwnProperty(key)) days[key]++;
  });

  res.json({ totalTickets, openTickets, closedTickets, byPriority, avgMessagesPerTicket, topAgents, ticketsPerDay: days });
});

app.listen(PORT,()=>console.log("API running on http://localhost:5000"));

const crypto = require("crypto");
const usersFile = path.join(__dirname, "users.json");

function hashPassword(pwd) {
  return crypto.createHash("sha256").update(pwd).digest("hex");
}

app.post("/api/register", (req, res) => {
  const { name, email, password, role } = req.body;
  const users = read(usersFile);

  if (users.find(u => u.email === email)) {
    return res.status(400).json({ error: "User already exists" });
  }

  users.push({
    id: Date.now(),
    name,
    email,
    password: hashPassword(password),
    role: role || 'user'
  });

  write(usersFile, users);
  console.log('Registered user:', { email, name, role: role || 'user' });
  res.json({ success: true });
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  const users = read(usersFile);

  const user = users.find(
    u => u.email === email && u.password === hashPassword(password)
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  console.log('User login:', { email: user.email, role: user.role || 'user' });
  res.json({
    success: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role || 'user' }
  });
});