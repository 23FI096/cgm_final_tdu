// 学籍番号：23FI096
// 名前：馬場陸人

import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const appRoot = document.querySelector<HTMLDivElement>("#app");
if (!appRoot) {
  throw new Error('index.html に <div id="app"></div> が見つかりません');
}

// ================= 画面の骨組み =================
appRoot.innerHTML = "";
appRoot.style.cssText = `
  position: relative;
  width: 100%;
  height: 100vh;
  background: linear-gradient(#0b1e3d 0%, #16345f 55%, #2a4d7a 100%);
  overflow: hidden;
  font-family: 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif;
`;

const mount = document.createElement("div");
mount.style.cssText = "width: 100%; height: 100%;";
appRoot.appendChild(mount);

const titleBox = document.createElement("div");
titleBox.style.cssText = `
  position: absolute;
  top: 18px;
  left: 20px;
  color: #f2f2f2;
  text-shadow: 0 2px 6px rgba(0,0,0,0.6);
  z-index: 10;
`;
titleBox.innerHTML = `
  <div style="font-size:12px;letter-spacing:3px;color:#ffb703;font-weight:700;">15 VS 15 — INSIDE THE 22</div>
  <div style="font-size:26px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Battle For The Line</div>
`;
appRoot.appendChild(titleBox);

const scoreBox = document.createElement("div");
scoreBox.style.cssText = `
  position: absolute;
  top: 18px;
  right: 20px;
  background: rgba(10,12,18,0.82);
  border: 1px solid rgba(255,255,255,0.15);
  border-radius: 4px;
  padding: 10px 16px;
  color: #eee;
  min-width: 190px;
  z-index: 10;
`;
scoreBox.innerHTML = `
  <div style="display:flex;justify-content:space-between;font-size:13px;letter-spacing:1px;">
    <span style="color:#e57368;font-weight:700;">RED</span>
    <span id="red-score" style="font-family:'Courier New',monospace;font-size:20px;color:#ffb703;">0</span>
  </div>
  <div style="height:1px;background:rgba(255,255,255,0.15);margin:6px 0;"></div>
  <div style="display:flex;justify-content:space-between;font-size:13px;letter-spacing:1px;">
    <span style="color:#6fa3e0;font-weight:700;">BLUE</span>
    <span id="blue-score" style="font-family:'Courier New',monospace;font-size:20px;color:#ffb703;">0</span>
  </div>
  <div id="try-flash" style="margin-top:8px;text-align:center;font-size:15px;font-weight:700;letter-spacing:2px;color:#ffb703;display:none;">TRY!</div>
`;
appRoot.appendChild(scoreBox);

const hint = document.createElement("div");
hint.style.cssText = `
  position: absolute;
  bottom: 16px;
  left: 20px;
  color: rgba(255,255,255,0.75);
  font-size: 12px;
  letter-spacing: 0.5px;
  z-index: 10;
`;
hint.textContent = "ドラッグ: 視点回転　　ホイール: ズーム";
appRoot.appendChild(hint);

const loading = document.createElement("div");
loading.style.cssText = `
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 14px;
  letter-spacing: 1px;
  z-index: 20;
`;
loading.textContent = "Loading pitch...";
appRoot.appendChild(loading);

const redScoreEl = document.querySelector<HTMLSpanElement>("#red-score");
const blueScoreEl = document.querySelector<HTMLSpanElement>("#blue-score");
const tryFlashEl = document.querySelector<HTMLDivElement>("#try-flash");

// ================= SCENE / CAMERA / RENDERER =================
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0b1e3d, 90, 230);

const camera = new THREE.PerspectiveCamera(
  42,
  mount.clientWidth / mount.clientHeight,
  0.1,
  1000,
);

