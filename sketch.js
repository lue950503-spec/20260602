const colors = ['#007f5f', '#2b9348', '#55a630', '#80b918', '#aacc00', '#bfd200', '#d4d700', '#dddf00', '#eeef20', '#ffff3f'];

// ─── 全域狀態 ────────────────────────────────────────────────
let particles = [];
let shockwaves = [];
let score = 0;
let mouseIdleFrames = 0;
let lastMouseX = -1, lastMouseY = -1;
const SLEEP_FRAMES = 300;

let gameMode = 'select'; // 'select' | 'clicker' | 'shooter'

// 射擊模式專用
let arrowAngle = 0;
let targetArrowAngle = 0;
let missiles = [];
let explosions = [];
let prevMX = 0, prevMY = 0;
let shooterScore = 0;
let shooterSpawnTimer = 0;

const CARD_W = 300, CARD_H = 200, CARD_GAP = 40;

// ─── Setup ──────────────────────────────────────────────────
function setup() {
  createCanvas(windowWidth, windowHeight);
  document.body.style.overflow = 'hidden';
}

function initClicker() {
  particles = []; shockwaves = []; score = 0;
  mouseIdleFrames = 0; lastMouseX = -1; lastMouseY = -1;
  for (let i = 0; i < 48; i++) particles.push(new StarParticle(false));
  for (let i = 0; i < 2;  i++) particles.push(new StarParticle(true));
}

function initShooter() {
  particles = []; missiles = []; explosions = []; shockwaves = [];
  shooterScore = 0; arrowAngle = 0; targetArrowAngle = 0;
  mouseIdleFrames = 0; lastMouseX = -1; lastMouseY = -1;
  shooterSpawnTimer = 0;
  prevMX = mouseX; prevMY = mouseY;
  for (let i = 0; i < 8; i++) particles.push(new StarParticle(false));
  for (let i = 0; i < 2; i++) particles.push(new StarParticle(true));
}

// ─── Draw 主入口 ─────────────────────────────────────────────
function draw() {
  // 滑鼠閒置計時（兩個遊戲模式共用）
  if (mouseX === lastMouseX && mouseY === lastMouseY) {
    mouseIdleFrames++;
  } else {
    mouseIdleFrames = 0;
    lastMouseX = mouseX;
    lastMouseY = mouseY;
  }

  if      (gameMode === 'select')  drawSelect();
  else if (gameMode === 'clicker') drawClicker();
  else if (gameMode === 'shooter') drawShooter();
}

// ─── 選單畫面 ────────────────────────────────────────────────
function drawSelect() {
  background(0);

  let cx = width / 2;
  let totalW = CARD_W * 2 + CARD_GAP;
  let c1x = cx - totalW / 2;
  let c2x = c1x + CARD_W + CARD_GAP;
  let cy  = height / 2 - CARD_H / 2;

  let h1 = mouseX > c1x && mouseX < c1x + CARD_W && mouseY > cy && mouseY < cy + CARD_H;
  let h2 = mouseX > c2x && mouseX < c2x + CARD_W && mouseY > cy && mouseY < cy + CARD_H;
  cursor(h1 || h2 ? HAND : ARROW);

  // 標題
  noStroke();
  textAlign(CENTER, CENTER);
  fill(255);
  textSize(46);
  text('星星遊樂場', cx, cy - 62);
  fill(160);
  textSize(16);
  text('選擇你要玩的遊戲', cx, cy - 24);

  // 卡片 1 — 捕捉星星
  drawingContext.shadowBlur  = h1 ? 38 : 14;
  drawingContext.shadowColor = '#80b918';
  fill(h1 ? '#1c3a06' : '#0d2003');
  stroke('#55a630');
  strokeWeight(h1 ? 3 : 1.5);
  rect(c1x, cy, CARD_W, CARD_H, 16);
  drawingContext.shadowBlur = 0;
  noStroke();
  fill('#aacc00');
  textSize(28);
  textAlign(CENTER, TOP);
  text('★ 捕捉星星', c1x + CARD_W / 2, cy + 38);
  fill(160);
  textSize(14);
  text('點擊捕捉星星得分\n衝擊波、長按吸引、閃躲', c1x + CARD_W / 2, cy + 96);

  // 卡片 2 — 射擊遊戲
  drawingContext.shadowBlur  = h2 ? 38 : 14;
  drawingContext.shadowColor = '#ffff3f';
  fill(h2 ? '#3a3a00' : '#1a1a00');
  stroke('#dddf00');
  strokeWeight(h2 ? 3 : 1.5);
  rect(c2x, cy, CARD_W, CARD_H, 16);
  drawingContext.shadowBlur = 0;
  noStroke();
  fill('#ffff3f');
  textSize(28);
  textAlign(CENTER, TOP);
  text('➤ 射擊遊戲', c2x + CARD_W / 2, cy + 38);
  fill(160);
  textSize(14);
  text('移動滑鼠調整箭頭方向\n點擊發射飛彈轟炸星星', c2x + CARD_W / 2, cy + 96);
}

