// game.js — V12.4 (Chế độ Máy Tính & Điện Thoại | Ngôi Trường Ma Ám | Đồ Tể Trần Bình & Độ Mixi)
'use strict';

// ============================================================
// SECTION 0 — NHÂN VẬT & CẤU HÌNH (Tự điền tên ảnh vào file: '' bên dưới)
// ============================================================
const CHARACTERS = [
  { id: 'tranbinh', name: 'Đồ Tể Trần Bình', shortName: 'Bình', file: 'tranbinh.png.png', fallbacks: ['tranbinh.png', 'tranbinh.jpg'], role: 'Boss' },
  { id: 'domixi',   name: 'Độ Mixi',         shortName: 'Mixi', file: 'domixi.png.png', fallbacks: ['domixi.png', 'domixi.jpg'], role: 'Boss' },
  { id: 'quy',   name: 'Quý',   file: 'quy.png.png',   fallbacks: ['quy.png', 'quy.jpg'],     role: 'Học sinh' },
  { id: 'tinh',  name: 'Tình',  file: 'tinh.png.png',  fallbacks: ['tinh.png', 'tinh.jpg'],   role: 'Học sinh' },
  { id: 'nhien', name: 'Nhiên', file: 'nhien.png.png', fallbacks: ['nhien.png', 'nhien.jpg'], role: 'Học sinh' },
  { id: 'thach', name: 'Thạch', file: 'thach.png.png', fallbacks: ['thach.png', 'thach.jpg'], role: 'Học sinh' },
  { id: 'huan',  name: 'Huấn',  file: 'huan.png.png',  fallbacks: ['huan.png', 'huan.jpg'],   role: 'Học sinh' },
  { id: 'vu',    name: 'Vũ',    file: 'vu.png.png',    fallbacks: ['vu.png', 'vu.jpg'],       role: 'Học sinh / Cảnh 2' }
];

const avatarData = {};
CHARACTERS.forEach(c => { avatarData[c.id] = c.file; });

let controlMode = 'pc';
// BẢNG CHỈNH TỐC ĐỘ RIÊNG CHO MÁY TÍNH & ĐIỆN THOẠI (Sửa số trực tiếp tại đây)
const SPEED_CONFIG = {
  pc: {
    playerWalk: 11.0,  playerSprint: 14.5, // Tốc độ người chơi (đi / chạy)
    bossPatrol: 6.2,   bossChase: 8.4,     // Tốc độ Trần Bình & Độ Mixi (tuần / đuổi)
    guard: 4.6,                            // Tốc độ 5 Bảo vệ
    ghostPatrol: 7.6,  ghostChase: 11.8    // Tốc độ 7 Hồn ma (bay tuần / đuổi)
  },
  mobile: {
    playerWalk: 13.5,  playerSprint: 17.5, // Điện thoại: người chơi chạy nhanh hơn một xíu
    bossPatrol: 6.0,   bossChase: 7.8,     // Điện thoại: 2 Boss chậm lại để dễ né
    guard: 3.6,                            // Điện thoại: Bảo vệ chậm lại
    ghostPatrol: 5.8,  ghostChase: 9.0     // Điện thoại: Hồn ma chậm lại
  }
};
let gameState = 'MENU', sceneIndex = 1, _animStarted = false, _lastDlgAt = 0;
let scene, camera, renderer, clock, flashlight, handGroup, batonMesh, flashlightMesh, flashlightOn = true;

// Trạng thái điều khiển cảm ứng (Mobile)
const joyVec = { x: 0, y: 0 };
let joyTouchId = null, lookTouchId = null, lastLookX = 0, lastLookY = 0;
let mobSprintOn = false, _mobileBound = false;

const player = {
  pos: new THREE.Vector3(0, 1.7, 70), vel: new THREE.Vector3(),
  eyeHeight: 1.7, onGround: true, yaw: 0, pitch: 0,
  walkSpeed: 11, sprintSpeed: 14.5, jumpForce: 7.8, gravity: 21.0,
  stamina: 100, crouching: false, hasBaton: false, batonCooldown: 0, pickupBoostTimer: 0,
  inventory: { card: false, warehouse: false, bolt: false, battery: false, gas: false, tankkey: false, shell: false, acid: false },
  pcUnlocked: false, knowsClockTowerCode: false, knowsPassword: false, visitedMedbay: false,
  checkpoint: new THREE.Vector3(0, 9.7, -25)
};

const inputState = { forward: false, backward: false, left: false, right: false, sprint: false, jump: false, interact: false };
let bossGroup, viceBossGroup, tankGroup, mainGateMesh, nukeMesh = null, mushroomCloudMesh = null, redButtonGroup = null;
let endingMissiles = [], endingNuke = null, sacrificeMissiles = [], sacrificeNukes = [];
let endingMissilesSpawned = false, endingNukeSpawned = false, endingExplosionTriggered = false, sacrificeNukesSpawned = false;

const bossAI = {
  pos: new THREE.Vector3(0, 0, 15), state: 'PATROL', stunTimer: 0, targetPoint: new THREE.Vector3(), clapCooldown: 0, walkCycle: 0,
  waypoints: [
    new THREE.Vector3(0, 0, 22), new THREE.Vector3(-34, 0, 18), new THREE.Vector3(34, 0, 18),
    new THREE.Vector3(-34, 0, -4), new THREE.Vector3(34, 0, -4), new THREE.Vector3(-22, 0, -16),
    new THREE.Vector3(22, 0, -16), new THREE.Vector3(33.0, 0, -20.5), new THREE.Vector3(33.0, 4, -29.8),
    new THREE.Vector3(-15, 4, -24), new THREE.Vector3(-33.0, 4, -20.5), new THREE.Vector3(-33.0, 8, -29.8),
    new THREE.Vector3(0, 8, -24), new THREE.Vector3(0, 0, -42)
  ]
};

const viceBossAI = {
  pos: new THREE.Vector3(60, 0, 60), state: 'PATROL', stunTimer: 0, targetPoint: new THREE.Vector3(60, 0, 60), clapCooldown: 0, walkCycle: 0,
  waypoints: [
    new THREE.Vector3(0, 0, 55), new THREE.Vector3(-50, 0, 90), new THREE.Vector3(50, 0, 90),
    new THREE.Vector3(-95, 0, -80), new THREE.Vector3(95, 0, 80), new THREE.Vector3(-90, 0, 20),
    new THREE.Vector3(90, 0, 20), new THREE.Vector3(0, 0, -50), new THREE.Vector3(-90, 0, 70), new THREE.Vector3(90, 0, -90)
  ]
};

const bossV9 = {
  state: 'PATROL', lostSightTimer: 0, searchTimer: 0, clapCooldown: 0, walkCycle: 0, stunTimer: 0,
  lastKnownPos: new THREE.Vector3(), lastKnownValid: false, stuckTimer: 0, lastSprintNoise: 0,
  prevPos: new THREE.Vector3(), speedBoostActive: false, pickupBoostTimer: 0, lastLoSAt: 0, lastCanSee: false
};

const viceBossV11 = {
  state: 'PATROL', lostSightTimer: 0, searchTimer: 0, clapCooldown: 0, walkCycle: 0, stunTimer: 0,
  lastKnownPos: new THREE.Vector3(), lastKnownValid: false, stuckTimer: 0, lastSprintNoise: 0,
  prevPos: new THREE.Vector3(), speedBoostActive: false, pickupBoostTimer: 0, lastLoSAt: 0, lastCanSee: false
};

const npcs = {}, ghosts = [], interactables = [], minionGhosts = [], securityGuards = [];
const sacrificeCutscene = { active: false, time: 0, shakeTime: 0, shakeIntensity: 0, nukeSpawned: false, explosionTriggered: false, mushroomSpawned: false, endShown: false, ritualStarted: false, missilesSpawned: false };
const endingCutscene = { active: false, time: 0, shakeTime: 0, shakeIntensity: 0, doorBurst: false, collision: false, bossLanded: false, viceCollision: false, viceLanded: false, buttonPressed: false, gateBroken: false, endShown: false, cloudsShown: false, bossVel: new THREE.Vector3(), bossAngular: new THREE.Vector3(), viceVel: new THREE.Vector3(), viceAngular: new THREE.Vector3() };

function _safeSound(fn, fb, arg) {
  if (typeof soundEngine === 'undefined') return;
  if (typeof soundEngine[fn] === 'function') soundEngine[fn](arg);
  else if (fb && typeof soundEngine[fb] === 'function') soundEngine[fb](arg);
}
function getShortLabel(char) { return char.shortName || char.name.split(' ').pop(); }

// ============================================================
// SECTION 1 — CHẾ ĐỘ MÁY TÍNH / ĐIỆN THOẠI & CẢM ỨNG
// ============================================================
  function selectControlMode(mode) {
  controlMode = mode === 'mobile' ? 'mobile' : 'pc';
  const cfg = SPEED_CONFIG[controlMode];
  player.walkSpeed = cfg.playerWalk;
  player.sprintSpeed = cfg.playerSprint;
  document.getElementById('btn-pc')?.classList.toggle('active', controlMode === 'pc');
  document.getElementById('btn-mobile')?.classList.toggle('active', controlMode === 'mobile');
  document.body.classList.toggle('mobile-mode', controlMode === 'mobile');

  const guide = document.getElementById('controls-guide');
  if (guide) {
    guide.innerHTML = controlMode === 'mobile'
      ? '<span><b>Joystick Trái:</b> Di chuyển</span><span><b>Vuốt Màn Hình:</b> Xoay góc nhìn</span><span><b>E:</b> Tương tác</span><span><b>⚡:</b> Dùi cui điện</span><span><b>🔦:</b> Đèn pin</span>'
      : '<span><b>WASD:</b> Di chuyển</span><span><b>Shift:</b> Chạy nhanh</span><span><b>Space:</b> Nhảy / Qua thoại</span><span><b>C:</b> Cúi êm</span><span><b>E:</b> Tương tác</span><span><b>Chuột Trái/Phải:</b> Dùi cui điện</span><span><b>F:</b> Đèn pin</span>';
  }
  syncMobileControlsVisibility();
}

function resetTouchState() {
  joyTouchId = null; lookTouchId = null;
  joyVec.x = 0; joyVec.y = 0;
  mobSprintOn = false;
  inputState.jump = false; inputState.interact = false;
  const knob = document.getElementById('joy-knob');
  if (knob) knob.style.transform = 'translate(0px, 0px)';
  document.getElementById('mob-sprint')?.classList.remove('active');
}

function syncMobileControlsVisibility() {
  const wrap = document.getElementById('mobile-controls');
  if (!wrap) return;
  const modalClosed = document.getElementById('computer-modal')?.classList.contains('hidden') !== false;
  const inPlay = (gameState === 'SCENE2_PLAY' || gameState === 'SCENE5_PLAY');
  const show = (controlMode === 'mobile') && inPlay && modalClosed;
  wrap.classList.toggle('hidden', !show);
  if (!show) resetTouchState();

  const skip2 = document.getElementById('mob-skip2');
  if (skip2) skip2.classList.toggle('hidden', gameState !== 'SCENE2_PLAY');
  const mobBaton = document.getElementById('mob-baton');
  if (mobBaton) mobBaton.classList.toggle('hidden', gameState !== 'SCENE5_PLAY');
}

function initMobileControls() {
  if (_mobileBound) return;
  _mobileBound = true;

  const joyZone = document.getElementById('joy-zone');
  const joyKnob = document.getElementById('joy-knob');
  const canvas = document.getElementById('game-canvas');
  const MAX_R = 44;

  function updateJoy(touch) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let dx = touch.clientX - cx, dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_R) { dx = (dx / dist) * MAX_R; dy = (dy / dist) * MAX_R; }
    joyVec.x = dx / MAX_R;
    joyVec.y = dy / MAX_R;
    if (joyKnob) joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  if (joyZone) {
    joyZone.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation();
      if (joyTouchId === null && e.changedTouches.length > 0) {
        joyTouchId = e.changedTouches[0].identifier;
        updateJoy(e.changedTouches[0]);
      }
    }, { passive: false });

    joyZone.addEventListener('touchmove', e => {
      e.preventDefault(); e.stopPropagation();
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) { updateJoy(t); break; }
      }
    }, { passive: false });

    const endJoy = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          joyTouchId = null; joyVec.x = 0; joyVec.y = 0;
          if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
          break;
        }
      }
    };
    joyZone.addEventListener('touchend', endJoy, { passive: false });
    joyZone.addEventListener('touchcancel', endJoy, { passive: false });
  }

  // Vuốt trên canvas để xoay góc nhìn 3D (hoạt động song song với Joystick)
  if (canvas) {
    canvas.addEventListener('touchstart', e => {
      if (controlMode !== 'mobile') return;
      if (gameState === 'CUTSCENE') { e.preventDefault(); advanceDialogue(); return; }
      if (gameState !== 'SCENE2_PLAY' && gameState !== 'SCENE5_PLAY') return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== joyTouchId && lookTouchId === null) {
          lookTouchId = t.identifier;
          lastLookX = t.clientX; lastLookY = t.clientY;
          break;
        }
      }
    }, { passive: false });

    canvas.addEventListener('touchmove', e => {
      if (controlMode !== 'mobile' || lookTouchId === null) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) {
          const dx = t.clientX - lastLookX, dy = t.clientY - lastLookY;
          lastLookX = t.clientX; lastLookY = t.clientY;
          player.yaw -= dx * 0.0052;
          player.pitch = THREE.MathUtils.clamp(player.pitch - dy * 0.0044, -1.2, 1.2);
          break;
        }
      }
    }, { passive: false });

    const endLook = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookTouchId) { lookTouchId = null; break; }
      }
    };
    canvas.addEventListener('touchend', endLook, { passive: false });
    canvas.addEventListener('touchcancel', endLook, { passive: false });
  }

  const bindTap = (id, onDown, onUp) => {
    const el = document.getElementById(id); if (!el) return;
    el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); if (onDown) onDown(el); }, { passive: false });
    if (onUp) {
      el.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); onUp(el); }, { passive: false });
      el.addEventListener('touchcancel', e => { e.preventDefault(); onUp(el); }, { passive: false });
    }
  };

  bindTap('mob-jump', () => { inputState.jump = true; }, () => { inputState.jump = false; });
  bindTap('mob-use', () => { inputState.interact = true; }, () => { inputState.interact = false; });
  bindTap('mob-baton', () => { useStunBaton(); });
  bindTap('mob-crouch', el => { player.crouching = !player.crouching; el.classList.toggle('active', player.crouching); });
  bindTap('mob-sprint', el => { mobSprintOn = !mobSprintOn; el.classList.toggle('active', mobSprintOn); });
  bindTap('mob-flash', el => {
    if (!flashlight) return;
    flashlightOn = !flashlightOn;
    flashlight.intensity = flashlightOn ? 2.2 : 0;
    el.classList.toggle('active', !flashlightOn);
  });
  bindTap('mob-skip2', () => { if (gameState === 'SCENE2_PLAY') startScene3(); });
}

// ============================================================
// SECTION 2 — TEXTURES
// ============================================================
function makeCanvasTexture(w, h, drawFn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (rx > 1 || ry > 1) { tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry); }
  return tex;
}

const TEX = {};
function initProceduralTextures() {
  TEX.yard = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#141b29'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#090d16'; ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, 62, 62); ctx.strokeRect(65, 1, 62, 62); ctx.strokeRect(1, 65, 62, 62); ctx.strokeRect(65, 65, 62, 62);
  }, 90, 90);
  TEX.wallWindow = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#785a3a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f3a36'; ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = '#0b1120'; ctx.fillRect(48, 36, 160, 110);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(54, 42, 70, 98); ctx.fillRect(132, 42, 70, 98);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4; ctx.strokeRect(48, 36, 160, 110);
  }, 12, 1);
  TEX.wallSolid = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#785a3a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f3a36'; ctx.fillRect(0, h * 0.72, w, h * 0.28);
  }, 4, 1);
  TEX.court = makeCanvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#064e3b'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5; ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.beginPath(); ctx.moveTo(12, h / 2); ctx.lineTo(w - 12, h / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 38, 0, Math.PI * 2); ctx.stroke();
  });
  TEX.track = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c2411'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
    for (let y = 20; y < h; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  });
  TEX.camo = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#365314'; ctx.fillRect(0, 0, w, h);
    ['#1a2e05', '#4d7c0f', '#3f3f46', '#713f12'].forEach(col => {
      for (let i = 0; i < 4; i++) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(Math.random() * w, Math.random() * h, 18, 12, Math.random() * Math.PI, 0, Math.PI * 2); ctx.fill(); }
    });
  }, 2, 2);
  TEX.pcScreen = makeCanvasTexture(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#22c55e'; ctx.font = 'bold 16px monospace'; ctx.fillText('> HAUNTED_SYS_CORE', 14, 34);
    ctx.fillStyle = '#38bdf8'; ctx.fillText('> STATUS: LOCKED', 14, 62);
    ctx.fillStyle = '#facc15'; ctx.fillText('> AUTH REQUIRED', 14, 90);
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
  });
}

// ============================================================
// SECTION 3 — COLLIDERS & NO-CLIP PHYSICS
// ============================================================
const colliders = [], doorMeshes = {};
function addAABB(cx, cz, hx, hz, minY, maxY, doorId) {
  const b = { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz, minY, maxY };
  if (doorId) b.doorId = doorId;
  colliders.push(b);
}
function addLockedDoorAABB(id, cx, cz, hx, hz, minY, maxY) { addAABB(cx, cz, hx, hz, minY, maxY, id); }
function unlockDoorAABB(id) {
  for (let i = colliders.length - 1; i >= 0; i--) if (colliders[i].doorId === id) colliders.splice(i, 1);
  if (doorMeshes[id]) { doorMeshes[id].visible = false; doorMeshes[id].matrixAutoUpdate = false; }
}
function freezeMesh(m) { m.matrixAutoUpdate = false; m.updateMatrix(); return m; }
function markDynamic(o) { (o.userData || (o.userData = {})).dynamic = true; return o; }
function freezeStaticMatrices() {
  scene.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    let p = o; while (p && p !== scene) { if (p.userData && p.userData.dynamic) return; p = p.parent; }
    o.matrixAutoUpdate = false; o.updateMatrix();
  });
}