//斜め俯瞰視点
camera.position.set(-8, 36, 82);
camera.lookAt(-34, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(mount.clientWidth, mount.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x0b1e3d, 1);
mount.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(-34, 0, 0);
controls.minDistance = 30;
controls.maxDistance = 180;
controls.maxPolarAngle = Math.PI * 0.49;

// ================= LIGHTS =================
const hemi = new THREE.HemisphereLight(0xa7cbff, 0x20361d, 0.62);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff2d6, 1.2);
sun.position.set(-55, 72, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -95;
sun.shadow.camera.right = 95;
sun.shadow.camera.top = 95;
sun.shadow.camera.bottom = -95;
sun.shadow.camera.far = 240;
sun.shadow.bias = -0.0015;
scene.add(sun);

const fillLight = new THREE.DirectionalLight(0x88aaff, 0.28);
fillLight.position.set(42, 34, -32);
scene.add(fillLight);

// ================= FIELD =================
const FIELD_L = 100;
const FIELD_W = 70;
const INGOAL = 10;
const TOTAL_L = FIELD_L + INGOAL * 2;

const canvas = document.createElement("canvas");
canvas.width = 1200;
canvas.height = 700;

const rawCtx = canvas.getContext("2d");
if (!rawCtx) {
  throw new Error("2D canvas context の取得に失敗しました");
}

const ctx: CanvasRenderingContext2D = rawCtx;

const SCALE = canvas.width / TOTAL_L;

ctx.fillStyle = "#2f7d3a";
ctx.fillRect(0, 0, canvas.width, canvas.height);

const fieldStartPx = INGOAL * SCALE;
const fieldEndPx = (INGOAL + FIELD_L) * SCALE;

let stripe = 0;
for (let px = fieldStartPx; px < fieldEndPx; px += 5 * SCALE) {
  ctx.fillStyle =
    stripe % 2 === 0 ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.045)";
  ctx.fillRect(px, 0, 5 * SCALE, canvas.height);
  stripe++;
}

ctx.fillStyle = "rgba(0,0,0,0.16)";
ctx.fillRect(0, 0, fieldStartPx, canvas.height);
ctx.fillRect(fieldEndPx, 0, canvas.width - fieldEndPx, canvas.height);

function vLine(worldX: number, width: number, dash: number[] | null): void {
  const px = (worldX + TOTAL_L / 2) * SCALE;
  ctx.save();
  ctx.strokeStyle = "#f5f5f5";
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(px, 6);
  ctx.lineTo(px, canvas.height - 6);
  ctx.stroke();
  ctx.restore();
}

ctx.strokeStyle = "#f5f5f5";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.moveTo(0, 4);
ctx.lineTo(canvas.width, 4);
ctx.moveTo(0, canvas.height - 4);
ctx.lineTo(canvas.width, canvas.height - 4);
ctx.stroke();

ctx.strokeStyle = "#f5f5f5";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.moveTo(0, 4);
ctx.lineTo(canvas.width, 4);
ctx.moveTo(0, canvas.height - 4);
ctx.lineTo(canvas.width, canvas.height - 4);
ctx.stroke();

// ゴールライン / ハーフウェイ / 22m / 10m
vLine(-FIELD_L / 2, 5, null);
vLine(FIELD_L / 2, 5, null);
vLine(0, 4, null);
vLine(-FIELD_L / 2 + 22, 3, [14, 10]);
vLine(FIELD_L / 2 - 22, 3, [14, 10]);
vLine(-10, 2.5, [8, 10]);
vLine(10, 2.5, [8, 10]);

const fieldTex = new THREE.CanvasTexture(canvas);
fieldTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

const fieldGeo = new THREE.PlaneGeometry(TOTAL_L, FIELD_W);
const fieldMat = new THREE.MeshStandardMaterial({
  map: fieldTex,
  roughness: 0.95,
});
const field = new THREE.Mesh(fieldGeo, fieldMat);
field.rotation.x = -Math.PI / 2;
field.receiveShadow = true;
scene.add(field);

const apronGeo = new THREE.PlaneGeometry(TOTAL_L + 26, FIELD_W + 26);
const apronMat = new THREE.MeshStandardMaterial({
  color: 0x9a5d49,
  roughness: 1,
});
const apron = new THREE.Mesh(apronGeo, apronMat);
apron.rotation.x = -Math.PI / 2;
apron.position.y = -0.02;
apron.receiveShadow = true;
scene.add(apron);

