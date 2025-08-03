(function () {
    const ws = new WebSocket("ws://" + location.hostname + ":9000");

    ws.onopen = () => console.log("🟢 WebSocket connected");

    ws.onmessage = (event) => {
        const msg = event.data;

        // 直接找 DOM 节点上的 stringtest
        const renderDiv = document.getElementById("render");
        if (renderDiv && typeof renderDiv.stringtest === 'function') {
            renderDiv.stringtest(msg);
        } else {
            console.warn("⚠️ renderDiv.stringtest 未定义，可能 render.js 还没加载");
        }
    };

    ws.onerror = (err) => {
        console.error("❌ WebSocket error:", err);
    };
})();
