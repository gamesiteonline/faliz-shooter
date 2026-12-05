import { t as cloneSkinnedScene } from "./SkeletonUtils-By7pTVOh.js";

const root = document.createElement("main");
root.id = "faliz-lobby";
root.dataset.active = "false";
root.dataset.panel = "briefing";
root.setAttribute("aria-label", "FALIZ SHOOTING lobby");
root.setAttribute("aria-hidden", "true");
root.innerHTML = `
  <div class="fl-backdrop" aria-hidden="true"></div>
  <div class="fl-shell">
    <header class="fl-topbar">
      <div class="fl-brand" aria-label="FALIZ SHOOTING">
        <div class="fl-mark" aria-hidden="true">F</div>
        <div class="fl-brand-name">FALIZ SHOOTING<span>TACTICAL COMBAT SIM</span></div>
      </div>
      <nav class="fl-nav" aria-label="Lobby navigation">
        <button type="button" data-panel="briefing" aria-current="page">BRIEFING</button>
        <button type="button" data-panel="roster" aria-current="false">ROSTER</button>
        <button type="button" data-action="controls">CONTROLS</button>
        <button type="button" data-action="settings">SETTINGS</button>
      </nav>
      <div class="fl-topright">
        <div class="fl-status"><i></i>OFFLINE OPS</div>
        <button class="fl-fullscreen" type="button" data-action="fullscreen" aria-label="Enter fullscreen">⛶ FULLSCREEN</button>
      </div>
    </header>

    <div class="fl-content">
      <section class="fl-mission" aria-labelledby="fl-mission-title">
        <div class="fl-eyebrow">MISSION BRIEFING <span>·</span> PORT SECTOR 08</div>
        <h1 class="fl-title" id="fl-mission-title">HOLD THE <span>LINE.</span></h1>
        <p class="fl-copy">The port is under attack. Survive the assault, build your style, and face the Warden before the perimeter falls.</p>
        <div class="fl-targets" aria-label="Mission details">
          <div class="fl-target"><b>08 WAVES</b><small>Onslaught protocol</small></div>
          <div class="fl-target"><b>WARDEN</b><small>Final target</small></div>
        </div>
        <div class="fl-actions">
          <button class="fl-action" type="button" data-action="onslaught">
            <span>DEPLOY · ONSLAUGHT<small>8 waves · boss fight</small></span><span class="fl-arrow" aria-hidden="true">›</span>
          </button>
          <button class="fl-action secondary" type="button" data-action="deathmatch">
            <span>DEATHMATCH<small>6-bot free-for-all</small></span><span class="fl-arrow" aria-hidden="true">›</span>
          </button>
        </div>
        <div class="fl-links">
          <button class="fl-link" type="button" data-action="controls">COMBAT CONTROLS</button>
          <button class="fl-link" type="button" data-action="settings">GAME SETTINGS</button>
        </div>
      </section>

      <section class="fl-stage" aria-label="3D operator preview">
        <div class="fl-orbit" aria-hidden="true"></div>
        <div class="fl-stage-label"><span>LIVE MODEL PREVIEW</span> · RETEXTURED ROSTER</div>
        <canvas class="fl-canvas" aria-label="Slowly rotating 3D character preview"></canvas>
        <div class="fl-status-msg" role="status">LOADING CHARACTER PREVIEW…</div>
        <div class="fl-model-info">
          <div><div class="fl-model-name" data-model-name>OPERATOR // UNIT 01</div><div class="fl-model-sub" data-model-sub>RETEXTURED OPERATOR RIG</div></div>
          <div class="fl-model-index" data-model-index>01 / 02</div>
        </div>
      </section>

      <aside class="fl-rail" aria-label="Mission and roster information">
        <section class="fl-card">
          <h2 class="fl-card-title">MISSION PROFILE</h2>
          <div class="fl-mode"><div><strong>ONSLAUGHT</strong><small>Eight waves and a boss encounter</small></div><em>CAMPAIGN</em></div>
          <div class="fl-mode"><div><strong>DEATHMATCH</strong><small>Six-bot free-for-all</small></div><em>ARENA</em></div>
        </section>
        <section class="fl-card">
          <h2 class="fl-card-title">ROSTER PREVIEW</h2>
          <div class="fl-preview-controls">
            <button type="button" data-model="operator" aria-pressed="true">OPERATOR</button>
            <button type="button" data-model="player" aria-pressed="false">PLAYER RIG</button>
          </div>
          <p class="fl-note">Visual preview only. Both retextured rigs remain in their original gameplay roles.</p>
        </section>
      </aside>
    </div>

    <footer class="fl-footer">
      <div><strong>FALIZ SHOOTING</strong> &nbsp;·&nbsp; SOLO COMBAT SIM &nbsp;·&nbsp; SURVIVE WITH STYLE</div>
      <div class="fl-credit">DEVELOPED BY FAHAD MOHAMED</div>
    </footer>
  </div>`;
