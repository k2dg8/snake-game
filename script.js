const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const primaryButton = document.getElementById('primaryButton');
const pauseButton = document.getElementById('pauseButton');
const restartButton = document.getElementById('restartButton');
const levelValue = document.getElementById('levelValue');
const scoreValue = document.getElementById('scoreValue');
const stageValue = document.getElementById('stageValue');
const targetValue = document.getElementById('targetValue');

const GRID_SIZE = 30;
const CELL_SIZE = canvas.width / GRID_SIZE;
const MAX_LEVEL = 100;
const TARGET_PER_LEVEL = 3;
const BASE_SPEED = 5;
const SPEED_STEP = 0.25;
const THEMES = [
  {name: 'Beginner', bg: '#071021', snake: '#58d2ff', food: '#ffbb5d', obstacle: '#6a88ff'},
  {name: 'Explorer', bg: '#081b17', snake: '#56ff9b', food: '#ff6f5a', obstacle: '#73d6ff'},
  {name: 'Rush', bg: '#120819', snake: '#ff4de1', food: '#70ffb5', obstacle: '#8d7dff'},
  {name: 'Storm', bg: '#111520', snake: '#84e1ff', food: '#ffee73', obstacle: '#e779ff'},
  {name: 'Inferno', bg: '#2c0b0b', snake: '#ff9966', food: '#ffef5d', obstacle: '#ff5d5d'},
  {name: 'Glacier', bg: '#081a2e', snake: '#80f6ff', food: '#9fff82', obstacle: '#8caeff'},
  {name: 'Neon', bg: '#0f0919', snake: '#d15eff', food: '#4dffcb', obstacle: '#ff7cf2'},
  {name: 'Aurora', bg: '#081a24', snake: '#9bffb2', food: '#ff7f80', obstacle: '#6e9bff'},
  {name: 'Titan', bg: '#121217', snake: '#ffcb58', food: '#7aff92', obstacle: '#8c8cff'},
  {name: 'Champion', bg: '#081720', snake: '#83ffdd', food: '#ff9d6c', obstacle: '#7d7dff'}
];

let snake;
let direction;
let nextDirection;
let food;
let obstacles;
let level;
let score;
let foodThisLevel;
let totalFood;
let lastTick = 0;
let gameSpeed;
let running = false;
let paused = false;
let gameOver = false;

function resetGame() {
  snake = [
    {x: 14, y: 15},
    {x: 13, y: 15},
    {x: 12, y: 15}
  ];
  direction = {x: 1, y: 0};
  nextDirection = {x: 1, y: 0};
  level = 1;
  score = 0;
  foodThisLevel = 0;
  totalFood = 0;
  gameSpeed = BASE_SPEED;
  obstacles = [];
  placeFood();
  updateUI();
  gameOver = false;
  paused = false;
  running = false;
  pauseButton.textContent = 'Pause';
  overlayTitle.textContent = 'Snake Adventure';
  overlayText.textContent = 'Use arrow keys or WASD to move. Eat food, avoid walls, obstacles, and yourself.';
  primaryButton.textContent = 'Start Game';
}

function startGame() {
  resetGame();
  overlay.classList.add('hidden');
  running = true;
  lastTick = performance.now();
  window.requestAnimationFrame(gameLoop);
}

function placeFood() {
  const blocked = new Set();
  snake.forEach(segment => blocked.add(`${segment.x},${segment.y}`));
  obstacles.forEach(obs => blocked.add(`${obs.x},${obs.y}`));

  let position;
  do {
    position = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
  } while (blocked.has(`${position.x},${position.y}`));

  food = position;
}

function generateObstacles() {
  obstacles = [];
  const count = Math.min(16, Math.floor(level / 8));
  const blocked = new Set(snake.map(segment => `${segment.x},${segment.y}`));
  blocked.add(`${food.x},${food.y}`);

  while (obstacles.length < count) {
    const candidate = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
    const key = `${candidate.x},${candidate.y}`;
    if (!blocked.has(key)) {
      obstacles.push(candidate);
      blocked.add(key);
    }
  }
}

function updateUI() {
  levelValue.textContent = level;
  scoreValue.textContent = score;
  stageValue.textContent = getTheme().name;
  targetValue.textContent = TARGET_PER_LEVEL - foodThisLevel;
}

function getTheme() {
  const index = Math.min(THEMES.length - 1, Math.floor((level - 1) / 10));
  return THEMES[index];
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
}

