// realtimeVideo.js

function initRealtimeVideo(targetElementId = "myVideo") {
  const container = document.getElementById(targetElementId);
  if (!container) {
    console.error("❌ 未找到目标容器:", targetElementId);
    return;
  }

  // ✅ 创建播放器实例
  const player = new Player({
    useWorker: true,
    workerFile: "./Decoder.js",
    webgl: "auto"
  });

  // ✅ 设置 canvas 样式
  player.canvas.id = "videoCanvas";
  player.canvas.classList.add("swappable");
  player.canvas.style.cssText = `
    position: absolute;
    bottom: 10px;
    right: 10px;
    width: 320px;
    height: 240px;
    border: 2px solid white;
    z-index: 10;
    pointer-events: auto;   /* ✅ 必须允许交互 */
    touch-action: manipulation;
    cursor: pointer;
    `;


  // ✅ 添加 canvas 到容器
  container.innerHTML = "";
  container.appendChild(player.canvas);

  // ✅ 建立 WebSocket
  const wsHost = window.location.hostname;
  const ws = new WebSocket("ws://" + wsHost + ":9000");
  ws.binaryType = "arraybuffer";

  ws.onopen = () => {
    console.log("✅ WebSocket 已连接:", wsHost);
  };

  ws.onerror = (err) => {
    console.error("❌ WebSocket 出错:", err);
  };

  ws.onclose = () => {
    console.warn("⚠️ WebSocket 已关闭");
  };

  ws.onmessage = (event) => {
    const data = new Uint8Array(event.data);
    try {
      player.decode(data);
    } catch (e) {
      console.error("🚨 解码错误:", e);
    }
  };
}

// ✅ 自动初始化
window.addEventListener("DOMContentLoaded", () => {
  initRealtimeVideo("myVideo");
});
