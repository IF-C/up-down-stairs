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
        starOffsetY: starOffsetY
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
    scrollDirection = 1; // 開始時向下
    directionChangeTimer = Date.now() + MIN_DIRECTION_TIME + Math.random() * (MAX_DIRECTION_TIME - MIN_DIRECTION_TIME);
    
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
    
    // 處理Enter鍵用於指令畫面
    if (showInstruction && e.key === 'Enter') {
        showInstruction = false;
        keys[e.key] = false; // 重置按鍵以防止立即動作
    }
    
    // 跳躍控制
    if (!showInstruction && !gameOver && e.key === ' ') {
        if (player.canJump) {
            player.vy = player.jumpPower;
            player.canJump = false;
        }
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key] = false;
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
    
    // 重力 - 根據捲動方向調整
    if (scrollDirection === 1) { // 向下捲動時，正常重力
        player.vy += 20;
    } else { // 向上捲動時，反重力
        player.vy -= 15;
    }

    // 速度調整 - 每10分加速一次
    const speedMultiplier = 1 + Math.floor(score / 10) * 0.5;
    scrollSpeed = SCROLL_SPEED * speedMultiplier;

    // 平台移動 - 根據捲動方向
    platforms.forEach(p => {
        p.y -= scrollSpeed * scrollDirection * (1 / 60);
    });

    // 碰撞檢測
    player.canJump = false;
    platforms.forEach(p => {
        // 向下捲動時的碰撞檢測
        if (scrollDirection === 1) {
            if (player.x < p.x + p.width &&
                player.x + player.width > p.x &&
                player.y + player.height > p.y &&
                player.y + player.height < p.y + p.height + 10 &&
                player.vy > 0) {
                player.vy = 0;
                player.y = p.y - player.height;
                player.canJump = true;
                if (p.isDangerous) {
                    setTimeout(() => {
                        platforms = platforms.filter(platform => platform !== p);
                    }, 500);
                }
                if (!p.touched) {
                    score++;
                    p.touched = true;
                }
            }
        } else { // 向上捲動時的碰撞檢測
            if (player.x < p.x + p.width &&
                player.x + player.width > p.x &&
                player.y < p.y + p.height &&
                player.y > p.y - 10 &&
                player.vy < 0) {
                player.vy = 0;
                player.y = p.y + p.height;
                player.canJump = true;
                if (p.isDangerous) {
                    setTimeout(() => {
                        platforms = platforms.filter(platform => platform !== p);
                    }, 500);
                }
                if (!p.touched) {
                    score++;
                    p.touched = true;
                }
            }
        }

        // 星星碰撞 (+2分)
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

    // 平台生成
    if (!showInstruction) {
        if (scrollDirection === 1) { // 向下捲動時，平台向上移，需在底部生成新平台
            while (platforms.length < 10) {
                // 找最下方的平台 (y最大)
                let highestPlatform = platforms.reduce((highest, p) => p.y > highest ? p.y : highest, -Infinity);
                let newX = Math.random() * (canvas.width - PLATFORM_WIDTH);
                // 在最下方平台之下生成 (y增加)
                let newY = highestPlatform + 100 + Math.random() * 50;
                let isDangerous = Math.random() < 0.2;
                createPlatform(newX, newY, isDangerous);
            }
        } else { // 向上捲動時，平台向下移，需在頂部生成新平台
            while (platforms.length < 10) {
                // 找最上方的平台 (y最小)
                let lowestPlatform = platforms.reduce((lowest, p) => p.y < lowest ? p.y : lowest, Infinity);
                let newX = Math.random() * (canvas.width - PLATFORM_WIDTH);
                // 在最上方平台之上生成 (y減少)
                let newY = lowestPlatform - 100 - Math.random() * 50;
                let isDangerous = Math.random() < 0.2;
                createPlatform(newX, newY, isDangerous);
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

    // 繪製玩家
    let playerImg;
    if (scrollDirection === 1) { // 向下捲動時的動畫
        if (player.vy < -1) { // 跳躍 (向上)
            playerImg = playerJumpImg;
        } else if (player.vy > 1) { // 落地/掉落 (向下)
            playerImg = playerFloorImg;
        } else if (player.vx !== 0) { // 行走
            playerImg = (Date.now() % 400 < 200) ? playerWalkAImg : playerWalkBImg;
        } else { // 靜止
            playerImg = playerFrontImg;
        }
    } else { // 向上捲動時的動畫
        if (player.vy > 1) { // 跳躍 (向下)
            playerImg = playerJumpImg;
        } else if (player.vy < -1) { // 落地/掉落 (向上)
            playerImg = playerFloorImg;
        } else if (player.vx !== 0) { // 行走
            playerImg = (Date.now() % 400 < 200) ? playerWalkAImg : playerWalkBImg;
        } else { // 靜止
            playerImg = playerFrontImg;
        }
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
        
        // 繪製星星（如果存在且未被收集）
        if (p.hasStar && !p.starCollected) {
            const sx = p.x + p.starOffsetX;
            const sy = p.y + p.starOffsetY;
            ctx.drawImage(starImg, sx, sy, STAR_SIZE, STAR_SIZE);
        }
    });

    // 繪製分數
    ctx.fillStyle = 'white';
    ctx.font = '24px Arial';
    ctx.fillText('Score: ' + score, 10, 30);
    
    // 繪製捲動方向指示器
    ctx.fillStyle = scrollDirection === 1 ? 'red' : 'blue';
    ctx.font = '20px Arial';
    ctx.fillText('Direction: ' + (scrollDirection === 1 ? 'DOWN' : 'UP'), 10, 60);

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