document.body.append(root);

const statusMessage = root.querySelector(".fl-status-msg");
const modelName = root.querySelector("[data-model-name]");
const modelSub = root.querySelector("[data-model-sub]");
const modelIndex = root.querySelector("[data-model-index]");
const canvas = root.querySelector(".fl-canvas");
let active = false;
let raf = 0;
let lastTime = 0;
let renderer = null;
let scene = null;
let camera = null;
let currentModel = null;
let runtime = null;
let viewerReady = false;
let modelGeneration = 0;

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

async function waitForRuntime() {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const candidate = window.__game;
    if (candidate?.loader?.assets?.gltf && candidate?.game?.renderer?.gl) return candidate;
    await wait(150);
  }
  throw new Error("Game runtime is not ready");
}

function createViewer() {
  const sourceRenderer = runtime?.game?.renderer;
  if (!sourceRenderer?.gl || !sourceRenderer?.scene || !sourceRenderer?.camera) throw new Error("3D renderer is not ready");
  const WebGLRendererClass = sourceRenderer.gl.constructor;
  const SceneClass = sourceRenderer.scene.constructor;
  const CameraClass = sourceRenderer.camera.constructor;
  renderer = new WebGLRendererClass({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  if ("outputColorSpace" in sourceRenderer.gl) renderer.outputColorSpace = sourceRenderer.gl.outputColorSpace;
  if ("toneMapping" in sourceRenderer.gl) renderer.toneMapping = sourceRenderer.gl.toneMapping;
  if ("toneMappingExposure" in sourceRenderer.gl) renderer.toneMappingExposure = sourceRenderer.gl.toneMappingExposure;

  scene = new SceneClass();
  scene.background = null;
  if (sourceRenderer.scene.environment) scene.environment = sourceRenderer.scene.environment;
  let copiedLights = 0;
  for (const object of sourceRenderer.scene.children) {
    if (!object.isLight || !(object.intensity > 0) || copiedLights >= 3) continue;
    const light = object.clone();
    light.castShadow = false;
    scene.add(light);
    copiedLights += 1;
  }
  if (!copiedLights) throw new Error("No compatible lobby lighting was found");

  camera = new CameraClass(34, 1, 0.1, 60);
  camera.position.set(0, 0.6, 2.0);
  camera.lookAt(0, 0.6, 0);
  viewerReady = true;
  resizeViewer();
}

function resizeViewer() {
  if (!renderer || !camera) return;
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function setCharacterLabels(name) {
  if (name === "player") {
    modelName.textContent = "PLAYER RIG // UNIT 02";
    modelSub.textContent = "RETEXTURED PLAYER RIG";
    modelIndex.textContent = "02 / 02";
  } else {
    modelName.textContent = "OPERATOR // UNIT 01";
    modelSub.textContent = "RETEXTURED OPERATOR RIG";
    modelIndex.textContent = "01 / 02";
  }
  for (const button of root.querySelectorAll("[data-model]")) {
    button.setAttribute("aria-pressed", String(button.dataset.model === name));
  }
}

async function showCharacter(name) {
  const generation = ++modelGeneration;
  setCharacterLabels(name);
  statusMessage.hidden = false;
  statusMessage.textContent = `LOADING ${name.toUpperCase()} RIG…`;
  try {
    if (!runtime) runtime = await waitForRuntime();
    if (!viewerReady) createViewer();
    const gltf = await runtime.loader.assets.gltf(`assets/v4chars/retextured/${name}.glb`);
    if (generation !== modelGeneration) return;
    const preview = cloneSkinnedScene(gltf.scene);
    if (currentModel) scene.remove(currentModel);
    currentModel = preview;
    scene.add(preview);
    preview.rotation.y = name === "player" ? -0.18 : 0.12;
    statusMessage.hidden = true;
    if (active) startRenderLoop();
  } catch (error) {
    console.warn("Lobby character preview unavailable", error);
    statusMessage.hidden = false;
    statusMessage.textContent = "CHARACTER PREVIEW UNAVAILABLE";
  }
}

function renderFrame(time) {
  if (!active || !renderer || !scene || !camera) { raf = 0; return; }
  if (lastTime && time - lastTime < 48) { raf = window.requestAnimationFrame(renderFrame); return; }
  const delta = lastTime ? Math.min((time - lastTime) / 1000, .05) : 0;
  lastTime = time;
  if (currentModel) currentModel.rotation.y += delta * .12;
  renderer.render(scene, camera);
  raf = window.requestAnimationFrame(renderFrame);
}

function startRenderLoop() {
  if (!viewerReady || !active || raf) return;
  resizeViewer();
  lastTime = 0;
  raf = window.requestAnimationFrame(renderFrame);
}

function stopRenderLoop() {
  if (raf) window.cancelAnimationFrame(raf);
  raf = 0;
  lastTime = 0;
}

function setActive(value) {
  active = value;
  root.dataset.active = String(value);
  root.setAttribute("aria-hidden", String(!value));
  if (value) {
    if (!currentModel) showCharacter("operator");
    else startRenderLoop();
  } else {
    stopRenderLoop();
  }
}

function openExistingScreen(action) {
  const title = document.querySelector(".screen-title");
  if (!title) return;
  const button = [...title.querySelectorAll(".menu button")].find((item) => {
    const label = item.textContent.replace(/\s+/g, " ").trim().toLowerCase();
    return action === "onslaught" ? label.includes("8 waves") :
      action === "deathmatch" ? label.startsWith("deathmatch") :
      action === "controls" ? label === "controls" :
      action === "settings" ? label === "settings" : false;
  });
  if (!button) return;
  const pointer = { bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: 1 };
  button.dispatchEvent(new PointerEvent("pointerdown", pointer));
  button.dispatchEvent(new MouseEvent("mousedown", pointer));
  button.dispatchEvent(new PointerEvent("pointerup", { ...pointer, buttons: 0 }));
  button.dispatchEvent(new MouseEvent("mouseup", { ...pointer, buttons: 0 }));
  button.dispatchEvent(new MouseEvent("click", { ...pointer, buttons: 0, detail: 1 }));
}

function setPanel(name) {
  root.dataset.panel = name;
  for (const button of root.querySelectorAll("[data-panel]")) {
    const activePage = button.dataset.panel === name;
    button.setAttribute("aria-current", activePage ? "page" : "false");
  }
  if (name === "roster" && !currentModel) showCharacter("operator");
}

document.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  if (!target || !root.contains(target)) return;
  const panelButton = target.closest(".fl-nav button[data-panel]");
  if (panelButton) { setPanel(panelButton.dataset.panel); return; }
  const modelButton = target.closest("[data-model]");
  if (modelButton) { showCharacter(modelButton.dataset.model); return; }
  const actionButton = target.closest("[data-action]");
  if (!actionButton) return;
  const action = actionButton.dataset.action;
  if (action === "onslaught" || action === "deathmatch" || action === "controls" || action === "settings") {
    openExistingScreen(action);
  } else if (action === "fullscreen") {
    const existing = document.getElementById("faliz-fullscreen");
    if (existing) existing.click();
    else if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  }
}, true);

const screenObserver = new MutationObserver(() => setActive(document.body.dataset.screen === "title"));
screenObserver.observe(document.body, { attributes: true, attributeFilter: ["data-screen"] });
const resizeObserver = new ResizeObserver(resizeViewer);
resizeObserver.observe(root.querySelector(".fl-stage"));
window.addEventListener("resize", resizeViewer, { passive: true });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopRenderLoop();
  else if (active) startRenderLoop();
});
window.addEventListener("pagehide", () => {
  stopRenderLoop();
  screenObserver.disconnect();
  resizeObserver.disconnect();
  renderer?.dispose();
});

setActive(document.body.dataset.screen === "title");