// ================= GOAL POSTS =================
function createGoalPost(xPos: number): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0xdfe6ee,
    roughness: 0.3,
    metalness: 0.1,
  });

  const postHeight = 11;
  const crossbarY = 3.0;
  const halfGap = 2.8;

  [-halfGap, halfGap].forEach((z) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, postHeight, 12),
      poleMat,
    );
    post.position.set(xPos, postHeight / 2, z);
    post.castShadow = true;
    group.add(post);
  });

  const crossbar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, halfGap * 2, 12),
    poleMat,
  );
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(xPos, crossbarY, 0);
  crossbar.castShadow = true;
  group.add(crossbar);

  scene.add(group);
  return group;
}

createGoalPost(-FIELD_L / 2);
createGoalPost(FIELD_L / 2);

// ================= FLAGS =================
const flagMeshes: THREE.Mesh[] = [];

function createFlag(x: number, z: number): THREE.Group {
  const group = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff }),
  );
  pole.position.y = 0.65;
  group.add(pole);

  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.22),
    new THREE.MeshStandardMaterial({
      color: 0xff7a1a,
      side: THREE.DoubleSide,
    }),
  );
  flag.position.set(0.17, 1.12, 0);
  group.add(flag);

  group.position.set(x, 0, z);
  scene.add(group);
  flagMeshes.push(flag);

  return group;
}

[-50, -28, 0, 28, 50].forEach((x) => {
  createFlag(x, -35);
  createFlag(x, 35);
});

// ================= FLOODLIGHT TOWERS =================
function createFloodlight(x: number, z: number): THREE.Group {
  const group = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 30, 8),
    new THREE.MeshStandardMaterial({
      color: 0x3a3a3a,
      metalness: 0.5,
      roughness: 0.5,
    }),
  );
  pole.position.y = 15;
  pole.castShadow = true;
  group.add(pole);

  const rig = new THREE.Mesh(
    new THREE.BoxGeometry(6, 2.6, 1),
    new THREE.MeshStandardMaterial({ color: 0x1c1c1c }),
  );
  rig.position.y = 29;
  group.add(rig);

  for (let i = -2; i <= 2; i++) {
    const lamp = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfff3cf,
        emissive: 0xfff3cf,
        emissiveIntensity: 1.1,
      }),
    );
    lamp.position.set(i * 1.1, 29, 0.52);
    group.add(lamp);
  }

  const spot = new THREE.SpotLight(
    0xfff2d0,
    0.55,
    170,
    Math.PI / 5.2,
    0.45,
    1.3,
  );
  spot.position.set(0, 29, 0);
  spot.target.position.set(-x * 0.25, 0, -z * 0.25);
  group.add(spot);
  group.add(spot.target);

  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

[
  [72, 48],
  [72, -48],
  [-72, 48],
  [-72, -48],
].forEach(([x, z]) => createFloodlight(x, z));

// ================= STANDS =================
function createCrowdTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const cx = c.getContext("2d");

  if (!cx) {
    throw new Error("観客席テクスチャ用 canvas context の取得に失敗しました");
  }

  cx.fillStyle = "#1f2129";
  cx.fillRect(0, 0, c.width, c.height);

  const colors = [
    "#e74c3c",
    "#3498db",
    "#f1c40f",
    "#ecf0f1",
    "#95a5a6",
    "#2ecc71",
    "#9b59b6",
  ];

  for (let i = 0; i < 1400; i++) {
    cx.fillStyle = colors[(Math.random() * colors.length) | 0];
    cx.fillRect(
      Math.random() * c.width,
      Math.random() * c.height,
      1 + Math.random() * 2,
      1 + Math.random() * 2,
    );
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 4);
  return tex;
}

const crowdTex = createCrowdTexture();

function createStand(
  x: number,
  z: number,
  rotY: number,
  w: number,
  h: number,
  d: number,
): THREE.Group {
  const group = new THREE.Group();

  const concrete = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      color: 0x8b8f93,
      roughness: 0.95,
    }),
  );
  concrete.position.y = h / 2;
  concrete.castShadow = true;
  concrete.receiveShadow = true;
  group.add(concrete);

  const crowd = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.98, h * 0.72),
    new THREE.MeshStandardMaterial({
      map: crowdTex,
      side: THREE.DoubleSide,
      roughness: 0.92,
    }),
  );
  crowd.position.set(0, h * 0.58, d / 2 + 0.03);
  group.add(crowd);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(w * 1.02, 0.5, d * 0.8),
    new THREE.MeshStandardMaterial({
      color: 0x6f7378,
      roughness: 0.8,
      metalness: 0.15,
    }),
  );
  roof.position.set(0, h + 0.8, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  group.position.set(x, 0, z);
  group.rotation.y = rotY;
  scene.add(group);
  return group;
}

