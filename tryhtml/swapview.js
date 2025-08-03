window.onload = () => {
  const render = document.getElementById('render');
  const video = document.getElementById('videoCanvas');

  if (!render || !video) {
    console.error("❌ 获取元素失败！");
    return;
  }

  console.log("🛠️ 脚本加载完成，元素已绑定");

  let isrenderMain = true;
  let lastTapRender = 0;
  let lastTapVideo = 0;
  const minDoubleTap = 100;   // 太快的不算（比如手误、抖动）
  const maxDoubleTap = 300;   // 太慢也不算（比如隔太久了）

  // 小窗口的尺寸和位置
  const mini = {
    width: '240px',
    height: '135px',
    left: '10px',
    bottom: '10px',
    top: '',
    right: '',
  };

  // 全屏的尺寸和位置
  const full = {
    width: '100vw',
    height: '100vh',
    left: '0px',
    top: '0px',
    bottom: '',
    right: '',
  };

  // 设置元素样式
  function applyStyle(el, rect, z) {
    el.style.width = rect.width;
    el.style.height = rect.height;
    el.style.left = rect.left || '';
    el.style.top = rect.top || '';
    el.style.bottom = rect.bottom || '';
    el.style.right = rect.right || '';
    el.style.zIndex = z;
  }

  function resetCameraView() {
    material2.opacity = 0;
    cameraFix = false;

    sphere.scale.set(0, 0, 0);

    camera.rotation.set(camera_xR_save, camera_yR_save, camera_zR_save);
    camera.position.set(camera_x_record, camera_y_record, camera_z_record);

    sphere.position.copy(sphere2.position);

    distance = camera.position.distanceTo(sphere.position);
    theta = Math.atan2(camera.position.x - sphere.position.x, camera.position.z - sphere.position.z);
    phi = Math.acos((camera.position.y - sphere.position.y) / distance);
}

  function swapViews() {
    console.log(`📦 触发交换：当前主视图是 ${isrenderMain ? 'render' : 'Video'}`);

    if (isrenderMain) {
      window.isRenderMain = false; // ⛳️ render 是小屏
      // resetCameraView();           // ✅ 自动归中视角
      applyStyle(render, mini, 10);  // 退到小窗口
      applyStyle(video, full, 5);    // 升为主窗口
    } else {
      window.isRenderMain = true;
      applyStyle(render, full, 5);   // 升为主窗口
      applyStyle(video, mini, 10);   // 退到小窗口
    }

    isrenderMain = !isrenderMain;
    console.log(`✅ 交换完成：现在主视图是 ${isrenderMain ? 'render' : 'Video'}`);
  }

  render.addEventListener('pointerdown', (e) => {
    const now = Date.now();
    const delta = now - lastTapRender;
    if (!isrenderMain) {
      if (delta > minDoubleTap && delta < maxDoubleTap) {
        console.log("👉 render 是小屏，双击切换");
        swapViews();
      } else {
        console.log(`👆 render 单击（间隔 ${delta}ms），等待双击确认...`);
      }
      lastTapRender = now;
    }
    e.stopPropagation();
  });

  video.addEventListener('pointerdown', (e) => {
    const now = Date.now();
    const delta = now - lastTapVideo;
    if (isrenderMain) {
      if (delta > minDoubleTap && delta < maxDoubleTap) {
        console.log("👉 Video 是小屏，双击切换");
        swapViews();
      } else {
        console.log(`👆 video 单击（间隔 ${delta}ms），等待双击确认...`);
      }
      lastTapVideo = now;
    }
    e.stopPropagation();
  });

  // 初始样式设置
  applyStyle(render, full, 5);   // render 默认主视图
  applyStyle(video, mini, 10);   // video 默认小窗口
}