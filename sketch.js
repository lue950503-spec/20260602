const colors = ['#007f5f', '#2b9348', '#55a630', '#80b918', '#aacc00', '#bfd200', '#d4d700', '#dddf00', '#eeef20', '#ffff3f'];
let particles = [];
let shockwaves = [];
let score = 0;
let mouseIdleFrames = 0;
let lastMouseX = -1, lastMouseY = -1;
const SLEEP_FRAMES = 300; // 5 秒（60fps × 5）

function setup() {
  createCanvas(windowWidth, windowHeight);
  document.body.style.overflow = 'hidden';

  for (let i = 0; i < 48; i++) particles.push(new StarParticle(false));
  for (let i = 0; i < 2; i++)  particles.push(new StarParticle(true));
}

function draw() {
  background(0, 0, 0, 25); // 殘影效果

  // 滑鼠閒置計時
  if (mouseX === lastMouseX && mouseY === lastMouseY) {
    mouseIdleFrames++;
  } else {
    mouseIdleFrames = 0;
    lastMouseX = mouseX;
    lastMouseY = mouseY;
  }

  // 衝擊波
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    shockwaves[i].update();
    shockwaves[i].display();
    if (shockwaves[i].isDone()) shockwaves.splice(i, 1);
  }

  // 碰撞偵測（O n²，50顆星沒問題）
  for (let i = 0; i < particles.length; i++)
    for (let j = i + 1; j < particles.length; j++)
      particles[i].checkCollision(particles[j]);

  for (let p of particles) {
    p.update();
    p.display();
  }

  // 分數
  noStroke();
  fill(255, 255, 255, 220);
  textSize(28);
  textAlign(LEFT, TOP);
  text(`★ ${score}`, 20, 20);

  // 操作提示
  fill(255, 255, 255, 90);
  textSize(13);
  textAlign(LEFT, BOTTOM);
  text('點擊星星 +1　點擊紅星 -1　空白處點擊 = 衝擊波　長按 = 吸引', 20, height - 14);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function mouseClicked() {
  // 優先判斷有無點到星星
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    if (dist(mouseX, mouseY, p.x, p.y) < p.r * 0.9) {
      score += p.isEvil ? -1 : 1;
      particles.splice(i, 1);
      particles.push(new StarParticle(p.isEvil)); // 補充同類
      return; // 點到星星就不產生衝擊波
    }
  }
  shockwaves.push(new Shockwave(mouseX, mouseY));
}

// ─── 星星類別 ───────────────────────────────────────────────
class StarParticle {
  constructor(isEvil) {
    this.isEvil    = isEvil;
    this.r         = random(30, 80);
    this.x         = random(this.r, width - this.r);
    this.y         = random(this.r, height - this.r);
    this.baseVx    = random(-2, 2);
    this.baseVy    = random(-2, 2);
    this.vx        = this.baseVx;
    this.vy        = this.baseVy;
    this.color     = isEvil ? '#ff4444' : random(colors);
    this.points    = floor(random(5, 8));
    this.isSurprised = false;
    this.angle     = random(TWO_PI);
    this.rotateSpeed = random(-0.025, 0.025) || 0.015; // 避免零
    this.idleTime  = 0;
    this.isSleeping = false;
  }

  checkCollision(other) {
    let d = dist(this.x, this.y, other.x, other.y);
    let minD = this.r + other.r;
    if (d < minD && d > 0.1) {
      let ang     = atan2(other.y - this.y, other.x - this.x);
      let overlap = (minD - d) / 2;
      this.x  -= cos(ang) * overlap;
      this.y  -= sin(ang) * overlap;
      other.x += cos(ang) * overlap;
      other.y += sin(ang) * overlap;

      // 彈性速度交換（沿法線分量）
      let nx = cos(ang), ny = sin(ang);
      let dot = (this.vx - other.vx) * nx + (this.vy - other.vy) * ny;
      if (dot > 0) {
        this.vx  -= dot * nx * 0.85;
        this.vy  -= dot * ny * 0.85;
        other.vx += dot * nx * 0.85;
        other.vy += dot * ny * 0.85;
      }
    }
  }