createStand(0, -46, 0, 128, 11, 9);
createStand(0, 46, Math.PI, 128, 11, 9);
createStand(-67, 0, Math.PI / 2, 76, 8, 9);
createStand(67, 0, -Math.PI / 2, 76, 8, 9);

// ================= BANNERS =================
function createBanner(
  text: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const cx = c.getContext("2d");
  if (!cx) {
    throw new Error("バナー用 canvas context の取得に失敗しました");
  }

  cx.fillStyle = "#111820";
  cx.fillRect(0, 0, c.width, c.height);
  cx.strokeStyle = "#ffb703";
  cx.lineWidth = 8;
  cx.strokeRect(6, 6, c.width - 12, c.height - 12);
  cx.fillStyle = "#f4f4f4";
  cx.font = "bold 46px Arial";
  cx.textAlign = "center";
  cx.textBaseline = "middle";
  cx.fillText(text, c.width / 2, c.height / 2);

  const tex = new THREE.CanvasTexture(c);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4.5),
    new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  scene.add(mesh);
  return mesh;
}

createBanner("BATTLE FOR THE LINE", 0, 8.5, -39.6, 0);
createBanner("15 VS 15", 0, 8.5, 39.6, Math.PI);

// ================= PLAYERS =================
type PlayerParts = {
  group: THREE.Group;
  head: THREE.Mesh;
};

const allPlayers: PlayerParts[] = [];

function createPlayer(
  team: "red" | "blue",
  x: number,
  z: number,
  rotY = 0,
  armLift = 0,
  lean = 0,
): PlayerParts {
  const jerseyColor = team === "red" ? 0xb43b31 : 0x2d64c6;
  const shortsColor = team === "red" ? 0xf0f0f0 : 0x1e3d74;
  const sockColor = team === "red" ? 0xffffff : 0x162848;
  const skinColor = 0xe2b188;

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;
  group.rotation.z = lean;

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.26, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: jerseyColor, roughness: 0.75 }),
  );
  torso.position.y = 1.45;
  torso.castShadow = true;
  group.add(torso);

  const hips = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.25, 0.28, 10),
    new THREE.MeshStandardMaterial({ color: shortsColor, roughness: 0.8 }),
  );
  hips.position.y = 1.0;
  hips.castShadow = true;
  group.add(hips);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 14, 12),
    new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.8 }),
  );
  head.position.y = 1.95;
  head.castShadow = true;
  group.add(head);

  [-0.13, 0.13].forEach((lx, i) => {
    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.1, 0.48, 8),
      new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.8 }),
    );
    upper.position.set(lx, 0.72, 0);
    upper.rotation.z = i === 0 ? 0.04 : -0.04;
    upper.castShadow = true;
    group.add(upper);

    const lower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.08, 0.46, 8),
      new THREE.MeshStandardMaterial({ color: sockColor, roughness: 0.8 }),
    );
    lower.position.set(lx, 0.28, 0.02);
    lower.castShadow = true;
    group.add(lower);
  });

  [-0.34, 0.34].forEach((ax, i) => {
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.065, 0.72, 8),
      new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7 }),
    );
    arm.position.set(ax, 1.55, 0);
    arm.rotation.z = i === 0 ? 0.45 - armLift : -0.45 + armLift;
    arm.rotation.x = i === 0 ? 0.2 : -0.2;
    arm.castShadow = true;
    group.add(arm);
  });

  scene.add(group);

  const parts = { group, head };
  allPlayers.push(parts);
  return parts;
}

// スクショっぽく左ゴール前に密集配置
const clusterRed = [
  [-36, -5],
  [-35, -1.8],
  [-33.2, 1.2],
  [-31.5, 3.5],
  [-34.5, 5.4],
  [-28.8, -0.2],
  [-27.8, 4.5],
  [-25.2, 8.5],
  [-22, 12.8],
  [-18, 16.8],
];

