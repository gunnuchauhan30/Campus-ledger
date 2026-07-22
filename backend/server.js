require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const path = require('path');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const chatRoutes = require('./routes/chat');
const notificationRoutes = require('./routes/notifications');
const mentorRoutes = require('./routes/mentor');
const wishlistRoutes = require('./routes/wishlist');
const reviewRoutes = require('./routes/reviews');
const { JWT_SECRET } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);

const ALLOWED_ORIGINS = (!process.env.FRONTEND_ORIGIN || process.env.FRONTEND_ORIGIN.trim() === '*')
  ? '*'
  : process.env.FRONTEND_ORIGIN.split(',').map(s => s.trim());

const io = new Server(server, { cors: { origin: ALLOWED_ORIGINS } });

app.use(cors({ origin: ALLOWED_ORIGINS }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check — useful for deploy platforms (Render/Railway) to verify the service is up.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', mongo: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

// Socket.io chat — verifies the JWT sent during connection when present.
io.on('connection', (socket) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (token) {
    try { socket.userId = jwt.verify(token, JWT_SECRET).id; } catch (e) { /* proceed as unverified */ }
  }
  socket.on('joinRoom', (room) => { socket.join(room); });
  socket.on('chatMessage', (payload) => { io.to(payload.room).emit('chatMessage', payload); });
});

app.set('io', io);

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/reviews', reviewRoutes);

app.use((req, res) => res.status(404).json({ msg: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ msg: err.message || 'Server error' });
});

const MONGO = process.env.MONGO_URI || process.env.MONGO || 'mongodb://127.0.0.1:27017/uni_marketplace';
mongoose.connect(MONGO)
  .then(() => console.log('Mongo connected'))
  .catch((e) => console.error('Mongo connection error:', e.message));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log('Server running on port', PORT));
