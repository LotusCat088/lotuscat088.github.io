const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const TILE = 32;

// Legend:
// . = empty
// # = ground
// B = brick
// H = hard block
// Q = question block
const map = [
  "............................................................................",
  "............................................................................",
  ".............Q..............................................................",
  "......BBB.................H.................................................",
  "............................................................................",
  "....................BQB......................HH.............................",
  "............................................................................",
  ".........................................................Q..................",
  "............................................................................",
  "............................................................................",
  "............................................................................",
  "####################....################....########....####################"
];

const images = {};

for (const [tile, filename] of Object.entries({
  "#": "ground.png",
  "B": "brick.png",
  "H": "hard.png",
  "Q": "question.png"
})) {
  const image = new Image();
  image.src = `assets/${filename}`;
  images[tile] = image;
}

const level = { blocks: [] };

for (let row = 0; row < map.length; row++) {
  for (let col = 0; col < map[row].length; col++) {
    const kind = map[row][col];

    if ("#BHQ".includes(kind)) {
      level.blocks.push({
        x: col * TILE,
        y: row * TILE,
        w: TILE,
        h: TILE,
        kind
      });
    }
  }
}

const player = new Player(64, 250);

const enemies = [
  new Enemy(620, 300),
  new Enemy(1120, 300),
  new Enemy(1740, 300)
];

function resetPlayer() {
  player.x = 64;
  player.y = 250;
  player.vx = 0;
  player.vy = 0;
}

function update() {
  player.update(level);

  for (const enemy of enemies) {
    enemy.update(level);

    if (enemy.alive && player.overlaps(enemy)) {
      const landedOnEnemy =
        player.vy > 0 &&
        player.y + player.h - enemy.y < 14;

      if (landedOnEnemy) {
        enemy.alive = false;
        player.vy = -7;
      } else {
        resetPlayer();
      }
    }
  }

  if (player.y > canvas.height + 100) {
    resetPlayer();
  }
}

function draw() {
  const worldWidth = map[0].length * TILE;
  const cameraX = Math.max(
    0,
    Math.min(player.x - canvas.width * 0.35, worldWidth - canvas.width)
  );

  ctx.fillStyle = "#72c7ff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const block of level.blocks) {
    const image = images[block.kind];
    const screenX = block.x - cameraX;

    if (image && image.complete && image.naturalWidth > 0) {
      ctx.drawImage(image, screenX, block.y, TILE, TILE);
    } else {
      // Temporary colored tile while an image is loading or missing.
      const fallbackColors = {
        "#": "#8a4b2a",
        "B": "#d99832",
        "H": "#777777",
        "Q": "#f2bd36"
      };

      ctx.fillStyle = fallbackColors[block.kind] || "#ff00ff";
      ctx.fillRect(screenX, block.y, TILE, TILE);
    }
  }

  for (const enemy of enemies) {
    enemy.draw(ctx, cameraX);
  }

  player.draw(ctx, cameraX);
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

loop();
