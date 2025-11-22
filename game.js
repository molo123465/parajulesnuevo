const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game Constants
const GRAVITY = 0.65;
const JUMP_STRENGTH = -11.5;
const MOVE_SPEED = 7.5;
const TILE_SIZE = 50;
const FLOOR_HEIGHT = 100;

// Game State
let gameState = 'START'; // START, PLAYING, GAMEOVER, WIN
let cameraX = 0;
let bgHue = 0;

function resize() {
    canvas.width = 800;
    canvas.height = 450;
}
window.addEventListener('resize', resize);
resize();

// Level Data
// 0: Empty, 1: Block, 2: Spike, 3: Small Spike (optional)
// Just a simple array of objects for now for flexibility
let levelObjects = [];

function generateLevel() {
    levelObjects = [];
    const groundY = canvas.height - FLOOR_HEIGHT;

    // Helper to add objects
    const addBlock = (x, y) => {
        levelObjects.push({ type: 'BLOCK', x: x * TILE_SIZE, y: groundY - (y * TILE_SIZE), w: TILE_SIZE, h: TILE_SIZE });
    };

    const addSpike = (x, y) => {
        levelObjects.push({ type: 'SPIKE', x: x * TILE_SIZE, y: groundY - (y * TILE_SIZE), w: TILE_SIZE, h: TILE_SIZE });
    };

    // --- LEVEL DESIGN ---
    // x is in grid units (approx 1 unit = 1 block width)

    // Intro
    addSpike(15, 1);
    addSpike(22, 1);
    addSpike(28, 1);

    // First jumps
    addBlock(35, 1);
    addSpike(38, 1);
    addBlock(42, 1);
    addBlock(43, 2);
    addBlock(44, 3);

    // Drop
    addSpike(50, 1);

    // Pattern
    addSpike(60, 1);
    addSpike(61, 1); // Double spike

    // Platforming
    addBlock(70, 2);
    addSpike(75, 1);
    addBlock(80, 2);
    addBlock(85, 3);
    addSpike(88, 1); // Spike under? No, ground spike

    // Big finish sequence
    for(let i=0; i<5; i++) {
        addSpike(100 + (i*6), 1);
    }

    addBlock(140, 1);
    addBlock(141, 2);
    addBlock(142, 3);
    addBlock(143, 4); // Wall

    // Level End
    levelObjects.push({ type: 'WIN', x: 160 * TILE_SIZE, y: 0, w: 50, h: 1000 });
}


class Player {
    constructor() {
        this.w = TILE_SIZE;
        this.h = TILE_SIZE;
        this.reset();
    }

    reset() {
        this.x = 200;
        this.y = canvas.height - FLOOR_HEIGHT - this.h;
        this.dy = 0;
        this.onGround = true;
        this.rotation = 0;
        this.dead = false;
    }

    jump() {
        if (this.onGround) {
            this.dy = JUMP_STRENGTH;
            this.onGround = false;
        }
    }

    update() {
        if (gameState !== 'PLAYING') return;

        // Gravity
        this.dy += GRAVITY;
        this.y += this.dy;

        // Rotation
        if (!this.onGround) {
            this.rotation += 0.15;
        } else {
            const snap = Math.round(this.rotation / (Math.PI / 2)) * (Math.PI / 2);
            this.rotation = snap;
        }

        // --- COLLISION DETECTION ---
        this.onGround = false; // Assume false, check later

        // 1. Floor Collision
        if (this.y + this.h >= canvas.height - FLOOR_HEIGHT) {
            this.y = canvas.height - FLOOR_HEIGHT - this.h;
            this.dy = 0;
            this.onGround = true;
        }

        // 2. Object Collision
        // We define a slightly smaller hitbox for the player to be forgiving
        const pRect = {
            x: this.x + 10,
            y: this.y + 10,
            w: this.w - 20,
            h: this.h - 20
        };

        for (let obj of levelObjects) {
            // Optimization: Only check objects on screen
            if (obj.x - cameraX > canvas.width || obj.x + obj.w - cameraX < 0) continue;

            // Simple AABB
            if (pRect.x < obj.x + obj.w &&
                pRect.x + pRect.w > obj.x &&
                pRect.y < obj.y + obj.h &&
                pRect.y + pRect.h > obj.y) {

                if (obj.type === 'SPIKE') {
                    die();
                } else if (obj.type === 'WIN') {
                    win();
                } else if (obj.type === 'BLOCK') {
                    // Resolve Block Collision
                    // If hitting from top (Landing)
                    const prevY = this.y - this.dy;
                    if (prevY + this.h <= obj.y) {
                        this.y = obj.y - this.h;
                        this.dy = 0;
                        this.onGround = true;
                    }
                    // If hitting from side (Crash)
                    else {
                        die();
                    }
                }
            }
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x - cameraX + this.w/2, this.y + this.h/2);
        ctx.rotate(this.rotation);

        ctx.fillStyle = '#FFD700';
        ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);

        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeRect(-this.w/2, -this.h/2, this.w, this.h);
        ctx.fillStyle = '#00FFFF';
        ctx.fillRect(-this.w/4, -this.h/4, this.w/2, this.h/2);

