const API="http://localhost:5000/api";
let editId=null;
const currentUser = JSON.parse(localStorage.getItem('fd_user')||'null');
let kbEditId = null;

/* LOGOUT – FIXED */
function logout(){
  localStorage.removeItem("fd_loggedIn");
  window.location.href="login.html";
}

/* CONTACTS */
async function loadContacts(){
  const data=await fetch(`${API}/contacts`).then(r=>r.json());

  contactsTable.innerHTML=data.map((c,i)=>`
    <tr>
      <td>${i+1}</td>
      <td>${c.name}</td>
      <td><a href="mailto:${c.email}">${c.email}</a></td>
      <td><a href="tel:${c.phone}">${c.phone}</a></td>
      <td>
        <button onclick="viewContact(${c.id})" class="btn btn-sm btn-info">View</button>
        <button onclick="deleteContact(${c.id})" class="btn btn-sm btn-danger">Delete</button>
      </td>
    </tr>
  `).join("");

  ticketEmail.innerHTML=
    `<option>Select Contact</option>`+
    data.map(c=>`<option value="${c.email}">${c.email}</option>`).join("");
}

async function addContact(){
  await fetch(`${API}/contacts`,{
    method:"POST",
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({
      name:cName.value,
      email:cEmail.value,
      phone:cPhone.value
    })
  });
  cName.value=cEmail.value=cPhone.value="";
  loadContacts();
}

async function viewContact(id){
  const data=await fetch(`${API}/contacts`).then(r=>r.json());
  const c=data.find(x=>x.id===id);

  contactDetails.innerHTML=`
    <tr><th>Name</th><td>${c.name}</td></tr>
    <tr><th>Email</th><td>${c.email}</td></tr>
    <tr><th>Phone</th><td>${c.phone}</td></tr>
  `;
}

async function deleteContact(id){
  await fetch(`${API}/contacts/${id}`,{method:"DELETE"});
  loadContacts();
}

/* TICKETS */
async function loadTickets(){
  // Agents see all tickets, regular users see only their tickets by default
  // If "Show all tickets" toggle is checked, force agent view
  const showAll = (typeof showAllToggle !== 'undefined') && showAllToggle.checked;
  let url = `${API}/tickets`;
  if(showAll || (currentUser && currentUser.role==='agent')){
    url += '?agent=true';
    const status = filterStatus && filterStatus.value;
    const priority = filterPriority && filterPriority.value;
    const assignee = filterAssignee && filterAssignee.value;
    if(status) url += '&status=' + encodeURIComponent(status);
    if(priority) url += '&priority=' + encodeURIComponent(priority);
    if(assignee) url += '&assignee=' + encodeURIComponent(assignee);
  }else if(currentUser){
    url += '?userEmail=' + encodeURIComponent(currentUser.email);
    const status = filterStatus && filterStatus.value;
    if(status) url += '&status=' + encodeURIComponent(status);
  }

  const data=await fetch(url).then(r=>r.json());

  ticketsTable.innerHTML=data.map((t,i)=>`
    <tr>
      <td>${i+1}</td>
      <td>${t.subject}</td>
      <td>${t.email}</td>
      <td>${t.assignee || 'Unassigned'}</td>
      <td><span class="badge ${(t.status||'Open')==='Closed'?'bg-success':'bg-warning'}">${t.status || 'Open'}</span></td>
      <td>
        <button onclick="viewTicket(${t.id})" class="btn btn-sm btn-info">View</button>
        ${currentUser && currentUser.role==='agent' ? `<button onclick="replyTicket(${t.id})" class="btn btn-sm btn-primary">Reply</button>` : ''}
        ${currentUser && currentUser.role==='agent' ? `<button onclick="closeTicket(${t.id})" class="btn btn-sm btn-secondary">Close</button>` : ''}
        <button onclick="editTicket(${t.id})" class="btn btn-sm btn-warning">Edit</button>
        <button onclick="deleteTicket(${t.id})" class="btn btn-sm btn-danger">Delete</button>
      </td>
    </tr>
  `).join("");

  // Populate agent filter dropdown
  if(currentUser && currentUser.role==='agent'){
    const agents = [...new Set(data.filter(t=>t.assignee).map(t=>t.assignee))];
    if(filterAssignee){
      const currentVal = filterAssignee.value;
      filterAssignee.innerHTML = '<option value="">All Agents</option>' + agents.map(a=>`<option value="${a}">${a}</option>`).join('');
      filterAssignee.value = currentVal;
    }
  }
}