  update() {
    let d = dist(this.x, this.y, mouseX, mouseY);

    if (mouseIsPressed && !this.isEvil && d < 260) {
      // 長按吸引（壞星星不受影響）
      let ang = atan2(mouseY - this.y, mouseX - this.x);
      this.vx += cos(ang) * 0.7;
      this.vy += sin(ang) * 0.7;
      this.isSurprised = false;
      this.isSleeping  = false;
      this.idleTime    = 0;
    } else if (d < 120) {
      // 滑鼠靠近驚嚇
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

      // 星星自身靜止 OR 滑鼠不動 5 秒 → 睡覺
      if (sqrt(this.vx ** 2 + this.vy ** 2) < 0.35) {
        if (++this.idleTime > 360) this.isSleeping = true;
      } else {
        this.idleTime   = 0;
        this.isSleeping = false;
      }
      if (mouseIdleFrames >= SLEEP_FRAMES) this.isSleeping = true;
    }

    // 衝擊波環形推力
    for (let sw of shockwaves) {
      if (abs(dist(this.x, this.y, sw.x, sw.y) - sw.radius) < 35) {
        let ang = atan2(this.y - sw.y, this.x - sw.x);
        this.vx += cos(ang) * 10;
        this.vy += sin(ang) * 10;
        this.isSurprised = true;
        this.isSleeping  = false;
      }
    }

    // 速度上限
    let spd = sqrt(this.vx ** 2 + this.vy ** 2);
    if (spd > 18) { this.vx = this.vx / spd * 18; this.vy = this.vy / spd * 18; }

    // 自旋（驚嚇時急速旋轉）
    this.angle += this.isSurprised ? this.rotateSpeed * 8 : this.rotateSpeed;

    this.x += this.vx;
    this.y += this.vy;

    // 邊界穿越
    if (this.x < -this.r)       this.x = width  + this.r;
    if (this.x > width  + this.r) this.x = -this.r;
    if (this.y < -this.r)       this.y = height + this.r;
    if (this.y > height + this.r) this.y = -this.r;
  }