clusterRed.forEach(([x, z], i) => {
  createPlayer("red", x, z, -Math.PI / 2, i % 2 === 0 ? 0.1 : 0, -0.04);
});

const clusterBlue = [
  [-40.5, -0.8],
  [-39.2, 1.8],
  [-38.4, 4.4],
  [-36.8, 7.0],
  [-34.8, 9.2],
  [-29.6, 12.8],
  [-23.8, 19.6],
  [-14.2, 27.2],
];

clusterBlue.forEach(([x, z], i) => {
  createPlayer("blue", x, z, Math.PI / 2, i % 2 === 0 ? 0.05 : 0.12, 0.02);
});

// 左タッチライン付近の選手
createPlayer("blue", -46.5, -15.2, Math.PI / 2);
createPlayer("blue", -43.2, -11.8, Math.PI / 2);
createPlayer("red", -50.2, -13.8, -Math.PI / 2);
createPlayer("red", -42.0, -8.6, -Math.PI / 2);

// 奥側に散らした選手
createPlayer("red", -8, 12, -Math.PI / 2);
createPlayer("red", 4, 20, -Math.PI / 2);
createPlayer("red", 10, 4, -Math.PI / 2);
createPlayer("blue", 8, 30, Math.PI / 2);
createPlayer("blue", 20, 14, Math.PI / 2);
createPlayer("blue", 28, 30, Math.PI / 2);

// ================= BALL =================
const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.3, 18, 16),
  new THREE.MeshStandardMaterial({
    color: 0x8a4f28,
    roughness: 0.65,
  }),
);
ball.scale.set(1.35, 0.85, 0.85);
ball.position.set(-39.5, 0.8, 2.0);
ball.rotation.set(0.3, 0.2, 0.5);
ball.castShadow = true;
scene.add(ball);

const lace = new THREE.Mesh(
  new THREE.BoxGeometry(0.42, 0.03, 0.05),
  new THREE.MeshStandardMaterial({ color: 0xffffff }),
);
lace.position.copy(ball.position);
lace.position.y += 0.1;
lace.rotation.copy(ball.rotation);
scene.add(lace);

// ================= AMBIENT PARTICLES =================
const ambientParticles = new THREE.Group();
scene.add(ambientParticles);

for (let i = 0; i < 70; i++) {
  const p = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshBasicMaterial({
      color: 0xdde7ff,
      transparent: true,
      opacity: 0.16,
    }),
  );
  p.position.set(
    (Math.random() - 0.5) * 180,
    10 + Math.random() * 55,
    (Math.random() - 0.5) * 120,
  );
  ambientParticles.add(p);
}

// ================= SCORE =================
let redScore = 5;
let blueScore = 0;

function updateScore(): void {
  if (redScoreEl) redScoreEl.textContent = String(redScore);
  if (blueScoreEl) blueScoreEl.textContent = String(blueScore);
}

function showTry(): void {
  if (!tryFlashEl) return;
  tryFlashEl.style.display = "block";
}

updateScore();
showTry();

// ================= ANIMATION =================
const clock = new THREE.Clock();

function animate(): void {
  requestAnimationFrame(animate);

  const t = clock.getElapsedTime();

  controls.update();

  flagMeshes.forEach((flag, i) => {
    flag.rotation.y = Math.sin(t * 3 + i * 0.6) * 0.45;
    flag.rotation.x = Math.sin(t * 4 + i * 0.35) * 0.08;
  });

  allPlayers.forEach((p, i) => {
    const bob = Math.max(0, Math.sin(t * 2.2 + i * 0.45) * 0.025);
    p.group.position.y = bob;
    p.head.rotation.y = Math.sin(t * 1.6 + i * 0.2) * 0.08;
  });

  ball.rotation.z += 0.01;
  lace.rotation.z += 0.01;

  ambientParticles.children.forEach((obj, i) => {
    obj.position.y += 0.01 + (i % 4) * 0.002;
    if (obj.position.y > 72) obj.position.y = 10;
  });

  renderer.render(scene, camera);
}

// ================= RESIZE =================
window.addEventListener("resize", () => {
  camera.aspect = mount.clientWidth / mount.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// ================= START =================
loading.style.display = "none";
animate();