async function saveTicket(){
  const payload={
    email:ticketEmail.value,
    subject:ticketSubject.value,
    description:ticketDesc.value
  };

  if(editId){
    await fetch(`${API}/tickets/${editId}`,{
      method:"PUT",
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload)
    });
    editId=null;
  }else{
    await fetch(`${API}/tickets`,{
      method:"POST",
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload)
    });
  }
  ticketSubject.value=ticketDesc.value="";
  loadTickets();
}

async function viewTicket(id){
  const t=await fetch(`${API}/tickets/${id}`).then(r=>r.json());
  const messagesHtml = (t.messages||[]).map(m=>`<tr><th>${m.from}</th><td>${m.message} <div class="text-muted small">${new Date(m.createdAt).toLocaleString()}</div></td></tr>`).join('') || '<tr><td class="text-muted">No messages yet</td></tr>';

  const users = await fetch(`${API}/contacts`).then(r=>r.json()); // For agent list
  const agents = [''].concat([...new Set((await fetch(`${API}/tickets?agent=true`).then(r=>r.json())).filter(x=>x.assignee).map(x=>x.assignee))]);
  const assigneeOptions = agents.map(a=>a ? `<option value="${a}" ${t.assignee===a?'selected':''}>${a}</option>` : `<option value="">Unassigned</option>`).join('');

  ticketDetails.innerHTML=`
    <tr><th>Email</th><td>${t.email}</td></tr>
    <tr><th>Subject</th><td>${t.subject}</td></tr>
    <tr><th>Description</th><td>${t.description}</td></tr>
    <tr><th>Status</th><td>${t.status || 'Open'}</td></tr>
    ${currentUser && currentUser.role==='agent' ? `<tr><th>Assign To</th><td><select class="form-select" id="assigneeSelect"><option value="">Unassigned</option><option value="${currentUser.name||currentUser.email}" ${t.assignee===currentUser.name||currentUser.email?'selected':''}>Me</option></select><button class="btn btn-sm btn-primary mt-2" onclick="assignTicket(${id})">Assign</button></td></tr>` : ''}
    ${messagesHtml}
    ${currentUser && currentUser.role==='agent' ? `<tr><td colspan="2"><div class="mb-2"><select id="cannedReplySelect" class="form-select"><option value="">-- Select canned response --</option></select></div><textarea id="replyMsg" class="form-control mb-2" placeholder="Type your reply"></textarea><button class="btn btn-sm btn-primary" onclick="submitReply(${t.id})">Send Reply</button></td></tr>` : ''}
  `;

  // Load canned responses for dropdown
  loadCannedResponses();
}

async function submitReply(id){
  const msg = document.getElementById('replyMsg').value;
  if(!msg) return alert('Enter a message');

  await fetch(`${API}/tickets/${id}/reply`,{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ from: (currentUser && (currentUser.name||currentUser.email)) || 'Agent', message: msg })
  });
  viewTicket(id);
  loadTickets();
}

async function replyTicket(id){
  // open the ticket details view so agent can reply
  viewTicket(id);
}

async function closeTicket(id){
  if(!confirm('Close this ticket?')) return;
  await fetch(`${API}/tickets/${id}/close`,{ method:'PUT' });
  loadTickets();
  viewTicket(id);
}

async function editTicket(id){
  const t=await fetch(`${API}/tickets/${id}`).then(r=>r.json());
  editId=id;
  ticketEmail.value=t.email;
  ticketSubject.value=t.subject;
  ticketDesc.value=t.description;
}

async function deleteTicket(id){
  await fetch(`${API}/tickets/${id}`,{method:"DELETE"});
  loadTickets();
}

async function assignTicket(id){
  const assignee = document.getElementById('assigneeSelect').value;
  await fetch(`${API}/tickets/${id}/assign`,{
    method:'PUT',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ assignee })
  });
  viewTicket(id);
  loadTickets();
}

/* CANNED RESPONSES */
async function loadCannedResponses(){
  const data = await fetch(`${API}/responses`).then(r=>r.json());
  const select = document.getElementById('cannedReplySelect');
  if(select){
    const currentVal = select.value;
    select.innerHTML = '<option value="">-- Select canned response --</option>' + data.map(r=>`<option value="${r.id}" data-content="${r.content.replace(/"/g,'&quot;')}">${r.title}</option>`).join('');
    select.onchange = function(){
      if(this.value){
        const opt = this.options[this.selectedIndex];
        document.getElementById('replyMsg').value = opt.dataset.content;
        this.value = '';
      }
    };
    select.value = currentVal;
  }
  loadResponsesList();
}

