const video = document.getElementById("video");
const terminal = document.getElementById("terminal");
const terminalText = document.getElementById("terminal-text");
const matrix = document.getElementById("matrix");
const ctx = matrix.getContext("2d");

// ================= MATRIX =================
matrix.width = window.innerWidth;
matrix.height = window.innerHeight;

const letters = "01#$%&@X";
const fontSize = 14;
const columns = Math.floor(matrix.width / fontSize);
const drops = Array(columns).fill(1);

function drawMatrix() {
  ctx.fillStyle = "rgba(0,0,0,0.1)";
  ctx.fillRect(0, 0, matrix.width, matrix.height);

  ctx.fillStyle = "#00ff88";
  ctx.font = fontSize + "px monospace";

  drops.forEach((y, i) => {
    const text = letters[Math.floor(Math.random() * letters.length)];
    ctx.fillText(text, i * fontSize, y * fontSize);

    if (y * fontSize > matrix.height && Math.random() > 0.97) {
      drops[i] = 0;
    }
    drops[i]++;
  });
}

// ================= SOUND =================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playErrorSound() {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "square";
  osc.frequency.value = 300 + Math.random() * 400;
  gain.gain.value = 0.05;

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.1);
}

// ================= HACKER MODE =================
let matrixInterval = null;
let hackerInterval = null;
let hackerSpeed = 200;

function startHacker() {
  terminal.style.display = "block";
  terminal.classList.add("hacker-border");

  if (!matrixInterval) {
    matrixInterval = setInterval(drawMatrix, 33);
  }

  hackerInterval = setInterval(() => {
    terminalText.textContent +=
      "\n> access_" + Math.random().toString(36).substring(2, 8);
    terminal.scrollTop = terminal.scrollHeight;

    if (Math.random() > 0.8) playErrorSound();
  }, hackerSpeed);
}

function stopHacker() {
  clearInterval(matrixInterval);
  clearInterval(hackerInterval);
  matrixInterval = null;
  hackerInterval = null;

  terminal.style.display = "none";
  terminal.classList.remove("hacker-border");
  ctx.clearRect(0, 0, matrix.width, matrix.height);
}

// ================= MEDIAPIPE =================
const hands = new Hands({
  locateFile: file =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

function isFist(lm) {
  return lm[8].y > lm[6].y &&
         lm[12].y > lm[10].y &&
         lm[16].y > lm[14].y &&
         lm[20].y > lm[18].y;
}

function pinchDistance(lm) {
  const a = lm[4];
  const b = lm[8];
  return Math.hypot(a.x - b.x, a.y - b.y);
}

let lastPinch = null;

hands.onResults(res => {
  if (!res.multiHandLandmarks) return;
  const lm = res.multiHandLandmarks[0];

  // ✊ STOP
  if (isFist(lm)) {
    stopHacker();
    return;
  }

  // 😈 START (open hand)
  terminal.style.display === "none" && startHacker();

  // 🤏 PINCH SPEED
  const d = pinchDistance(lm);
  if (!lastPinch) lastPinch = d;

  if (d > lastPinch + 0.01) hackerSpeed = Math.max(60, hackerSpeed - 20);
  if (d < lastPinch - 0.01) hackerSpeed = Math.min(400, hackerSpeed + 20);

  lastPinch = d;
});

// ================= CAMERA =================
const camera = new Camera(video, {
  onFrame: async () => {
    await hands.send({ image: video });
  },
  width: 640,
  height: 480
});

camera.start();
