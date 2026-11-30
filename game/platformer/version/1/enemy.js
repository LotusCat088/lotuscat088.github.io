class Enemy {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 26;
    this.h = 24;
    this.vx = -1;
    this.vy = 0;
    this.alive = true;
  }

  update(level) {
    if (!this.alive) return;

    this.vy = Math.min(this.vy + 0.4, 10);

    this.x += this.vx;

    for (const block of level.blocks) {
      if (this.overlaps(block)) {
        this.x -= this.vx;
        this.vx *= -1;
        break;
      }
    }

    this.y += this.vy;

    for (const block of level.blocks) {
      if (this.overlaps(block) && this.vy > 0) {
        this.y = block.y - this.h;
        this.vy = 0;
      }
    }
  }

  overlaps(rect) {
    return (
      this.x < rect.x + rect.w &&
      this.x + this.w > rect.x &&
      this.y < rect.y + rect.h &&
      this.y + this.h > rect.y
    );
  }

  draw(ctx, cameraX) {
    if (!this.alive) return;

    ctx.fillStyle = "#70422b";
    ctx.fillRect(this.x - cameraX, this.y, this.w, this.h);
  }
}
