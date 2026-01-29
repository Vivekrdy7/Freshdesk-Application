# Freshdesk Application

A modern customer support ticket management system with agent dashboards, knowledge base, analytics, and canned responses.

## Features

### 🎯 Core Features
- **Ticket Management**: Create, view, edit, and close customer support tickets
- **Contact Directory**: Manage customer contacts with full CRUD operations
- **Role-Based Access**: Separate User and Agent roles with tailored UI
- **Ticket Messaging**: Agents can reply to tickets with full conversation history
- **Ticket Assignment**: Assign tickets to specific agents
- **Ticket Filtering**: Filter tickets by status, priority, and assignee

### 📚 Knowledge Base
- Create and manage self-service articles
- Full-text search across articles
- Agent and user access to knowledge articles

### 🤖 Canned Responses
- Pre-built response templates for faster agent replies
- One-click insertion into ticket replies
- Template management (create/delete)

### 📊 Analytics Dashboard
- Total, open, and closed ticket counts
- Average messages per ticket
- Top agents by response count
- Ticket creation trends (last 7 days)
- Priority distribution

## Tech Stack

- **Backend**: Node.js with Express.js
- **Frontend**: Vanilla HTML5, CSS3, Bootstrap 5
- **Database**: JSON files (file-based storage)
- **Authentication**: Credential-based with bcrypt-style hashing

## Project Structure

```
Freshdesk-Application/
├── Freshdesk-Backend/
│   ├── server.js              # Express server with all API routes
│   ├── package.json           # Backend dependencies
│   ├── users.json             # User accounts (auto-created)
│   ├── tickets.json           # Tickets (auto-created)
│   ├── contacts.json          # Contacts (auto-created)
│   ├── kb.json                # Knowledge base articles (auto-created)
│   └── responses.json         # Canned response templates (auto-created)
│
└── Freshdesk-Frontend/
    ├── index.html             # Main application dashboard
    ├── login.html             # Login page
    ├── register.html          # User registration page
    ├── app.js                 # Frontend application logic
    └── style.css              # Application styles
```

## Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd Freshdesk-Backend
```

2. Install dependencies:
```bash
npm install express cors
```

3. Start the server:
```bash
node server.js
```

Server runs on `http://localhost:5000`

### Frontend Setup

1. Open the frontend with a simple HTTP server or directly in browser:

**Option A: Using Python (if installed):**
```bash
cd Freshdesk-Frontend
python -m http.server 8000
```

**Option B: Using Node.js (http-server):**
```bash
npm install -g http-server
cd Freshdesk-Frontend
http-server
```

**Option C: Direct browser (file protocol):**
- Open `Freshdesk-Frontend/login.html` directly in your browser

## API Endpoints

### Authentication
- `POST /api/register` - Create new user account
- `POST /api/login` - Login user

### Tickets
- `GET /api/tickets` - Get tickets (supports filters: status, priority, assignee, userEmail, agent)
- `GET /api/tickets/:id` - Get ticket by ID
- `POST /api/tickets` - Create new ticket
- `PUT /api/tickets/:id` - Update ticket
- `PUT /api/tickets/:id/assign` - Assign ticket to agent
- `PUT /api/tickets/:id/close` - Close ticket
- `POST /api/tickets/:id/reply` - Add reply message to ticket
- `DELETE /api/tickets/:id` - Delete ticket

### Contacts
- `GET /api/contacts` - Get all contacts
- `POST /api/contacts` - Create contact
- `DELETE /api/contacts/:id` - Delete contact

### Knowledge Base
- `GET /api/kb` - Get articles (supports search: ?q=search)
- `GET /api/kb/:id` - Get article by ID
- `POST /api/kb` - Create article
- `PUT /api/kb/:id` - Update article
- `DELETE /api/kb/:id` - Delete article

### Canned Responses
- `GET /api/responses` - Get all response templates
- `POST /api/responses` - Create response template
- `DELETE /api/responses/:id` - Delete response template

### Analytics
- `GET /api/analytics` - Get dashboard stats (tickets, agents, trends)

## Usage Guide

### User Workflow

1. **Register Account**: 
   - Click "Create account" on login page
   - Choose role: "User" or "Agent"
   - Submit to register

2. **Create Ticket** (Users):
   - Login to dashboard
   - Go to Tickets section
   - Select contact email and fill subject/description
   - Click "Save Ticket"

3. **View Tickets**:
   - Users see only their tickets
   - Agents see all tickets with filter options

### Agent Workflow

1. **Login as Agent**:
   - Register with role "Agent"
   - Login with agent credentials

2. **Manage Tickets**:
   - View all customer tickets
   - Filter by Status, Priority, or Assignee
   - Click "View" to open ticket details

3. **Reply to Tickets**:
   - Open ticket details
   - Select canned response from dropdown OR type custom reply
   - Click "Send Reply"
   - Full conversation history displayed

4. **Assign Tickets**:
   - Open ticket details
   - Use "Assign To" dropdown
   - Click "Assign" button

5. **Close Tickets**:
   - Click "Close" button on ticket
   - Status updates to "Closed"

6. **Manage Templates**:
   - Go to "Canned Responses" section
   - Create templates with title and content
   - Use in ticket replies for faster responses

7. **View Knowledge Base**:
   - Go to "Knowledge Base" section
   - Create articles for self-service support
   - Search articles by keyword

8. **Check Analytics**:
   - Go to "Analytics" section
   - View ticket statistics
   - Monitor agent performance
   - Track trends over last 7 days

## Sample Test Data

### Create Test User
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "user"
}
```

### Create Test Agent
```json
{
  "name": "Support Agent",
  "email": "agent@example.com",
  "password": "agent123",
  "role": "agent"
}
```

## Development Notes

### Adding New Features
1. Create API endpoint in `Freshdesk-Backend/server.js`
2. Add corresponding function in `Freshdesk-Frontend/app.js`
3. Update UI in `Freshdesk-Frontend/index.html`
4. Test in browser (F12 Developer Tools for debugging)

### Data Persistence
- All data is stored in JSON files in the backend folder
- Files are auto-created if they don't exist
- For production, replace JSON with a proper database (MongoDB, PostgreSQL, etc.)

### Security Notes
- Current implementation uses basic SHA256 hashing
- For production, use bcrypt with salt
- Implement JWT tokens for session management
- Add input validation and CSRF protection
- Use HTTPS in production

## Troubleshooting

### Backend won't start
- Check if port 5000 is available
- Ensure Express and CORS are installed: `npm install express cors`
- Check Node.js version: `node --version`

### Frontend won't load
- Ensure backend is running on localhost:5000
- Check browser console (F12) for CORS errors
- Clear browser cache and reload

### Data not persisting
- Check file permissions on JSON files
- Ensure backend has write access to the folder
- Check `Freshdesk-Backend/*.json` files are created

## Future Enhancements

- [ ] Real database integration (MongoDB/PostgreSQL)
- [ ] Email notifications for ticket updates
- [ ] File attachments support
- [ ] Customer portal for ticket creation
- [ ] Multi-language support
- [ ] Real-time notifications with WebSockets
- [ ] Advanced reporting and charts
- [ ] Automated ticket routing rules
- [ ] SLA management
- [ ] Customer satisfaction surveys

## License

MIT

## Support

For issues or questions, check the code comments or review the API endpoint documentation above.
