/**
 * Registers connection-level Socket.IO handlers: joining/leaving a match's
 * live room (`match:<matchId>`) for spectators and the scorer, and
 * auto-joining the authenticated user's personal room (`user:<userId>`) so
 * notificationService can push to them directly (SRS 8.13).
 *
 * The actual score/points-table broadcasts (`ball:update`, `over:complete`,
 * `innings:complete`, `match:complete`, `milestone:reached`,
 * `pointstable:update`) are emitted from the relevant REST controllers via
 * `getIO().to(room).emit(...)`, since those events are triggered by HTTP
 * actions (a scorer POSTing a delivery), not by anything the socket itself
 * initiates.
 */
module.exports = (io) => {
  io.on('connection', (socket) => {
    if (socket.user) {
      socket.join(`user:${socket.user._id}`);
    }

    socket.on('join:match', ({ matchId }) => {
      if (!matchId) return;
      socket.join(`match:${matchId}`);
    });

    socket.on('leave:match', ({ matchId }) => {
      if (!matchId) return;
      socket.leave(`match:${matchId}`);
    });

    socket.on('disconnect', () => {
      // Socket.IO automatically cleans up room membership on disconnect.
    });
  });
};