// ─── 捕捉星星 ────────────────────────────────────────────────
function drawClicker() {
  background(0, 0, 0, 25);
  cursor(ARROW);

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    shockwaves[i].update();
    shockwaves[i].display();
    if (shockwaves[i].isDone()) shockwaves.splice(i, 1);
  }

  for (let i = 0; i < particles.length; i++)
    for (let j = i + 1; j < particles.length; j++)
      particles[i].checkCollision(particles[j]);

  for (let p of particles) { p.update(); p.display(); }

  noStroke();
  fill(255, 255, 255, 220);
  textSize(28);
  textAlign(LEFT, TOP);
  text(`★ ${score}`, 20, 20);
  fill(255, 255, 255, 90);
  textSize(13);
  textAlign(LEFT, BOTTOM);
  text('點擊星星 +1　點擊紅星 -1　空白處點擊 = 衝擊波　長按 = 吸引　ESC = 選單', 20, height - 14);
}

// ─── 射擊遊戲 ────────────────────────────────────────────────
function drawShooter() {
  background(0);
  cursor(CROSS);

  // 箭頭永遠指向滑鼠位置（從畫布中心出發）
  targetArrowAngle = atan2(mouseY - height / 2, mouseX - width / 2);
  arrowAngle = lerpAngle(arrowAngle, targetArrowAngle, 0.15);

  // 星星
  for (let i = 0; i < particles.length; i++)
    for (let j = i + 1; j < particles.length; j++)
      particles[i].checkCollision(particles[j]);
  for (let p of particles) { p.update(); p.display(); }

  // 每 3 秒新增一隻（最多 30 隻）
  if (++shooterSpawnTimer >= 180) {
    shooterSpawnTimer = 0;
    if (particles.length < 30) particles.push(new StarParticle(random() < 0.15));
  }

  // 飛彈
  for (let i = missiles.length - 1; i >= 0; i--) {
    missiles[i].update();
    missiles[i].display();
    if (!missiles[i].alive) missiles.splice(i, 1);
  }

  // 爆炸
  for (let i = explosions.length - 1; i >= 0; i--) {
    explosions[i].update();
    explosions[i].display();
    if (explosions[i].done) explosions.splice(i, 1);
  }

  // 中心箭頭
  drawArrow(width / 2, height / 2, arrowAngle, 70);

  noStroke();
  fill(255, 255, 255, 220);
  textSize(28);
  textAlign(LEFT, TOP);
  text(`★ ${shooterScore}`, 20, 20);
  fill(255, 255, 255, 90);
  textSize(13);
  textAlign(LEFT, BOTTOM);
  text('移動滑鼠瞄準方向　左鍵發射飛彈　紅星 +3　ESC = 選單', 20, height - 14);
}

// ─── 輸入處理 ────────────────────────────────────────────────
function mouseClicked() {
  if (gameMode === 'select') {
    let cx = width / 2, totalW = CARD_W * 2 + CARD_GAP;
    let c1x = cx - totalW / 2, c2x = c1x + CARD_W + CARD_GAP;
    let cy  = height / 2 - CARD_H / 2;
    if (mouseX > c1x && mouseX < c1x + CARD_W && mouseY > cy && mouseY < cy + CARD_H) {
      gameMode = 'clicker'; initClicker();
    } else if (mouseX > c2x && mouseX < c2x + CARD_W && mouseY > cy && mouseY < cy + CARD_H) {
      gameMode = 'shooter'; initShooter();
    }
    return;
  }

  if (gameMode === 'clicker') {
    for (let i = particles.length - 1; i >= 0; i--) {
      let p = particles[i];
      if (dist(mouseX, mouseY, p.x, p.y) < p.r * 0.9) {
        score += p.isEvil ? -1 : 1;
        particles.splice(i, 1);
        particles.push(new StarParticle(p.isEvil));
        return;
      }
    }
    shockwaves.push(new Shockwave(mouseX, mouseY));
    return;
  }

  if (gameMode === 'shooter') {
    missiles.push(new Missile(width / 2, height / 2, arrowAngle));
  }
}

