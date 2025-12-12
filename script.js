const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const normalBlockImg = new Image();
normalBlockImg.src = 'normal block.png';
const dangerousBlockImg = new Image();
dangerousBlockImg.src = 'dangerous block.png';
const playerFrontImg = new Image();
playerFrontImg.src = 'front.png';
const playerJumpImg = new Image();
playerJumpImg.src = 'jump.png';
const playerFloorImg = new Image();
playerFloorImg.src = 'floor.png';
const playerWalkAImg = new Image();
playerWalkAImg.src = 'walk A.png';
const playerWalkBImg = new Image();
playerWalkBImg.src = 'walk B.png';

const backgroundImgNew = new Image();
backgroundImgNew.src = 'new bg.png';
const starImg = new Image();
starImg.src = 'star.png';
const gameOverImg = new Image();
gameOverImg.src = 'game over.png';
const instructionImg = new Image();
instructionImg.src = 'instruction.png';

const PLAYER_HEIGHT = 40;
const PLAYER_DEFAULT_WIDTH = 40; // 預設寬度，會根據圖片比例動態調整
const PLATFORM_WIDTH = 120;
const PLATFORM_HEIGHT = 20;
const SCROLL_SPEED = 50;
const PLAYER_SPEED = 200;
const STAR_SIZE = 20;
let scrollSpeed = SCROLL_SPEED;
const INITIAL_DOWN_TIME = 8000;
const MIN_PLATFORMS_TOTAL = 12;
const MAX_PLATFORMS_TOTAL = 18;
const ABOVE_MIN = 2;
const VIEW_MARGIN = 120;
const SPACING_BASE = 80;
const SPACING_VAR = 40;

let score = 0;
let gameOver = false;
let showInstruction = true;

// 捲動方向相關變量
let scrollDirection = 1; // 1 = 向下, -1 = 向上
let directionChangeTimer = 0;
const MIN_DIRECTION_TIME = 3000; // 最小方向持續時間(毫秒)
const MAX_DIRECTION_TIME = 8000; // 最大方向持續時間(毫秒)

const player = {
    x: canvas.width / 2 - PLAYER_DEFAULT_WIDTH / 2,
    y: canvas.height / 2 - PLAYER_HEIGHT / 2,
    width: PLAYER_DEFAULT_WIDTH,
    height: PLAYER_HEIGHT,
    vx: 0,
    vy: 0,
    jumpPower: -500, // 向上跳躍的力量
    canJump: false,
    facingLeft: true // 初始面向左
};

let platforms = [];
let keys = {};
let jumpRequested = false;
let lastJumpTime = 0;
const JUMP_COOLDOWN_MS = 250;
const PLATFORM_SCORE_COOLDOWN = 300;
let currentPlatform = null;

function initializePlatforms(){
    platforms = [];
    const underX = canvas.width/2 - PLATFORM_WIDTH/2;
    const underY = player.y + player.height;
    createPlatform(underX, underY, false);
    const aboveX = Math.random() * (canvas.width - PLATFORM_WIDTH);
    const aboveY = player.y - 150;
    createPlatform(aboveX, aboveY, Math.random() < 0.2);
    let lowestY = platforms.reduce((maxY,p)=>p.y>maxY?p.y:maxY,-Infinity);
    for(let i=0;i<8;i++){
        const newX = Math.random() * (canvas.width - PLATFORM_WIDTH);
        const newY = lowestY + (80 + Math.random() * 40);
        const isDangerous = Math.random() < 0.2;
        createPlatform(newX, newY, isDangerous);
        lowestY = newY;
    }
}

// 初始化第一個平台
platforms.push({
    x: canvas.width / 2 - PLATFORM_WIDTH / 2,
    y: canvas.height - 100,
    width: PLATFORM_WIDTH,
    height: PLATFORM_HEIGHT,
    isDangerous: false,
    touched: false,
    hasStar: false,
    starCollected: false,
    starOffsetX: 0,
    starOffsetY: 0
});

