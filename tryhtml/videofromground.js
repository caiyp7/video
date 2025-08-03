const dgram = require('dgram');
const WebSocket = require('ws');
const os = require('os');

const UDP_PORT = process.env.UDP_PORT || 5600;
const WS_PORT = process.env.WS_PORT || 9000;

const NALU_START = Buffer.from([0x00, 0x00, 0x00, 0x01]);
let lastSPS = null;
let lastPPS = null;

function getLocalIP() {
  const ifaces = os.networkInterfaces();
  for (const infos of Object.values(ifaces)) {
    for (const info of infos) {
      if (info.family === 'IPv4' && !info.internal) return info.address;
    }
  }
  return '127.0.0.1';
}

function splitAnnexB(buf) {
  const nals = [];
  let start = buf.indexOf(NALU_START);
  while (start !== -1) {
    let next = buf.indexOf(NALU_START, start + 4);
    if (next === -1) {
      nals.push(buf.subarray(start));
      break;
    }
    nals.push(buf.subarray(start, next));
    start = next;
  }
  return nals;
}

const wss = new WebSocket.Server({ port: WS_PORT });
wss.on('connection', ws => {
  console.log('🌐 WebSocket client connected');
  if (lastSPS && lastPPS) {
    ws.send(Buffer.concat([lastSPS, lastPPS]));
    console.log('👉 Sent cached SPS/PPS to new client');
  } else {
    console.warn('⚠️ No SPS/PPS available for new client');
  }
  ws.on('close', () => console.log('🔌 WebSocket client disconnected'));
});

const udp = dgram.createSocket('udp4');
udp.on('message', (msg, rinfo) => {
  console.log(`📩 UDP packet ${msg.length} bytes from ${rinfo.address}:${rinfo.port}`);
  const nals = msg.indexOf(NALU_START) === -1 ? [msg] : splitAnnexB(msg);
  for (const nal of nals) {
    if (nal.length < 5) {
      console.warn('❗ NAL too short, dropped');
      continue;
    }
    const type = nal[4] & 0x1f;
    console.log(`🔍 NAL type ${type}, size ${nal.length}`);
    if (type === 7) { lastSPS = Buffer.from(nal); continue; }
    if (type === 8) { lastPPS = Buffer.from(nal); continue; }
    wss.clients.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) ws.send(nal);
    });
  }
});
udp.bind(UDP_PORT);

console.log(`📡 Waiting for H264 Annex-B on UDP port ${UDP_PORT}`);
console.log(`🌍 WebSocket server running at ws://${getLocalIP()}:${WS_PORT}`);

process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down');
  udp.close();
  wss.close(() => process.exit(0));
});