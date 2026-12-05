import { maxDistance } from "./stairs-rules.js";

export const sceneWidth = 180;

const skyLights = [[18, 11], [52, 20], [73, 10], [153, 23], [34, 40], [161, 47], [88, 36]];

function drawSky(context, height, camera) {
  const horizon = Math.round(height * 0.6);
  context.fillStyle = "#152b2a";
  context.fillRect(0, 0, sceneWidth, height);
  context.fillStyle = "#1c3834";
  context.fillRect(0, height * 0.29, sceneWidth, height);
  context.fillStyle = "#284740";
  context.fillRect(0, horizon, sceneWidth, height - horizon);

  context.fillStyle = "#6d8771";
  for (const [x, position] of skyLights) {
    const y = Math.round(height * ((position + camera * 0.5) % 55) / 100);
    context.fillRect(x, y, 1, 1);
  }

  const moonY = Math.round(height * 0.12);
  context.fillStyle = "#83917a";
  context.fillRect(122, moonY, 12, 16);
  context.fillRect(120, moonY + 3, 16, 10);
  context.fillStyle = "#aab392";
  context.fillRect(125, moonY + 2, 7, 9);

  context.fillStyle = "#32544b";
  context.fillRect(0, horizon - 6, 38, 2);
  context.fillRect(22, horizon - 3, 33, 3);
  context.fillRect(138, horizon - 12, 42, 2);
  context.fillRect(113, horizon + 3, 34, 3);
  context.fillRect(0, horizon + 13, 28, 5);
}

function laneX(lane) {
  return Math.round(sceneWidth / 2 + lane * 28);
}

function drawStep(context, x, y, next, passed) {
  context.fillStyle = passed ? "#263b31" : "#3a5140";
  context.fillRect(x - 13, y + 2, 26, 7);
  context.fillStyle = next ? "#ffd573" : passed ? "#597568" : "#8ba58a";
  context.fillRect(x - 13, y, 26, next ? 3 : 2);
  context.fillStyle = passed ? "#2b4236" : "#526f5a";
  context.fillRect(x - 11, y + 4, 22, 2);
}

function drawClimber(context, sprite, x, y, facing, size) {
  context.save();
  context.translate(x, Math.round(y));
  context.scale(facing, 1);

  if (sprite.complete && sprite.naturalWidth > 0) {
    const width = Math.round(size * sprite.naturalWidth / sprite.naturalHeight);
    context.drawImage(sprite, -Math.round(width / 2), -size, width, size);
  } else {
    context.fillStyle = "#2c2720";
    context.fillRect(-6, -size, 14, 9);
    context.fillRect(-6, -9, 5, 9);
    context.fillRect(4, -9, 5, 6);
    context.fillStyle = "#da9d70";
    context.fillRect(-4, -size + 7, 12, 10);
    context.fillStyle = "#889168";
    context.fillRect(-7, -size + 17, 14, Math.max(5, size - 24));
  }

  context.restore();
}

export function drawScene(context, sprite, run, pose, facing) {
  const height = context.canvas.height;
  const rise = Math.min(24, Math.max(12, Math.round(height / 10)));
  const footing = Math.round(height * (run.phase === "ready" ? 0.49 : 0.7));
  const firstLevel = run.score - run.trail.length;
  const lanes = [...run.trail, ...run.route];
  const fog = run.distance / maxDistance;

  drawSky(context, height, pose.camera);

  for (const [index, lane] of lanes.entries()) {
    const level = firstLevel + index;
    const y = Math.round(footing + (pose.camera - level) * rise);
    if (y >= -9 && y <= height) {
      drawStep(context, laneX(lane), y, level === run.score + 1, level < run.score);
    }
  }

  const mist = Math.round(footing - 3 + (height - footing + 3) * fog);
  context.fillStyle = "#809f8f";
  context.fillRect(0, mist, sceneWidth, height - mist);
  context.fillRect(0, mist - 2, 39, 2);
  context.fillRect(116, mist - 3, 64, 3);
  context.fillStyle = "#677e72";
  context.fillRect(0, mist + 6, sceneWidth, Math.max(0, height - mist - 6));

  const size = run.phase === "ready" ? 59 : 47;
  drawClimber(context, sprite, laneX(pose.lane), footing - pose.lift, facing, size);
}
