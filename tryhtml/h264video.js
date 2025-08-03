function initRealtimeVideo(targetElementId = "myVideo") {
  const container = document.getElementById(targetElementId);
  if (!container) {
    console.error("❌ 未找到目标容器:", targetElementId);
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.id = "videoCanvas";
  canvas.width = 640;
  canvas.height = 480;
  canvas.classList.add("swappable");
  canvas.style.cssText = `
    position: absolute;
    bottom: 10px;
    right: 10px;
    width: 320px;
    height: 240px;
    // border: 2px solid white;
    background: rgba(0, 255, 0, 0.1);
    z-index: 10;
    pointer-events: auto;
    touch-action: manipulation;
    cursor: pointer;
  `;
  container.innerHTML = "";
  container.appendChild(canvas);

  const wsavc = new WSAvcPlayer(canvas, "webgl", 1, 35);

  // ✅ 最关键：动态 initCanvas
  let initialized = false;
  wsavc.avc.onPictureDecoded = function (buffer, width, height) {
    // console.log(`🖼️ 解码完成: ${width}x${height}, 数据长度=${buffer.length}`);
    if (!initialized) {
      wsavc.initCanvas(width, height);  // 💥 让它开始画！
      initialized = true;
    }
  };

  const uri = "ws://" + window.location.hostname + ":9000";
  wsavc.connect(uri);

  // ✅ 日志调试
  const oldDecode = wsavc.decode;
  wsavc.decode = function (data) {
    // console.log("📦 收到数据包, 大小:", data.length);
    const hex = [...data.slice(0, 32)].map(b => b.toString(16).padStart(2, "0")).join(" ");
    console.log("🧪 前32字节:", hex);

    const naluPrefix = hex.includes("00 00 01") || hex.includes("00 00 00 01");
    if (!naluPrefix) {
      console.warn("⚠️ 未检测到标准 NALU 起始码！");
    }

    try {
      oldDecode.call(wsavc, data);
    } catch (e) {
      console.error("🚨 解码失败:", e);
    }
  };

  window.wsavc = wsavc;
  console.log("🚀 已初始化 WSAvcPlayer");
}

window.addEventListener("DOMContentLoaded", () => {
  initRealtimeVideo("myVideo");
});
