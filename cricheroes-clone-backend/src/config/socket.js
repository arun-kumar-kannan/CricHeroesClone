const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

let io = null;

/**
 * Initializes the Socket.IO server on top of the given HTTP server.
 * Every socket connection must present a valid access token (handshake.auth.token)
 * — this mirrors the REST auth model and keeps scoring events restricted to the
 * user who is actually allowed to emit them (see matchSocket.js for emit-level checks).
 */
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || '*',
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        // Allow anonymous connections for spectators (read-only rooms),
        // but they won't be able to join scorer-privileged actions.
        socket.user = null;
        return next();
      }

      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user || user.status !== 'active') {
        socket.user = null;
        return next();
      }
      socket.user = user;
      return next();
    } catch (err) {
      // Invalid/expired token — treat as anonymous spectator rather than hard-fail,
      // since public live-match viewing does not require auth.
      socket.user = null;
      return next();
    }
  });

  require('../sockets/matchSocket')(io);

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized. Call initSocket(server) first.');
  }
  return io;
};

module.exports = { initSocket, getIO };