function createPlatform(x, y, isDangerous) {
    const hasStar = !isDangerous && Math.random() < 0.35;
    const starOffsetX = hasStar ? Math.random() * (PLATFORM_WIDTH - STAR_SIZE) : 0;
    const starOffsetY = hasStar ? -STAR_SIZE : 0;
    platforms.push({
        x: x,
        y: y,
        width: PLATFORM_WIDTH,
        height: PLATFORM_HEIGHT,
        isDangerous: isDangerous,
        touched: false,
        hasStar: hasStar,
        starCollected: false,
        starOffsetX: starOffsetX,
        starOffsetY: starOffsetY,
        lastScoreTime: 0
    });
}

function resetGame() {
    player.width = PLAYER_DEFAULT_WIDTH;
    player.height = PLAYER_HEIGHT;
    player.x = canvas.width / 2 - player.width / 2;
    player.y = canvas.height / 2 - player.height / 2;
    player.vx = 0;
    player.vy = 0;
    player.canJump = false;
    player.facingLeft = true;
    platforms = [];
    score = 0;
    gameOver = false;
    showInstruction = false;
    scrollDirection = 1;
    directionChangeTimer = Date.now() + INITIAL_DOWN_TIME;
    initializePlatforms();
}

function checkDirectionChange() {
    const now = Date.now();
    if (now > directionChangeTimer) {
        // 切換捲動方向
        scrollDirection *= -1;
        
        // 設定下一次方向變化的時間
        directionChangeTimer = now + MIN_DIRECTION_TIME + Math.random() * (MAX_DIRECTION_TIME - MIN_DIRECTION_TIME);
    }
}

window.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (showInstruction && e.key === 'Enter') {
        showInstruction = false;
        keys[e.key] = false;
    }
    if (!showInstruction && !gameOver && e.key === ' ') {
        jumpRequested = true;
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
    if (e.key === ' ') {
        jumpRequested = false;
    }
});

