// video.js

let player;

window.onload = function () {
  player = new Player({
    useWorker: true,
    workerFile: './Decoder.js',
    webgl: true,
    size: { width: 640, height: 480 },
  });

  document.getElementById('myVideo').appendChild(player.canvas);

  const socket = new WebSocket('ws://localhost:8080'); // 换成你电脑的 IP（如果不是本机）
  socket.binaryType = 'arraybuffer';

  socket.onopen = () => {
    console.log('📶 WebSocket 连接成功');
  };

  socket.onmessage = function (event) {
    const data = new Uint8Array(event.data);
    player.decode(data);
  };

  socket.onerror = function (err) {
    console.error('❌ WebSocket 错误:', err);
  };
};
