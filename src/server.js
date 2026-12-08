const server = require('node:http').createServer(require('./app'));
require('./chat')(server);
server.listen(process.env.PORT || 3000);
