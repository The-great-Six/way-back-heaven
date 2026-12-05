export const maxDistance = 3600;

const routeLength = 12;
const trailLength = 3;
const laneLimit = 2;

function extendRoute(route, random) {
  while (route.length < routeLength) {
    const current = route.at(-1);
    const direction = current - route.at(-2);
    const straight = current + direction;
    const turn = Math.abs(straight) > laneLimit || random() < 0.34;
    route.push(turn ? current - direction : straight);
  }
}

export function createRun(random = Math.random) {
  const route = [0, 1, 2, 1];
  extendRoute(route, random);

  return {
    phase: "ready",
    score: 0,
    distance: maxDistance,
    route,
    trail: [],
    reason: "",
  };
}

export function advanceFog(run, elapsed) {
  if (run.phase !== "playing") {
    return;
  }

  const speed = 1 + Math.min(run.score, 100) * 0.006;
  run.distance = Math.max(0, run.distance - elapsed * speed);

  if (run.distance === 0) {
    run.phase = "finished";
    run.reason = "fog";
  }
}

export function takeStep(run, direction, random = Math.random) {
  if (run.phase !== "playing") {
    return false;
  }

  const [current, next] = run.route;

  if (direction !== next - current) {
    run.phase = "finished";
    run.reason = "miss";
    return false;
  }

  run.trail.push(run.route.shift());
  if (run.trail.length > trailLength) {
    run.trail.shift();
  }

  extendRoute(run.route, random);
  run.score += 1;
  run.distance = Math.min(maxDistance, run.distance + 540);
  return true;
}
