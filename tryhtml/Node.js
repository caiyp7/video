const { spawn } = require("child_process");
const WebSocket = require("ws");
const os = require("os");

const WS_PORT = 9000;
const UDP_PORT = 5600;

const wss = new WebSocket.Server({ port: WS_PORT });
let clients = [];

// ✅ 获取本机 IP
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (let iface of Object.values(interfaces)) {
    for (let info of iface) {
      if (info.family === "IPv4" && !info.internal) {
        return info.address;
      }
    }
  }
  return "127.0.0.1";
}

// ✅ 处理 WebSocket 连接
wss.on("connection", (ws) => {
  console.log("🌐 WebSocket 客户端已连接");
  clients.push(ws);
  ws.on("close", () => {
    console.log("🔌 WebSocket 客户端断开");
    clients = clients.filter(c => c !== ws);
  });
});

// ✅ 启动 GStreamer 管道，输出到 stdout
// console.log("🚀 启动 GStreamer 接收 RTP H.264 并输出 Annex-B");

// const gst = spawn("gst-launch-1.0", [
//   "udpsrc", `port=${UDP_PORT}`,
//   "!", "application/x-rtp,encoding-name=H264,payload=96",
//   "!", "rtph264depay",
//   "!", "h264parse",
//         "config-interval=-1",
//   "!", "capsfilter", "caps=video/x-h264,stream-format=byte-stream,alignment=au",
//   "!", "queue",
//   "!", "fdsink", "fd=1"
// ]);



// gst.stdout.on("data", (chunk) => {
//   console.log(`📦 GStreamer 输出数据 ${chunk.length} bytes`);
//   clients.forEach(ws => {
//     if (ws.readyState === WebSocket.OPEN) {
//       ws.send(chunk);
//     }
//   });
// });

const gst = spawn("gst-launch-1.0", [
  "udpsrc", `port=${UDP_PORT}`,
  "!", "application/x-rtp,encoding-name=H264,payload=96",
  "!", "rtph264depay",
  "!", "h264parse", "config-interval=-1",
  "!", "video/x-h264,stream-format=byte-stream,alignment=au",
  "!", "fdsink", "fd=1"
]);


gst.stdout.on("data", (chunk) => {
  const buffer = Buffer.from(chunk);
  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(buffer, { binary: true }, err => {
        if (err) console.warn("❗发送失败", err.message);
      });
    }
  }
});


gst.stderr.on("data", (data) => {
  console.error("❗GStreamer stderr:", data.toString());
});

gst.on("close", (code) => {
  console.error(`❌ GStreamer 退出，code=${code}`);
});

console.log(`🌍 WebSocket 服务运行在 ws://${getLocalIP()}:${WS_PORT}`);
