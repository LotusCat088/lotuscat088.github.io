class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 24;
    this.h = 30;
    this.vx = 0;
    this.vy = 0;
    this.speed = 3;
    this.jumpForce = -10;
    this.grounded = false;
  }

  update(level) {
    this.vx = 0;

    if (Control.down("ArrowLeft") || Control.down("KeyA")) {
      this.vx = -this.speed;
    }

    if (Control.down("ArrowRight") || Control.down("KeyD")) {
      this.vx = this.speed;
    }

    if (
      (Control.down("Space") || Control.down("ArrowUp") || Control.down("KeyW")) &&
      this.grounded
    ) {
      this.vy = this.jumpForce;
      this.grounded = false;
    }

    this.vy = Math.min(this.vy + 0.45, 12);

    this.x += this.vx;
    this.resolveX(level);

    this.y += this.vy;
    this.resolveY(level);

    this.x = Math.max(0, this.x);
  }

  resolveX(level) {
    for (const block of level.blocks) {
      if (!this.overlaps(block)) continue;

      if (this.vx > 0) {
        this.x = block.x - this.w;
      } else if (this.vx < 0) {
        this.x = block.x + block.w;
      }
    }
  }

  resolveY(level) {
    this.grounded = false;

    for (const block of level.blocks) {
      if (!this.overlaps(block)) continue;

      if (this.vy > 0) {
        this.y = block.y - this.h;
        this.vy = 0;
        this.grounded = true;
      } else if (this.vy < 0) {
        this.y = block.y + block.h;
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
    ctx.fillStyle = "#e84b38";
    ctx.fillRect(this.x - cameraX, this.y, this.w, this.h);
  }
}
