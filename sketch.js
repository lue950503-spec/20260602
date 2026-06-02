// 定義專屬的綠黃色漸層調色盤
const colors = ['#007f5f', '#2b9348', '#55a630', '#80b918', '#aacc00', '#bfd200', '#d4d700', '#dddf00', '#eeef20', '#ffff3f'];
let particles = [];

function setup() {
  // 建立全螢幕畫布，隱藏多餘捲軸
  createCanvas(windowWidth, windowHeight);
  document.body.style.overflow = 'hidden'; 
  
  // 產生 50 個星星物件
  for (let i = 0; i < 50; i++) {
    particles.push(new StarParticle());
  }
}

function draw() {
  background(0); // 黑色畫布背景
  
  for (let p of particles) {
    p.update();
    p.display();
  }
}

// 隨視窗自動縮放大小
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// 星星粒子類別
class StarParticle {
  constructor() {
    this.r = random(30, 80); // 隨機大小
    this.x = random(this.r, width - this.r);
    this.y = random(this.r, height - this.r);
    
    // 隨機初始移動速度
    this.baseVx = random(-2, 2);
    this.baseVy = random(-2, 2);
    this.vx = this.baseVx;
    this.vy = this.baseVy;
    
    this.color = random(colors); // 隨機套用色系
    this.points = floor(random(5, 8)); // 5 到 7 個角的星星
    this.isSurprised = false;
  }
  
  update() {
    let d = dist(this.x, this.y, mouseX, mouseY);
    let jumpDist = 120; // 觸發驚嚇的滑鼠靠近距離
    
    if (d < jumpDist) {
      if (!this.isSurprised) {
        this.isSurprised = true; // 狀態切換為驚嚇
        // 計算遠離滑鼠的角度，增加爆發速度（往外移跳動）
        let angle = atan2(this.y - mouseY, this.x - mouseX);
        this.vx += cos(angle) * 12;
        this.vy += sin(angle) * 12;
      }
    } else {
      this.isSurprised = false;
      // 如果滑鼠離開，慢慢恢復原本的移動速度
      this.vx = lerp(this.vx, this.baseVx, 0.05);
      this.vy = lerp(this.vy, this.baseVy, 0.05);
    }
    
    this.x += this.vx;
    this.y += this.vy;
    
    // 碰撞邊界處理，讓星星無縫穿越螢幕邊緣
    if (this.x < -this.r) this.x = width + this.r;
    if (this.x > width + this.r) this.x = -this.r;
    if (this.y < -this.r) this.y = height + this.r;
    if (this.y > height + this.r) this.y = -this.r;
  }
  
  display() {
    push();
    translate(this.x, this.y);
    
    // 1. 畫出圓弧尖點的星星形狀
    // 加上發光（光暈）效果
    drawingContext.shadowBlur = 30; // 設定光暈大小
    drawingContext.shadowColor = this.color; // 設定光暈顏色與星星相同
    
    fill(this.color);
    noStroke();
    this.drawRoundedStar(0, 0, this.r * 0.45, this.r, this.points);
    
    // 畫完星星後清除光暈效果，以免影響眼睛與嘴巴的繪製
    drawingContext.shadowBlur = 0;
    
    // 2. 眼睛配置計算
    let eyeOffsetX = this.r * 0.35;
    let eyeOffsetY = -this.r * 0.15;
    
    // 若受驚嚇，眼白與黑眼球均放大
    let eyeSize = this.isSurprised ? this.r * 0.55 : this.r * 0.35;
    let pupilSize = this.isSurprised ? this.r * 0.28 : this.r * 0.18;
    
    let maxPupilOffset = (eyeSize - pupilSize) / 2 * 0.85; // 眼球轉動半徑容許範圍
    
    // 計算滑鼠與左右眼的精確世界座標與夾角
    let leftEyeWorldX = this.x - eyeOffsetX;
    let leftEyeWorldY = this.y + eyeOffsetY;
    let angleL = atan2(mouseY - leftEyeWorldY, mouseX - leftEyeWorldX);
    
    let rightEyeWorldX = this.x + eyeOffsetX;
    let rightEyeWorldY = this.y + eyeOffsetY;
    let angleR = atan2(mouseY - rightEyeWorldY, mouseX - rightEyeWorldX);
    
    // 畫左眼 (眼白 + 黑眼球隨滑鼠轉動)
    fill(255);
    ellipse(-eyeOffsetX, eyeOffsetY, eyeSize, eyeSize);
    fill(0);
    ellipse(-eyeOffsetX + cos(angleL) * maxPupilOffset, eyeOffsetY + sin(angleL) * maxPupilOffset, pupilSize, pupilSize);
    
    // 畫右眼 (眼白 + 黑眼球隨滑鼠轉動)
    fill(255);
    ellipse(eyeOffsetX, eyeOffsetY, eyeSize, eyeSize);
    fill(0);
    ellipse(eyeOffsetX + cos(angleR) * maxPupilOffset, eyeOffsetY + sin(angleR) * maxPupilOffset, pupilSize, pupilSize);
    
    // 3. 畫嘴巴
    if (this.isSurprised) {
      // 受驚嚇時，嘴巴變圓形 O
      fill(0);
      noStroke();
      ellipse(0, this.r * 0.25, this.r * 0.3, this.r * 0.4);
    } else {
      // 一般狀態，笑臉圓弧
      noFill();
      stroke(0);
      strokeWeight(this.r * 0.05);
      arc(0, this.r * 0.15, this.r * 0.4, this.r * 0.4, 0, PI);
    }
    
    pop();
  }
  
  // 繪製圓弧角星星的封裝涵式
  drawRoundedStar(x, y, radius1, radius2, npoints) {
    let angle = TWO_PI / npoints;
    let halfAngle = angle / 2.0;
    beginShape();
    // 這裡利用延伸點確保 curveVertex 的頭尾無縫連接滑順
    for (let a = -angle; a < TWO_PI + angle; a += angle) {
      let sx1 = x + cos(a) * radius2;
      let sy1 = y + sin(a) * radius2;
      curveVertex(sx1, sy1);
      let sx2 = x + cos(a + halfAngle) * radius1;
      let sy2 = y + sin(a + halfAngle) * radius1;
      curveVertex(sx2, sy2);
    }
    endShape();
  }
}