  display() {
    push();
    translate(this.x, this.y);

    // 呼吸縮放
    let bs = 1 + sin(frameCount * 0.05 + this.x * 0.1) * 0.06;
    rotate(this.angle);
    scale(bs);

    // 星星本體 + 光暈
    drawingContext.shadowBlur  = 30;
    drawingContext.shadowColor = this.color;
    fill(this.color);
    noStroke();
    this.drawRoundedStar(0, 0, this.r * 0.45, this.r, this.points);
    drawingContext.shadowBlur = 0;

    // 眼睛參數
    let eyeOffX   = this.r * 0.35;
    let eyeOffY   = -this.r * 0.15;
    let eyeSize   = this.isSurprised ? this.r * 0.55 : this.r * 0.35;
    let pupilSize = this.isSurprised ? this.r * 0.28 : this.r * 0.18;
    let maxPOff   = (eyeSize - pupilSize) / 2 * 0.85;

    // 計算眼睛的世界座標（含旋轉），用於眼球追蹤
    let ca = cos(this.angle), sa = sin(this.angle);
    let lWx = this.x + ca * (-eyeOffX) - sa * eyeOffY;
    let lWy = this.y + sa * (-eyeOffX) + ca * eyeOffY;
    let rWx = this.x + ca * eyeOffX   - sa * eyeOffY;
    let rWy = this.y + sa * eyeOffX   + ca * eyeOffY;
    let angL = atan2(mouseY - lWy, mouseX - lWx) - this.angle;
    let angR = atan2(mouseY - rWy, mouseX - rWx) - this.angle;

    if (this.isSleeping) {
      // 閉眼橫線
      stroke(0);
      strokeWeight(this.r * 0.07);
      noFill();
      line(-eyeOffX - eyeSize * 0.4, eyeOffY, -eyeOffX + eyeSize * 0.4, eyeOffY);
      line( eyeOffX - eyeSize * 0.4, eyeOffY,  eyeOffX + eyeSize * 0.4, eyeOffY);
      noStroke();
    } else {
      // 眼白 + 眼球
      fill(255);
      ellipse(-eyeOffX, eyeOffY, eyeSize, eyeSize);
      ellipse( eyeOffX, eyeOffY, eyeSize, eyeSize);
      fill(0);
      ellipse(-eyeOffX + cos(angL) * maxPOff, eyeOffY + sin(angL) * maxPOff, pupilSize, pupilSize);
      ellipse( eyeOffX + cos(angR) * maxPOff, eyeOffY + sin(angR) * maxPOff, pupilSize, pupilSize);

      // 壞星星：憤怒眉毛
      if (this.isEvil) {
        stroke(0);
        strokeWeight(this.r * 0.07);
        line(-eyeOffX - eyeSize * 0.4, eyeOffY - eyeSize * 0.55, -eyeOffX + eyeSize * 0.2, eyeOffY - eyeSize * 0.22);
        line( eyeOffX - eyeSize * 0.2, eyeOffY - eyeSize * 0.22,  eyeOffX + eyeSize * 0.4, eyeOffY - eyeSize * 0.55);
        noStroke();
      }
    }

    // 嘴巴
    if (this.isSleeping) {
      // 微張嘴 + Zzz
      fill(0, 100);
      noStroke();
      ellipse(0, this.r * 0.28, this.r * 0.15, this.r * 0.1);
      fill(255, 240, 100, 200);
      textSize(this.r * 0.25);
      textAlign(LEFT, CENTER);
      text('z z z', this.r * 0.35, -this.r * 0.75);
    } else if (this.isEvil) {
      // 向下弧（不爽嘴）
      noFill();
      stroke(0);
      strokeWeight(this.r * 0.05);
      arc(0, this.r * 0.32, this.r * 0.4, this.r * 0.28, PI, TWO_PI);
    } else if (this.isSurprised) {
      fill(0);
      noStroke();
      ellipse(0, this.r * 0.25, this.r * 0.3, this.r * 0.4);
    } else {
      noFill();
      stroke(0);
      strokeWeight(this.r * 0.05);
      arc(0, this.r * 0.15, this.r * 0.4, this.r * 0.4, 0, PI);
    }

    pop();
  }

  drawRoundedStar(x, y, radius1, radius2, npoints) {
    let angle = TWO_PI / npoints;
    let halfAngle = angle / 2.0;
    beginShape();
    for (let a = -angle; a < TWO_PI + angle; a += angle) {
      curveVertex(x + cos(a) * radius2,             y + sin(a) * radius2);
      curveVertex(x + cos(a + halfAngle) * radius1, y + sin(a + halfAngle) * radius1);
    }
    endShape();
  }
}

// ─── 衝擊波類別 ──────────────────────────────────────────────
class Shockwave {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.radius    = 0;
    this.maxRadius = 350;
    this.speed     = 12;
    this.alpha     = 255;
  }

  update() {
    this.radius += this.speed;
    this.alpha = map(this.radius, 0, this.maxRadius, 255, 0);
  }

  display() {
    noFill();
    // 外圈柔光
    stroke(255, 220, 50, this.alpha * 0.35);
    strokeWeight(14);
    ellipse(this.x, this.y, this.radius * 2, this.radius * 2);
    // 內圈銳邊
    stroke(255, 255, 120, this.alpha);
    strokeWeight(3);
    ellipse(this.x, this.y, this.radius * 2, this.radius * 2);
  }

  isDone() { return this.radius >= this.maxRadius; }
}