async function saveResponse(){
  if(!respTitle.value || !respContent.value) return alert('Fill all fields');
  await fetch(`${API}/responses`,{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ title: respTitle.value, content: respContent.value })
  });
  respTitle.value = respContent.value = '';
  loadCannedResponses();
}

async function loadResponsesList(){
  const data = await fetch(`${API}/responses`).then(r=>r.json());
  responsesList.innerHTML = data.map((r,i)=>`
    <tr>
      <td>${i+1}</td>
      <td>${r.title}</td>
      <td>
        <button class="btn btn-sm btn-danger" onclick="deleteResponse(${r.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

async function deleteResponse(id){
  if(!confirm('Delete this response?')) return;
  await fetch(`${API}/responses/${id}`,{ method:'DELETE' });
  loadCannedResponses();
}

/* KNOWLEDGE BASE */
async function loadKB(){
  const q = kbSearch && kbSearch.value ? '?q='+encodeURIComponent(kbSearch.value) : '';
  const data = await fetch(`${API}/kb${q}`).then(r=>r.json());

  kbList.innerHTML = data.map((a,i)=>`
    <tr>
      <td>${i+1}</td>
      <td>${a.title}</td>
      <td>
        <button onclick="viewKB(${a.id})" class="btn btn-sm btn-info">View</button>
        <button onclick="editKB(${a.id})" class="btn btn-sm btn-warning">Edit</button>
        <button onclick="deleteKB(${a.id})" class="btn btn-sm btn-danger">Delete</button>
      </td>
    </tr>
  `).join('');
}

async function saveKB(){
  const payload = { title: kbTitle.value, content: kbContent.value, author: (currentUser && currentUser.name) || 'Admin' };
  if(kbEditId){
    await fetch(`${API}/kb/${kbEditId}`,{ method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
    kbEditId = null;
  }else{
    await fetch(`${API}/kb`,{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  }
  kbTitle.value=kbContent.value='';
  loadKB();
}

async function viewKB(id){
  const a = await fetch(`${API}/kb/${id}`).then(r=>r.json());
  kbDetails.innerHTML = `<h5>${a.title}</h5><div class="text-muted small">By ${a.author} • ${new Date(a.createdAt).toLocaleString()}</div><hr><div>${a.content}</div>`;
}

async function editKB(id){
  const a = await fetch(`${API}/kb/${id}`).then(r=>r.json());
  kbEditId = id;
  kbTitle.value = a.title;
  kbContent.value = a.content;
}

async function deleteKB(id){
  if(!confirm('Delete this article?')) return;
  await fetch(`${API}/kb/${id}`,{ method:'DELETE' });
  loadKB();
}

/* INIT */
document.addEventListener("DOMContentLoaded",()=>{
  loadContacts();
  loadTickets();
  loadKB();
  loadCannedResponses();
  loadAnalytics();
  // display user info
  if(currentUser && document.getElementById('userBadge')){
    document.getElementById('userBadge').innerText = `${currentUser.name || currentUser.email} (${currentUser.role || 'user'})`;
  }
});

/* ANALYTICS */
async function loadAnalytics(){
  const a = await fetch(`${API}/analytics`).then(r=>r.json());
  analyticsStats.innerHTML = `
    <div class="p-3 bg-white card me-2" style="min-width:160px;"><strong>Total Tickets</strong><div class="h4">${a.totalTickets}</div></div>
    <div class="p-3 bg-white card me-2" style="min-width:160px;"><strong>Open Tickets</strong><div class="h4">${a.openTickets}</div></div>
    <div class="p-3 bg-white card me-2" style="min-width:160px;"><strong>Closed Tickets</strong><div class="h4">${a.closedTickets}</div></div>
    <div class="p-3 bg-white card me-2" style="min-width:160px;"><strong>Avg Messages/Ticket</strong><div class="h4">${a.avgMessagesPerTicket.toFixed(2)}</div></div>
  `;

  analyticsTopAgents.innerHTML = a.topAgents.length ? `<ul>${a.topAgents.map(t=>`<li>${t.name} (${t.email}) — ${t.count} replies</li>`).join('')}</ul>` : '<div class="text-muted">No agent activity yet</div>';

  analyticsTicketsPerDay.innerHTML = `<table class="table table-sm"><thead><tr><th>Date</th><th>Tickets</th></tr></thead><tbody>${Object.keys(a.ticketsPerDay).map(d=>`<tr><td>${d}</td><td>${a.ticketsPerDay[d]}</td></tr>`).join('')}</tbody></table>`;
}