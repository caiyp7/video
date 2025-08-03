const WebSocket = require('ws');
const dgram = require('dgram');

// ✅ 端口配置
const WS_PORT = 9000;
const UDP_PORT = 14600;

// ✅ 启动 WebSocket 服务器
const wss = new WebSocket.Server({ port: WS_PORT });
wss.on('connection', ws => {
    console.log("🔗 有浏览器连接了 WebSocket");
});

// ✅ 启动 UDP 接收
const udpServer = dgram.createSocket('udp4');
udpServer.on('message', (msg, rinfo) => {
    console.log(`📦 收到 UDP: ${msg.length} bytes`);
    wss.clients.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(msg.toString());
        }
    });
});
udpServer.bind(UDP_PORT);

console.log(`🚀 UDP listening on port ${UDP_PORT}`);
console.log(`🌐 WebSocket server ready at ws://<your_ip>:${WS_PORT}`);