function clearBoard() {
  const theme = getTheme();
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawGrid() {
  const alpha = 0.08;
  ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
  ctx.lineWidth = 1;
  for (let i = 0; i <= GRID_SIZE; i += 1) {
    const pos = i * CELL_SIZE;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }
}

function drawScene() {
  clearBoard();
  drawGrid();

  const theme = getTheme();
  obstacles.forEach(obs => drawCell(obs.x, obs.y, theme.obstacle));

  drawCell(food.x, food.y, theme.food);

  snake.forEach((segment, index) => {
    const shade = index === 0 ? theme.snake : `rgba(255,255,255,${0.18 + index / snake.length * 0.3})`;
    drawCell(segment.x, segment.y, shade);
  });

  if (paused || gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function advanceLevel() {
  if (level >= MAX_LEVEL) return;
  level += 1;
  foodThisLevel = 0;
  gameSpeed = BASE_SPEED + level * SPEED_STEP;
  generateObstacles();
  placeFood();
  showLevelMessage(`Level ${level}`, `Ready for stage ${level}? Speed is higher and obstacles increase.`);
}

function showLevelMessage(title, message) {
  overlayTitle.textContent = title;
  overlayText.textContent = message;
  primaryButton.textContent = 'Keep Going';
  overlay.classList.remove('hidden');
  running = false;
}

function showGameOver(reason) {
  gameOver = true;
  running = false;
  overlayTitle.textContent = 'Game Over';
  overlayText.textContent = `${reason} Press Restart or Space to try again.`;
  primaryButton.textContent = 'Restart';
  overlay.classList.remove('hidden');
}

function checkCollision(position) {
  const hitsWall = position.x < 0 || position.x >= GRID_SIZE || position.y < 0 || position.y >= GRID_SIZE;
  if (hitsWall) return true;
  if (snake.some(seg => seg.x === position.x && seg.y === position.y)) return true;
  if (obstacles.some(obs => obs.x === position.x && obs.y === position.y)) return true;
  return false;
}

function update() {
  if (!running || paused || gameOver) return;

  direction = nextDirection;
  const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};

  if (checkCollision(head)) {
    showGameOver('You collided.');
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 10;
    totalFood += 1;
    foodThisLevel += 1;
    playSound('eat');
    if (foodThisLevel >= TARGET_PER_LEVEL) {
      if (level === MAX_LEVEL) {
        showLevelMessage('Victory', 'You completed all 100 levels! Congratulations!');
      } else {
        advanceLevel();
      }
    } else {
      placeFood();
    }
  } else {
    snake.pop();
  }

  updateUI();
}

function gameLoop(timestamp) {
  if (!running) return;
  const delta = timestamp - lastTick;
  const interval = 1000 / gameSpeed;

  if (delta > interval) {
    lastTick = timestamp;
    update();
    drawScene();
  }

  if (running) {
    window.requestAnimationFrame(gameLoop);
  }
}

function handleKey(event) {
  if (event.defaultPrevented) return;
  const key = event.key;
  if (key === 'ArrowUp' || key.toLowerCase() === 'w') setDirection(0, -1);
  if (key === 'ArrowDown' || key.toLowerCase() === 's') setDirection(0, 1);
  if (key === 'ArrowLeft' || key.toLowerCase() === 'a') setDirection(-1, 0);
  if (key === 'ArrowRight' || key.toLowerCase() === 'd') setDirection(1, 0);
  if (key === ' ' || key === 'Spacebar') togglePause();
  if (key.toLowerCase() === 'r') restartGame();
}

function setDirection(x, y) {
  if (direction.x === -x && direction.y === -y) return;
  nextDirection = {x, y};
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  pauseButton.textContent = paused ? 'Resume' : 'Pause';
  if (paused) {
    overlayTitle.textContent = 'Paused';
    overlayText.textContent = 'Press Space to resume the game.';
    primaryButton.textContent = 'Resume';
    overlay.classList.remove('hidden');
    running = false;
  } else {
    overlay.classList.add('hidden');
    running = true;
    lastTick = performance.now();
    window.requestAnimationFrame(gameLoop);
  }
}

function restartGame() {
  resetGame();
  overlay.classList.add('hidden');
  running = true;
  lastTick = performance.now();
  window.requestAnimationFrame(gameLoop);
}

function playSound(type) {
  if (!window.AudioContext) return;
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    oscillator.type = 'square';
    oscillator.connect(gain);
    gain.connect(audioCtx.destination);
    gain.gain.value = 0.08;

    if (type === 'eat') {
      oscillator.frequency.value = 520;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
    } else {
      oscillator.frequency.value = 160;
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.18);
    }

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.15);
  } catch (error) {
    // Audio may be blocked in some browsers; ignore silently.
  }
}

primaryButton.addEventListener('click', () => {
  if (gameOver) {
    restartGame();
  } else if (paused) {
    togglePause();
  } else if (!running) {
    startGame();
  }
});

pauseButton.addEventListener('click', togglePause);
restartButton.addEventListener('click', restartGame);
window.addEventListener('keydown', handleKey);

resetGame();
drawScene();
