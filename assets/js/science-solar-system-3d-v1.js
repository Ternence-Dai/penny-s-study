/* Penny Science Lab · Solar System 3D experiment.
 * Three.js is loaded only after explicit launch. A Canvas2D orbit map remains
 * available when WebGL or the remote module is unavailable.
 */
(function (root) {
  'use strict';

  const THREE_VERSION = '0.187.0';
  const THREE_MODULE_URL = 'https://cdn.jsdelivr.net/npm/three@' + THREE_VERSION + '/build/three.module.js';
  const TAU = Math.PI * 2;

  const PLANETS = Object.freeze([
    Object.freeze({ id:'mercury', nameZh:'水星', nameEn:'Mercury', orbitAu:0.3871, periodDays:87.969, meanRadiusKm:2439.7, inclinationDeg:7.005, color:0xa7a49b, initialPhase:0.2, type:'类地行星', fact:'距离太阳最近，公转周期约 88 天。' }),
    Object.freeze({ id:'venus', nameZh:'金星', nameEn:'Venus', orbitAu:0.7233, periodDays:224.701, meanRadiusKm:6051.8, inclinationDeg:3.394, color:0xe3b66f, initialPhase:1.3, type:'类地行星', fact:'浓厚二氧化碳大气造成强烈温室效应。' }),
    Object.freeze({ id:'earth', nameZh:'地球', nameEn:'Earth', orbitAu:1, periodDays:365.256, meanRadiusKm:6371, inclinationDeg:0, color:0x4b9df0, initialPhase:2.1, type:'类地行星', fact:'目前已知唯一拥有生命的行星。' }),
    Object.freeze({ id:'mars', nameZh:'火星', nameEn:'Mars', orbitAu:1.5237, periodDays:686.98, meanRadiusKm:3389.5, inclinationDeg:1.85, color:0xd86c4d, initialPhase:2.8, type:'类地行星', fact:'拥有太阳系中已知最高的火山奥林帕斯山。' }),
    Object.freeze({ id:'jupiter', nameZh:'木星', nameEn:'Jupiter', orbitAu:5.2028, periodDays:4332.59, meanRadiusKm:69911, inclinationDeg:1.303, color:0xd3a477, initialPhase:3.7, type:'气态巨行星', fact:'太阳系中质量最大的行星。' }),
    Object.freeze({ id:'saturn', nameZh:'土星', nameEn:'Saturn', orbitAu:9.5388, periodDays:10759.22, meanRadiusKm:58232, inclinationDeg:2.485, color:0xd8c18c, initialPhase:4.4, type:'气态巨行星', fact:'显著光环主要由冰粒和岩石碎片组成。' }),
    Object.freeze({ id:'uranus', nameZh:'天王星', nameEn:'Uranus', orbitAu:19.1914, periodDays:30688.5, meanRadiusKm:25362, inclinationDeg:0.773, color:0x77c8d4, initialPhase:5.1, type:'冰巨行星', fact:'自转轴倾角约 98°，近似侧躺着自转。' }),
    Object.freeze({ id:'neptune', nameZh:'海王星', nameEn:'Neptune', orbitAu:30.0611, periodDays:60182, meanRadiusKm:24622, inclinationDeg:1.77, color:0x5279dc, initialPhase:5.8, type:'冰巨行星', fact:'太阳系八大行星中距离太阳最远。' })
  ]);

  const ORBIT_SCALE = Object.freeze({ auToScene: 3.35, distanceExponent: 0.72, planetRadiusScale: 0.00042 });
  const SIMULATION_SPEEDS = Object.freeze([1, 10, 50, 365]);

  function findPlanet(id) {
    return PLANETS.find(planet => planet.id === id) || null;
  }

  function positionAt(planetId, elapsedDays) {
    const planet = findPlanet(planetId);
    if (!planet) throw new Error('Unknown planet: ' + planetId);
    const day = Number(elapsedDays) || 0;
    const theta = planet.initialPhase + TAU * (day / planet.periodDays);
    const inclination = planet.inclinationDeg * Math.PI / 180;
    const radius = Math.pow(planet.orbitAu, ORBIT_SCALE.distanceExponent) * ORBIT_SCALE.auToScene;
    const sine = Math.sin(theta);
    return Object.freeze({
      x: radius * Math.cos(theta),
      y: radius * sine * Math.sin(inclination),
      z: radius * sine * Math.cos(inclination),
      angle: theta,
      radiusScene: radius
    });
  }

  function radiusInScene(planet) {
    return Math.max(0.18, Math.pow(planet.meanRadiusKm / 6371, 0.43) * 0.34);
  }

  function renderLaunchCard() {
    return '<section class="solar3d-launch-card" aria-label="太阳系三维轨道实验室">' +
      '<div class="solar3d-launch-card__copy"><span class="solar3d-kicker">ORBITAL MECHANICS / INTERACTIVE LAB</span>' +
      '<h3>太阳系三维轨道实验室</h3><p>旋转视角、选择行星、推进模拟时间，观察八大行星在同一太阳系中的空间位置与公转周期。</p>' +
      '<div class="solar3d-launch-card__facts"><span>8 颗行星</span><span>轨道周期可比较</span><span>支持触控操作</span></div></div>' +
      '<div class="solar3d-launch-card__visual" aria-hidden="true"><span class="solar3d-orbit solar3d-orbit--one"></span>' +
      '<span class="solar3d-orbit solar3d-orbit--two"></span><span class="solar3d-orbit solar3d-orbit--three"></span>' +
      '<span class="solar3d-sun">☼</span><span class="solar3d-dot solar3d-dot--earth"></span>' +
      '<span class="solar3d-dot solar3d-dot--saturn"></span></div>' +
      '<div class="solar3d-launch-card__footer"><small>轨道半径经过教学压缩，行星尺寸也被放大，不按真实尺寸比例；轨道为近似模型。</small>' +
      '<button type="button" data-solar3d-open>开启三维实验 ↗</button></div>' +
      '<div class="solar3d-overlay" data-solar3d-overlay hidden role="dialog" aria-modal="true" aria-label="太阳系三维轨道实验">' +
      '<div class="solar3d-lab"><header class="solar3d-lab__head"><div><span class="solar3d-kicker">SOLAR SYSTEM / ORBIT SIMULATOR</span>' +
      '<h3>太阳系轨道实验</h3><p>拖动旋转视角 · 点选行星查看数据 · 用模拟时间比较公转速度</p></div>' +
      '<div class="solar3d-lab__head-actions"><button type="button" data-solar3d-reset-camera>复位视角</button>' +
      '<button type="button" data-solar3d-close aria-label="关闭三维实验">关闭 ×</button></div></header>' +
      '<div class="solar3d-lab__body"><div class="solar3d-stage-wrap"><div class="solar3d-stage" data-solar3d-stage>' +
      '<canvas data-solar3d-canvas aria-label="可交互太阳系轨道三维场景"></canvas>' +
      '<canvas data-solar3d-fallback-canvas hidden aria-label="太阳系二维轨道兼容视图"></canvas>' +
      '<div class="solar3d-stage__status" data-solar3d-status role="status" aria-live="polite">正在初始化轨道实验…</div>' +
      '<div class="solar3d-stage__hint">拖动旋转 · 点击行星选择</div></div>' +
      '<div class="solar3d-controls"><button type="button" data-solar3d-toggle>暂停模拟</button>' +
      '<label>时间倍率 <select data-solar3d-speed aria-label="模拟时间倍率">' +
      SIMULATION_SPEEDS.map(speed => '<option value="' + speed + '"' + (speed===10?' selected':'') + '>' + speed + ' 天 / 秒</option>').join('') +
      '</select></label><button type="button" data-solar3d-zoom-out aria-label="缩小视角">−</button>' +
      '<button type="button" data-solar3d-zoom-in aria-label="放大视角">＋</button>' +
      '<button type="button" data-solar3d-reset>重置时间</button></div>' +
      '<div class="solar3d-timebar"><span>模拟日期</span><strong data-solar3d-day>第 0 天</strong>' +
      '<label><input type="checkbox" data-solar3d-orbits checked> 显示轨道线</label></div></div>' +
      '<aside class="solar3d-inspector"><div class="solar3d-inspector__selected"><span class="solar3d-kicker">SELECTED PLANET</span>' +
      '<strong data-solar3d-selected-name>地球 · Earth</strong><small data-solar3d-selected-type>类地行星</small>' +
      '<p data-solar3d-selected-fact>目前已知唯一拥有生命的行星。</p></div>' +
      '<dl class="solar3d-readouts"><div><dt>平均轨道半径</dt><dd data-solar3d-au>1.000 AU</dd></div>' +
      '<div><dt>公转周期</dt><dd data-solar3d-period>365.256 天</dd></div>' +
      '<div><dt>平均半径</dt><dd data-solar3d-radius>6,371 km</dd></div>' +
      '<div><dt>当前模拟日</dt><dd data-solar3d-current-day>0</dd></div></dl>' +
      '<div class="solar3d-planet-list" aria-label="选择行星">' +
      PLANETS.map(planet => '<button type="button" data-solar3d-planet="' + planet.id + '"' +
        (planet.id==='earth'?' class="is-selected" aria-pressed="true"':' aria-pressed="false"') +
        '><i style="--planet-color:#' + planet.color.toString(16).padStart(6,'0') + '"></i><span>' + planet.nameZh +
        '</span><small>' + planet.nameEn + '</small></button>').join('') +
      '</div><p class="solar3d-scale-note">教学模型：轨道距离采用幂函数压缩、行星大小另行放大，以便观察；不能用画面尺寸推断实际比例。轨道按平均半径与恒星周期近似，不是精密星历。</p>' +
      '</aside></div></div></div></section>';
  }

  let activeSession = null;
  let loadPromise = null;

  function loadThree() {
    if (!loadPromise) loadPromise = import(THREE_MODULE_URL).catch(error => {
      loadPromise = null;
      throw error;
    });
    return loadPromise;
  }

  async function loadThreeWithin(timeoutMs) {
    let timer = null;
    try {
      return await Promise.race([
        loadThree(),
        new Promise((resolve, reject) => {
          timer = root.setTimeout(() => {
            loadPromise = null;
            reject(new Error('Three.js load timed out; switching to the 2D orbit view.'));
          }, timeoutMs || 6500);
        })
      ]);
    } finally {
      if (timer !== null) root.clearTimeout(timer);
    }
  }

  function text(target, value) {
    if (target) target.textContent = value;
  }

  function setSelected(overlay, id) {
    const planet = findPlanet(id);
    if (!planet) return;
    overlay.querySelectorAll('[data-solar3d-planet]').forEach(button => {
      const active = button.dataset.solar3dPlanet === id;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    text(overlay.querySelector('[data-solar3d-selected-name]'), planet.nameZh + ' · ' + planet.nameEn);
    text(overlay.querySelector('[data-solar3d-selected-type]'), planet.type);
    text(overlay.querySelector('[data-solar3d-selected-fact]'), planet.fact);
    text(overlay.querySelector('[data-solar3d-au]'), planet.orbitAu.toFixed(3) + ' AU');
    text(overlay.querySelector('[data-solar3d-period]'), planet.periodDays.toLocaleString('en-US') + ' 天');
    text(overlay.querySelector('[data-solar3d-radius]'), planet.meanRadiusKm.toLocaleString('en-US') + ' km');
    if (activeSession) activeSession.selectedId = id;
  }

  function drawFallback(canvas, overlay, session) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('当前设备无法创建 2D 轨道视图。');
    const width = Math.max(320, canvas.clientWidth || 700);
    const height = Math.max(260, canvas.clientHeight || 430);
    const dpr = Math.min(root.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    session.renderFallback = () => {
      if (!canvas.isConnected || !overlay.isConnected || overlay.hidden) return;
      context.clearRect(0, 0, width, height);
      const showOrbits = session.showOrbits !== false;
      context.fillStyle = '#071726';
      context.fillRect(0, 0, width, height);
      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const maxRadius = Math.min(width, height) * 0.43 * (session.zoom || 1);
      const maxAU = PLANETS[PLANETS.length - 1].orbitAu;
      const radiusFor = au => Math.pow(au / maxAU, ORBIT_SCALE.distanceExponent) * maxRadius;
      PLANETS.forEach(planet => {
        if (!showOrbits) return;
        const radius = radiusFor(planet.orbitAu);
        context.beginPath();
        context.ellipse(centerX, centerY, radius, radius * 0.76, 0, 0, TAU);
        context.strokeStyle = '#8bb8ce55';
        context.lineWidth = 1;
        context.stroke();
      });
      const sunRadius = Math.max(6, Math.min(width,height)*0.018);
      context.beginPath();
      context.arc(centerX, centerY, sunRadius, 0, TAU);
      context.fillStyle = '#ffd27f';
      context.fill();
      PLANETS.forEach(planet => {
        const position = positionAt(planet.id, session.days);
        const radius = radiusFor(planet.orbitAu);
        const x = centerX + Math.cos(position.angle) * radius;
        const y = centerY + Math.sin(position.angle) * radius * 0.76;
        const dot = planet.id === session.selectedId ? 6 : Math.max(3, radiusInScene(planet)*5);
        context.beginPath();
        context.arc(x, y, dot + (planet.id === session.selectedId ? 3 : 0), 0, TAU);
        context.fillStyle = '#' + planet.color.toString(16).padStart(6,'0');
        context.fill();
        if (planet.id === session.selectedId) {
          context.beginPath();
          context.arc(x,y,dot+7,0,TAU);
          context.strokeStyle = '#c5fff4';
          context.stroke();
        }
      });
    };
    text(overlay.querySelector('[data-solar3d-status]'), '当前使用 2D 轨道兼容模式 · 外部 3D 引擎不可用');
    session.renderFallback();
    session.mode = '2d';
  }

  function updateTime(overlay, session) {
    const day = Math.floor(session.days);
    text(overlay.querySelector('[data-solar3d-day]'), '第 ' + day.toLocaleString('en-US') + ' 天');
    text(overlay.querySelector('[data-solar3d-current-day]'), day.toLocaleString('en-US'));
  }

  function disposeSession(session) {
    if (!session || session.disposed) return;
    session.disposed = true;
    if (session.raf) root.cancelAnimationFrame(session.raf);
    if (session.resizeObserver) session.resizeObserver.disconnect();
    if (session.scene && typeof session.scene.traverse === 'function') {
      session.scene.traverse(object => {
        if (object.geometry && typeof object.geometry.dispose === 'function') object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : (object.material ? [object.material] : []);
        materials.forEach(material => {
          if (material && typeof material.dispose === 'function') material.dispose();
        });
      });
    }
    if (session.renderer) {
      session.renderer.dispose();
      session.renderer.forceContextLoss();
    }
    (session.disposers || []).forEach(dispose => {
      try { dispose(); } catch (_) {}
    });
    if (activeSession === session) activeSession = null;
  }

  async function initializeThree(overlay, session, THREE) {
    const stage = overlay.querySelector('[data-solar3d-stage]');
    const canvas = overlay.querySelector('[data-solar3d-canvas]');
    const width = Math.max(320, stage.clientWidth || 740);
    const height = Math.max(280, stage.clientHeight || 470);
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'low-power'
    });
    session.renderer=renderer;
    renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, root.matchMedia && root.matchMedia('(max-width: 680px)').matches ? 1.15 : 1.5));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x061522, 1);
    const scene = new THREE.Scene();
    session.scene = scene;
    scene.background = new THREE.Color(0x061522);
    scene.fog = new THREE.Fog(0x061522, 34, 100);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    const cameraState = { theta: 0.74, phi: 1.12, radius: 36 };
    const aimCamera = () => {
      cameraState.phi = Math.max(0.18, Math.min(Math.PI - 0.18, cameraState.phi));
      const sinPhi = Math.sin(cameraState.phi);
      camera.position.set(
        cameraState.radius * sinPhi * Math.sin(cameraState.theta),
        cameraState.radius * Math.cos(cameraState.phi),
        cameraState.radius * sinPhi * Math.cos(cameraState.theta)
      );
      camera.lookAt(0,0,0);
    };
    aimCamera();

    scene.add(new THREE.AmbientLight(0x9bbbd0, 1.2));
    const sunlight = new THREE.PointLight(0xffdf9a, 125, 0, 1.8);
    sunlight.position.set(0,0,0);
    scene.add(sunlight);

    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(1.38, 40, 28),
      new THREE.MeshBasicMaterial({ color: 0xffc86b })
    );
    scene.add(sun);

    const planetMeshes = [];
    const orbitLines = [];
    PLANETS.forEach(planet => {
      const orbitRadius = Math.pow(planet.orbitAu, ORBIT_SCALE.distanceExponent) * ORBIT_SCALE.auToScene;
      const inclination = planet.inclinationDeg * Math.PI / 180;
      const points = [];
      for (let i=0;i<=180;i++) {
        const theta = i / 180 * TAU;
        const radius = orbitRadius;
        points.push(new THREE.Vector3(
          radius*Math.cos(theta),
          radius*Math.sin(theta)*Math.sin(inclination),
          radius*Math.sin(theta)*Math.cos(inclination)
        ));
      }
      const orbitGeometry = new THREE.BufferGeometry().setFromPoints(points);
      const orbitMaterial = new THREE.LineBasicMaterial({ color:0x648ba6, transparent:true, opacity:0.36 });
      const orbit = new THREE.LineLoop(orbitGeometry, orbitMaterial);
      scene.add(orbit);
      orbitLines.push(orbit);

      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radiusInScene(planet), 24, 18),
        new THREE.MeshStandardMaterial({ color:planet.color, roughness:0.78, metalness:0.02 })
      );
      mesh.userData.planetId = planet.id;
      scene.add(mesh);
      planetMeshes.push(mesh);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let drag = null;
    const onPointerDown = event => {
      if (event.button !== undefined && event.button !== 0) return;
      drag = { x:event.clientX, y:event.clientY, theta:cameraState.theta, phi:cameraState.phi, moved:false };
      canvas.setPointerCapture && canvas.setPointerCapture(event.pointerId);
    };
    const onPointerMove = event => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.abs(dx)+Math.abs(dy)>4) drag.moved = true;
      if (!drag.moved) return;
      cameraState.theta = drag.theta - dx*0.006;
      cameraState.phi = drag.phi + dy*0.006;
      aimCamera();
    };
    const onPointerUp = event => {
      if (!drag) return;
      const wasDrag = drag.moved;
      drag = null;
      if (wasDrag) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX-rect.left)/rect.width)*2-1;
      pointer.y = -((event.clientY-rect.top)/rect.height)*2+1;
      raycaster.setFromCamera(pointer,camera);
      const hit = raycaster.intersectObjects(planetMeshes,false)[0];
      if (hit && hit.object.userData.planetId) {
        setSelected(overlay,hit.object.userData.planetId);
        planetMeshes.forEach(mesh => {
          mesh.scale.setScalar(mesh.userData.planetId === session.selectedId ? 1.24 : 1);
        });
      }
    };
    canvas.addEventListener('pointerdown',onPointerDown);
    canvas.addEventListener('pointermove',onPointerMove);
    canvas.addEventListener('pointerup',onPointerUp);
    canvas.addEventListener('pointercancel',onPointerUp);
    session.disposers.push(() => canvas.removeEventListener('pointerdown',onPointerDown));
    session.disposers.push(() => canvas.removeEventListener('pointermove',onPointerMove));
    session.disposers.push(() => canvas.removeEventListener('pointerup',onPointerUp));
    session.disposers.push(() => canvas.removeEventListener('pointercancel',onPointerUp));

    const controls = {
      toggle: overlay.querySelector('[data-solar3d-toggle]'),
      speed: overlay.querySelector('[data-solar3d-speed]'),
      orbits: overlay.querySelector('[data-solar3d-orbits]'),
      zoomIn: overlay.querySelector('[data-solar3d-zoom-in]'),
      zoomOut: overlay.querySelector('[data-solar3d-zoom-out]'),
      resetCamera: overlay.querySelector('[data-solar3d-reset-camera]'),
      reset: overlay.querySelector('[data-solar3d-reset]')
    };
    const onToggle = () => {
      session.paused = !session.paused;
      text(controls.toggle,session.paused?'继续模拟':'暂停模拟');
      if (!session.paused) animate();
    };
    const onSpeed = () => { session.speed = Number(controls.speed.value)||10; };
    const onZoomIn = () => { cameraState.radius=Math.max(20,cameraState.radius*0.85); aimCamera(); };
    const onZoomOut = () => { cameraState.radius=Math.min(72,cameraState.radius*1.16); aimCamera(); };
    const onResetCamera = () => { cameraState.theta=0.74;cameraState.phi=1.12;cameraState.radius=36;aimCamera(); };
    const onReset = () => { session.days=0; session.paused=true; session.lastTimestamp=0; if(session.raf)root.cancelAnimationFrame(session.raf); text(controls.toggle,'继续模拟'); updateTime(overlay,session); render(); };
    controls.toggle.addEventListener('click',onToggle);
    controls.speed.addEventListener('change',onSpeed);
    controls.zoomIn.addEventListener('click',onZoomIn);
    controls.zoomOut.addEventListener('click',onZoomOut);
    controls.resetCamera.addEventListener('click',onResetCamera);
    controls.reset.addEventListener('click',onReset);
    session.disposers.push(() => controls.toggle.removeEventListener('click',onToggle));
    session.disposers.push(() => controls.speed.removeEventListener('change',onSpeed));
    session.disposers.push(() => controls.orbits.removeEventListener('change',onOrbits));
    session.disposers.push(() => controls.zoomIn.removeEventListener('click',onZoomIn));
    session.disposers.push(() => controls.zoomOut.removeEventListener('click',onZoomOut));
    session.disposers.push(() => controls.resetCamera.removeEventListener('click',onResetCamera));
    session.disposers.push(() => controls.reset.removeEventListener('click',onReset));

    const fallbackCanvas=overlay.querySelector('[data-solar3d-fallback-canvas]');
    if(fallbackCanvas)fallbackCanvas.hidden=true;
    canvas.hidden=false;
    session.renderer=renderer;
    session.scene=scene;
    session.camera=camera;
    session.planetMeshes=planetMeshes;
    session.orbitLines=orbitLines;
    session.mode='3d';
    if (typeof ResizeObserver === 'function') {
      const resizeObserver = new ResizeObserver(() => {
        if (!stage.isConnected || session.disposed) return;
        const rect=stage.getBoundingClientRect();
        if (rect.width<10||rect.height<10) return;
        renderer.setSize(rect.width,rect.height,false);
        camera.aspect=rect.width/rect.height;
        camera.updateProjectionMatrix();
        render();
      });
      resizeObserver.observe(stage);
      session.resizeObserver=resizeObserver;
    }

    function render() {
      if (session.disposed || !overlay.isConnected || overlay.hidden) return;
      PLANETS.forEach(planet => {
        const position=positionAt(planet.id,session.days);
        const mesh=planetMeshes.find(candidate=>candidate.userData.planetId===planet.id);
        mesh.position.set(position.x,position.y,position.z);
      });
      renderer.render(scene,camera);
      updateTime(overlay,session);
    }
    let previousTime=0;
    function animate(timestamp) {
      if (session.disposed || overlay.hidden || !overlay.isConnected) return;
      if (root.document.hidden) {
        previousTime=timestamp;
        session.raf=root.requestAnimationFrame(animate);
        return;
      }
      if (!session.paused && previousTime) {
        const delta=Math.min(0.08,Math.max(0,(timestamp-previousTime)/1000));
        session.days+=delta*session.speed;
      }
      previousTime=timestamp;
      render();
      if (!session.paused) session.raf=root.requestAnimationFrame(animate);
    }
    session.animate=animate;
    session.render=render;
    render();
    if (!session.paused) session.raf=root.requestAnimationFrame(animate);
    text(overlay.querySelector('[data-solar3d-status]'),'3D 场景已就绪 · Three.js r'+THREE_VERSION);
  }

  async function open(overlay) {
    if (!overlay) return;
    if (activeSession) disposeSession(activeSession);
    // Portal the fixed overlay to <body>. The launch card intentionally clips
    // its decorative artwork, so a nested fixed dialog would otherwise be clipped too.
    if (!overlay.__solar3dPlaceholder && overlay.parentNode) {
      const placeholder = root.document.createComment('solar3d-overlay-return-point');
      overlay.parentNode.insertBefore(placeholder, overlay);
      overlay.__solar3dPlaceholder = placeholder;
      root.document.body.appendChild(overlay);
    }
    overlay.hidden=false;
    overlay.classList.add('is-open');
    const session={
      days:0,speed:10,showOrbits:true,paused:!!(root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches),
      selectedId:'earth',raf:null,disposed:false,disposers:[],renderer:null,mode:'loading'
    };
    activeSession=session;
    session.overlay=overlay;
    session.placeholder=overlay.__solar3dPlaceholder;
    setSelected(overlay,'earth');
    const planetButtons=overlay.querySelectorAll('[data-solar3d-planet]');
    planetButtons.forEach(button=>{
      const onSelect=()=>{
        const id=button.dataset.solar3dPlanet;
        setSelected(overlay,id);
        if(session.planetMeshes){
          session.planetMeshes.forEach(mesh=>mesh.scale.setScalar(mesh.userData.planetId===id?1.24:1));
        }
        if(session.fallbackSession)session.fallbackSession.selectedId=id;
        if(session.render)session.render();
      };
      button.addEventListener('click',onSelect);
      session.disposers.push(()=>button.removeEventListener('click',onSelect));
    });
    const orbitToggle=overlay.querySelector('[data-solar3d-orbits]');
    const onOrbitToggle=()=>{
      session.showOrbits=orbitToggle.checked;
      if(session.fallbackSession)session.fallbackSession.showOrbits=session.showOrbits;
      if(session.orbitLines)session.orbitLines.forEach(line=>{line.visible=session.showOrbits;});
      if(session.render)session.render();
    };
    orbitToggle.addEventListener('change',onOrbitToggle);
    session.disposers.push(()=>orbitToggle.removeEventListener('change',onOrbitToggle));
    const toggle=overlay.querySelector('[data-solar3d-toggle]');
    text(toggle,session.paused?'继续模拟':'暂停模拟');
    try {
      text(overlay.querySelector('[data-solar3d-status]'),'加载三维引擎…');
      const THREE=await loadThreeWithin(6500);
      if (session.disposed) return;
      await initializeThree(overlay,session,THREE);
    } catch (error) {
      if (session.disposed) return;
      try {
        if(session.renderer){
          try{session.renderer.dispose();session.renderer.forceContextLoss();}catch(_){}
          session.renderer=null;
        }
        const webglCanvas=overlay.querySelector('[data-solar3d-canvas]');
        const canvas=overlay.querySelector('[data-solar3d-fallback-canvas]');
        if(webglCanvas)webglCanvas.hidden=true;
        if(canvas)canvas.hidden=false;
        const drawSession={days:0,selectedId:'earth',showOrbits:session.showOrbits,zoom:1,disposed:false,mode:'2d',raf:null};
        session.fallbackSession=drawSession;
        drawFallback(canvas,overlay,drawSession);
        session.mode='2d';
        const dayLabel=overlay.querySelector('[data-solar3d-day]');
        const currentDay=overlay.querySelector('[data-solar3d-current-day]');
        const update=()=>{
          drawSession.days=session.days;
          drawSession.selectedId=session.selectedId;
          drawSession.showOrbits=session.showOrbits;
          drawSession.renderFallback();
          text(dayLabel,'第 '+Math.floor(session.days).toLocaleString('en-US')+' 天');
          text(currentDay,Math.floor(session.days).toLocaleString('en-US'));
        };
        session.render=update;
        session.raf=null;
        const speedControl=overlay.querySelector('[data-solar3d-speed]');
        const toggleButton=overlay.querySelector('[data-solar3d-toggle]');
        const run=timestamp=>{
          if(session.disposed||overlay.hidden||!overlay.isConnected)return;
          if(!session.paused&&!root.document.hidden){
            if(session.lastTimestamp)session.days+=Math.min(.08,(timestamp-session.lastTimestamp)/1000)*session.speed;
            update();
          }
          session.lastTimestamp=timestamp;
          if(!session.paused)session.raf=root.requestAnimationFrame(run);
        };
        session.animate=run;
        const toggle=()=>{
          session.paused=!session.paused;
          session.lastTimestamp=0;
          text(toggleButton,session.paused?'继续模拟':'暂停模拟');
          if(!session.paused)session.raf=root.requestAnimationFrame(run);
        };
        const reset=()=>{session.days=0;session.lastTimestamp=0;session.paused=true;if(session.raf)root.cancelAnimationFrame(session.raf);text(toggleButton,'继续模拟');update();};
        const speed=()=>{session.speed=Number(speedControl.value)||10;};
        const onReset=overlay.querySelector('[data-solar3d-reset]');
        const zoomIn=overlay.querySelector('[data-solar3d-zoom-in]');
        const zoomOut=overlay.querySelector('[data-solar3d-zoom-out]');
        const resetCamera=overlay.querySelector('[data-solar3d-reset-camera]');
        const setZoom=scale=>{drawSession.zoom=Math.max(.72,Math.min(1.7,scale));update();};
        const onZoomIn=()=>setZoom(drawSession.zoom*1.12);
        const onZoomOut=()=>setZoom(drawSession.zoom*.9);
        const onResetCamera=()=>setZoom(1);
        toggleButton.addEventListener('click',toggle);
        onReset.addEventListener('click',reset);
        speedControl.addEventListener('change',speed);
        zoomIn.addEventListener('click',onZoomIn);
        zoomOut.addEventListener('click',onZoomOut);
        resetCamera.addEventListener('click',onResetCamera);
        session.disposers.push(()=>toggleButton.removeEventListener('click',toggle));
        session.disposers.push(()=>onReset.removeEventListener('click',reset));
        session.disposers.push(()=>speedControl.removeEventListener('change',speed));
        session.disposers.push(()=>zoomIn.removeEventListener('click',onZoomIn));
        session.disposers.push(()=>zoomOut.removeEventListener('click',onZoomOut));
        session.disposers.push(()=>resetCamera.removeEventListener('click',onResetCamera));
        if(!session.paused)session.raf=root.requestAnimationFrame(run);
        text(overlay.querySelector('[data-solar3d-status]'),'当前设备使用 2D 轨道兼容模式；所有行星与时间控制仍可使用。');
      } catch (fallbackError) {
        const details = [
          '3D 与 2D 画布均不可用',
          'Three.js：' + String(error && error.message || error || '未知错误'),
          'Canvas：' + String(fallbackError && fallbackError.message || fallbackError || '未知错误')
        ].join('；');
        text(overlay.querySelector('[data-solar3d-status]'),details);
        if (root.console && typeof root.console.error === 'function') {
          root.console.error('[PennySolarSystem3D] renderer and fallback initialization failed',error,fallbackError);
        }
      }
    }
  }

  function close(overlay) {
    const session=activeSession;
    if (session) disposeSession(session);
    if (overlay) {
      overlay.hidden=true;
      overlay.classList.remove('is-open');
      const placeholder=overlay.__solar3dPlaceholder;
      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.replaceChild(overlay,placeholder);
      } else {
        overlay.remove();
      }
      delete overlay.__solar3dPlaceholder;
    }
  }

  function bindLaunchButtons() {
    if (!root.document) return;
    root.document.querySelectorAll('[data-solar3d-open]:not([data-solar3d-bound])').forEach(button=>{
      button.dataset.solar3dBound='true';
      button.addEventListener('click',event=>{
        event.preventDefault();
        const card=button.closest('.solar3d-launch-card');
        const overlay=card && card.querySelector('[data-solar3d-overlay]');
        const launching=open(overlay);
        if (launching && typeof launching.catch === 'function') {
          launching.catch(error => {
            text(overlay && overlay.querySelector('[data-solar3d-status]'),
              '实验启动失败：' + String(error && error.message || error || '未知错误'));
            if (root.console && typeof root.console.error === 'function') {
              root.console.error('[PennySolarSystem3D] launch failed before renderer initialization',error);
            }
          });
        }
      });
    });
  }

  function bind() {
    if (!root.document || root.document.documentElement.dataset.solarSystem3DBound) return;
    root.document.documentElement.dataset.solarSystem3DBound='true';
    bindLaunchButtons();
    root.document.addEventListener('click',event=>{
      const target=event.target && event.target.closest ? event.target : event.target.parentElement;
      if (!target || typeof target.closest !== 'function') return;
      const closeButton=target.closest('[data-solar3d-close]');
      if(closeButton){
        event.preventDefault();
        close(closeButton.closest('[data-solar3d-overlay]'));
        return;
      }
      const navigationTarget=target.closest('#tabbar [data-tab],#tabbar [data-unified-astronomy-route]');
      if(navigationTarget && activeSession) {
        close(activeSession.overlay);
      }
    }, true);
    if (typeof MutationObserver !== 'undefined' && root.document.body) {
      // Only bind controls as new cards enter the view. A normal app render
      // must not destroy an active body-level experiment dialog.
      const observer=new MutationObserver(bindLaunchButtons);
      observer.observe(root.document.body,{childList:true,subtree:true});
    }
    root.document.addEventListener('visibilitychange',()=>{
      if(root.document.hidden && activeSession && activeSession.raf){
        root.cancelAnimationFrame(activeSession.raf);
        activeSession.raf=null;
      } else if(!root.document.hidden && activeSession && !activeSession.paused && activeSession.animate){
        if(activeSession.mode==='2d')activeSession.lastTimestamp=0;
        activeSession.raf=root.requestAnimationFrame(activeSession.animate);
      }
    });
  }

  const api=Object.freeze({
    version:'1.0.0',
    threeVersion:THREE_VERSION,
    planets:PLANETS,
    positionAt,
    radiusInScene,
    renderLaunchCard,
    mount:bind,
    open,
    close,
    dispose:disposeSession
  });
  root.PennySolarSystem3D=api;
  bind();
})(window);
