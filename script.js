const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const CW = canvas.width;
const CH = canvas.height;

let score = 0;
let lives = 5;
let enemies = [];
let particles = [];
let gameOver = false;
let spawnCounter = 0;
const SPAWN_DELAY_FRAMES = 28;
let maxEnemies = 12;

function random(min, max) {
    return min + Math.random() * (max - min);
}

function addExplosion(px, py) {
    let count = 12 + Math.floor(Math.random() * 8);
    for (let i = 0; i < count; i++) {
        let angle = Math.random() * Math.PI * 2;
        let speed = random(1.2, 3.6);
        let vx = Math.cos(angle) * speed;
        let vy = Math.sin(angle) * speed;
        particles.push({
            x: px, y: py, vx: vx, vy: vy,
            life: 0.7, maxLife: 0.7,
            size: random(2, 5),
            color: `hsl(${random(20, 45)}, 80%, 60%)`
        });
    }
    for (let i = 0; i < 5; i++) {
        particles.push({
            x: px, y: py, vx: (Math.random() - 0.5) * 2.2, vy: (Math.random() - 0.5) * 2.2,
            life: 0.4, maxLife: 0.4,
            size: random(3, 7),
            color: '#fff3b0'
        });
    }
}

function spawnEnemy() {
    if (gameOver) return;
    if (enemies.length >= maxEnemies + 2) return;

    let radius = 18 + Math.floor(Math.random() * 12);
    let side = Math.floor(Math.random() * 4);
    let x, y;
    const padding = 20;
    
    if (side === 0) {
        x = -radius - padding;
        y = random(radius + 20, CH - radius - 20);
    } else if (side === 1) {
        x = CW + radius + padding;
        y = random(radius + 20, CH - radius - 20);
    } else if (side === 2) {
        x = random(radius + 20, CW - radius - 20);
        y = -radius - padding;
    } else {
        x = random(radius + 20, CW - radius - 20);
        y = CH + radius + padding;
    }

    let targetX = CW/2 + (Math.random() - 0.5) * 140;
    let targetY = CH/2 + (Math.random() - 0.5) * 100;
    let dx = targetX - x;
    let dy = targetY - y;
    let len = Math.hypot(dx, dy);
    if (len < 0.01) len = 1;
    let baseSpeed = random(1.4, 2.9);
    let vx = (dx / len) * baseSpeed + (Math.random() - 0.5) * 0.7;
    let vy = (dy / len) * baseSpeed + (Math.random() - 0.5) * 0.7;

    let hp = 1;
    if (score > 30) hp = random(1, 2.9) > 1.7 ? 2 : 1;
    if (score > 70) hp = random(1, 3) > 2.2 ? 3 : (Math.random() > 0.6 ? 2 : 1);
    hp = Math.floor(hp);
    
    let warna = `hsl(${random(0, 15)}, 75%, 58%)`;
    if (hp >= 3) warna = `hsl(350, 85%, 55%)`;
    else if (hp === 2) warna = `hsl(20, 85%, 60%)`;
    
    enemies.push({
        x: x, y: y, radius: radius, hp: hp, maxHp: hp,
        vx: vx, vy: vy, warna: warna
    });
}

function updateEnemies() {
    for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        e.x += e.vx;
        e.y += e.vy;
        
        if (e.x + e.radius < -150 || e.x - e.radius > CW + 150 ||
            e.y + e.radius < -150 || e.y - e.radius > CH + 150) {
            enemies.splice(i,1);
            i--;
            continue;
        }
        
        if (e.x - e.radius < 5)  { e.x = 5 + e.radius; e.vx = -e.vx * 0.95; }
        if (e.x + e.radius > CW - 5) { e.x = CW - 5 - e.radius; e.vx = -e.vx * 0.95; }
        if (e.y - e.radius < 5)  { e.y = 5 + e.radius; e.vy = -e.vy * 0.95; }
        if (e.y + e.radius > CH - 5) { e.y = CH - 5 - e.radius; e.vy = -e.vy * 0.95; }
    }
}

function shootAt(mouseX, mouseY) {
    if (gameOver) return false;

    let hitIndex = -1;
    for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        const dx = mouseX - e.x;
        const dy = mouseY - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= e.radius) {
            hitIndex = i;
            break;
        }
    }
    
    if (hitIndex !== -1) {
        const target = enemies[hitIndex];
        target.hp -= 1;
        addExplosion(mouseX, mouseY);
        
        if (target.hp <= 0) {
            let points = Math.floor(10 + (target.maxHp * 4) + (target.radius / 5));
            score += points;
            updateUI();
            for (let pCount = 0; pCount < 12; pCount++) {
                addExplosion(target.x, target.y);
            }
            enemies.splice(hitIndex, 1);
        } else {
            target.warna = `hsl(${10 + Math.random() * 20}, 80%, 60%)`;
        }
        return true;
    } else {
        for (let i=0;i<4;i++) {
            particles.push({
                x: mouseX, y: mouseY, vx: (Math.random()-0.5)*1.6, vy: (Math.random()-0.5)*1.6,
                life: 0.3, maxLife: 0.3, size: 2, color: '#aaaaaa'
            });
        }
        return false;
    }
}