function keyPressed() {
  if (keyCode === ESCAPE) { gameMode = 'select'; cursor(ARROW); }
}

function windowResized() { resizeCanvas(windowWidth, windowHeight); }

// ─── 工具函式 ────────────────────────────────────────────────
function lerpAngle(a, b, t) {
  let d = b - a;
  while (d >  PI) d -= TWO_PI;
  while (d < -PI) d += TWO_PI;
  return a + d * t;
}

function drawArrow(x, y, ang, s) {
  push();
  translate(x, y);

  drawingContext.shadowBlur  = 22;
  drawingContext.shadowColor = '#ffff00';

  // 中心瞄準環（不隨方向旋轉）
  noFill();
  stroke('#ffff3f');
  strokeWeight(2.5);
  ellipse(0, 0, s * 0.7, s * 0.7);
  // 十字刻度線（四方向短線）
  strokeWeight(2);
  let cr = s * 0.35, cl = s * 0.12;
  line(-cr, 0, -cr + cl, 0);
  line( cr - cl, 0,  cr, 0);
  line(0, -cr, 0, -cr + cl);
  line(0,  cr - cl, 0,  cr);

  // 旋轉後的箭頭本體
  rotate(ang);
  fill('#ffff3f');
  noStroke();

  // 箭頭：從環邊緣延伸出去的尖銳三角 + 細桿
  let base = s * 0.35; // 環邊緣起點
  beginShape();
  vertex(s * 1.05,   0);           // 尖端
  vertex(s * 0.6,   -s * 0.28);   // 上翼
  vertex(s * 0.6,   -s * 0.09);   // 上翼收窄
  vertex(base,      -s * 0.09);   // 桿上緣
  vertex(base,       s * 0.09);   // 桿下緣
  vertex(s * 0.6,    s * 0.09);   // 下翼收窄
  vertex(s * 0.6,    s * 0.28);   // 下翼
  endShape(CLOSE);

  // 尖端白色亮點
  fill(255, 255, 255, 200);
  ellipse(s * 1.05, 0, 6, 6);

  drawingContext.shadowBlur = 0;
  pop();
}

// ─── 星星類別 ────────────────────────────────────────────────
class StarParticle {
  constructor(isEvil) {
    this.isEvil      = isEvil;
    this.r           = random(30, 80);
    this.x           = random(this.r, width - this.r);
    this.y           = random(this.r, height - this.r);
    if (gameMode === 'shooter') {
      let spd = random(3.5, 6.5), ang = random(TWO_PI);
      this.baseVx = cos(ang) * spd;
      this.baseVy = sin(ang) * spd;
    } else {
      this.baseVx = random(-2, 2);
      this.baseVy = random(-2, 2);
    }
    this.vx = this.baseVx;
    this.vy = this.baseVy;
    this.color       = isEvil ? '#ff4444' : random(colors);
    this.points      = floor(random(5, 8));
    this.isSurprised = false;
    this.angle       = random(TWO_PI);
    this.rotateSpeed = random(-0.025, 0.025) || 0.015;
    this.idleTime    = 0;
    this.isSleeping  = false;
  }

  checkCollision(other) {
    let d = dist(this.x, this.y, other.x, other.y);
    let minD = this.r + other.r;
    if (d < minD && d > 0.1) {
      let ang = atan2(other.y - this.y, other.x - this.x);
      let ov  = (minD - d) / 2;
      this.x  -= cos(ang) * ov; this.y  -= sin(ang) * ov;
      other.x += cos(ang) * ov; other.y += sin(ang) * ov;
      let nx = cos(ang), ny = sin(ang);
      let dot = (this.vx - other.vx) * nx + (this.vy - other.vy) * ny;
      if (dot > 0) {
        this.vx  -= dot * nx * 0.85; this.vy  -= dot * ny * 0.85;
        other.vx += dot * nx * 0.85; other.vy += dot * ny * 0.85;
      }
    }
  }

