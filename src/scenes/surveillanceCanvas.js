import * as THREE from 'three';

// Draw at monitor resolution and let the texture's nearest filter preserve the pixels.
const WIDTH = 320;
const HEIGHT = 180;
const STATIC_COLORS = ['#151515', '#5c5c5c', '#b3b3b3', '#f4f4f4'];
const clamp01 = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

export function makeSurveillanceCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;

  function rect(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function drawRoom() {
    rect('#102a20', 0, 0, WIDTH, HEIGHT);
    rect('#193d2d', 0, 18, WIDTH, 106);
    // Wall panels and the floor give the camera a fixed, readable viewpoint.
    rect('#244d38', 0, 112, WIDTH, 3);
    rect('#122e24', 0, 115, WIDTH, 65);
    for (let x = 0; x < WIDTH; x += 40) rect('#1e4433', x, 20, 1, 91);
    for (let y = 131; y < HEIGHT; y += 14) rect('#1b3d2e', 0, y, WIDTH, 1);

    // Apartment door, dark opening and threshold at the left of the image.
    rect('#467457', 8, 41, 52, 83);
    rect('#0b2019', 13, 46, 42, 76);
    rect('#173a2a', 18, 50, 35, 71);
    rect('#7cb58a', 48, 84, 3, 4);
    rect('#689778', 8, 121, 53, 3);
    rect('#a3d8a4', 15, 35, 38, 4);

    // Sofa and a small table establish the living room.
    rect('#477b59', 196, 78, 80, 36);
    rect('#305b40', 201, 84, 70, 25);
    rect('#568c66', 191, 99, 90, 14);
    rect('#203f30', 197, 113, 7, 8);
    rect('#203f30', 269, 113, 7, 8);
    rect('#74a97b', 207, 87, 28, 12);
    rect('#648f6b', 238, 87, 27, 12);
    rect('#76a67b', 102, 113, 36, 5);
    rect('#345c42', 106, 118, 4, 12);
    rect('#345c42', 131, 118, 4, 12);

    // Ventilation grilles on the wall.
    rect('#66946e', 278, 39, 31, 24);
    rect('#183a29', 281, 42, 25, 18);
    for (let y = 44; y < 59; y += 4) rect('#8ab992', 282, y, 23, 1);
  }

  function drawGas(time) {
    const amount = smooth((time - 1) / 2) * (1 - smooth((time - 10) / 4));
    if (amount <= 0) return;
    // Discrete translucent blocks create a drifting, pixelated plume from the vents.
    ctx.globalAlpha = amount * 0.3;
    for (let i = 0; i < 13; i++) {
      const drift = (time * 13 + i * 19) % 155;
      const x = 280 - drift;
      const y = 49 + (i % 4) * 9 + Math.sin(time * 1.4 + i) * 5 + drift * 0.22;
      rect(i % 2 ? '#a9f692' : '#6ada82', x, y, 20 + (i % 3) * 5, 9 + (i % 2) * 4);
      rect('#b5ffad', x + 5, y - 3, 9, 3);
    }
    ctx.globalAlpha = 1;
  }

  function drawCarpet(shift) {
    rect('#477d56', 69 + shift, 132, 145, 22);
    rect('#a0cf94', 72 + shift, 134, 139, 2);
    rect('#a0cf94', 72 + shift, 150, 139, 2);
    rect('#85b986', 73 + shift, 136, 2, 14);
    rect('#85b986', 208 + shift, 136, 2, 14);
    for (let x = 85; x < 203; x += 18) {
      rect('#72a977', x + shift, 141, 6, 4);
    }
  }

  function drawRobot(x, y, pulse) {
    rect('#101e19', x + 2, y + 7, 15, 3);
    rect('#799c78', x, y + 3, 19, 5);
    rect('#b4d6a5', x + 3, y, 13, 4);
    rect(pulse ? '#ff463a' : '#a92929', x + 8, y + 1, 4, 2);
    rect('#1a3023', x + 2, y + 8, 4, 2);
    rect('#1a3023', x + 13, y + 8, 4, 2);
  }

  function drawJan(time, shift) {
    const fall = smooth((time - 5.2) / 3.2);
    const coughing = time < 5.2 && time > 1.2 && Math.sin(time * 8) > 0.25;
    ctx.save();
    ctx.translate(Math.round(164 + shift), 137);
    ctx.rotate(-fall * Math.PI / 2);
    // Feet anchor the fall; the articulated arms make the coughing legible.
    rect('#91b592', -7, -13, 5, 13);
    rect('#91b592', 2, -13, 5, 13);
    rect('#183226', -9, -3, 7, 4);
    rect('#183226', 2, -3, 7, 4);
    rect('#9ed2a4', -9, -32, 18, 20);
    rect('#568d6a', -7, -29, 14, 14);
    rect('#c9e8bd', -7, -44, 14, 12);
    rect('#355d43', -8, -46, 15, 5);
    rect('#1a3e2a', -5, -40, 2, 2);
    rect('#1a3e2a', 3, -40, 2, 2);
    if (coughing) {
      rect('#9ed2a4', -13, -31, 5, 11);
      rect('#c9e8bd', -12, -38, 5, 9);
      rect('#d3f5cb', -21, -39, 3, 3);
      rect('#d3f5cb', -26, -42, 2, 2);
    } else {
      rect('#9ed2a4', -13, -30, 5, 15);
      rect('#9ed2a4', 8, -30, 5, 15);
      rect('#c9e8bd', -13, -17, 5, 4);
      rect('#c9e8bd', 8, -17, 5, 4);
    }
    ctx.restore();
  }

  function drawOverlay(time) {
    rect('#081a13', 0, 0, WIDTH, 18);
    ctx.font = 'bold 8px monospace';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#b7efbb';
    ctx.fillText('REC', 5, 5);
    ctx.fillStyle = '#ff4a42';
    ctx.fillText('●', 25, 5);
    ctx.fillStyle = '#b7efbb';
    ctx.fillText('CAM_01 | LOG_042_ABWESENHEIT.MP4', 34, 5);
    // Pulsing red eye, kept separate from the recording indicator.
    const bright = 0.5 + 0.5 * Math.sin(time * 4);
    rect('#661d1c', 296, 24, 17, 9);
    rect('#ad2826', 299, 22, 11, 13);
    rect(bright > 0.5 ? '#ff5547' : '#c3312d', 301, 25, 7, 7);
    rect('#ffd0a4', 303, 27, 3, 3);
    ctx.globalAlpha = 0.15;
    for (let y = 19; y < HEIGHT; y += 3) rect('#06150f', 0, y, WIDTH, 1);
    ctx.globalAlpha = 1;
    rect('#70a97a', 3, 20, 10, 1);
    rect('#70a97a', 3, 20, 1, 8);
    rect('#70a97a', 3, 176, 10, 1);
    rect('#70a97a', 3, 169, 1, 8);
  }

  function drawStatic(time) {
    // A seeded generator makes the same timestamp produce exactly the same noise.
    let state = (Math.floor(time * 12) ^ 0x4c4f4731) >>> 0;
    function random() {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return state >>> 0;
    }
    rect('#1a1a1a', 0, 0, WIDTH, HEIGHT);
    for (let y = 0; y < HEIGHT; y += 2) {
      for (let x = 0; x < WIDTH; x += 3) {
        const value = random() & 3;
        ctx.fillStyle = STATIC_COLORS[value];
        ctx.fillRect(x, y, 3, 2);
      }
    }
    drawOverlay(time);
  }

  function update(seconds, isStatic = false) {
    const time = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    if (isStatic) {
      drawStatic(time);
    } else {
      const shift = -215 * smooth((time - 12) / 10);
      drawRoom();
      drawGas(time);
      // Clip at the doorway so the carpet, robots and Jan actually leave the room.
      ctx.save();
      ctx.beginPath();
      ctx.rect(13, 18, WIDTH - 13, HEIGHT - 18);
      ctx.clip();
      drawCarpet(shift);
      if (time >= 8.5) {
        const approach = 1 - smooth((time - 8.5) / 3.5);
        for (let i = 0; i < 3; i++) {
          drawRobot(83 + i * 39 + shift + approach * 140, 150, Math.sin(time * 5) > 0);
        }
      }
      drawJan(time, shift);
      ctx.restore();
      drawOverlay(time);
    }
    texture.needsUpdate = true;
  }

  function dispose() {
    texture.dispose();
    canvas.width = 0;
    canvas.height = 0;
  }

  update(0);
  return { texture, update, dispose };
}
