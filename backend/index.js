require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const db = require('./src/config/db');

const app = express();
const server = http.createServer(app);

// Socket.IO configuration
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Inject Socket.IO instance into req
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Basic Route
app.get('/', (req, res) => {
  res.send('HAMS API is running');
});

// Routes (will be added here)
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/users', require('./src/routes/users'));
app.use('/api/patients', require('./src/routes/patients'));
app.use('/api/doctors', require('./src/routes/doctors'));
app.use('/api/departments', require('./src/routes/departments'));
app.use('/api/appointments', require('./src/routes/appointments'));

// AegisHealth OS AI Modules
app.use('/api/ai', require('./src/routes/ai-summaries'));
app.use('/api/ai', require('./src/routes/ai-imaging'));
app.use('/api/triage', require('./src/routes/triage'));
app.use('/api/beds', require('./src/routes/beds'));
app.use('/api/coding', require('./src/routes/coding'));
app.use('/api/inventory', require('./src/routes/inventory'));
app.use('/api/telemedicine', require('./src/routes/telemedicine'));

// Clinical Operations (Module H)
app.use('/api/bills', require('./src/routes/bills'));
app.use('/api/pharmacy', require('./src/routes/pharmacy'));
app.use('/api/lab', require('./src/routes/lab'));
// app.use('/api/dashboard', require('./src/routes/dashboard'));

// Socket.IO Connection Event
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