function update() {
    if (showInstruction) {
        if (keys['Enter']) {
            showInstruction = false;
        }
        return;
    }
    
    if (gameOver) {
        if (keys['Enter']) {
            resetGame();
        }
        return;
    }

    // 檢查是否應該改變捲動方向
    checkDirectionChange();

    // 玩家移動
    if (keys['ArrowLeft']) {
        player.vx = -PLAYER_SPEED;
        player.facingLeft = true;
    } else if (keys['ArrowRight']) {
        player.vx = PLAYER_SPEED;
        player.facingLeft = false;
    } else {
        player.vx = 0;
    }

    player.x += player.vx * (1 / 60);
    player.y += player.vy * (1 / 60);
    
    // 重力 - 統一為正常向下重力（保持角色站在平台上）
    player.vy += 20;

    // 速度調整 - 每10分加速一次
    const speedMultiplier = 1 + Math.floor(score / 10) * 0.5;
    scrollSpeed = SCROLL_SPEED * speedMultiplier;

    // 平台移動 - 根據捲動方向
    platforms.forEach(p => {
        p.y -= scrollSpeed * scrollDirection * (1 / 60);
    });

    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    player.canJump = false;
    platforms.forEach(p => {
        if (player.x < p.x + p.width &&
            player.x + player.width > p.x &&
            player.y + player.height > p.y &&
            player.y + player.height < p.y + p.height + 20 &&
            player.vy > 0) {
            player.vy = 0;
            player.y = p.y - player.height;
            player.canJump = true;
            if (p.isDangerous) {
                setTimeout(() => {
                    platforms = platforms.filter(platform => platform !== p);
                }, 500);
            }
            if (currentPlatform !== p) {
                if (!p.lastScoreTime || (now - p.lastScoreTime) >= PLATFORM_SCORE_COOLDOWN) {
                    score++;
                    p.touched = true;
                    p.lastScoreTime = now;
                }
                currentPlatform = p;
            }
        }
        if (p.hasStar && !p.starCollected) {
            const sx = p.x + p.starOffsetX;
            const sy = p.y + p.starOffsetY;
            if (player.x < sx + STAR_SIZE &&
                player.x + player.width > sx &&
                player.y < sy + STAR_SIZE &&
                player.y + player.height > sy) {
                score += 2;
                p.starCollected = true;
            }
        }
    });

    if (jumpRequested && player.canJump && (now - lastJumpTime) >= JUMP_COOLDOWN_MS) {
        player.vy = player.jumpPower;
        player.canJump = false;
        lastJumpTime = now;
        jumpRequested = false;
        currentPlatform = null;
    }

    // 平台生成（自適應）：確保上方至少兩台，並根據捲動方向補齊並控制總量
    if (!showInstruction) {
        const aboveThreshold = player.y - SPACING_BASE;
        let aboveCount = platforms.reduce((acc,p)=> acc + (p.y < aboveThreshold ? 1 : 0), 0);
        for (let i = aboveCount; i < ABOVE_MIN; i++) {
            const newXTop = Math.random() * (canvas.width - PLATFORM_WIDTH);
            const newYTop = aboveThreshold - (SPACING_BASE + Math.random() * SPACING_VAR) * (i + 1);
            const isDangerousTop = Math.random() < 0.2;
            createPlatform(newXTop, newYTop, isDangerousTop);
        }

        if (scrollDirection === 1) {
            while (platforms.length < MIN_PLATFORMS_TOTAL) {
                const lowestY = platforms.reduce((maxY, p) => p.y > maxY ? p.y : maxY, -Infinity);
                const newX = Math.random() * (canvas.width - PLATFORM_WIDTH);
                const newY = lowestY + (SPACING_BASE + Math.random() * SPACING_VAR);
                const isDangerous = Math.random() < 0.2;
                createPlatform(newX, newY, isDangerous);
            }
        } else {
            while (platforms.length < MIN_PLATFORMS_TOTAL) {
                const highestY = platforms.reduce((minY, p) => p.y < minY ? p.y : minY, Infinity);
                const newX = Math.random() * (canvas.width - PLATFORM_WIDTH);
                const newY = highestY - (SPACING_BASE + Math.random() * SPACING_VAR);
                const isDangerous = Math.random() < 0.2;
                createPlatform(newX, newY, isDangerous);
            }
        }

        if (platforms.length > MAX_PLATFORMS_TOTAL) {
            platforms = platforms.filter(p => p.y > -VIEW_MARGIN - PLATFORM_HEIGHT && p.y < canvas.height + VIEW_MARGIN);
            if (platforms.length > MAX_PLATFORMS_TOTAL) {
                platforms.sort((a,b)=> Math.abs(a.y - player.y) - Math.abs(b.y - player.y));
                platforms = platforms.slice(0, MAX_PLATFORMS_TOTAL);
            }
        }
    }

    // 平台銷毀
    if (scrollDirection === 1) { // 向下捲動時，移除超出頂部的平台
        platforms = platforms.filter(p => p.y + p.height > 0);
    } else { // 向上捲動時，移除超出底部的平台
        platforms = platforms.filter(p => p.y < canvas.height);
    }

    // 遊戲結束條件
    if (scrollDirection === 1) { // 向下捲動時，角色掉落底部
        if (player.y > canvas.height || player.y < -PLAYER_HEIGHT) {
            gameOver = true;
        }
    } else { // 向上捲動時，角色飛出頂部
        if (player.y < -PLAYER_HEIGHT || player.y > canvas.height) {
            gameOver = true;
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 繪製背景
    ctx.drawImage(backgroundImgNew, 0, 0, canvas.width, canvas.height);

    // 繪製玩家（簡化）：僅依速度判斷動畫，不考慮捲動方向
    let playerImg;
    if (player.vy < -1) {
        playerImg = playerJumpImg;
    } else if (player.vy > 1) {
        playerImg = playerFloorImg;
    } else if (player.vx !== 0) {
        playerImg = (Date.now() % 400 < 200) ? playerWalkAImg : playerWalkBImg;
    } else {
        playerImg = playerFrontImg;
    }
    
    // 動態計算寬度
    if (playerImg.complete && playerImg.naturalHeight !== 0) {
        const ratio = playerImg.naturalWidth / playerImg.naturalHeight;
        player.width = PLAYER_HEIGHT * ratio;
    } else {
        player.width = PLAYER_DEFAULT_WIDTH;
    }

    // 處理圖片翻轉
    ctx.save();
    // 使用更新後的寬度進行平移
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
    if (!player.facingLeft) {
        ctx.scale(-1, 1); // 水平翻轉
    }
    ctx.drawImage(playerImg, -player.width / 2, -player.height / 2, player.width, player.height);
    ctx.restore();

    // 繪製平台
    platforms.forEach(p => {
        const blockImg = p.isDangerous ? dangerousBlockImg : normalBlockImg;
        ctx.drawImage(blockImg, p.x, p.y, PLATFORM_WIDTH, PLATFORM_HEIGHT);
        if (p === currentPlatform) {
            ctx.strokeStyle = '#ffeb3b';
            ctx.lineWidth = 2;
            ctx.strokeRect(p.x, p.y, PLATFORM_WIDTH, PLATFORM_HEIGHT);
        }
        // 已踩過平台綠色半透明標記
        if (p.touched) {
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(p.x, p.y, PLATFORM_WIDTH, PLATFORM_HEIGHT);
            ctx.restore();
        }
        // 繪製星星（如果存在且未被收集）
        if (p.hasStar && !p.starCollected) {
            const sx = p.x + p.starOffsetX;
            const sy = p.y + p.starOffsetY;
            ctx.drawImage(starImg, sx, sy, STAR_SIZE, STAR_SIZE);
        }
    });

    ctx.fillStyle = 'white';
    ctx.font = '24px Arial';
    ctx.fillText('Score: ' + score, 10, 30);
    ctx.fillStyle = scrollDirection === 1 ? 'red' : 'blue';
    ctx.font = '20px Arial';
    ctx.fillText('Direction: ' + (scrollDirection === 1 ? 'DOWN' : 'UP'), 10, 60);
    const tNow = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const remainSec = Math.max(0, Math.ceil((directionChangeTimer - tNow)/1000));
    ctx.fillStyle = 'white';
    ctx.font = '16px Arial';
    ctx.fillText('Switch in: ' + remainSec + 's', 10, 82);
    ctx.fillStyle = 'white';
    ctx.font = '16px Arial';
    ctx.fillText('canJump: ' + (player.canJump ? 'true' : 'false'), 10, 82);
    ctx.fillText('vy: ' + Math.round(player.vy), 10, 100);
    const totalPlatforms = platforms.length;
    const touchedPlatforms = platforms.reduce((acc,p)=>acc + (p.touched?1:0), 0);
    ctx.fillText('Platforms: ' + totalPlatforms, 10, 118);
    ctx.fillText('Touched: ' + touchedPlatforms, 10, 136);

    if (gameOver) {
        const targetH = 200;
        const aspect = (gameOverImg.width && gameOverImg.height) ? (gameOverImg.width / gameOverImg.height) : 1;
        const targetW = Math.round(targetH * aspect);
        const gx = Math.round(canvas.width / 2 - targetW / 2);
        const gy = Math.round(canvas.height / 2 - targetH / 2);
        ctx.drawImage(gameOverImg, gx, gy, targetW, targetH);
    }

    // 繪製指令畫面
    if (showInstruction) {
        const targetH = 600;
        const aspect = instructionImg.width / instructionImg.height;
        const drawWidth = targetH * aspect;
        const x = (canvas.width - drawWidth) / 2;
        const y = (canvas.height - targetH) / 2;
        ctx.drawImage(instructionImg, x, y, drawWidth, targetH);
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// 初始化遊戲
resetGame();
gameLoop();
