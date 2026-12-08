const { Server } = require('socket.io');
const { identify } = require('./auth');
function attachChat(server) {
  const io = new Server(server, { maxHttpBufferSize: 10000 });
  const online = new Map();
  io.use(async (socket, next) => {
    try {
      const user = await identify(socket.handshake.auth.token);
      if (!user) throw new Error();
      socket.data.user = { id: user.id, name: user.name };
      next();
    } catch { next(new Error('Authentication required')); }
  });
  io.on('connection', socket => {
    const user = socket.data.user;
    if (!online.has(user.id)) {
      online.set(user.id, { user, connections: 0 });
      socket.broadcast.emit('user:online', user);
    }
    online.get(user.id).connections++;
    socket.emit('users:online', [...online.values()].map(entry => entry.user));
    const validRoom = name => typeof name === 'string' && /^[\p{L}\d_-]{1,64}$/u.test(name);
    const validText = text => typeof text === 'string' && text.trim() && text.length <= 2000;
    const message = text => ({ user, text: text.trim(), at: new Date().toISOString() });
    socket.on('message:send', text => { if (validText(text)) io.emit('message:new', message(text)); });
    socket.on('room:join', name => { if (validRoom(name)) socket.join('room:' + name); });
    socket.on('room:leave', name => { if (validRoom(name)) socket.leave('room:' + name); });
    socket.on('room:message', payload => {
      const { room, text } = payload || {};
      if (validRoom(room) && socket.rooms.has('room:' + room) && validText(text)) {
        io.to('room:' + room).emit('room:message', { ...message(text), room });
      }
    });
    socket.on('disconnect', () => {
      if (--online.get(user.id).connections === 0) {
        online.delete(user.id);
        io.emit('user:offline', user);
      }
    });
  });
  return io;
}
module.exports = attachChat;