function handleCollisionPlayer() {
    if (gameOver) return;
    const playerX = CW/2;
    const playerY = CH/2;
    const playerRadius = 22;
    
    for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        const dx = playerX - e.x;
        const dy = playerY - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist < playerRadius + e.radius) {
            lives -= 1;
            updateUI();
            for (let f=0;f<18;f++) {
                particles.push({
                    x: playerX + (Math.random()-0.5)*30, y: playerY + (Math.random()-0.5)*30,
                    vx: (Math.random()-0.5)*3, vy: (Math.random()-0.5)*3,
                    life: 0.55, maxLife: 0.55, size: random(3,7), color: '#ff3a2f'
                });
            }
            enemies.splice(i,1);
            i--;
            
            if (lives <= 0) {
                gameOver = true;
                lives = 0;
                updateUI();
                break;
            }
        }
    }
}

function updateUI() {
    document.getElementById('scoreValue').innerText = score;
    document.getElementById('healthValue').innerText = lives;
    document.getElementById('ammoValue').innerText = '∞';
}

function resetGame() {
    gameOver = false;
    score = 0;
    lives = 5;
    enemies = [];
    particles = [];
    spawnCounter = 5;
    updateUI();
    for(let i=0;i<3;i++) {
        spawnEnemy();
    }
}

function updateSpawning() {
    if (gameOver) return;
    if (spawnCounter <= 0) {
        if (enemies.length < maxEnemies + 3) {
            spawnEnemy();
        }
        if (enemies.length < 4) spawnCounter = 18;
        else if (enemies.length > 9) spawnCounter = 38;
        else spawnCounter = 26;
    } else {
        spawnCounter--;
    }
}

function updateParticles() {
    for (let i=0; i<particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        if (p.life <= 0 || p.x < -50 || p.x > CW+50 || p.y < -50 || p.y > CH+50) {
            particles.splice(i,1);
            i--;
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, CW, CH);
    
    // target sight
    ctx.save();
    ctx.beginPath();
    ctx.arc(CW/2, CH/2, 24, 0, Math.PI*2);
    ctx.strokeStyle = '#fffaecdd';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 10]);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CW/2, CH/2, 14, 0, Math.PI*2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(CW/2-35, CH/2); ctx.lineTo(CW/2-15, CH/2);
    ctx.moveTo(CW/2+35, CH/2); ctx.lineTo(CW/2+15, CH/2);
    ctx.moveTo(CW/2, CH/2-35); ctx.lineTo(CW/2, CH/2-15);
    ctx.moveTo(CW/2, CH/2+35); ctx.lineTo(CW/2, CH/2+15);
    ctx.strokeStyle = '#ffec9f';
    ctx.stroke();
    
    // enemies
    for (const e of enemies) {
        ctx.shadowBlur = 8;
        ctx.shadowColor = "black";
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI*2);
        let grad = ctx.createRadialGradient(e.x-5, e.y-5, 3, e.x, e.y, e.radius);
        grad.addColorStop(0, e.warna);
        grad.addColorStop(1, `hsl(${parseInt(e.warna.match(/\d+/)?.[0] || 0)}, 70%, 40%)`);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffcf9a';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(e.x - e.radius*0.3, e.y - e.radius*0.2, e.radius*0.2, 0, Math.PI*2);
        ctx.fill();
        ctx.fillStyle = "#0a0f1e";
        ctx.beginPath();
        ctx.arc(e.x - e.radius*0.3, e.y - e.radius*0.2, e.radius*0.09, 0, Math.PI*2);
        ctx.fill();
        
        if (e.maxHp > 1) {
            let hpPercent = e.hp / e.maxHp;
            let barWidth = e.radius * 1.6;
            let barHeight = 6;
            ctx.fillStyle = "#330000";
            ctx.fillRect(e.x - barWidth/2, e.y - e.radius - 10, barWidth, barHeight);
            ctx.fillStyle = "#ff6a4b";
            ctx.fillRect(e.x - barWidth/2, e.y - e.radius - 10, barWidth * hpPercent, barHeight);
            ctx.fillStyle = "white";
            ctx.font = "bold 14px 'Courier New'";
            ctx.fillText(`${e.hp}❤️`, e.x-12, e.y - e.radius-3);
        }
    }
    
    // particles
    for (const p of particles) {
        ctx.globalAlpha = p.life / p.maxLife * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + (p.life/p.maxLife)*0.6), 0, Math.PI*2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    
    if (gameOver) {
        ctx.font = "bold 44px 'Courier New', monospace";
        ctx.fillStyle = "#ffb347";
        ctx.fillText("GAME OVER", CW/2-130, CH/2-50);
        ctx.font = "22px monospace";
        ctx.fillStyle = "#ddffcc";
        ctx.fillText("klik RESET untuk memulai lagi", CW/2-170, CH/2+30);
    }
    
    ctx.font = "bold 16px monospace";
    ctx.fillStyle = "#f9f2cf";
    ctx.fillText("🔫 klik pada target merah!", 18, 40);
}

function gameLoop() {
    if (!gameOver) {
        updateEnemies();
        handleCollisionPlayer();
        updateSpawning();
        updateParticles();
        if (lives <= 0) {
            gameOver = true;
            updateUI();
        }
    } else {
        updateParticles();
    }
    draw();
    requestAnimationFrame(gameLoop);
}

function handleShoot(e) {
    if (gameOver) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    let clientX, clientY;
    if (e.touches) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
        e.preventDefault();
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }
    let canvasX = (clientX - rect.left) * scaleX;
    let canvasY = (clientY - rect.top) * scaleY;
    if (canvasX >= 0 && canvasX <= CW && canvasY >= 0 && canvasY <= CH) {
        shootAt(canvasX, canvasY);
    }
}

canvas.addEventListener('mousedown', handleShoot);
canvas.addEventListener('touchstart', handleShoot, {passive: false});

document.getElementById('resetBtn').addEventListener('click', () => {
    resetGame();
});

resetGame();
gameLoop();