function _resolveAABBPass(pos, r, feetY, headY) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (headY < c.minY || feetY > c.maxY) continue;
      if (pos.x + r <= c.minX || pos.x - r >= c.maxX || pos.z + r <= c.minZ || pos.z - r >= c.maxZ) continue;
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX)), cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - cx, dz = pos.z - cz, dSq = dx * dx + dz * dz;
      if (dSq > 1e-4) {
        const d = Math.sqrt(dSq); if (d < r) { const k = (r - d) / d; pos.x += dx * k; pos.z += dz * k; }
      } else {
        const dL = pos.x - c.minX + r, dR = c.maxX - pos.x + r, dT = pos.z - c.minZ + r, dB = c.maxZ - pos.z + r;
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) pos.x = c.minX - r; else if (m === dR) pos.x = c.maxX + r; else if (m === dT) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
      }
    }
  }
}
function resolvePlayerCollisions(pos, eyeH) { _resolveAABBPass(pos, 0.35, pos.y - eyeH + 0.2, pos.y); }
function moveEntityNoClip(pos, mx, mz, r) {
  const dist = Math.hypot(mx, mz); if (dist < 1e-5) return;
  const steps = Math.max(1, Math.ceil(dist / 0.12)), sx = mx / steps, sz = mz / steps;
  for (let s = 0; s < steps; s++) {
    pos.x += sx; _resolveAABBPass(pos, r, pos.y + 0.25, pos.y + 1.7);
    pos.z += sz; _resolveAABBPass(pos, r, pos.y + 0.25, pos.y + 1.7);
  }
}

// ============================================================
// SECTION 4 — MẬT MÃ, ÂM THANH & LOS
// ============================================================
const PASSWORD_OPTIONS = [
  { code: '1995', clue: 'Năm ngôi trường bị bỏ hoang — Bảng Tin Cổ' },
  { code: '2009', clue: 'Năm xảy ra vụ mất tích — Sổ Nhật Ký' },
  { code: '1905', clue: 'Năm xây dựng khu nhà cũ — Bảng Đồng Tháp Chuông' },
  { code: '2026', clue: 'Năm phong ấn khu nhà hoang — Căng Tin Hoang' }
];
const activePassword = PASSWORD_OPTIONS[Math.floor(Math.random() * PASSWORD_OPTIONS.length)];
const secretRooms = { basement: { unlocked: false, code: '2580' }, chemLab: { unlocked: false }, clockTower: { unlocked: false, code: '4711' } };
const discoveredCodes = { clockTower: false, basement: false, pc: false };

function addDiscoveredCode(key) {
  if (discoveredCodes[key]) return;
  discoveredCodes[key] = true;
  const el = document.getElementById('code-notes-content'); if (!el) return;
  const arr = [];
  if (discoveredCodes.clockTower) arr.push(`🔓 Tháp Đồng Hồ: <b>${secretRooms.clockTower.code}</b>`);
  if (discoveredCodes.basement) arr.push(`🔓 Hầm Trú Ẩn: <b>${secretRooms.basement.code}</b>`);
  if (discoveredCodes.pc) arr.push(`💻 Máy Tính Chủ: <b>${activePassword.code}</b>`);
  el.innerHTML = arr.map(e => `<div style="margin:3px 0;">${e}</div>`).join(''); el.style.color = '#e2e8f0';
}

const _v9NoiseQueue = [], _v9RayFrom = new THREE.Vector3(), _v9RayDir = new THREE.Vector3(), _v9BossFwd = new THREE.Vector3();
function emitNoise(pos, radius, label) { _v9NoiseQueue.push({ x: pos.x, y: pos.y, z: pos.z, radius, label, t: (clock && clock.elapsedTime) || 0 }); if (_v9NoiseQueue.length > 40) _v9NoiseQueue.shift(); }

function _v9RayHitsAABB(ox, oy, oz, dx, dy, dz, maxT, c) {
  let tmin = 0, tmax = maxT;
  const check = (o, d, mn, mx) => {
    if (Math.abs(d) < 1e-8) return !(o < mn || o > mx);
    let t1 = (mn - o) / d, t2 = (mx - o) / d; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); return tmin <= tmax;
  };
  return check(ox, dx, c.minX, c.maxX) && check(oy, dy, c.minY, c.maxY) && check(oz, dz, c.minZ, c.maxZ) && tmax > 0 && tmin < maxT;
}
function _v9HasLineOfSight(fromPos, toPos, eyeH) {
  _v9RayFrom.set(fromPos.x, fromPos.y + 1.55, fromPos.z);
  _v9RayDir.set(toPos.x - _v9RayFrom.x, (toPos.y - eyeH * 0.3) - _v9RayFrom.y, toPos.z - _v9RayFrom.z);
  const dist = _v9RayDir.length(); if (dist < 0.01) return true;
  _v9RayDir.multiplyScalar(1 / dist);
  for (let i = 0; i < colliders.length; i++) if (_v9RayHitsAABB(_v9RayFrom.x, _v9RayFrom.y, _v9RayFrom.z, _v9RayDir.x, _v9RayDir.y, _v9RayDir.z, dist, colliders[i])) return false;
  return true;
}
function _isInConeYaw(obj, fromPos, toPos, fovDeg, maxDist) {
  const dx = toPos.x - fromPos.x, dz = toPos.z - fromPos.z, dist = Math.hypot(dx, dz);
  if (dist > maxDist) return false; if (dist < 0.01) return true;
  _v9BossFwd.set(0, 0, 1).applyQuaternion(obj.quaternion);
  return ((dx * _v9BossFwd.x + dz * _v9BossFwd.z) / dist) >= Math.cos((fovDeg * Math.PI / 180) * 0.5);
}
function _lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

function revealPlayerToBosses() {
  [bossV9, viceBossV11].forEach(b => { b.state = 'CHASE'; b.lastKnownPos.copy(player.pos); b.lastKnownValid = true; b.pickupBoostTimer = 1.5; b.lostSightTimer = 0; b.searchTimer = 0; });
}
function emitPickupEvent(pos, label) { emitNoise(pos, 60, label); revealPlayerToBosses(); showToast('⚠️ LỘ VỊ TRÍ! Đồ Tể Trần Bình & Độ Mixi đang bức tốc lao tới!'); }

// ============================================================
// SECTION 5 & 6 — DYNAMIC HUD & MENU
// ============================================================
function buildBatonCooldownUI() {
  if (document.getElementById('baton-cooldown-ui')) return;
  const el = document.createElement('div'); el.id = 'baton-cooldown-ui';
  el.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:50;background:rgba(7,12,24,0.92);border:2px solid #22c55e;border-radius:10px;padding:10px 14px;min-width:260px;font-family:monospace;font-size:13px;pointer-events:none;box-shadow:0 4px 20px rgba(0,0,0,0.5);';
  el.innerHTML = `<div id="baton-status-text" style="font-weight:bold;margin-bottom:8px;color:#22c55e;">⚡ DÙI CUI ĐIỆN: SẴN SÀNG [Chuột Phải]</div><div style="height:10px;background:#1e293b;border-radius:5px;overflow:hidden;border:1px solid #334155;"><div id="baton-progress" style="height:100%;width:100%;background:#22c55e;transition:width 0.1s linear;"></div></div>`;
  document.body.appendChild(el);
}
function updateBatonUI() {
  const st = document.getElementById('baton-status-text'), pr = document.getElementById('baton-progress');
  const mobBtn = document.getElementById('mob-baton');
  if (mobBtn) {
    if (!player.hasBaton) { mobBtn.textContent = '🔒'; mobBtn.style.opacity = '0.45'; }
    else if (player.batonCooldown <= 0) { mobBtn.textContent = '⚡'; mobBtn.style.opacity = '1'; }
    else { mobBtn.textContent = Math.ceil(player.batonCooldown) + 's'; mobBtn.style.opacity = '0.65'; }
  }
  if (!st || !pr) return;
  if (!player.hasBaton) { st.textContent = '⚡ CHƯA CÓ DÙI CUI (Phòng Quản Trị Lầu 2)'; st.style.color = '#94a3b8'; pr.style.width = '0%'; return; }
  if (player.batonCooldown <= 0) { st.textContent = '⚡ DÙI CUI ĐIỆN: SẴN SÀNG [Chuột Phải]'; st.style.color = '#22c55e'; pr.style.width = '100%'; pr.style.background = '#22c55e'; }
  else { const pct = ((30 - player.batonCooldown) / 30) * 100; st.textContent = `⚡ ĐANG SẠC: ${player.batonCooldown.toFixed(1)}s`; st.style.color = player.batonCooldown > 15 ? '#dc2626' : '#facc15'; pr.style.width = pct + '%'; pr.style.background = st.style.color; }
}
function buildCodeNotesUI() {
  if (document.getElementById('code-notes-ui')) return;
  const el = document.createElement('div'); el.id = 'code-notes-ui';
  el.style.cssText = 'position:fixed;top:115px;left:14px;z-index:50;background:rgba(7,12,24,0.92);border:2px solid #facc15;border-radius:10px;padding:10px 14px;max-width:270px;font-family:monospace;font-size:12px;pointer-events:none;box-shadow:0 4px 20px rgba(0,0,0,0.5);';
  el.innerHTML = `<div style="font-weight:bold;margin-bottom:6px;color:#fde047;">📋 MANH MỐI &amp; MẬT MÃ</div><div id="code-notes-content" style="color:#94a3b8;line-height:1.5;">Chưa tìm thấy mật mã nào...</div>`;
  document.body.appendChild(el);
}
function buildGhostCountdownUI() {
  if (document.getElementById('ghost-countdown-ui')) return;
  const el = document.createElement('div'); el.id = 'ghost-countdown-ui';
  el.style.cssText = 'display:none;position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:60;background:rgba(30,0,40,0.92);border:3px solid #a855f7;border-radius:14px;padding:14px 22px;font-family:monospace;font-size:19px;font-weight:bold;color:#e9d5ff;text-align:center;box-shadow:0 0 40px rgba(168,85,247,0.85);pointer-events:none;letter-spacing:1px;';
  el.innerHTML = `👻 ĐANG BỊ BÓNG MA NHẬP: <span id="ghost-countdown-value">2.0s</span>`;
  document.body.appendChild(el);
}
function updateGhostCountdownUI() {
  const el = document.getElementById('ghost-countdown-ui'), val = document.getElementById('ghost-countdown-value'); if (!el || !val) return;
  const att = minionGhosts.find(m => m.attachedToPlayer);
  if (att) { el.style.display = 'block'; val.textContent = Math.max(0, att.attachTimer).toFixed(1) + 's'; el.style.borderColor = att.attachTimer < 1.0 ? '#dc2626' : '#a855f7'; }
  else el.style.display = 'none';
}
function updateObjective() {
  const el = document.getElementById('objective-text'); if (!el) return;
  if (!player.visitedMedbay && !player.inventory.acid) { el.textContent = 'Bước 1: Sang hướng Đông vào Phòng Y Tế Hoang lấy Axit & xem Sổ Bệnh Án.'; return; }
  if (player.inventory.acid && !player.knowsClockTowerCode) { el.textContent = 'Bước 2: Đọc Sổ Bệnh Án trong Phòng Y Tế lấy mật mã Tháp Đồng Hồ.'; return; }
  if (!secretRooms.chemLab.unlocked && !secretRooms.clockTower.unlocked) { el.textContent = 'Bước 3: Tới PTN Hóa Học (Tây Nam) dùng Axit phá khóa, hoặc tới Tháp Đồng Hồ (Đông Bắc).'; return; }
  if (!player.knowsPassword && !player.pcUnlocked) { el.textContent = 'Bước 4: Đọc Sổ Nhật Ký trong Tháp Đồng Hồ lấy mật khẩu Máy Tính Chủ.'; return; }
  if (!player.pcUnlocked) { el.textContent = 'Bước 5: Lên Lầu 3 (Phòng Máy Hoang) nhập mật khẩu vào Máy Tính Chủ.'; return; }
  if (!player.hasBaton) { el.textContent = 'Bước 6: Xuống Lầu 2 mở tủ Phòng Quản Trị lấy Dùi Cui Điện + Chìa Nhà Kho.'; return; }
  if (!player.inventory.bolt) { el.textContent = 'Bước 7: Đến Chòi Bảo Vệ Hoang lấy Kìm Cộng Lực.'; return; }
  if (!player.inventory.tankkey) { el.textContent = 'Bước 8: Đến Hội Trường Ma Ám (Tây) cắt xích lấy Chìa Khóa Xe Tăng.'; return; }
  const owned = [], missing = [];
  if (player.inventory.battery) owned.push('Bình Ắc Quy'); else missing.push('Bình Ắc Quy (Nhà Thi Đấu Đông)');
  if (player.inventory.gas) owned.push('Can Xăng'); else missing.push('Can Xăng (Khu Vệ Sinh Tây)');
  owned.push('Chìa Xe Tăng');
  el.textContent = missing.length > 0 ? `Linh kiện Xe Tăng [${owned.length}/3]: Đã có ${owned.join(', ')}. Còn thiếu: ${missing.join(', ')}.` : 'Bước cuối: Chạy ra Nhà Kho phía sau khu nhà hoang — Khởi động Xe Tăng!';
}