  update() {
    let d = dist(this.x, this.y, mouseX, mouseY);

    // 長按吸引（僅捕捉模式）
    if (mouseIsPressed && !this.isEvil && d < 260 && gameMode === 'clicker') {
      let ang = atan2(mouseY - this.y, mouseX - this.x);
      this.vx += cos(ang) * 0.7;
      this.vy += sin(ang) * 0.7;
      this.isSurprised = false;
      this.isSleeping  = false;
      this.idleTime    = 0;
    } else if (d < 120 && gameMode !== 'shooter') {
      this.isSleeping = false;
      this.idleTime   = 0;
      if (!this.isSurprised) {
        this.isSurprised = true;
        let ang = atan2(this.y - mouseY, this.x - mouseX);
        this.vx += cos(ang) * 12;
        this.vy += sin(ang) * 12;
      }
    } else {
      this.isSurprised = false;
      this.vx = lerp(this.vx, this.baseVx, 0.05);
      this.vy = lerp(this.vy, this.baseVy, 0.05);

      if (sqrt(this.vx ** 2 + this.vy ** 2) < 0.35) {
        if (++this.idleTime > 360) this.isSleeping = true;
      } else {
        this.idleTime = 0; this.isSleeping = false;
      }
      if (mouseIdleFrames >= SLEEP_FRAMES) this.isSleeping = true;
    }

    for (let sw of shockwaves) {
      if (abs(dist(this.x, this.y, sw.x, sw.y) - sw.radius) < 35) {
        let ang = atan2(this.y - sw.y, this.x - sw.x);
        this.vx += cos(ang) * 10; this.vy += sin(ang) * 10;
        this.isSurprised = true; this.isSleeping = false;
      }
    }

    let spd = sqrt(this.vx ** 2 + this.vy ** 2);
    if (spd > 18) { this.vx = this.vx / spd * 18; this.vy = this.vy / spd * 18; }

    this.angle += this.isSurprised ? this.rotateSpeed * 8 : this.rotateSpeed;
    this.x += this.vx; this.y += this.vy;

    if (this.x < -this.r)          this.x = width  + this.r;
    if (this.x > width  + this.r)  this.x = -this.r;
    if (this.y < -this.r)          this.y = height + this.r;
    if (this.y > height + this.r)  this.y = -this.r;
  }

  display() {
    push();
    translate(this.x, this.y);
    let bs = 1 + sin(frameCount * 0.05 + this.x * 0.1) * 0.06;
    rotate(this.angle);
    scale(bs);

    drawingContext.shadowBlur  = 30;
    drawingContext.shadowColor = this.color;
    fill(this.color); noStroke();
    this.drawRoundedStar(0, 0, this.r * 0.45, this.r, this.points);
    drawingContext.shadowBlur = 0;

    let eyeOffX = this.r * 0.35, eyeOffY = -this.r * 0.15;
    let eyeSize   = this.isSurprised ? this.r * 0.55 : this.r * 0.35;
    let pupilSize = this.isSurprised ? this.r * 0.28 : this.r * 0.18;
    let maxPOff   = (eyeSize - pupilSize) / 2 * 0.85;

    let ca = cos(this.angle), sa = sin(this.angle);
    let lWx = this.x + ca * (-eyeOffX) - sa * eyeOffY;
    let lWy = this.y + sa * (-eyeOffX) + ca * eyeOffY;
    let rWx = this.x + ca *   eyeOffX  - sa * eyeOffY;
    let rWy = this.y + sa *   eyeOffX  + ca * eyeOffY;
    let angL = atan2(mouseY - lWy, mouseX - lWx) - this.angle;
    let angR = atan2(mouseY - rWy, mouseX - rWx) - this.angle;

    if (this.isSleeping) {
      stroke(0); strokeWeight(this.r * 0.07); noFill();
      line(-eyeOffX - eyeSize * 0.4, eyeOffY, -eyeOffX + eyeSize * 0.4, eyeOffY);
      line( eyeOffX - eyeSize * 0.4, eyeOffY,  eyeOffX + eyeSize * 0.4, eyeOffY);
      noStroke();
    } else {
      fill(255);
      ellipse(-eyeOffX, eyeOffY, eyeSize, eyeSize);
      ellipse( eyeOffX, eyeOffY, eyeSize, eyeSize);
      fill(0);
      ellipse(-eyeOffX + cos(angL) * maxPOff, eyeOffY + sin(angL) * maxPOff, pupilSize, pupilSize);
      ellipse( eyeOffX + cos(angR) * maxPOff, eyeOffY + sin(angR) * maxPOff, pupilSize, pupilSize);
      if (this.isEvil) {
        stroke(0); strokeWeight(this.r * 0.07);
        line(-eyeOffX - eyeSize * 0.4, eyeOffY - eyeSize * 0.55, -eyeOffX + eyeSize * 0.2, eyeOffY - eyeSize * 0.22);
        line( eyeOffX - eyeSize * 0.2, eyeOffY - eyeSize * 0.22,  eyeOffX + eyeSize * 0.4, eyeOffY - eyeSize * 0.55);
        noStroke();
      }
    }

    if (this.isSleeping) {
      fill(0, 100); noStroke();
      ellipse(0, this.r * 0.28, this.r * 0.15, this.r * 0.1);
      fill(255, 240, 100, 200);
      textSize(this.r * 0.25); textAlign(LEFT, CENTER);
      text('z z z', this.r * 0.35, -this.r * 0.75);
    } else if (this.isEvil) {
      noFill(); stroke(0); strokeWeight(this.r * 0.05);
      arc(0, this.r * 0.32, this.r * 0.4, this.r * 0.28, PI, TWO_PI);
    } else if (this.isSurprised) {
      fill(0); noStroke();
      ellipse(0, this.r * 0.25, this.r * 0.3, this.r * 0.4);
    } else {
      noFill(); stroke(0); strokeWeight(this.r * 0.05);
      arc(0, this.r * 0.15, this.r * 0.4, this.r * 0.4, 0, PI);
    }
    pop();
  }