        ctx.restore();
    }
}

const player = new Player();

function die() {
    gameState = 'GAMEOVER';
    // Visual shake or particles could go here
}

function win() {
    gameState = 'WIN';
}

function handleInput() {
    if (gameState === 'START' || gameState === 'GAMEOVER' || gameState === 'WIN') {
        gameState = 'PLAYING';
        player.reset();
        cameraX = 0;
        generateLevel();
    } else {
        player.jump();
    }
}

window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') handleInput();
});
window.addEventListener('mousedown', handleInput);
window.addEventListener('touchstart', (e) => { e.preventDefault(); handleInput(); }, {passive: false});

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

function update() {
    bgHue = (bgHue + 0.2) % 360;

    if (gameState === 'PLAYING') {
        player.update();
        cameraX += MOVE_SPEED;
        player.x += MOVE_SPEED;

        // Fall off world check
        if (player.y > canvas.height) {
            die();
        }
    }

    updateUI();
}

function draw() {
    // Background
    ctx.fillStyle = `hsl(${bgHue}, 60%, 20%)`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Floor Line
    ctx.fillStyle = '#FFF';
    ctx.fillRect(0, canvas.height - FLOOR_HEIGHT, canvas.width, 3);

    // Draw Floor Grid (Parallax-ish)
    ctx.save();
    ctx.fillStyle = `hsl(${bgHue}, 60%, 10%)`;
    ctx.fillRect(0, canvas.height - FLOOR_HEIGHT + 3, canvas.width, FLOOR_HEIGHT);
    // Grid lines on floor
    ctx.strokeStyle = `hsl(${bgHue}, 60%, 30%)`;
    ctx.lineWidth = 2;
    const floorOffsetX = -(cameraX * 0.8) % TILE_SIZE;
    for (let i = floorOffsetX; i < canvas.width; i += TILE_SIZE) {
        ctx.beginPath();
        ctx.moveTo(i, canvas.height - FLOOR_HEIGHT);
        ctx.lineTo(i - TILE_SIZE, canvas.height); // Diagonal effect
        ctx.stroke();
    }
    ctx.restore();

    // Draw Objects
    levelObjects.forEach(obj => {
        if (obj.x - cameraX > canvas.width || obj.x + obj.w - cameraX < 0) return;

        const drawX = obj.x - cameraX;

        if (obj.type === 'BLOCK') {
            ctx.fillStyle = '#000';
            ctx.fillRect(drawX, obj.y, obj.w, obj.h);
            ctx.strokeStyle = '#FFF';
            ctx.lineWidth = 2;
            ctx.strokeRect(drawX, obj.y, obj.w, obj.h);
            // Center detail
            ctx.fillStyle = `hsl(${bgHue + 180}, 50%, 50%)`;
            ctx.fillRect(drawX + 10, obj.y + 10, obj.w - 20, obj.h - 20);
        } else if (obj.type === 'SPIKE') {
            ctx.fillStyle = '#222';
            ctx.beginPath();
            ctx.moveTo(drawX, obj.y + obj.h);
            ctx.lineTo(drawX + obj.w / 2, obj.y);
            ctx.lineTo(drawX + obj.w, obj.y + obj.h);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#FFF';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Inner spike detail
            ctx.fillStyle = '#F00'; // Red danger
            ctx.beginPath();
            ctx.moveTo(drawX + 15, obj.y + obj.h - 5);
            ctx.lineTo(drawX + obj.w / 2, obj.y + 15);
            ctx.lineTo(drawX + obj.w - 15, obj.y + obj.h - 5);
            ctx.closePath();
            ctx.fill();
        }
    });

    // Draw Player
    player.draw(ctx);
}

function updateUI() {
    const startScreen = document.getElementById('start-screen');
    const gameOverScreen = document.getElementById('game-over-screen');
    const winScreen = document.getElementById('win-screen');

    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    winScreen.classList.add('hidden');

    if (gameState === 'START') startScreen.classList.remove('hidden');
    if (gameState === 'GAMEOVER') gameOverScreen.classList.remove('hidden');
    if (gameState === 'WIN') winScreen.classList.remove('hidden');
}

gameLoop();