function loadImgWithFallback(imgEl, char, idx = 0) {
  const candidates = [char.file, ...(char.fallbacks || [])].filter(Boolean);
  if (idx >= candidates.length) {
    const bg = char.id === 'domixi' ? '%231e3a8a' : (char.id === 'tranbinh' ? '%237f1d1d' : '%231e293b');
    imgEl.src = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="${bg}"/><text x="50" y="57" font-size="22" fill="%23facc15" font-weight="bold" text-anchor="middle">${getShortLabel(char)}</text></svg>`;
    return;
  }
  imgEl.onerror = () => loadImgWithFallback(imgEl, char, idx + 1);
  imgEl.onload = () => { avatarData[char.id] = candidates[idx]; };
  imgEl.src = candidates[idx];
}
function initMenuAvatars() {
  const grid = document.getElementById('avatar-grid'); if (!grid) return;
  grid.innerHTML = '';
  CHARACTERS.forEach(char => {
    const card = document.createElement('div'); card.className = 'avatar-card'; card.title = 'Bấm để tự chèn ảnh từ máy';
    const img = document.createElement('img'); loadImgWithFallback(img, char, 0);
    const lbl = document.createElement('span'); lbl.textContent = getShortLabel(char);
    const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.style.display = 'none';
    fi.onchange = e => { const f = e.target.files[0]; if (f) { const u = URL.createObjectURL(f); avatarData[char.id] = u; img.src = u; } };
    card.onclick = () => fi.click();
    card.append(img, lbl, fi); grid.appendChild(card);
  });
}

// ============================================================
// SECTION 7 & 8 — THREE.JS, NHÂN VẬT 3D & 7 HỒN MA
// ============================================================
function initThreeJS() {
  if (renderer) return;
  initProceduralTextures();
  const canvas = document.getElementById('game-canvas');
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x070c18); scene.fog = new THREE.FogExp2(0x070c18, 0.006);
  camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 420); camera.up.set(0, 1, 0);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight); renderer.setPixelRatio(1); renderer.shadowMap.enabled = false;
  clock = new THREE.Clock();
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.2));
  const moonLight = new THREE.DirectionalLight(0xe0f2fe, 0.78); moonLight.position.set(35, 65, 45); scene.add(moonLight);

  flashlight = new THREE.SpotLight(0xfffbeb, 2.2, 60, Math.PI / 4.5, 0.5, 1);
  flashlight.position.set(0.25, -0.2, -0.2); flashlight.target.position.set(0, -0.3, -8);
  camera.add(flashlight); camera.add(flashlight.target);

  handGroup = new THREE.Group();
  flashlightMesh = new THREE.Group();
  const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.22, 10), new THREE.MeshLambertMaterial({ color: 0x0f172a })); fb.rotation.x = Math.PI / 2;
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.028, 0.04, 10), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); fl.rotation.x = Math.PI / 2; fl.position.z = -0.12;
  flashlightMesh.add(fb, fl); flashlightMesh.position.set(-0.34, -0.28, -0.45); handGroup.add(flashlightMesh);

  batonMesh = new THREE.Group();
  const bh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.32, 10), new THREE.MeshLambertMaterial({ color: 0x0a0a0a })); bh.rotation.x = Math.PI / 2;
  const bhd = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 10), new THREE.MeshLambertMaterial({ color: 0x1e293b })); bhd.rotation.x = Math.PI / 2; bhd.position.z = -0.22;
  const tipMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const bt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.06), tipMat); bt.position.z = -0.31;
  batonMesh.add(bh, bhd, bt); batonMesh.position.set(0.34, -0.26, -0.45); batonMesh.visible = false; batonMesh.userData.tipMat = tipMat;
  handGroup.add(batonMesh); camera.add(handGroup); scene.add(camera);

  const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 16), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); moon.position.set(-85, 95, -100); scene.add(moon);
  const starVerts = []; for (let i = 0; i < 400; i++) starVerts.push((Math.random() - 0.5) * 400, 45 + Math.random() * 100, (Math.random() - 0.5) * 400);
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.6 })));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshLambertMaterial({ map: TEX.yard })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const court = new THREE.Mesh(new THREE.BoxGeometry(20, 0.05, 34), new THREE.MeshLambertMaterial({ map: TEX.court })); court.position.set(0, 0.03, 14); scene.add(court);
  [-17, 17].forEach(gx => { const g = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.08, 34), new THREE.MeshLambertMaterial({ color: 0x14532d })); g.position.set(gx, 0.04, 14); scene.add(g); });

  buildSchoolWorld(); buildCharacters(); buildV10Expansion(); buildCampusDetail();
  initSecurityGuards(); setupInteractables(); freezeStaticMatrices(); initMobileControls();
  window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
}

function loadOvalCroppedFaceTexture(id) {
  const char = CHARACTERS.find(c => c.id === id) || { id, name: id, file: '', fallbacks: [] };
  const candidates = [avatarData[id], char.file, ...(char.fallbacks || [])].filter(Boolean);
  const tex = new THREE.Texture();
  function drawFallback() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const ctx = c.getContext('2d');
    ctx.save(); ctx.beginPath(); ctx.ellipse(128, 128, 96, 118, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = id === 'domixi' ? '#facc15' : (id === 'tranbinh' ? '#fca5a5' : '#f1c27d'); ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = id === 'domixi' ? '#1e3a8a' : '#0f172a'; ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(getShortLabel(char).toUpperCase(), 128, 128); ctx.restore(); tex.image = c; tex.needsUpdate = true;
  }
  function tryNext(i) {
    if (i >= candidates.length) { drawFallback(); return; }
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256; const ctx = c.getContext('2d');
      ctx.save(); ctx.beginPath(); ctx.ellipse(128, 128, 96, 118, 0, 0, Math.PI * 2); ctx.clip();
      const ms = Math.min(img.width, img.height); ctx.drawImage(img, (img.width - ms) / 2, (img.height - ms) / 2, ms, ms, 16, 6, 224, 244);
      const gr = ctx.createRadialGradient(128, 128, 72, 128, 128, 118); gr.addColorStop(0, 'rgba(241,194,125,0)'); gr.addColorStop(1, 'rgba(241,194,125,0.95)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 256); ctx.restore(); tex.image = c; tex.needsUpdate = true;
    };
    img.onerror = () => tryNext(i + 1); img.src = candidates[i];
  }
  tryNext(0); return tex;
}

function createHumanCharacter(id, opts) {
  const group = new THREE.Group(), { height, widthScale: ws, shirtColor, pantsColor, isBoss, isVice } = opts, s = height / 1.75;
  const skinM = new THREE.MeshLambertMaterial({ color: 0xf1c27d }), shirtM = new THREE.MeshLambertMaterial({ color: shirtColor }), pantsM = new THREE.MeshLambertMaterial({ color: pantsColor }), shoeM = new THREE.MeshLambertMaterial({ color: 0x090d16 }), hairM = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const accM = new THREE.MeshLambertMaterial({ color: isBoss ? 0xdc2626 : (isVice ? 0xfacc15 : 0x1d4ed8) });
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * ws, 0.17 * ws, 0.48 * s, 14), shirtM); chest.scale.z = 0.7; chest.position.y = 1.1 * s;
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.155 * ws, 0.17 * ws, 0.16 * s, 12), shirtM); waist.scale.z = 0.72; waist.position.y = 0.82 * s;
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * ws, 0.15 * ws, 0.2 * s, 12), pantsM); hip.scale.z = 0.72; hip.position.y = 0.68 * s;
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3 * s, 0.025), accM); tie.position.set(0, 1.15 * s, 0.14 * ws);
  group.add(chest, waist, hip, tie);

  const makeLeg = side => {
    const pv = new THREE.Group(); pv.position.set(side * 0.1 * ws, 0.68 * s, 0);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * ws, 0.055 * ws, 0.64 * s, 10), pantsM); l.position.y = -0.32 * s;
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.12 * ws, 0.09 * s, 0.24), shoeM); sh.position.set(0, -0.66 * s, 0.04);
    pv.add(l, sh); return pv;
  };
  const makeArm = side => {
    const pv = new THREE.Group(); pv.position.set(side * 0.22 * ws, 1.28 * s, 0);
    const u = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * ws, 0.048 * ws, 0.52 * s, 10), shirtM); u.position.y = -0.26 * s;
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.06 * ws, 0.1 * s, 0.05 * ws), skinM); hd.position.y = -0.56 * s;
    pv.add(u, hd); return pv;
  };
  const leftLeg = makeLeg(-1), rightLeg = makeLeg(1), leftArm = makeArm(-1), rightArm = makeArm(1);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1 * s, 10), skinM); neck.position.y = 1.37 * s;
  const headGroup = new THREE.Group(); headGroup.position.y = 1.55 * s;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), skinM); skull.scale.set(0.92, 1.1, 0.98);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.168, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairM); hair.scale.set(0.95, 1.12, 1.03); hair.rotation.x = -0.22; hair.position.set(0, 0.015, -0.01);
  const faceMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.153, 0.145, 0.24, 18, 1, true, -Math.PI * 0.32, Math.PI * 0.64), new THREE.MeshBasicMaterial({ map: loadOvalCroppedFaceTexture(id), transparent: true }));
  faceMesh.scale.set(0.94, 1.05, 1.02); faceMesh.position.set(0, -0.005, 0.006);
  headGroup.add(skull, hair, faceMesh);
  if (isVice) {
    const gm = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const r1 = new THREE.Mesh(new THREE.RingGeometry(0.045, 0.062, 12), gm); r1.position.set(-0.06, 0.04, 0.152);
    const r2 = r1.clone(); r2.position.x = 0.06; headGroup.add(r1, r2);
  }
  group.add(leftLeg, rightLeg, leftArm, rightArm, neck, headGroup);
  group.userData = { leftArm, rightArm, leftLeg, rightLeg, headGroup };
  return group;
}

function buildCharacters() {
  bossGroup = createHumanCharacter('tranbinh', { height: 1.84, widthScale: 1.08, shirtColor: 0x450a0a, pantsColor: 0x090d16, isBoss: true });
  bossGroup.position.copy(bossAI.pos); markDynamic(bossGroup); scene.add(bossGroup);

  viceBossGroup = createHumanCharacter('domixi', { height: 1.80, widthScale: 1.02, shirtColor: 0x1e3a8a, pantsColor: 0x090d16, isVice: true });
  viceBossGroup.position.copy(viceBossAI.pos); markDynamic(viceBossGroup); scene.add(viceBossGroup);

  const specs = {
    quy: { height: 1.78, widthScale: 0.88, shirtColor: 0xf8fafc, pantsColor: 0x1e293b },
    tinh: { height: 1.75, widthScale: 1.0, shirtColor: 0xf8fafc, pantsColor: 0x1e293b },
    nhien: { height: 1.73, widthScale: 1.24, shirtColor: 0x38bdf8, pantsColor: 0x1e293b },
    thach: { height: 1.77, widthScale: 0.82, shirtColor: 0xf8fafc, pantsColor: 0x0f172a },
    huan: { height: 1.58, widthScale: 0.94, shirtColor: 0xf8fafc, pantsColor: 0x1e293b },
    vu: { height: 1.66, widthScale: 1.38, shirtColor: 0xe2e8f0, pantsColor: 0x1e293b }
  };
  Object.keys(specs).forEach(id => { const m = createHumanCharacter(id, specs[id]); markDynamic(m); npcs[id] = m; scene.add(m); });

  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    const cl = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.85, 10), new THREE.MeshBasicMaterial({ color: 0x1f2937, transparent: true, opacity: 0.82 })); cl.position.y = 0.92;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0x374151 })); hd.position.y = 1.68;
    const em = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), em); eL.position.set(-0.06, 1.7, 0.16);
    const eR = eL.clone(); eR.position.x = 0.06; g.add(cl, hd, eL, eR); g.visible = false; markDynamic(g); scene.add(g); ghosts.push(g);
  }

  [[-45, 0, 30], [45, 0, 30], [-65, 0, 65], [65, 0, 65], [-85, 0, -45], [85, 0, -45], [0, 0, 55]].forEach(([sx, sy, sz]) => {
    const g = new THREE.Group(), cloakMat = new THREE.MeshBasicMaterial({ color: 0x0a0a1a, transparent: true, opacity: 0.88 });
    const cl = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.1, 10), cloakMat); cl.position.y = 1.05;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0x000000 })); hd.position.y = 1.9;
    const em = new THREE.MeshBasicMaterial({ color: 0xff2222 });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), em); eL.position.set(-0.08, 1.92, 0.18);
    const eR = eL.clone(); eR.position.x = 0.08; g.add(cl, hd, eL, eR); g.position.set(sx, sy, sz); g.visible = false; markDynamic(g); scene.add(g);
    minionGhosts.push({ group: g, cloakMat, pos: new THREE.Vector3(sx, sy, sz), homePos: new THREE.Vector3(sx, sy, sz), state: 'PATROL', target: new THREE.Vector3(sx + (Math.random() - 0.5) * 40, sy, sz + (Math.random() - 0.5) * 40), lastKnownPos: new THREE.Vector3(), lostTimer: 0, howlCooldown: 0, investigateTimer: 0, attachedToPlayer: false, attachTimer: 0, attachCooldown: 0, disabledTimer: 0, lastLoSAt: 0, lastCanSee: false });
  });
}

// ============================================================
// SECTION 9–11 — MAP NGÔI TRƯỜNG MA ÁM BỎ HOANG
// ============================================================
function makeSignMesh(text, colorHex = '#facc15') {
  const tex = makeCanvasTexture(512, 110, (ctx, cw, ch) => {
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, cw, ch); ctx.strokeStyle = colorHex; ctx.lineWidth = 6; ctx.strokeRect(4, 4, cw - 8, ch - 8);
    ctx.fillStyle = colorHex; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(text, cw / 2, 66);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.95), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
}

function createBuildingRoom(x, z, w, d, colorHex, labelText) {
  const wm = new THREE.MeshLambertMaterial({ color: colorHex }), rm = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), new THREE.MeshLambertMaterial({ color: 0x334155 })); fl.position.set(x, 0.1, z);
  const openZ = z < 0 ? z + d / 2 : z - d / 2, backZ = z < 0 ? z - d / 2 : z + d / 2;
  const bW = new THREE.Mesh(new THREE.BoxGeometry(w, 3.8, 0.35), wm); bW.position.set(x, 1.9, backZ);
  const sL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, d), wm); sL.position.set(x - w / 2, 1.9, z);
  const sR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, d), wm); sR.position.set(x + w / 2, 1.9, z);
  const rf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.3, d + 0.5), rm); rf.position.set(x, 3.85, z);
  scene.add(freezeMesh(fl), freezeMesh(bW), freezeMesh(sL), freezeMesh(sR), freezeMesh(rf));
  addAABB(x, backZ, w / 2, 0.175, 0, 3.8); addAABB(x - w / 2, z, 0.175, d / 2, 0, 3.8); addAABB(x + w / 2, z, 0.175, d / 2, 0, 3.8);
  const sg = makeSignMesh(labelText, '#facc15'); sg.position.set(x, 3.2, openZ + (z < 0 ? 0.15 : -0.15)); scene.add(freezeMesh(sg));
}

function buildSchoolWorld() {
  const wWin = new THREE.MeshLambertMaterial({ map: TEX.wallWindow }), wSol = new THREE.MeshLambertMaterial({ map: TEX.wallSolid });
  const pilM = new THREE.MeshLambertMaterial({ color: 0x94a3b8 }), flM = new THREE.MeshLambertMaterial({ color: 0x334155 }), rfM = new THREE.MeshLambertMaterial({ color: 0x5c1d1d });

  const s1 = new THREE.Mesh(new THREE.BoxGeometry(72, 0.32, 12), flM); s1.position.set(0, 0, -26);
  const s2m = new THREE.Mesh(new THREE.BoxGeometry(65.8, 0.32, 12), flM); s2m.position.set(-3.1, 4, -26);
  const s2l = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.32, 2.5), flM); s2l.position.set(32.9, 4, -30.75);
  const s3m = new THREE.Mesh(new THREE.BoxGeometry(65.8, 0.32, 12), flM); s3m.position.set(3.1, 8, -26);
  const s3l = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.32, 2.5), flM); s3l.position.set(-32.9, 8, -30.75);
  const wr2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 9.5), pilM); wr2.position.set(29.8, 4.55, -24.75);
  const wr3 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 9.5), pilM); wr3.position.set(-29.8, 8.55, -24.75);
  scene.add(freezeMesh(s1), freezeMesh(s2m), freezeMesh(s2l), freezeMesh(s3m), freezeMesh(s3l), freezeMesh(wr2), freezeMesh(wr3));
  addAABB(29.8, -24.75, 0.075, 4.75, 4.0, 5.0); addAABB(-29.8, -24.75, 0.075, 4.75, 8.0, 9.0);

  const dummy = new THREE.Object3D();
  const colInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 4, 0.45), pilM, 45); let ci = 0;
  const deskInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.75, 0.75), new THREE.MeshLambertMaterial({ color: 0x5c2b10 }), 40); let di = 0;
  for (let floor = 0; floor < 3; floor++) {
    const yb = floor * 4;
    const bw = new THREE.Mesh(new THREE.BoxGeometry(72, 4, 0.4), wWin); bw.position.set(0, yb + 2, -32);
    const lw = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4, 12), wSol); lw.position.set(-36, yb + 2, -26);
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4, 12), wSol); rw.position.set(36, yb + 2, -26);
    scene.add(freezeMesh(bw), freezeMesh(lw), freezeMesh(rw));
    for (let cx = -28; cx <= 28; cx += 7) { dummy.position.set(cx, yb + 2, -20.2); dummy.updateMatrix(); colInst.setMatrixAt(ci++, dummy.matrix); }
    if (floor > 0) { const rl = new THREE.Mesh(new THREE.BoxGeometry(59, 0.85, 0.15), pilM); rl.position.set(0, yb + 0.52, -20.2); scene.add(freezeMesh(rl)); addAABB(0, -20.2, 29.5, 0.075, yb + 0.1, yb + 0.95); }
    for (let dx = -24; dx <= 24; dx += 4.5) {
      dummy.position.set(dx, yb + 0.45, -27.5); dummy.updateMatrix(); deskInst.setMatrixAt(di++, dummy.matrix);
      addAABB(dx, -27.5, 0.85, 0.375, yb + 0.08, yb + 0.83);
      if (floor === 2 && Math.abs(dx) <= 10) { const mn = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.06), new THREE.MeshBasicMaterial({ map: TEX.pcScreen })); mn.position.set(dx, yb + 1.05, -27.5); scene.add(freezeMesh(mn)); }
    }
    const tb = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 0.25), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); tb.position.set(0, yb + 3.85, -24); scene.add(freezeMesh(tb));
  }
  colInst.count = ci; deskInst.count = di; scene.add(freezeMesh(colInst), freezeMesh(deskInst));
  addAABB(0, -32, 36, 0.2, 0, 12); addAABB(-36, -26, 0.2, 6, 0, 12); addAABB(36, -26, 0.2, 6, 0, 12);
  for (let cx = -28; cx <= 28; cx += 7) addAABB(cx, -20.2, 0.225, 0.225, 0, 12);

  const pl1 = new THREE.PointLight(0xfef9c3, 0.85, 55); pl1.position.set(-16, 6, -24);
  const pl2 = new THREE.PointLight(0xfef9c3, 0.85, 55); pl2.position.set(16, 6, -24);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(74, 0.6, 13.5), rfM); roof.position.set(0, 12.2, -26);
  scene.add(pl1, pl2, freezeMesh(roof));

  const stepInst = new THREE.InstancedMesh(new THREE.BoxGeometry(5.6, 0.25, 0.65), pilM, 32); let si = 0;
  for (let i = 0; i < 16; i++) { dummy.position.set(33.0, (i + 1) * 0.25, -20.2 - i * (9.2 / 16)); dummy.updateMatrix(); stepInst.setMatrixAt(si++, dummy.matrix); }
  for (let i = 0; i < 16; i++) { dummy.position.set(-33.0, 4 + (i + 1) * 0.25, -20.2 - i * (9.2 / 16)); dummy.updateMatrix(); stepInst.setMatrixAt(si++, dummy.matrix); }
  scene.add(freezeMesh(stepInst));
  const ss1 = makeSignMesh('CẦU THANG LẦU 1 ⇄ LẦU 2', '#22c55e'); ss1.position.set(33, 2.8, -19.8);
  const ss2 = makeSignMesh('CẦU THANG LẦU 2 ⇄ LẦU 3', '#22c55e'); ss2.position.set(-33, 6.8, -19.8); scene.add(freezeMesh(ss1), freezeMesh(ss2));

  createBuildingRoom(-44, 24, 12, 10, 0x0f766e, 'KHU VỆ SINH HOANG'); createBuildingRoom(44, 22, 16, 16, 0x1e3a8a, 'NHÀ THI ĐẤU BỎ HOANG');
  createBuildingRoom(-44, 4, 12, 10, 0x7c2d12, 'HỘI TRƯỜNG MA ÁM'); createBuildingRoom(-44, -14, 12, 12, 0x3730a3, 'PHÒNG THÍ NGHIỆM CŨ');
  createBuildingRoom(44, -8, 14, 12, 0x92400e, 'CĂNG TIN BỎ HOANG'); createBuildingRoom(14, 46, 7, 6, 0x365314, 'CHÒI BẢO VỆ HOANG');
  createBuildingRoom(0, -45, 16, 12, 0x7f1d1d, 'NHÀ KHO XE TĂNG');

  const fm = new THREE.MeshLambertMaterial({ color: 0x334155 });
  [[-65, 126, 120, 0.35], [65, 126, 120, 0.35], [-130, 0, 0.35, 260], [130, 0, 0.35, 260], [0, -130, 260, 0.35]].forEach(([fx, fz, fw, fd]) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(fw, 3.2, fd), fm); f.position.set(fx, 1.6, fz); scene.add(freezeMesh(f)); addAABB(fx, fz, fw / 2, fd / 2, 0, 3.2);
  });
  mainGateMesh = new THREE.Mesh(new THREE.BoxGeometry(10, 3.4, 0.3), new THREE.MeshLambertMaterial({ color: 0x64748b })); mainGateMesh.position.set(0, 1.7, 126); markDynamic(mainGateMesh); scene.add(mainGateMesh);

  const trees = [[-25, 36], [25, 36], [-25, 16], [25, 16], [-25, -4], [25, -4], [-14, 38], [14, 38], [-32, -38], [32, -38], [-80, 60], [80, 60], [-100, -30], [100, -30], [-60, 100], [60, 100]];
  const ti = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.38, 3.4, 7), new THREE.MeshLambertMaterial({ color: 0x3f1d0b }), trees.length);
  const li = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.1, 0), new THREE.MeshLambertMaterial({ color: 0x14532d }), trees.length);
  trees.forEach(([tx, tz], i) => { dummy.position.set(tx, 1.7, tz); dummy.updateMatrix(); ti.setMatrixAt(i, dummy.matrix); dummy.position.set(tx, 4.2, tz); dummy.updateMatrix(); li.setMatrixAt(i, dummy.matrix); addAABB(tx, tz, 0.38, 0.38, 0, 3.4); });
  scene.add(freezeMesh(ti), freezeMesh(li));

  tankGroup = new THREE.Group(); const am = new THREE.MeshLambertMaterial({ map: TEX.camo }), tm = new THREE.MeshLambertMaterial({ color: 0x18181b });
  [-1.65, 1.65].forEach(tx => { const tr = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 5.6), tm); tr.position.set(tx, 0.45, 0); tankGroup.add(tr); });
  const hu = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.1, 5.2), am); hu.position.y = 0.98;
  const tu = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.9, 14), am); tu.position.y = 1.92;
  const ba = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 4.0, 12), am); ba.rotation.x = Math.PI / 2; ba.position.set(0, 1.92, 2.8);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a })); hl.position.set(0, 1.18, 2.62);
  tankGroup.add(hu, tu, ba, hl); tankGroup.position.set(0, 0, -45); markDynamic(tankGroup); scene.add(tankGroup); addAABB(0, -45, 2.2, 3.0, 0, 2.6);
}

function buildLockedRoom(cx, cz, w, d, col, lbl, doorId) {
  const wm = new THREE.MeshLambertMaterial({ color: col }), rm = new THREE.MeshLambertMaterial({ color: 0x1e293b }), dm = new THREE.MeshLambertMaterial({ color: 0xdc2626 });
  const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), new THREE.MeshLambertMaterial({ color: 0x334155 })); fl.position.set(cx, 0.1, cz);
  const bW = new THREE.Mesh(new THREE.BoxGeometry(w, 4, 0.35), wm); bW.position.set(cx, 2, cz - d / 2);
  const lW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4, d), wm); lW.position.set(cx - w / 2, 2, cz);
  const rW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4, d), wm); rW.position.set(cx + w / 2, 2, cz);
  const rf = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.3, d + 0.4), rm); rf.position.set(cx, 4, cz);
  scene.add(freezeMesh(fl), freezeMesh(bW), freezeMesh(lW), freezeMesh(rW), freezeMesh(rf));
  addAABB(cx, cz - d / 2, w / 2, 0.175, 0, 4); addAABB(cx - w / 2, cz, 0.175, d / 2, 0, 4); addAABB(cx + w / 2, cz, 0.175, d / 2, 0, 4);
  const dz = cz + d / 2, doorM = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.2, 0.15), dm); doorM.position.set(cx, 1.6, dz + 0.01); markDynamic(doorM); scene.add(doorM); doorMeshes[doorId] = doorM;
  const fL = new THREE.Mesh(new THREE.BoxGeometry((w - 2.5) / 2, 4, 0.35), wm); fL.position.set(cx - (w + 2.5) / 4, 2, dz);
  const fR = fL.clone(); fR.position.x = cx + (w + 2.5) / 4; scene.add(freezeMesh(fL), freezeMesh(fR));
  addAABB(cx - (w + 2.5) / 4, dz, (w - 2.5) / 4, 0.175, 0, 4); addAABB(cx + (w + 2.5) / 4, dz, (w - 2.5) / 4, 0.175, 0, 4);
  addLockedDoorAABB(doorId, cx, dz, 1.25, 0.2, 0, 3.2);
  const sg = makeSignMesh(lbl, '#facc15'); sg.position.set(cx, 3.2, dz + 0.25); scene.add(freezeMesh(sg));
}

function buildV10Expansion() {
  if (window._v10Built) return; window._v10Built = true;
  buildLockedRoom(65, 15, 10, 8, 0x0e7490, 'PHÒNG Y TẾ HOANG', 'door_medbay'); unlockDoorAABB('door_medbay');
  buildLockedRoom(-70, 30, 14, 10, 0x6d28d9, 'PTN HÓA HỌC BỎ HOANG', 'door_chemlab');

  const tw = 8, th = 14, cx = 70, cz = -60;
  const tb = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), new THREE.MeshLambertMaterial({ color: 0x7c2d12 })); tb.position.set(cx, th / 2, cz);
  const tr = new THREE.Mesh(new THREE.ConeGeometry(tw * 0.75, 4, 8), new THREE.MeshLambertMaterial({ color: 0x991b1b })); tr.position.set(cx, th + 2, cz);
  const td = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 0.15), new THREE.MeshLambertMaterial({ color: 0xdc2626 })); td.position.set(cx, 1.6, cz + 4.01); markDynamic(td); doorMeshes['door_clocktower'] = td;
  const ts = makeSignMesh('THÁP ĐỒNG HỒ MA ÁM', '#22c55e'); ts.position.set(cx, 5, cz + 4.25);
  scene.add(freezeMesh(tb), freezeMesh(tr), td, freezeMesh(ts));
  addAABB(cx, cz - 4, 4, 0.4, 0, th); addAABB(cx, cz + 4, 4, 0.4, 0, th); addAABB(cx - 4, cz, 0.4, 4, 0, th); addAABB(cx + 4, cz, 0.4, 4, 0, th);
  addLockedDoorAABB('door_clocktower', cx, cz + 4, 1.1, 0.2, 0, 3.2);

  const bd = new THREE.Mesh(new THREE.BoxGeometry(2, 2.8, 0.2), new THREE.MeshLambertMaterial({ color: 0x7c2d12 })); bd.position.set(25, 1.4, -35); markDynamic(bd); doorMeshes['door_basement'] = bd;
  const bs = makeSignMesh('⚠ LỐI XUỐNG HẦM — KHU CẤM', '#dc2626'); bs.position.set(25, 3.5, -35); scene.add(bd, freezeMesh(bs));
  addLockedDoorAABB('door_basement', 25, -35, 1, 0.2, 0, 2.8);

  const track = new THREE.Mesh(new THREE.BoxGeometry(80, 0.06, 50), new THREE.MeshLambertMaterial({ map: TEX.track })); track.position.set(0, 0.06, 55); scene.add(freezeMesh(track));
  const ss = makeSignMesh('SÂN HOANG & ĐƯỜNG CHẠY', '#facc15'); ss.position.set(0, 3, 78); scene.add(freezeMesh(ss));
}

function buildCampusDetail() {
  if (window._campusDetailBuilt) return; window._campusDetailBuilt = true;
  const dummy = new THREE.Object3D();
  const lp = [[-40, 60], [40, 60], [-40, 30], [40, 30], [-40, 0], [40, 0], [-80, -20], [80, -20], [-60, 70], [60, 70]];
  const pi = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 4.5, 8), new THREE.MeshLambertMaterial({ color: 0x1e293b }), lp.length);
  const hi = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }), lp.length);
  lp.forEach(([lx, lz], i) => { dummy.position.set(lx, 2.25, lz); dummy.updateMatrix(); pi.setMatrixAt(i, dummy.matrix); dummy.position.set(lx, 4.6, lz); dummy.updateMatrix(); hi.setMatrixAt(i, dummy.matrix); addAABB(lx, lz, 0.15, 0.15, 0, 4.5); });
  scene.add(freezeMesh(pi), freezeMesh(hi));
  [[-40, 60], [40, 60], [-80, -20], [80, -20]].forEach(([lx, lz]) => { const pl = new THREE.PointLight(0xfef9c3, 0.4, 16); pl.position.set(lx, 4.6, lz); scene.add(pl); });
}

// ============================================================
// SECTION 12 — INTERACTABLES & PC MODAL
// ============================================================
function pickRandom(a) { return a[Math.floor(Math.random() * a.length)]; }

function setupInteractables() {
  interactables.forEach(i => { if (i.mesh) scene.remove(i.mesh); }); interactables.length = 0;
  const addObj = (id, name, pos, color, onUse) => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), new THREE.MeshBasicMaterial({ color }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.78, 18), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.35; g.add(core, ring); g.position.copy(pos); markDynamic(g); scene.add(g);
    interactables.push({ id, name, pos, mesh: g, active: true, onUse });
  };

  addObj('board', 'Bảng Tin Cổ (Lầu 3)', new THREE.Vector3(-8, 9.2, -25), 0x38bdf8, () => showToast('Bảng tin cũ ghi: Mã khóa năm ' + activePassword.code + '!'));
  addObj('pc', 'Máy Tính Chủ Phòng Máy Hoang (Lầu 3)', new THREE.Vector3(0, 9.2, -26.5), 0x22c55e, () => {
    if (document.exitPointerLock) document.exitPointerLock();
    document.getElementById('computer-modal').classList.remove('hidden');
    syncMobileControlsVisibility();
  });
  addObj('ht_desk', 'Tủ Khóa Phòng Quản Trị Hoang (Lầu 2)', new THREE.Vector3(0, 5.2, -26.5), 0xef4444, it => {
    if (!player.pcUnlocked) return showToast('Cửa từ đang khóa! Lên Phòng Máy Lầu 3 mở khóa.');
    player.hasBaton = true; player.inventory.card = true; player.inventory.warehouse = true; if (batonMesh) batonMesh.visible = true;
    it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitPickupEvent(it.pos, 'baton'); updateInventoryUI(); updateBatonUI(); showToast('Nhặt DÙI CUI ĐIỆN & Chìa Khóa Nhà Kho!');
  });
  addObj('bolt', 'Kìm Cộng Lực (Chòi Bảo Vệ Hoang)', new THREE.Vector3(14, 1.1, 46), 0xa855f7, it => { player.inventory.bolt = true; it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitPickupEvent(it.pos, 'bolt'); updateInventoryUI(); showToast('Đã lấy Kìm Cộng Lực!'); });
  addObj('battery', 'Bình Ắc Quy Xe Tăng (Nhà Thi Đấu Đông)', pickRandom([new THREE.Vector3(44, 1.1, 22), new THREE.Vector3(49, 1.1, 27), new THREE.Vector3(39, 1.1, 17)]), 0x3b82f6, it => { player.inventory.battery = true; it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitPickupEvent(it.pos, 'bat'); updateInventoryUI(); showToast('Đã lấy Bình Ắc Quy!'); });
  addObj('gas', 'Can Xăng Đầy (Khu Vệ Sinh Tây)', pickRandom([new THREE.Vector3(-44, 1.1, 24), new THREE.Vector3(-48, 1.1, 27), new THREE.Vector3(-40, 1.1, 21)]), 0xef4444, it => { player.inventory.gas = true; it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitPickupEvent(it.pos, 'gas'); updateInventoryUI(); showToast('Đã lấy Can Xăng!'); });
  addObj('tankkey', 'Hộp Xích Khóa (Hội Trường Ma Ám)', pickRandom([new THREE.Vector3(-44, 1.2, 4), new THREE.Vector3(-48, 1.2, 7), new THREE.Vector3(-40, 1.2, 1)]), 0xfacc15, it => {
    if (!player.inventory.bolt) return showToast('Chìa khóa bị xích chặt! Cần Kìm Cộng Lực.');
    player.inventory.tankkey = true; it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitNoise(it.pos, 45, 'cut'); emitPickupEvent(it.pos, 'tkey'); updateInventoryUI(); showToast('Đã cắt xích lấy Chìa Khóa Xe Tăng!');
  });
  addObj('shell', 'Đạn Pháo Trưng Bày (Vật phẩm ẩn)', pickRandom([new THREE.Vector3(22, 1.1, -26), new THREE.Vector3(-44, 1.1, -14), new THREE.Vector3(-22, 1.1, -26)]), 0x10b981, it => { player.inventory.shell = true; it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitPickupEvent(it.pos, 'shell'); updateInventoryUI(); showToast('Nhặt Đạn Pháo Giả!'); });
  addObj('tank', 'KHỞI ĐỘNG XE TĂNG TỔNG LỰC', new THREE.Vector3(0, 1.2, -41.5), 0x84cc16, () => {
    if (!player.inventory.warehouse) return showToast('Cửa Nhà Kho đang khóa! Cần Chìa Khóa.');
    if (!player.inventory.battery || !player.inventory.gas || !player.inventory.tankkey) return showToast('Chưa đủ linh kiện! Cần: Ắc Quy + Xăng + Chìa Khóa.');
    triggerScene6Ending();
  });
  addObj('acid', 'Axit Ăn Mòn (Phòng Y Tế Hoang)', new THREE.Vector3(65, 1.1, 17), 0x22c55e, it => { player.inventory.acid = true; player.visitedMedbay = true; it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitPickupEvent(it.pos, 'acid'); updateInventoryUI(); showToast('Nhặt Axit Ăn Mòn!'); });
  addObj('note_clock', 'Sổ Bệnh Án Cũ (Phòng Y Tế Hoang)', new THREE.Vector3(67, 1.1, 13), 0xfacc15, () => { player.knowsClockTowerCode = true; addDiscoveredCode('clockTower'); showToast('Sổ ghi: "Mật mã Tháp Đồng Hồ là ' + secretRooms.clockTower.code + '"'); updateObjective(); });
  addObj('door_chemlab_puzzle', 'Ổ Khóa Gỉ Sét (PTN Hóa Học)', new THREE.Vector3(-70, 1.1, 35.3), 0xdc2626, it => {
    if (!player.inventory.acid) return showToast('Ổ khóa quá cứng! Cần Axit Ăn Mòn.');
    secretRooms.chemLab.unlocked = true; unlockDoorAABB('door_chemlab'); it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitPickupEvent(it.pos, 'chem'); addDiscoveredCode('basement'); showToast('Đã phá khóa! (Mã hầm: ' + secretRooms.basement.code + ')'); updateObjective();
  });
  addObj('door_clocktower_puzzle', 'Bảng Mã Khóa (Tháp Đồng Hồ)', new THREE.Vector3(70, 1.1, -55.7), 0xdc2626, it => {
    if (secretRooms.clockTower.unlocked) return showToast('Tháp Đồng Hồ đã mở rồi!');
    const code = prompt('Nhập mật mã 4 số (tìm ở Phòng Y Tế):'); if (code === null) return;
    if (code === secretRooms.clockTower.code) { secretRooms.clockTower.unlocked = true; unlockDoorAABB('door_clocktower'); _safeSound('playPickup'); emitPickupEvent(it.pos, 'clock'); addDiscoveredCode('clockTower'); it.active = false; it.mesh.visible = false; showToast('Mở khóa Tháp Đồng Hồ thành công!'); updateObjective(); } else showToast('Mật mã sai!');
  });
  addObj('diary', 'Sổ Nhật Ký Bị Nguyền (Tháp Đồng Hồ)', new THREE.Vector3(70, 1.2, -60), 0xfacc15, it => { player.knowsPassword = true; it.active = false; it.mesh.visible = false; _safeSound('playPickup'); addDiscoveredCode('pc'); showToast('Sổ Nhật Ký: "Mật khẩu Máy Tính Chủ là ' + activePassword.code + '"'); updateObjective(); });
  addObj('door_basement_puzzle', 'Cửa Hầm Cấm', new THREE.Vector3(25, 1.4, -34.9), 0xdc2626, it => {
    if (secretRooms.basement.unlocked) return showToast('Hầm đã mở rồi!');
    const code = prompt('Nhập mật mã 4 số (tìm ở PTN Hóa Học):'); if (code === null) return;
    if (code === secretRooms.basement.code) { secretRooms.basement.unlocked = true; unlockDoorAABB('door_basement'); _safeSound('playPickup'); emitPickupEvent(it.pos, 'base'); it.active = false; it.mesh.visible = false; showToast('Hầm trú ẩn đã mở!'); } else showToast('Mật mã sai!');
  });
  addObj('energy_drink', 'Nước Tăng Lực (Hồi thể lực)', pickRandom([new THREE.Vector3(-45, 1.1, 28), new THREE.Vector3(45, 1.1, 25), new THREE.Vector3(14, 1.1, 40)]), 0xf59e0b, it => { player.stamina = 100; it.active = false; it.mesh.visible = false; _safeSound('playPickup'); emitPickupEvent(it.pos, 'en'); showToast('⚡ Nạp đầy thể lực!'); });
}

function submitComputerPassword() {
  if (document.getElementById('pc-password-input').value.trim() === activePassword.code) {
    player.pcUnlocked = true; closeComputerModal(); _safeSound('playPickup'); emitPickupEvent(new THREE.Vector3(0, 9.2, -26.5), 'pc'); addDiscoveredCode('pc'); showToast('MỞ KHÓA THÀNH CÔNG! Cửa Phòng Quản Trị (Lầu 2) đã mở!'); updateObjective();
  } else document.getElementById('pc-error').textContent = 'Truy cập bị từ chối! Xem Sổ Nhật Ký ở Tháp Đồng Hồ hoặc Bảng Tin Lầu 3.';
}
function closeComputerModal() {
  document.getElementById('computer-modal').classList.add('hidden');
  syncMobileControlsVisibility();
  requestLock();
}

// ============================================================
// SECTION 13 — CỐT TRUYỆN: NGÔI TRƯỜNG MA ÁM & TIN NHẮN CẦU CỨU CÔ HÀ
// ============================================================
function setCutsceneCamera(pos, target) { camera.up.set(0, 1, 0); camera.position.copy(pos); camera.lookAt(target); }
let dialogueQueue = [], onDialogueComplete = null;
function playDialogueSequence(lines, cb) {
  gameState = 'CUTSCENE'; handGroup.visible = false;
  if (document.exitPointerLock) document.exitPointerLock();
  syncMobileControlsVisibility();
  dialogueQueue = [...lines]; onDialogueComplete = cb;
  document.getElementById('dialogue-box').classList.remove('hidden');
  _lastDlgAt = 0; advanceDialogue();
}
function advanceDialogue() {
  if (gameState !== 'CUTSCENE') return;
  const now = performance.now(); if (now - _lastDlgAt < 180) return; _lastDlgAt = now;
  if (!dialogueQueue.length) { document.getElementById('dialogue-box').classList.add('hidden'); if (onDialogueComplete) onDialogueComplete(); return; }
  const cur = dialogueQueue.shift(); document.getElementById('dialogue-speaker').textContent = cur.speaker; document.getElementById('dialogue-text').textContent = cur.text; if (cur.action) cur.action();
}

function startScene1() {
  sceneIndex = 1; document.getElementById('hud').classList.add('hidden'); setCutsceneCamera(new THREE.Vector3(0, 10, 135), new THREE.Vector3(0, 4, -26));
  ['quy', 'tinh', 'nhien', 'thach', 'huan', 'vu'].forEach((id, i) => { npcs[id].position.set(-2.5 + i, 0, 122); npcs[id].rotation.y = Math.PI; });
  bossGroup.position.set(-20, 0, 128); bossGroup.lookAt(0, 1.5, 122); viceBossGroup.position.set(25, 0, 128); viceBossGroup.lookAt(0, 1.5, 122);
  playDialogueSequence([
    { speaker: '11:00 ĐÊM — NGÔI TRƯỜNG MA ÁM BỎ HOANG', text: 'Ngôi trường bỏ hoang nằm heo hút ngoài bìa rừng. Tương truyền đây là sào huyệt săn người của Đồ Tể Trần Bình và Độ Mixi...' },
    { speaker: 'QUÝ & THẠCH', text: 'Lẻn vào ngôi trường ma ám này quay clip thử thách xem có thật không anh em ơi!', action: () => setCutsceneCamera(new THREE.Vector3(0, 2.4, 132), new THREE.Vector3(0, 1.4, 122)) },
    { speaker: 'BÓNG TỐI TRONG KHU NHÀ HOANG', text: 'Từ hai góc tối sau cổng sắt gỉ sét, Đồ Tể Trần Bình và Độ Mixi lặng lẽ dõi theo 6 con mồi tự chui đầu vào rọ...', action: () => { setCutsceneCamera(new THREE.Vector3(-18, 2.8, 132), new THREE.Vector3(-20, 2.7, 128)); _safeSound('playClap', null, 0.6); } }
  ], startScene2);
}

function startScene2() {
  sceneIndex = 2; gameState = 'SCENE2_PLAY'; handGroup.visible = true; document.getElementById('hud').classList.remove('hidden');
  const rEl = document.getElementById('player-role-badge'); if (rEl) rEl.textContent = 'NHÂN VẬT: VŨ (CẢNH 2)';
  const oEl = document.getElementById('objective-text'); if (oEl) oEl.textContent = 'Đi theo Nhiên tới Hội Trường Ma Ám (Tòa nhà màu cam bên trái)';
  npcs.quy.position.set(-39, 0, 24); npcs.tinh.position.set(-40, 0, 25); npcs.huan.position.set(37, 0, 22); npcs.thach.position.set(38, 0, 23); npcs.nhien.position.set(-37, 0, 4); npcs.nhien.lookAt(-10, 0, 26);
  player.pos.set(-10, 1.7, 26); player.vel.set(0, 0, 0); player.onGround = true; player.yaw = 0.85; player.pitch = 0; npcs.vu.visible = false;
  syncMobileControlsVisibility(); requestLock();
  showToast(controlMode === 'mobile' ? 'Kéo Joystick đi theo Nhiên (hoặc bấm TUA).' : 'WASD đi, Shift chạy, Space nhảy! Đi theo Nhiên (hoặc nhấn K tua nhanh).');
}

function startScene3() {
  sceneIndex = 3; document.getElementById('hud').classList.add('hidden'); bossGroup.position.set(-8, 0, 26); bossGroup.rotation.y = 0; viceBossGroup.position.set(8, 0, 26); viceBossGroup.rotation.y = 0;
  setCutsceneCamera(new THREE.Vector3(0, 2.2, 31), new THREE.Vector3(0, 1.4, 26));
  CHARACTERS.filter(c => c.id !== 'tranbinh' && c.id !== 'domixi').forEach(c => { const cell = document.getElementById(`cell-${c.id}`); if (cell) cell.style.backgroundImage = `linear-gradient(rgba(120,0,0,0.4), rgba(0,0,0,0.8)), url('${avatarData[c.id]}')`; });
  playDialogueSequence([
    { speaker: 'ĐỒ TỂ TRẦN BÌNH & ĐỘ MIXI', text: '*TÁCH!* Cổng sắt ngôi trường ma ám sập khóa! Đồ Tể Trần Bình và Độ Mixi búng tay tung Haki hắc ám vây kín cả khu hoang phế!', action: () => { _safeSound('playHakiBurst'); scene.fog = new THREE.FogExp2(0x2a0505, 0.02); } },
    { speaker: 'TRIỆU HỒI ÁC QUỶ', text: 'Ba Hồn Ma Đen lao ra khóa chặt lối thoát của cả 6 đứa! Hoảng loạn tột độ, Vũ kịp rút điện thoại nhắn tin cầu cứu Cô Hà!', action: () => { ghosts[0].visible = true; ghosts[0].position.set(-36, 0, 24); ghosts[1].visible = true; ghosts[1].position.set(35, 0, 22); ghosts[2].visible = true; ghosts[2].position.set(-36, 0, 4); document.getElementById('split-screen-6')?.classList.remove('hidden'); } },
    { speaker: 'TIN NHẮN KHẨN TỪ VŨ → CÔ HÀ', text: '"Cô ơi cứu tụi em với!! Tụi em bị nhốt ở ngôi trường ma ám ngoài bìa rừng, Trần Bình với Độ Mixi đang săn tụi em!!"', action: () => document.getElementById('split-screen-6')?.classList.add('hidden') }
  ], startScene4);
}

function startScene4() {
  sceneIndex = 4; const positions = [[-2.5, 0, 6], [-1.5, 0, 6], [-0.5, 0, 6], [0.5, 0, 6], [1.5, 0, 6], [2.5, 0, 6]];
  const ids = ['quy', 'tinh', 'nhien', 'thach', 'huan', 'vu']; ids.forEach((id, i) => { npcs[id].visible = true; npcs[id].position.set(...positions[i]); npcs[id].rotation.y = 0; });
  bossGroup.position.set(-3, 0, 12); bossGroup.rotation.y = Math.PI; viceBossGroup.position.set(3, 0, 12); viceBossGroup.rotation.y = Math.PI;
  setCutsceneCamera(new THREE.Vector3(0, 2.6, 2), new THREE.Vector3(0, 1.4, 12));
  playDialogueSequence([
    { speaker: 'ĐỒ TỂ TRẦN BÌNH & ĐỘ MIXI', text: '"Chạy đâu cho thoát!" — Cả hai đồng loạt kết ấn chuẩn tư thế Sukuna trước khi cô Hà kịp tới!', action: () => { _safeSound('playDomainExpansion'); document.getElementById('domain-banner')?.classList.remove('hidden'); scene.background = new THREE.Color(0x1f0308); } },
    { speaker: 'BÀNH TRƯỚNG LÃNH ĐỊA: VÔ HẠN VỖ TAY!', text: 'Cả 6 học sinh bị rút linh hồn, đóng băng tại chỗ và vỗ tay liên hồi trong tuyệt vọng!', action: () => { ids.forEach(id => { npcs[id].userData.leftArm.rotation.x = -2.4; npcs[id].userData.rightArm.rotation.x = -2.4; npcs[id].position.y = 1.4; }); } },
    { speaker: 'CÔ HÀ TỨC TỐC ĐẾN NƠI', text: 'Nhận được tin nhắn, cô Hà chạy tới ngôi trường ma ám — nhưng quá muộn, các em đã bị rút hồn! Cánh cổng sau lưng sập khóa, giờ cô phải sống sót khởi động Xe Tăng để thoát thân!', action: () => { document.getElementById('domain-banner')?.classList.add('hidden'); scene.background = new THREE.Color(0x070c18); scene.fog = new THREE.FogExp2(0x070c18, 0.006); setCutsceneCamera(new THREE.Vector3(0, 5, 84), new THREE.Vector3(0, 2, 10)); ghosts.forEach(g => g.visible = false); } }
  ], startScene5);
}

function startScene5() {
  if (!window._v10Built) { buildV10Expansion(); window._v10Built = true; }
  if (!window._batonUI) { buildBatonCooldownUI(); window._batonUI = true; }
  if (!window._codeNotesUI) { buildCodeNotesUI(); window._codeNotesUI = true; }
  if (!window._ghostUI) { buildGhostCountdownUI(); window._ghostUI = true; }
  if (!window._gateColliderAdded) { window._gateColliderAdded = true; addLockedDoorAABB('main_gate', 0, 126, 5, 0.15, 0, 3.4); }

  sceneIndex = 5; gameState = 'SCENE5_PLAY'; handGroup.visible = true; batonMesh.visible = player.hasBaton;
  document.getElementById('hud')?.classList.remove('hidden');
  const rEl = document.getElementById('player-role-badge'); if (rEl) rEl.textContent = 'NHÂN VẬT: CÔ HÀ (SINH TỒN)';
  player.pos.set(0, 1.7, 70); player.vel.set(0, 0, 0); player.onGround = true; player.yaw = 0; player.pitch = 0; player.batonCooldown = 0; player.pickupBoostTimer = 0;

  bossAI.pos.set(0, 0, 14); Object.assign(bossV9, { state: 'PATROL', stunTimer: 0, speedBoostActive: false, pickupBoostTimer: 0, lostSightTimer: 0, searchTimer: 0, lastLoSAt: 0, lastCanSee: false });
  bossGroup.position.copy(bossAI.pos); bossGroup.rotation.set(0, 0, 0); bossGroup.updateMatrix();
  viceBossAI.pos.set(60, 0, 60); Object.assign(viceBossV11, { state: 'PATROL', stunTimer: 0, speedBoostActive: false, pickupBoostTimer: 0, lostSightTimer: 0, searchTimer: 0, lastLoSAt: 0, lastCanSee: false });
  viceBossGroup.position.copy(viceBossAI.pos); viceBossGroup.rotation.set(0, 0, 0); viceBossGroup.updateMatrix();

  ['quy', 'tinh', 'nhien', 'thach', 'huan', 'vu'].forEach((id, i) => {
    if (npcs[id]) { npcs[id].visible = true; npcs[id].position.set(-5 + i * 2, 3.2, 6); npcs[id].userData.leftArm.rotation.x = -2.4; npcs[id].userData.rightArm.rotation.x = -2.4; }
  });

  minionGhosts.forEach(m => {
    m.group.visible = true; m.pos.copy(m.homePos); m.state = 'PATROL';
    m.target.set(m.homePos.x + (Math.random() - 0.5) * 40, m.homePos.y, m.homePos.z + (Math.random() - 0.5) * 40);
    Object.assign(m, { lostTimer: 0, howlCooldown: 0, investigateTimer: 0, attachedToPlayer: false, attachTimer: 0, attachCooldown: 0, disabledTimer: 0, lastLoSAt: 0, lastCanSee: false });
    if (m.cloakMat) { m.cloakMat.color.setHex(0x0a0a1a); m.cloakMat.opacity = 0.88; }
    m.group.position.copy(m.pos); m.group.rotation.set(0, 0, 0);
  });
  securityGuards.forEach(g => { g.group.visible = true; g.alertCd = 0; g.stuckTimer = 0; });

  sacrificeCutscene.active = false; sacrificeCutscene.endShown = false; clearCutsceneProjectiles();
  scene.background = new THREE.Color(0x070c18);
  syncMobileControlsVisibility(); requestLock();
  showToast('Boss: Đồ Tể Trần Bình & Độ Mixi · 5 Bảo Vệ Ma Ám · 7 Hồn Ma (hồi 20s)!'); updateObjective(); updateBatonUI();
}

// ============================================================
// SECTION 14–18 — ĐẠO CỤ & ENDING CUTSCENE (THẮNG)
// ============================================================
function buildMissileMesh(accentHex) {
  const g = new THREE.Group();
  const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 10), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })); bd.rotation.x = Math.PI / 2;
  const ns = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 10), new THREE.MeshLambertMaterial({ color: accentHex || 0xdc2626 })); ns.rotation.x = Math.PI / 2; ns.position.z = 2.35;
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.35, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); st.rotation.x = Math.PI / 2; st.position.z = 0.8;
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 8), new THREE.MeshBasicMaterial({ color: 0xff6b00 })); fl.rotation.x = -Math.PI / 2; fl.position.z = -2.6;
  g.add(bd, ns, st, fl); g.userData.flame = fl; markDynamic(g); return g;
}
function buildRedButtonProp() {
  const g = new THREE.Group();
  const bx = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.44), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
  const rm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 14), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); rm.position.y = 0.09;
  const bn = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.09, 14), new THREE.MeshBasicMaterial({ color: 0xff1111 })); bn.position.y = 0.13;
  g.add(bx, rm, bn); g.userData.btnMesh = bn; markDynamic(g); return g;
}
function clearCutsceneProjectiles() {
  endingMissiles.forEach(m => m.mesh && scene.remove(m.mesh)); endingMissiles = [];
  if (endingNuke) { scene.remove(endingNuke); endingNuke = null; }
  sacrificeMissiles.forEach(m => m.mesh && scene.remove(m.mesh)); sacrificeMissiles = [];
  sacrificeNukes.forEach(n => n.mesh && scene.remove(n.mesh)); sacrificeNukes = [];
  if (redButtonGroup) { scene.remove(redButtonGroup); redButtonGroup = null; }
  if (nukeMesh) { scene.remove(nukeMesh); nukeMesh = null; }
  if (mushroomCloudMesh) { scene.remove(mushroomCloudMesh); mushroomCloudMesh = null; }
}
function showCutsceneCaption(sp, tx) {
  const box = document.getElementById('dialogue-box'), s = document.getElementById('dialogue-speaker'), t = document.getElementById('dialogue-text');
  if (!box || !s || !t) return; if (s.textContent !== sp || t.textContent !== tx) { s.textContent = sp; t.textContent = tx; } box.classList.remove('hidden');
}
function hideCutsceneCaption() { document.getElementById('dialogue-box')?.classList.add('hidden'); }

function triggerScene6Ending() {
  gameState = 'ENDING'; handGroup.visible = false;
  if (document.exitPointerLock) document.exitPointerLock();
  syncMobileControlsVisibility();
  document.getElementById('hud')?.classList.add('hidden'); document.getElementById('interact-prompt')?.classList.add('hidden');
  const gUI = document.getElementById('ghost-countdown-ui'); if (gUI) gUI.style.display = 'none';
  clearCutsceneProjectiles(); _safeSound('playTankRoar');
  Object.assign(endingCutscene, { active: true, time: 0, shakeTime: 0, shakeIntensity: 0, doorBurst: false, collision: false, bossLanded: false, viceCollision: false, viceLanded: false, buttonPressed: false, gateBroken: false, endShown: false, cloudsShown: false });
  endingMissilesSpawned = false; endingNukeSpawned = false; endingExplosionTriggered = false;
  endingCutscene.bossVel.set(0, 0, 0); endingCutscene.bossAngular.set(0, 0, 0); endingCutscene.viceVel.set(0, 0, 0); endingCutscene.viceAngular.set(0, 0, 0);

  tankGroup.position.set(0, 0, -45); tankGroup.rotation.set(0, 0, 0); tankGroup.matrixAutoUpdate = true; tankGroup.updateMatrix();
  bossGroup.position.set(-1.6, 0, 12); bossGroup.rotation.set(0, Math.PI, 0); bossGroup.matrixAutoUpdate = true; bossGroup.updateMatrix();
  viceBossGroup.position.set(1.6, 0, 18); viceBossGroup.rotation.set(0, Math.PI, 0); viceBossGroup.matrixAutoUpdate = true; viceBossGroup.updateMatrix();
  [bossGroup, viceBossGroup].forEach(g => { if (g.userData.leftArm) { g.userData.leftArm.rotation.set(0, 0, 0); g.userData.rightArm.rotation.set(0, 0, 0); g.userData.leftLeg.rotation.set(0, 0, 0); g.userData.rightLeg.rotation.set(0, 0, 0); } });
  ['quy', 'tinh', 'nhien', 'thach', 'huan', 'vu'].forEach(id => { if (npcs[id]) npcs[id].visible = false; });
  minionGhosts.forEach(m => { m.group.visible = false; }); securityGuards.forEach(g => { g.group.visible = false; });
  if (mainGateMesh) { mainGateMesh.position.set(0, 1.7, 126); mainGateMesh.rotation.set(0, 0, 0); mainGateMesh.matrixAutoUpdate = true; mainGateMesh.updateMatrix(); }
  camera.up.set(0, 1, 0); camera.position.set(5, 1.8, -36); camera.lookAt(0, 1.5, -45);
}

function updateEndingCutscene(dt) {
  if (!endingCutscene.active) return;
  endingCutscene.time += dt; const t = endingCutscene.time;
  let sh = null;
  if (endingCutscene.shakeTime > 0) { endingCutscene.shakeTime -= dt; const s = endingCutscene.shakeIntensity * Math.max(0, endingCutscene.shakeTime / 0.8); sh = { x: (Math.random() - 0.5) * s * 2, y: (Math.random() - 0.5) * s * 2, z: (Math.random() - 0.5) * s * 2 }; }

  if (t < 2.2) {
    if (!endingCutscene.doorBurst && t > 0.35) { endingCutscene.doorBurst = true; _safeSound('playHakiBurst'); }
    showCutsceneCaption('CÔ HÀ', 'Xe tăng đã nổ máy! Phá cửa nhà kho lao thẳng ra khỏi ngôi trường ma ám!');
    camera.position.set(6, 2.1, -34); camera.lookAt(0, 1.5, -42);
    tankGroup.position.set(t < 1.3 ? Math.sin(t * 28) * 0.05 : 0, t < 1.3 ? Math.abs(Math.sin(t * 22)) * 0.04 : 0, t < 1.3 ? -45 : -45 + (t - 1.3) * 16);
  } else if (t < 4.6) {
    const lt = t - 2.2; tankGroup.position.set(0, 0, -30.6 + lt * 18.2);
    showCutsceneCaption('ĐỒ TỂ TRẦN BÌNH & ĐỘ MIXI', '*DỊCH CHUYỂN!* "Đứng lại! BÀNH TRƯỚNG LÃNH ĐỊA: VÔ HẠN VỖ—"');
    if (lt < 0.25) _safeSound('playDomainExpansion');
    const lift = Math.min(1, lt / 0.9);
    [bossGroup, viceBossGroup].forEach(g => { if (g.userData.leftArm) { g.userData.leftArm.rotation.x = -2.3 * lift; g.userData.rightArm.rotation.x = -2.3 * lift; } });
    camera.position.set(8, 2.4, 24); camera.lookAt(0, 1.6, 8);
  } else if (t < 7.6) {
    tankGroup.position.set(0, 0, 11 + (t - 4.6) * 43);
    if (!endingCutscene.collision && tankGroup.position.z >= 11.5) {
      endingCutscene.collision = true; endingCutscene.shakeTime = 0.85; endingCutscene.shakeIntensity = 1.1; _safeSound('playTankRoar'); _safeSound('playHakiBurst');
      endingCutscene.bossVel.set(-3.5, 16, -9); endingCutscene.bossAngular.set(7, 3, 6);
      showCutsceneCaption('💥 RẦM!!!', '"Á Á Á Á!!!" — Chưa kịp đọc xong tên chiêu, Trần Bình và Độ Mixi đã bị xe tăng húc bay lên trời!');
    }
    if (!endingCutscene.viceCollision && tankGroup.position.z >= 17.5) {
      endingCutscene.viceCollision = true; endingCutscene.shakeTime = 0.7; endingCutscene.shakeIntensity = 1.1; _safeSound('playHakiBurst');
      endingCutscene.viceVel.set(3.5, 17, -8); endingCutscene.viceAngular.set(6, -3, 5);
    }
    if (endingCutscene.collision) { endingCutscene.bossVel.y -= 20 * dt; bossGroup.position.addScaledVector(endingCutscene.bossVel, dt); bossGroup.rotation.x += endingCutscene.bossAngular.x * dt; bossGroup.rotation.z += endingCutscene.bossAngular.z * dt; }
    if (endingCutscene.viceCollision) { endingCutscene.viceVel.y -= 20 * dt; viceBossGroup.position.addScaledVector(endingCutscene.viceVel, dt); viceBossGroup.rotation.x += endingCutscene.viceAngular.x * dt; viceBossGroup.rotation.z += endingCutscene.viceAngular.z * dt; }
    if (!endingCutscene.gateBroken && tankGroup.position.z >= 123) {
      endingCutscene.gateBroken = true; endingCutscene.shakeTime = 0.6; endingCutscene.shakeIntensity = 0.9; unlockDoorAABB('main_gate'); _safeSound('playHakiBurst');
      if (mainGateMesh) { mainGateMesh.position.set(0, 0.2, 131); mainGateMesh.rotation.set(Math.PI / 2, 0, 0); mainGateMesh.updateMatrix(); }
      showCutsceneCaption('CỔNG SẮT BỊ HÚC SẬP!', 'Xe tăng tông bay cánh cổng ngôi trường ma ám, thoát ra ngoài an toàn!');
    }
    camera.position.set(11, 4.2, Math.min(138, tankGroup.position.z + 10)); camera.lookAt(0, 2.0, tankGroup.position.z - 2);
  } else if (t < 9.8) {
    if (!endingCutscene.bossLanded) { endingCutscene.bossLanded = true; bossGroup.position.set(-3, 12.6, -26); bossGroup.rotation.set(Math.PI / 2, 0, 0); }
    if (!endingCutscene.viceLanded) { endingCutscene.viceLanded = true; viceBossGroup.position.set(3, 12.6, -26); viceBossGroup.rotation.set(Math.PI / 2, 0, 0); }
    tankGroup.position.set(0, 0, 140);
    if (!redButtonGroup) { redButtonGroup = buildRedButtonProp(); redButtonGroup.position.set(0, 3.0, 141.2); redButtonGroup.rotation.set(0.35, 0, 0); scene.add(redButtonGroup); }
    showCutsceneCaption('CÔ HÀ', '"Ngôi trường ma ám này không thể để tồn tại thêm nữa! Tạm biệt!" — *LẤY NÚT ĐỎ RA BẤM!*');
    if (t - 7.6 > 1.1 && !endingCutscene.buttonPressed) { endingCutscene.buttonPressed = true; if (redButtonGroup.userData.btnMesh) redButtonGroup.userData.btnMesh.position.y = 0.095; _safeSound('playGunshot'); _safeSound('playAlarm', 'playHakiBurst'); }
    camera.position.set(0, 3.45, 142.1); camera.lookAt(0, 3.0, 141.2);
  } else if (t < 13.0) {
    if (redButtonGroup) redButtonGroup.visible = false;
    if (!endingMissilesSpawned) {
      endingMissilesSpawned = true; _safeSound('playTankRoar');
      const cols = [0xdc2626, 0x2563eb, 0xf8fafc, 0xfacc15];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.25, dist = 160 + (i % 3) * 20;
        const st = new THREE.Vector3(Math.cos(ang) * dist, 75 + (i % 4) * 14, Math.sin(ang) * dist - 10), ed = new THREE.Vector3((Math.random() - 0.5) * 44, 2, -15 + (Math.random() - 0.5) * 35);
        const mesh = buildMissileMesh(cols[i % 4]); mesh.position.copy(st); mesh.lookAt(ed); scene.add(mesh); endingMissiles.push({ mesh, start: st, end: ed, hit: false });
      }
    }
    const p = Math.min(1, (t - 9.8) / 2.6);
    showCutsceneCaption('🚀 MƯA TÊN LỬA TỨ PHƯƠNG!', '8 quả tên lửa từ bốn phương lao thẳng xuống dội bom ngôi trường ma ám!');
    endingMissiles.forEach(m => { m.mesh.position.lerpVectors(m.start, m.end, p); m.mesh.lookAt(m.end); if (p >= 0.98 && !m.hit) { m.hit = true; m.mesh.visible = false; endingCutscene.shakeTime = 0.7; endingCutscene.shakeIntensity = 1.2; _safeSound('playHakiBurst'); } });
    camera.position.set(0, 52, 152); camera.lookAt(0, 12, -10);
  } else if (t < 16.0) {
    if (!endingNukeSpawned) { endingNukeSpawned = true; endingNuke = buildNukeMesh(); endingNuke.scale.set(2.8, 2.8, 2.8); endingNuke.position.set(0, 135, -10); markDynamic(endingNuke); scene.add(endingNuke); _safeSound('playTankRoar'); }
    const p = Math.min(1, (t - 13.0) / 2.9); endingNuke.position.y = 135 - (p * p) * 131; endingNuke.rotation.y += dt * 2.2;
    if (endingNuke.userData.blinkMat) endingNuke.userData.blinkMat.color.setHex(Math.floor(t * 10) % 2 === 0 ? 0xff0000 : 0xffff00);
    showCutsceneCaption('☢️ LITTLE BOY & FAT MAN', 'Một quả BOM HẠT NHÂN SIÊU TO KHỔNG LỒ rít gió lao thẳng xuống giữa khu nhà hoang!');
    camera.position.set(26, Math.max(18, endingNuke.position.y + 8), 40); camera.lookAt(0, endingNuke.position.y, -10);
  } else if (t < 20.0) {
    const lt = t - 16.0;
    if (!endingExplosionTriggered) {
      endingExplosionTriggered = true; endingCutscene.shakeTime = 1.8; endingCutscene.shakeIntensity = 2.4;
      if (endingNuke) { scene.remove(endingNuke); endingNuke = null; }
      _safeSound('playBoom', 'playTankRoar'); _safeSound('playDomainExpansion');
      mushroomCloudMesh = buildMushroomCloud(); mushroomCloudMesh.position.set(0, 0, -10); mushroomCloudMesh.scale.set(0.1, 0.1, 0.1); scene.add(mushroomCloudMesh);
    }
    scene.background.setHex(lt < 0.35 ? 0xffffff : lt < 0.8 ? 0xffaa00 : lt < 1.5 ? 0x661a00 : 0x1f0705);
    const gs = 1.0 + Math.min(1, lt / 2.2) * 4.5; if (mushroomCloudMesh) mushroomCloudMesh.scale.set(gs, gs * 1.25, gs);
    if (!endingCutscene.cloudsShown && lt > 1.2) {
      endingCutscene.cloudsShown = true;
      ['quy', 'tinh', 'nhien', 'thach', 'huan', 'vu'].forEach((id, i) => { if (npcs[id]) { npcs[id].visible = true; npcs[id].position.set(-10 + i * 4, 58, 12); npcs[id].rotation.set(0, 0, 0); } });
      _safeSound('playMemeLaugh');
    }
    showCutsceneCaption('☢️ CHIẾN THẮNG TUYỆT ĐỐI!', 'Cột nấm hạt nhân khổng lồ như Hiroshima & Nagasaki bốc lên ngút trời — 6 linh hồn vẫn lơ lửng vỗ tay trên mây...');
    camera.position.set(0, 56, 158); camera.lookAt(0, 42, -10);
  } else if (!endingCutscene.endShown) {
    endingCutscene.endShown = true; hideCutsceneCaption();
    document.getElementById('end-title').textContent = '🏆 CHIẾN THẮNG — THE END!';
    document.getElementById('end-desc').textContent = player.inventory.shell
      ? 'Cô Hà đã lái xe tăng húc bay Đồ Tể Trần Bình & Độ Mixi lúc chưa kịp Bành Trướng Lãnh Địa, bấm nút đỏ xóa sổ ngôi trường ma ám (kèm Đạn Pháo giả)! 6 đứa vẫn vỗ tay trên mây...'
      : 'Cô Hà đã húc bay Đồ Tể Trần Bình & Độ Mixi, tông sập cổng rồi bấm nút đỏ gọi mưa tên lửa cùng bom hạt nhân siêu to xóa sổ ngôi trường ma ám!';
    document.getElementById('btn-retry').style.display = 'none';
    document.getElementById('end-screen').classList.remove('hidden');
  }
  if (sh) { camera.position.x += sh.x; camera.position.y += sh.y; camera.position.z += sh.z; }
  tankGroup.updateMatrixWorld(true); bossGroup.updateMatrixWorld(true); viceBossGroup.updateMatrixWorld(true);
  if (endingNuke) endingNuke.updateMatrixWorld(true); if (mushroomCloudMesh) mushroomCloudMesh.updateMatrixWorld(true);
}

// ============================================================
// SECTION 19–23 — GAMEPLAY, 2 BOSS, 5 BẢO VỆ & 7 HỒN MA (20S)
// ============================================================
function getGroundHeightAt(x, yFeet, z) {
  if (x >= -36 && x <= 36 && z >= -32 && z <= -20) {
    if (x >= 29.8 && x <= 36.0 && z <= -20.0 && z >= -29.8 && yFeet <= 4.6) return THREE.MathUtils.clamp((-20.2 - z) / 9.2, 0, 1) * 4.0;
    if (x >= -36.0 && x <= -29.8 && z <= -20.0 && z >= -29.8 && yFeet >= 3.5 && yFeet <= 8.6) return 4.0 + THREE.MathUtils.clamp((-20.2 - z) / 9.2, 0, 1) * 4.0;
    if (yFeet >= 7.4 && !(x <= -29.8 && z <= -20.0 && z >= -29.6)) return 8.0;
    if (yFeet >= 3.4 && !(x >= 29.8 && z <= -20.0 && z >= -29.6)) return 4.0;
  }
  return 0;
}

const _gpFwd = new THREE.Vector3(), _gpRight = new THREE.Vector3(), _gpInput = new THREE.Vector3();
function updateGameplay(dt) {
  if (!document.getElementById('computer-modal').classList.contains('hidden')) return;
  _gpFwd.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  _gpRight.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  _gpInput.set(0, 0, 0);

  if (inputState.forward) _gpInput.add(_gpFwd);
  if (inputState.backward) _gpInput.sub(_gpFwd);
  if (inputState.right) _gpInput.add(_gpRight);
  if (inputState.left) _gpInput.sub(_gpRight);
  if (Math.abs(joyVec.x) > 0.08 || Math.abs(joyVec.y) > 0.08) {
    _gpInput.addScaledVector(_gpFwd, -joyVec.y);
    _gpInput.addScaledVector(_gpRight, joyVec.x);
  }
  if (_gpInput.lengthSq() > 1) _gpInput.normalize();

  const wantSprint = inputState.sprint || mobSprintOn;
  const isSpr = wantSprint && player.stamina > 5 && !player.crouching && _gpInput.lengthSq() > 0.02;
  let spd = isSpr ? player.sprintSpeed : player.walkSpeed;
  player.stamina = Math.max(0, Math.min(100, player.stamina + (isSpr ? -20 : 25) * dt));
  if (player.crouching) spd *= 0.55;
  const ac = Math.min(1, 18 * dt);
  player.vel.x += (_gpInput.x * spd - player.vel.x) * ac; player.vel.z += (_gpInput.z * spd - player.vel.z) * ac;
  if (inputState.jump && player.onGround) { player.vel.y = player.jumpForce; player.onGround = false; }
  player.vel.y -= player.gravity * dt;

  player.pos.x = THREE.MathUtils.clamp(player.pos.x + player.vel.x * dt, -128, 128);
  player.pos.z = THREE.MathUtils.clamp(player.pos.z + player.vel.z * dt, -128, 128);
  player.pos.y += player.vel.y * dt;
  const eyeH = player.crouching ? 1.1 : player.eyeHeight;
  resolvePlayerCollisions(player.pos, eyeH);

  const feetY = player.pos.y - eyeH, floorY = getGroundHeightAt(player.pos.x, feetY + 0.35, player.pos.z);
  if (feetY <= floorY && player.vel.y <= 0) { player.pos.y = floorY + eyeH; player.vel.y = 0; player.onGround = true; }
  else if (feetY > floorY + 0.08) player.onGround = false;
  if (player.onGround && Math.abs(feetY - floorY) <= 0.35) player.pos.y = floorY + eyeH;

  const bob = (player.onGround && Math.hypot(player.vel.x, player.vel.z) > 0.5) ? Math.sin(clock.elapsedTime * 13) * 0.04 : 0;
  camera.up.set(0, 1, 0); camera.position.set(player.pos.x, player.pos.y + bob, player.pos.z);
  camera.rotation.order = 'YXZ'; camera.rotation.set(player.pitch, player.yaw, 0);

  if (player.batonCooldown > 0) { player.batonCooldown = Math.max(0, player.batonCooldown - dt); updateBatonUI(); }
  if (batonMesh && batonMesh.userData.tipMat) { const p = 0.7 + Math.sin(clock.elapsedTime * 12) * 0.3; batonMesh.userData.tipMat.color.setRGB(0.13 * p, 0.83 * p, 0.93 * p); }
  const stEl = document.getElementById('stamina-fill'); if (stEl) stEl.style.width = `${player.stamina}%`;
  const slEl = document.getElementById('stealth-status'); if (slEl) slEl.textContent = !player.onGround ? 'Đang nhảy' : (player.crouching ? 'Đang cúi (Êm)' : (isSpr ? 'Chạy nhanh (Ồn)' : 'Đi bộ'));

  if (gameState === 'SCENE2_PLAY') {
    if (player.pos.distanceTo(npcs.nhien.position) < 5.0) {
      playDialogueSequence([
        { speaker: 'NHIÊN', text: 'Tới Hội Trường Hoang rồi nè Vũ! Nghe nói đêm nào Đồ Tể Trần Bình với Độ Mixi cũng đi săn người ở đây đó haha.' },
        { speaker: 'VŨ', text: 'Đừng nói gở chứ ông, lạnh sống lưng thiệt rồi đó!' }
      ], startScene3);
    }
    return;
  }

  let near = null, bd = 4.6;
  for (const it of interactables) {
    if (!it.active) continue;
    it.mesh.rotation.y += dt * 2.0;
    const hd = Math.hypot(player.pos.x - it.pos.x, player.pos.z - it.pos.z);
    if (Math.abs((player.pos.y - eyeH) - (it.pos.y - 1.0)) < 2.6 && hd < bd) { bd = hd; near = it; }
  }
  const pr = document.getElementById('interact-prompt');
  if (near) { if (pr) { pr.classList.remove('hidden'); pr.innerHTML = controlMode === 'mobile' ? `Bấm <b>[E]</b>: ${near.name}` : `Nhấn <b>[E]</b>: ${near.name}`; } if (inputState.interact) { inputState.interact = false; near.onUse(near); } }
  else if (pr) pr.classList.add('hidden');

  updateSingleBoss(bossGroup, bossAI, bossV9, dt, isSpr, true);
  updateSingleBoss(viceBossGroup, viceBossAI, viceBossV11, dt, false, false);
  updateMinionGhosts(dt); updateSecurityGuards(dt); updateGhostCountdownUI();
}

function updateSingleBoss(grp, ai, st, dt, playerSprinting, isPrimary) {
  if (st.pickupBoostTimer > 0) st.pickupBoostTimer = Math.max(0, st.pickupBoostTimer - dt);
  if (st.stunTimer > 0) { st.stunTimer -= dt; grp.rotation.z = Math.sin(clock.elapsedTime * 30) * 0.35; if (st.stunTimer <= 0) grp.rotation.z = 0; return; }

  const eyeH = player.crouching ? 1.1 : player.eyeHeight, pfY = player.pos.y - eyeH;
  const hDist = Math.hypot(player.pos.x - ai.pos.x, player.pos.z - ai.pos.z), yDiff = Math.abs(pfY - ai.pos.y);
  if (hDist <= 1.95 && yDiff <= 2.2 && _v9HasLineOfSight(ai.pos, player.pos, eyeH)) { handlePlayerCaught(); return; }

  const dP = ai.pos.distanceTo(player.pos), viewR = player.crouching ? 11 : 24;
  let canSee = false;
  if (dP < 45) {
    if (clock.elapsedTime - st.lastLoSAt > 0.12) { st.lastLoSAt = clock.elapsedTime; st.lastCanSee = yDiff < 2.4 && _isInConeYaw(grp, ai.pos, player.pos, 115, viewR) && _v9HasLineOfSight(ai.pos, player.pos, eyeH); }
    canSee = st.lastCanSee;
  } else st.lastCanSee = false;

  if (canSee) { st.lastKnownPos.copy(player.pos); st.lastKnownValid = true; st.lostSightTimer = 0; if (st.state !== 'CHASE') { st.state = 'CHASE'; st.searchTimer = 0; } }
  else if (st.state === 'CHASE' && (st.lostSightTimer += dt) > 2.5) { st.state = 'SEARCH'; st.searchTimer = 3.5; st.lostSightTimer = 0; st.speedBoostActive = false; }

  if (st.state !== 'CHASE') {
    for (let i = _v9NoiseQueue.length - 1; i >= 0; i--) {
      const ev = _v9NoiseQueue[i];
      if (Math.hypot(ai.pos.x - ev.x, ai.pos.z - ev.z) <= ev.radius && Math.abs(ai.pos.y - ev.y) < 3.0) {
        st.state = 'INVESTIGATE'; st.lastKnownPos.set(ev.x, ai.pos.y, ev.z); st.lastKnownValid = true; st.searchTimer = 0; st.lostSightTimer = 0; if (isPrimary) _v9NoiseQueue.splice(i, 1); break;
      }
    }
  }

  const cfg = SPEED_CONFIG[controlMode];
  const base = cfg.bossPatrol, chase = cfg.bossChase;
  let spd = base, target = null, rot = 0;
  if (st.state === 'CHASE') { spd = chase; target = canSee ? player.pos : st.lastKnownPos; }
  else if (st.state === 'INVESTIGATE') { if (ai.pos.distanceTo(st.lastKnownPos) < 2.2) { st.state = 'SEARCH'; st.searchTimer = 3.5; } else { spd = base * 1.15; target = st.lastKnownPos; } }
  else if (st.state === 'SEARCH') { if (ai.pos.distanceTo(st.lastKnownPos) > 1.5) { spd = base * 1.15; target = st.lastKnownPos; } else { spd = 0; rot = 1.5; if ((st.searchTimer -= dt) <= 0) { st.state = 'PATROL'; st.speedBoostActive = false; } } }
  else { if (ai.pos.distanceTo(ai.targetPoint) < 1.8) ai.targetPoint.copy(ai.waypoints[Math.floor(Math.random() * ai.waypoints.length)]); target = ai.targetPoint; }

  if (st.pickupBoostTimer > 0) spd *= 1.65; else if (st.speedBoostActive) spd *= 1.3;
  let moved = false;
  if (target && spd > 0.01) {
    _v9BossFwd.set(target.x - ai.pos.x, 0, target.z - ai.pos.z); const dl = _v9BossFwd.length();
    if (dl > 0.05) {
      _v9BossFwd.multiplyScalar(1 / dl);
      moveEntityNoClip(ai.pos, _v9BossFwd.x * spd * dt, _v9BossFwd.z * spd * dt, 0.45);
      grp.position.copy(ai.pos); grp.rotation.y = _lerpAngle(grp.rotation.y, Math.atan2(_v9BossFwd.x, _v9BossFwd.z), Math.min(1, 8 * dt));
      st.walkCycle += dt * spd * 1.6; const sw = Math.sin(st.walkCycle) * 0.55;
      if (grp.userData.leftLeg) { grp.userData.leftLeg.rotation.x = sw; grp.userData.rightLeg.rotation.x = -sw; grp.userData.leftArm.rotation.x = -sw * 0.8; grp.userData.rightArm.rotation.x = sw * 0.8; }
      moved = true;
    }
  }
  if (rot > 0) grp.rotation.y += dt * rot;
  if (moved && ai.pos.distanceToSquared(st.prevPos) < 0.0004) { if ((st.stuckTimer += dt) > 1.0) { st.stuckTimer = 0; st.speedBoostActive = false; st.state = 'PATROL'; ai.targetPoint.copy(ai.waypoints[Math.floor(Math.random() * ai.waypoints.length)]); } } else st.stuckTimer = 0;
  st.prevPos.copy(ai.pos);

  st.clapCooldown -= dt;
  const maxR = isPrimary ? 26 : 24;
  const vig = isPrimary ? document.getElementById('danger-vignette') : null;
  const vKey = isPrimary ? 'tranbinh' : 'domixi';
  if (dP < maxR) {
    const vol = Math.max(0.15, 1 - dP / maxR);
    if (vig) vig.style.boxShadow = `inset 0 0 120px rgba(220,38,38,${vol * 0.65})`;
    if (typeof soundEngine !== 'undefined' && soundEngine.updateBossVoiceVol) soundEngine.updateBossVoiceVol(vKey, vol);
    if (st.clapCooldown <= 0) {
      _safeSound(isPrimary ? 'playBinhVoice' : 'playMixiVoice', 'playClap', vol);
      st.clapCooldown = isPrimary ? 7.0 : 12.0; // Khớp độ dài từng clip để không bị lặp đè
    }
  } else {
    if (vig) vig.style.boxShadow = 'inset 0 0 120px rgba(220,38,38,0)';
    if (typeof soundEngine !== 'undefined' && soundEngine.updateBossVoiceVol) soundEngine.updateBossVoiceVol(vKey, 0);
  }

  if (isPrimary) {
    if (playerSprinting && Math.hypot(player.vel.x, player.vel.z) > 3 && clock.elapsedTime - st.lastSprintNoise > 0.6) { st.lastSprintNoise = clock.elapsedTime; emitNoise(player.pos, 20, 'sprint'); }
    for (let i = _v9NoiseQueue.length - 1; i >= 0; i--) if (clock.elapsedTime - _v9NoiseQueue[i].t > 5.0) _v9NoiseQueue.splice(i, 1);
  }
}

function initSecurityGuards() {
  if (securityGuards.length > 0) return;
  [
    [new THREE.Vector3(-28, 0, 34), new THREE.Vector3(28, 0, 34), new THREE.Vector3(28, 0, -10), new THREE.Vector3(-28, 0, -10)],
    [new THREE.Vector3(-40, 0, 32), new THREE.Vector3(-62, 0, 32), new THREE.Vector3(-62, 0, -12), new THREE.Vector3(-36, 0, -12)],
    [new THREE.Vector3(36, 0, 32), new THREE.Vector3(58, 0, 32), new THREE.Vector3(58, 0, -15), new THREE.Vector3(36, 0, -15)],
    [new THREE.Vector3(-35, 0, 68), new THREE.Vector3(35, 0, 68), new THREE.Vector3(35, 0, 112), new THREE.Vector3(-35, 0, 112)],
    [new THREE.Vector3(-24, 0, -40), new THREE.Vector3(60, 0, -40), new THREE.Vector3(60, 0, -52), new THREE.Vector3(-24, 0, -52)]
  ].forEach((route, idx) => {
    const g = new THREE.Group(), sm = new THREE.MeshLambertMaterial({ color: 0x1e3a8a }), pm = new THREE.MeshLambertMaterial({ color: 0x0f172a }), sk = new THREE.MeshLambertMaterial({ color: 0xf1c27d });
    const bd = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 0.3), sm); bd.position.y = 1.28;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sk); hd.position.y = 1.94;
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 10), sm); cp.position.y = 2.12;
    const lL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.88, 0.2), pm); lL.position.set(-0.15, 0.44, 0);
    const lR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.88, 0.2), pm); lR.position.set(0.15, 0.44, 0);
    g.add(bd, hd, cp, lL, lR); g.position.copy(route[0]); g.visible = false; markDynamic(g); scene.add(g);
    securityGuards.push({ group: g, legL: lL, legR: lR, route, ri: 1, alertCd: 0, walkCycle: idx, stuckTimer: 0, prevPos: route[0].clone() });
  });
}

function updateSecurityGuards(dt) {
  const eyeH = player.crouching ? 1.1 : player.eyeHeight, pfY = player.pos.y - eyeH, vr = player.crouching ? 9 : 18;
  for (const b of securityGuards) {
    if (!b.group.visible) b.group.visible = true;
    if (b.alertCd > 0) b.alertCd -= dt;
    const tg = b.route[b.ri], dx = tg.x - b.group.position.x, dz = tg.z - b.group.position.z, d = Math.hypot(dx, dz);
    if (d < 1.0) { b.ri = (b.ri + 1) % b.route.length; b.stuckTimer = 0; }
    else {
      const gSpd = SPEED_CONFIG[controlMode].guard;
      moveEntityNoClip(b.group.position, (dx / d) * gSpd * dt, (dz / d) * gSpd * dt, 0.4)
      b.group.rotation.y = _lerpAngle(b.group.rotation.y, Math.atan2(dx, dz), Math.min(1, 8 * dt));
      b.walkCycle += dt * 8; const sw = Math.sin(b.walkCycle) * 0.5; b.legL.rotation.x = sw; b.legR.rotation.x = -sw;
      if (b.group.position.distanceToSquared(b.prevPos) < 0.0004) { if ((b.stuckTimer += dt) > 1.2) { b.stuckTimer = 0; b.ri = (b.ri + 1) % b.route.length; } } else b.stuckTimer = 0;
      b.prevPos.copy(b.group.position);
    }
    if (Math.abs(b.group.position.y - pfY) < 2.4 && b.group.position.distanceTo(player.pos) <= vr && _isInConeYaw(b.group, b.group.position, player.pos, 110, vr) && _v9HasLineOfSight(b.group.position, player.pos, eyeH)) {
      [bossV9, viceBossV11].forEach(s => { s.lastKnownPos.copy(player.pos); s.lastKnownValid = true; s.lostSightTimer = 0; s.state = 'CHASE'; s.speedBoostActive = true; s.pickupBoostTimer = Math.max(s.pickupBoostTimer, 3.0); });
      if (b.alertCd <= 0) { b.alertCd = 5.0; emitNoise(player.pos, 65, 'guard'); _safeSound('playAlarm', 'playClap', 0.5); showToast('🚨 BẢO VỆ MA ÁM PHÁT HIỆN! Đã báo Trần Bình & Độ Mixi tăng tốc lao tới!'); }
    }
  }
}

function updateMinionGhosts(dt) {
  const eyeH = player.crouching ? 1.1 : player.eyeHeight, pfY = player.pos.y - eyeH, vr = player.crouching ? 8.5 : 18;
  for (const m of minionGhosts) {
    if (!m.group.visible) continue;
    if (m.disabledTimer > 0) {
      m.disabledTimer -= dt; if (m.cloakMat) { m.cloakMat.color.setHex(0x555555); m.cloakMat.opacity = 0.35; }
      m.group.rotation.y += dt * 0.4; m.group.position.y = m.pos.y + Math.sin(clock.elapsedTime * 1.2 + m.pos.x) * 0.06;
      if (m.disabledTimer <= 0) { m.state = 'PATROL'; m.attachCooldown = 0; if (m.cloakMat) { m.cloakMat.color.setHex(0x0a0a1a); m.cloakMat.opacity = 0.88; } m.target.set(m.homePos.x + (Math.random() - 0.5) * 40, m.homePos.y, m.homePos.z + (Math.random() - 0.5) * 40); }
      continue;
    }
    if (m.attachCooldown > 0) m.attachCooldown = Math.max(0, m.attachCooldown - dt);
    if (m.attachedToPlayer) {
      m.attachTimer -= dt; m.pos.set(player.pos.x, player.pos.y + 1.2, player.pos.z);
      m.group.position.set(m.pos.x, m.pos.y + Math.sin(clock.elapsedTime * 10) * 0.1, m.pos.z); m.group.rotation.y += dt * 6;
      [bossV9, viceBossV11].forEach(s => { s.lastKnownPos.copy(player.pos); s.lastKnownValid = true; s.lostSightTimer = 0; s.state = 'CHASE'; s.speedBoostActive = true; s.pickupBoostTimer = Math.max(s.pickupBoostTimer, 2.5); });
      if (Math.floor(m.attachTimer * 10) % 5 === 0) { emitNoise(player.pos, 60, 'ghost_attach'); _safeSound('playClap', null, 0.3); }
      if (m.attachTimer <= 0) {
        m.attachedToPlayer = false; m.attachCooldown = 4.0; m.disabledTimer = 20.0;
        m.pos.set(player.pos.x, player.pos.y - player.eyeHeight, player.pos.z); m.group.position.set(m.pos.x, m.pos.y + 1.0, m.pos.z);
        if (m.cloakMat) { m.cloakMat.color.setHex(0x555555); m.cloakMat.opacity = 0.35; }
        showToast('👻 Bóng ma cạn năng lượng — bị vô hiệu hóa 20s!');
      }
      continue;
    }
    const dG = m.pos.distanceTo(player.pos); let canSee = false;
    if (dG < 45) {
      if (clock.elapsedTime - m.lastLoSAt > 0.12) { m.lastLoSAt = clock.elapsedTime; m.lastCanSee = Math.abs(m.pos.y - pfY) < 2.4 && _isInConeYaw(m.group, m.pos, player.pos, 100, vr) && _v9HasLineOfSight(m.pos, player.pos, eyeH); }
      canSee = m.lastCanSee;
    } else m.lastCanSee = false;

    if (canSee) {
      m.state = 'CHASE'; m.lostTimer = 0; m.lastKnownPos.set(player.pos.x, m.pos.y, player.pos.z); m.target.copy(m.lastKnownPos);
      if (dG <= 1.8 && m.attachCooldown <= 0) { m.attachedToPlayer = true; m.attachTimer = 2.0; emitNoise(player.pos, 70, 'ghost_start'); _safeSound('playHakiBurst'); showToast('⚠️ BÓNG MA BÁM NGƯƠI! Trần Bình & Độ Mixi đang tăng tốc lao tới!'); continue; }
      if ((m.howlCooldown -= dt) <= 0) { m.howlCooldown = 2.0; emitNoise(m.pos, 55, 'ghost_howl'); _safeSound('playClap', null, 0.35); }
    } else if (m.state === 'CHASE' && (m.lostTimer += dt) > 2.2) { m.state = 'PATROL'; m.lostTimer = 0; m.target.set(m.homePos.x + (Math.random() - 0.5) * 40, m.homePos.y, m.homePos.z + (Math.random() - 0.5) * 40); }

    const gCfg = SPEED_CONFIG[controlMode];
    const spd = m.state === 'CHASE' ? gCfg.ghostChase : gCfg.ghostPatrol;
    const dx = m.target.x - m.pos.x, dz = m.target.z - m.pos.z, d = Math.hypot(dx, dz);
    if (d > 1.5) { m.pos.x += (dx / d) * spd * dt; m.pos.z += (dz / d) * spd * dt; m.group.position.set(m.pos.x, m.pos.y + Math.sin(clock.elapsedTime * 2 + m.pos.x) * 0.15, m.pos.z); m.group.rotation.y = _lerpAngle(m.group.rotation.y, Math.atan2(dx, dz), Math.min(1, 6 * dt)); }
    else if (m.state === 'PATROL') m.target.set(m.homePos.x + (Math.random() - 0.5) * 40, m.homePos.y, m.homePos.z + (Math.random() - 0.5) * 40);
  }
}

// ============================================================
// SECTION 24–26 — STUN BATON & SACRIFICE CUTSCENE (THUA)
// ============================================================
function useStunBaton() {
  if (gameState !== 'SCENE5_PLAY') return;
  if (!player.hasBaton) return showToast('Chưa có Dùi Cui Điện! (Mở tủ Phòng Quản Trị Lầu 2)');
  if (player.batonCooldown > 0) return showToast(`Dùi cui đang sạc: còn ${player.batonCooldown.toFixed(1)}s`);
  player.batonCooldown = 30; updateBatonUI(); emitNoise(player.pos, 35, 'baton'); _safeSound('playBaton', 'playGunshot');
  const cd = new THREE.Vector3(); camera.getWorldDirection(cd); const fc = new THREE.Vector3(cd.x, 0, cd.z).normalize();
  let hit = false;
  [[bossAI, bossV9], [viceBossAI, viceBossV11]].forEach(([ai, st]) => {
    const tb = new THREE.Vector3().subVectors(ai.pos, player.pos); tb.y = 0; const d = tb.length();
    if (d <= 4.5 && d > 0.01 && fc.dot(tb.normalize()) > 0.55 && Math.abs(ai.pos.y - (player.pos.y - player.eyeHeight)) < 2.4) {
      st.stunTimer = 10; st.state = 'SEARCH'; st.searchTimer = 2.5; st.speedBoostActive = false; st.lastKnownPos.copy(player.pos); hit = true;
    }
  });
  if (hit) { _safeSound('playHakiBurst'); showToast('⚡ TRÚNG ĐIỆN! Boss choáng 10 giây — Chạy mau!'); } else showToast('Đánh trượt! (Hồi chiêu 30s)');
}

function handlePlayerCaught() { if (gameState !== 'SACRIFICE_CUTSCENE' && gameState !== 'GAMEOVER' && gameState !== 'ENDING') startSacrificeCutscene(); }

function buildNukeMesh() {
  const g = new THREE.Group();
  const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 5.5, 14), new THREE.MeshLambertMaterial({ color: 0x365314 }));
  const ns = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.8, 14), new THREE.MeshLambertMaterial({ color: 0x1a2e05 })); ns.position.y = -3.65; ns.rotation.x = Math.PI;
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff0000 })); bl.position.y = -4.5;
  g.add(bd, ns, bl);
  for (let i = 0; i < 3; i++) { const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.18, 14), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xdc2626 })); rg.position.y = -1.8 + i * 1.4; g.add(rg); }
  g.userData.blinkMat = bl.material; g.rotation.x = Math.PI; return g;
}

function buildMushroomCloud() {
  const g = new THREE.Group();
  const st = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 7, 22, 16), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 })); st.position.y = 11;
  const cp = new THREE.Mesh(new THREE.SphereGeometry(12, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.94 })); cp.position.y = 23; cp.scale.set(1.15, 0.72, 1.15);
  const rm = new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.65 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(14, 2.8, 8, 22), rm); r1.position.y = 23; r1.rotation.x = Math.PI / 2;
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(19, 2.4, 8, 22), rm); r2.position.y = 20; r2.rotation.x = Math.PI / 2;
  const sh = new THREE.Mesh(new THREE.RingGeometry(4, 34, 28), new THREE.MeshBasicMaterial({ color: 0xff4500, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.6;
  const pl = new THREE.PointLight(0xff8800, 3.5, 110); pl.position.y = 18;
  g.add(st, cp, r1, r2, sh, pl); return g;
}

function startSacrificeCutscene() {
  gameState = 'SACRIFICE_CUTSCENE'; clearCutsceneProjectiles();
  Object.assign(sacrificeCutscene, { active: true, time: 0, shakeTime: 0, shakeIntensity: 0, nukeSpawned: false, explosionTriggered: false, mushroomSpawned: false, endShown: false, ritualStarted: false, missilesSpawned: false });
  sacrificeNukesSpawned = false; handGroup.visible = false;
  if (document.exitPointerLock) document.exitPointerLock();
  syncMobileControlsVisibility();
  document.getElementById('hud')?.classList.add('hidden'); document.getElementById('interact-prompt')?.classList.add('hidden');
  const gUI = document.getElementById('ghost-countdown-ui'); if (gUI) gUI.style.display = 'none';
  minionGhosts.forEach(m => { m.group.visible = false; }); securityGuards.forEach(g => { g.group.visible = false; });

  const cx = player.pos.x, cz = player.pos.z;
  bossAI.pos.set(cx - 3, 0, cz - 4); viceBossAI.pos.set(cx + 3, 0, cz - 4);
  bossGroup.position.copy(bossAI.pos); viceBossGroup.position.copy(viceBossAI.pos);
  bossGroup.lookAt(cx, 1, cz); viceBossGroup.lookAt(cx, 1, cz);
  [bossGroup, viceBossGroup].forEach(g => { if (g.userData.leftArm) { g.userData.leftArm.rotation.x = -2.8; g.userData.rightArm.rotation.x = -2.8; } });
  ['quy', 'tinh', 'nhien', 'thach', 'huan', 'vu'].forEach((id, i) => {
    const a = (i / 6) * Math.PI * 2; npcs[id].visible = true; npcs[id].position.set(cx + Math.cos(a) * 2.6, 0.5, cz + Math.sin(a) * 2.6); npcs[id].rotation.y = -a + Math.PI;
  });
  camera.up.set(0, 1, 0); camera.position.set(cx + 10, 8, cz + 10); camera.lookAt(cx, 2, cz); _safeSound('playDomainExpansion');
}

function updateSacrificeCutscene(dt) {
  if (!sacrificeCutscene.active) return;
  sacrificeCutscene.time += dt; const t = sacrificeCutscene.time, cx = player.pos.x, cz = player.pos.z;
  let sh = null;
  if (sacrificeCutscene.shakeTime > 0) { sacrificeCutscene.shakeTime -= dt; const s = sacrificeCutscene.shakeIntensity * Math.max(0, sacrificeCutscene.shakeTime / 0.8); sh = { x: (Math.random() - 0.5) * s * 2, y: (Math.random() - 0.5) * s * 2, z: (Math.random() - 0.5) * s * 2 }; }

  if (t < 3.0) {
    if (!sacrificeCutscene.ritualStarted && t > 0.2) { sacrificeCutscene.ritualStarted = true; _safeSound('playHakiBurst'); sacrificeCutscene.shakeTime = 1.2; sacrificeCutscene.shakeIntensity = 0.5; }
    showCutsceneCaption('ĐỒ TỂ TRẦN BÌNH & ĐỘ MIXI', 'Cả hai hiến tế Cô Hà cùng 6 học sinh và đồng thanh hô vang: "ALLAHU AKBAR!!!"');
    const a = t * 0.85; camera.position.set(cx + Math.cos(a) * 12, 6.5 + Math.sin(t * 2) * 0.5, cz + Math.sin(a) * 12); camera.lookAt(cx, 2 + t * 0.65, cz);
    ['quy', 'tinh', 'nhien', 'thach', 'huan', 'vu'].forEach((id, i) => { if (npcs[id]) { npcs[id].position.y = 0.5 + Math.sin(t * 4 + i) * 0.25 + t * 0.8; npcs[id].rotation.y += dt * 1.5; } });
  } else if (t < 5.8) {
    if (!sacrificeCutscene.missilesSpawned) {
      sacrificeCutscene.missilesSpawned = true; _safeSound('playTankRoar');
      const cols = [0xdc2626, 0xfacc15, 0x2563eb, 0xf8fafc];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2, dist = 150 + (i % 3) * 18;
        const st = new THREE.Vector3(cx + Math.cos(ang) * dist, 68 + (i % 4) * 12, cz + Math.sin(ang) * dist), ed = new THREE.Vector3(cx + (Math.random() - 0.5) * 30, 2, cz + (Math.random() - 0.5) * 30);
        const mesh = buildMissileMesh(cols[i % 4]); mesh.position.copy(st); mesh.lookAt(ed); scene.add(mesh); sacrificeMissiles.push({ mesh, start: st, end: ed, hit: false });
      }
    }
    const p = Math.min(1, (t - 3.0) / 2.5);
    showCutsceneCaption('🚀 BÃO TÊN LỬA TỨ PHƯƠNG!', '8 quả tên lửa xé gió từ bốn phương lao thẳng về phía ngôi trường ma ám!');
    sacrificeMissiles.forEach(m => { m.mesh.position.lerpVectors(m.start, m.end, p); m.mesh.lookAt(m.end); if (p >= 0.98 && !m.hit) { m.hit = true; m.mesh.visible = false; sacrificeCutscene.shakeTime = 0.7; sacrificeCutscene.shakeIntensity = 1.1; _safeSound('playHakiBurst'); } });
    camera.position.set(cx + 38, 28, cz + 42); camera.lookAt(cx, 8, cz);
  } else if (t < 8.6) {
    if (!sacrificeNukesSpawned) {
      sacrificeNukesSpawned = true; sacrificeCutscene.nukeSpawned = true;
      [{ dx: 0, dz: 0, y0: 120, sc: 2.8 }, { dx: -14, dz: -12, y0: 132, sc: 2.5 }, { dx: 14, dz: 10, y0: 140, sc: 2.5 }].forEach(o => {
        const mesh = buildNukeMesh(); mesh.scale.set(o.sc, o.sc, o.sc); mesh.position.set(cx + o.dx, o.y0, cz + o.dz); markDynamic(mesh); scene.add(mesh); sacrificeNukes.push({ mesh, y0: o.y0 });
      });
      _safeSound('playTankRoar');
    }
    const p = Math.min(1, (t - 5.8) / 2.75), fall = p * p; let ly = 120;
    sacrificeNukes.forEach((n, i) => { n.mesh.position.y = Math.max(2, n.y0 - fall * (n.y0 - 2)); n.mesh.rotation.y += dt * (2.4 + i * 0.4); if (n.mesh.userData.blinkMat) n.mesh.userData.blinkMat.color.setHex(Math.floor(t * 10 + i) % 2 === 0 ? 0xff0000 : 0xffff00); if (i === 0) ly = n.mesh.position.y; });
    showCutsceneCaption('☢️ 3 QUẢ BOM HẠT NHÂN SIÊU TO KHỔNG LỒ!', 'Ba đầu đạn hạt nhân khổng lồ lao thẳng xuống sân hoang — không còn lối thoát!');
    camera.position.set(cx + 34, Math.max(14, ly + 8), cz + 38); camera.lookAt(cx, ly, cz);
  } else if (t < 12.2) {
    if (!sacrificeCutscene.explosionTriggered) {
      sacrificeCutscene.explosionTriggered = true; sacrificeCutscene.shakeTime = 2.0; sacrificeCutscene.shakeIntensity = 2.8;
      _safeSound('playBoom', 'playTankRoar'); _safeSound('playHakiBurst'); _safeSound('playDomainExpansion');
      sacrificeNukes.forEach(n => scene.remove(n.mesh)); sacrificeNukes = [];
    }
    const lt = t - 8.6;
    scene.background.setHex(lt < 0.4 ? 0xffffff : lt < 0.9 ? 0xffaa00 : lt < 1.6 ? 0x661100 : 0x220800);
    if (!sacrificeCutscene.mushroomSpawned) { sacrificeCutscene.mushroomSpawned = true; mushroomCloudMesh = buildMushroomCloud(); mushroomCloudMesh.position.set(cx, 0, cz); mushroomCloudMesh.scale.set(0.1, 0.1, 0.1); scene.add(mushroomCloudMesh); }
    const gs = 1.2 + Math.min(1, lt / 2.0) * 5.0; mushroomCloudMesh.scale.set(gs, gs * 1.3, gs);
    showCutsceneCaption('☢️ VỤ NỔ HẠT NHÂN SIÊU LỚN!', 'Ba quả bom hạt nhân phát nổ cùng lúc tạo ra cột nấm khổng lồ xóa sổ hoàn toàn ngôi trường ma ám!');
    camera.position.set(cx + 75, 58, cz + 75); camera.lookAt(cx, 35, cz);
  } else if (!sacrificeCutscene.endShown) {
    sacrificeCutscene.endShown = true; hideCutsceneCaption();
    document.getElementById('end-title').textContent = '☢️ BỊ HIẾN TẾ — 3 BOM HẠT NHÂN XÓA SỔ NGÔI TRƯỜNG MA ÁM!';
    document.getElementById('end-desc').textContent = 'Cô Hà cùng 6 học sinh đã bị Đồ Tể Trần Bình và Độ Mixi hiến tế với tiếng hô "Allahu Akbar". 8 quả tên lửa cùng 3 quả bom hạt nhân siêu to khổng lồ đã san phẳng ngôi trường ma ám...';
    document.getElementById('btn-retry').style.display = 'inline-block';
    document.getElementById('end-screen').classList.remove('hidden');
  }
  if (sh) { camera.position.x += sh.x; camera.position.y += sh.y; camera.position.z += sh.z; }
  sacrificeNukes.forEach(n => n.mesh.updateMatrixWorld(true)); if (mushroomCloudMesh) mushroomCloudMesh.updateMatrixWorld(true);
  bossGroup.updateMatrixWorld(true); viceBossGroup.updateMatrixWorld(true);
}

// ============================================================
// SECTION 27–30 — RETRY, UI, LOOP & INPUT
// ============================================================
function retryGame() {
  document.getElementById('end-screen')?.classList.add('hidden'); hideCutsceneCaption();
  endingCutscene.active = false; sacrificeCutscene.active = false; sacrificeCutscene.endShown = false; clearCutsceneProjectiles();
  scene.background = new THREE.Color(0x070c18); _v9NoiseQueue.length = 0;
  if (batonMesh) batonMesh.visible = player.hasBaton;
  tankGroup.position.set(0, 0, -45); tankGroup.rotation.set(0, 0, 0); tankGroup.updateMatrix();
  startScene5();
}

function updateInventoryUI() { Object.keys(player.inventory).forEach(k => document.getElementById(`slot-${k}`)?.classList.toggle('collected', player.inventory[k])); updateObjective(); }
function showToast(msg) { const el = document.getElementById('toast-msg'); if (!el) return; el.textContent = msg; el.classList.remove('hidden'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 3400); }
function requestLock() {
  if (controlMode === 'mobile') return;
  const c = document.getElementById('game-canvas'); if (c && c.requestPointerLock) c.requestPointerLock();
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (gameState === 'SCENE2_PLAY' || gameState === 'SCENE5_PLAY') updateGameplay(dt);
  else if (gameState === 'ENDING') updateEndingCutscene(dt);
  else if (gameState === 'SACRIFICE_CUTSCENE') updateSacrificeCutscene(dt);
  renderer.render(scene, camera);
}

function startGame() { try { _safeSound('init'); document.getElementById('main-menu')?.classList.add('hidden'); initThreeJS(); startScene1(); if (!_animStarted) { _animStarted = true; animate(); } } catch (e) { console.error(e); alert('Lỗi startGame: ' + e.message); } }
function startDirectlyAtScene5() { try { _safeSound('init'); document.getElementById('main-menu')?.classList.add('hidden'); initThreeJS(); startScene5(); if (!_animStarted) { _animStarted = true; animate(); } } catch (e) { console.error(e); alert('Lỗi startScene5: ' + e.message); } }

function setKeyInput(e, dn) {
  const c = e.code, k = (e.key || '').toLowerCase();
  if (c === 'KeyW' || c === 'ArrowUp' || k === 'w' || k === 'ư') inputState.forward = dn;
  if (c === 'KeyS' || c === 'ArrowDown' || k === 's') inputState.backward = dn;
  if (c === 'KeyA' || c === 'ArrowLeft' || k === 'a') inputState.left = dn;
  if (c === 'KeyD' || c === 'ArrowRight' || k === 'd') inputState.right = dn;
  if (c === 'ShiftLeft' || c === 'ShiftRight' || e.shiftKey) inputState.sprint = dn;
  if (c === 'Space') inputState.jump = dn;
  if (c === 'KeyE' || k === 'e') inputState.interact = dn;
}

window.addEventListener('keydown', e => {
  setKeyInput(e, true); const k = (e.key || '').toLowerCase();
  if ((e.code === 'KeyC' || k === 'c') && !e.repeat) player.crouching = !player.crouching;
  if ((e.code === 'KeyF' || k === 'f') && !e.repeat && flashlight) { flashlightOn = !flashlightOn; flashlight.intensity = flashlightOn ? 2.2 : 0; }
  if (gameState === 'CUTSCENE') { if (e.code === 'Space') advanceDialogue(); if (e.code === 'Escape') { dialogueQueue = []; advanceDialogue(); } }
  if (gameState === 'SCENE2_PLAY' && (e.code === 'KeyK' || k === 'k')) startScene3();
});
window.addEventListener('keyup', e => setKeyInput(e, false));
window.addEventListener('blur', () => { Object.keys(inputState).forEach(k => inputState[k] = false); resetTouchState(); });
window.addEventListener('mousemove', e => {
  if (controlMode === 'pc' && document.pointerLockElement === document.getElementById('game-canvas')) {
    player.yaw -= e.movementX * 0.0022;
    player.pitch = THREE.MathUtils.clamp(player.pitch - e.movementY * 0.0022, -1.2, 1.2);
  }
});
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('mousedown', e => {
  if (controlMode === 'mobile') return;
  if (gameState === 'CUTSCENE') { advanceDialogue(); return; }
  if (gameState === 'ENDING' || gameState === 'SACRIFICE_CUTSCENE') return;
  if (gameState === 'SCENE2_PLAY' || gameState === 'SCENE5_PLAY') {
    if (!document.getElementById('computer-modal').classList.contains('hidden')) return;
    if (document.pointerLockElement !== document.getElementById('game-canvas')) requestLock();
    else if ((e.button === 0 || e.button === 2) && gameState === 'SCENE5_PLAY') useStunBaton();
  }
});

window.selectControlMode = selectControlMode;
window.advanceDialogue = advanceDialogue;
window.startGame = startGame;
window.startDirectlyAtScene5 = startDirectlyAtScene5;
window.submitComputerPassword = submitComputerPassword;
window.closeComputerModal = closeComputerModal;
window.retryGame = retryGame;

initMenuAvatars();
// Tự động chọn chế độ Điện Thoại nếu mở bằng thiết bị cảm ứng màn hình nhỏ
const _isTouchDevice = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && window.innerWidth <= 1024;
selectControlMode(_isTouchDevice ? 'mobile' : 'pc');