  drawRoundedStar(x, y, radius1, radius2, npoints) {
    let angle = TWO_PI / npoints, halfAngle = angle / 2.0;
    beginShape();
    for (let a = -angle; a < TWO_PI + angle; a += angle) {
      curveVertex(x + cos(a) * radius2,             y + sin(a) * radius2);
      curveVertex(x + cos(a + halfAngle) * radius1, y + sin(a + halfAngle) * radius1);
    }
    endShape();
  }
}

// ─── 衝擊波 ──────────────────────────────────────────────────
class Shockwave {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.radius = 0; this.maxRadius = 350; this.speed = 12; this.alpha = 255;
  }
  update() {
    this.radius += this.speed;
    this.alpha = map(this.radius, 0, this.maxRadius, 255, 0);
  }
  display() {
    noFill();
    stroke(255, 220, 50, this.alpha * 0.35); strokeWeight(14);
    ellipse(this.x, this.y, this.radius * 2, this.radius * 2);
    stroke(255, 255, 120, this.alpha); strokeWeight(3);
    ellipse(this.x, this.y, this.radius * 2, this.radius * 2);
  }
  isDone() { return this.radius >= this.maxRadius; }
}

// ─── 飛彈 ────────────────────────────────────────────────────
class Missile {
  constructor(x, y, angle) {
    this.x = x; this.y = y;
    this.vx = cos(angle) * 16; this.vy = sin(angle) * 16;
    this.trail = [];
    this.alive = true;
  }

  update() {
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 25) this.trail.pop();

    this.x += this.vx; this.y += this.vy;

    if (this.x < -30 || this.x > width + 30 || this.y < -30 || this.y > height + 30) {
      this.alive = false; return;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      let p = particles[i];
      if (dist(this.x, this.y, p.x, p.y) < p.r * 0.75) {
        explosions.push(new Explosion(p.x, p.y, p.color, p.isEvil));
        shooterScore += p.isEvil ? 3 : 1;
        particles.splice(i, 1);
        particles.push(new StarParticle(p.isEvil));
        this.alive = false; break;
      }
    }
  }

  display() {
    noStroke();
    for (let i = 0; i < this.trail.length; i++) {
      let t = i / this.trail.length;
      fill(255, 255, 50, (1 - t) * 160);
      ellipse(this.trail[i].x, this.trail[i].y, (1 - t) * 10 + 2);
    }
    drawingContext.shadowBlur = 22; drawingContext.shadowColor = '#ffff00';
    fill('#ffff3f');
    ellipse(this.x, this.y, 14, 14);
    drawingContext.shadowBlur = 0;
  }
}

// ─── 爆炸 ────────────────────────────────────────────────────
class Explosion {
  constructor(x, y, starColor, isEvil) {
    this.parts = []; this.done = false;
    let count = floor(random(22, 32));
    for (let i = 0; i < count; i++) {
      let ang = random(TWO_PI), spd = random(2, 14);
      this.parts.push({
        x, y,
        vx: cos(ang) * spd, vy: sin(ang) * spd,
        r: random(4, 14), alpha: 255,
        col: random([starColor, '#ffff3f', '#ffffff', isEvil ? '#ff8888' : '#aaff55'])
      });
    }
  }

  update() {
    let anyAlive = false;
    for (let p of this.parts) {
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.91; p.vy *= 0.91;
      p.alpha -= 5; p.r *= 0.97;
      if (p.alpha > 0) anyAlive = true;
    }
    this.done = !anyAlive;
  }

  display() {
    noStroke();
    for (let p of this.parts) {
      if (p.alpha <= 0) continue;
      let c = color(p.col); c.setAlpha(p.alpha);
      fill(c); ellipse(p.x, p.y, p.r, p.r);
    }
  }
}
