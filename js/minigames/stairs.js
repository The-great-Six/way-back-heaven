import { drawScene, sceneWidth } from "./stairs-art.js";
import { advanceFog, createRun, maxDistance, takeStep } from "./stairs-rules.js";

const recordKey = "way-back-heaven:stairs:record";
const directionKeys = { ArrowLeft: -1, ArrowRight: 1 };
const spriteURL = new URL("../../assets/stairs-climber.png", import.meta.url);

const markup = `
  <section class="stairs" aria-label="전역 계단 플레이">
    <div class="stairs-hud">
      <div class="stairs-stat"><span>오른 계단</span><strong data-score>0</strong></div>
      <div class="stairs-stat"><span>최고 기록</span><strong data-best>0</strong></div>
      <label class="stairs-stat stairs-fog">
        <span>안개와의 거리</span>
        <meter data-fog min="0" max="1" value="1"></meter>
      </label>
    </div>
    <div class="stairs-stage">
      <canvas aria-hidden="true"></canvas>
      <div class="stairs-overlay" data-overlay>
        <div class="stairs-card">
          <p class="stairs-message" data-message>이 계단을 끝까지 오르면 전역한다는 소문이 있다.</p>
          <p class="stairs-detail" data-detail>노란 발판이 있는 쪽을 누르세요. 멈추면 안개가 따라옵니다.</p>
          <button class="button stairs-start" type="button">오르기</button>
        </div>
      </div>
    </div>
    <div class="stairs-controls">
      <button type="button" data-direction="-1" disabled><span aria-hidden="true">←</span> 왼쪽</button>
      <button type="button" data-direction="1" disabled>오른쪽 <span aria-hidden="true">→</span></button>
    </div>
    <p class="stairs-status" role="status"></p>
  </section>
`;

function readRecord() {
  try {
    const value = Number(localStorage.getItem(recordKey));
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveRecord(score) {
  try {
    if (score > readRecord()) {
      localStorage.setItem(recordKey, String(score));
    }
  } catch {
    return;
  }
}

function mount(container) {
  container.innerHTML = markup;
  const stage = container.querySelector(".stairs-stage");
  const canvas = stage.querySelector("canvas");
  const context = canvas.getContext("2d", { alpha: false });
  const score = container.querySelector("[data-score]");
  const best = container.querySelector("[data-best]");
  const fog = container.querySelector("[data-fog]");
  const overlay = container.querySelector("[data-overlay]");
  const message = container.querySelector("[data-message]");
  const detail = container.querySelector("[data-detail]");
  const start = container.querySelector(".stairs-start");
  const status = container.querySelector(".stairs-status");
  const buttons = [...container.querySelectorAll("[data-direction]")];

  if (!context) {
    message.textContent = "이 브라우저에서 계단을 표시할 수 없습니다.";
    detail.hidden = true;
    start.hidden = true;
    return;
  }

  const events = new AbortController();
  const options = { signal: events.signal };
  const sprite = new Image();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let run = createRun();
  let record = readRecord();
  let facing = 1;
  let movement;
  let frameId = 0;
  let lastTick = 0;

  best.textContent = record;

  function getPose(now) {
    const lane = run.route[0];
    if (!movement || reducedMotion.matches || now >= movement.startedAt + 100) {
      return { camera: run.score, lane, lift: 0 };
    }

    const progress = (now - movement.startedAt) / 100;
    const eased = 1 - (1 - progress) ** 2;
    return {
      camera: movement.camera + (run.score - movement.camera) * eased,
      lane: movement.lane + (lane - movement.lane) * eased,
      lift: Math.sin(progress * Math.PI) * 4,
    };
  }

  function paint(now = performance.now()) {
    drawScene(context, sprite, run, getPose(now), facing);
  }

  function resize() {
    if (!stage.clientWidth || !stage.clientHeight) {
      return;
    }

    canvas.width = sceneWidth;
    canvas.height = Math.max(1, Math.round(sceneWidth * stage.clientHeight / stage.clientWidth));
    context.imageSmoothingEnabled = false;
    paint();
  }

  function updateScore() {
    record = Math.max(record, run.score);
    score.textContent = run.score;
    best.textContent = record;
    status.textContent = run.route[1] > run.route[0] ? "다음 발판은 오른쪽입니다." : "다음 발판은 왼쪽입니다.";
  }

  function finish() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    saveRecord(record);
    message.textContent = run.reason === "fog" ? "안개에 따라잡혔습니다." : "발을 헛디뎠습니다.";
    detail.textContent = `${run.score}칸을 올랐습니다.`;
    status.textContent = `${message.textContent} ${detail.textContent}`;
    start.textContent = "다시 오르기";
    overlay.hidden = false;
    buttons.forEach((button) => { button.disabled = true; });
    start.focus({ preventScroll: true });
  }

  function updateClock(now) {
    advanceFog(run, now - lastTick);
    lastTick = now;
    fog.value = run.distance / maxDistance;
    if (run.phase === "finished") {
      finish();
    }
  }

  function frame() {
    frameId = 0;
    const now = performance.now();
    updateClock(now);
    paint(now);
    if (run.phase === "playing") {
      frameId = requestAnimationFrame(frame);
    }
  }

  function begin() {
    run = createRun();
    run.phase = "playing";
    lastTick = performance.now();
    facing = 1;
    movement = undefined;
    overlay.hidden = true;
    buttons.forEach((button) => { button.disabled = false; });
    buttons[0].focus({ preventScroll: true });
    updateScore();
    fog.value = 1;
    paint(lastTick);
    frameId = requestAnimationFrame(frame);
  }

  function move(direction) {
    if (run.phase !== "playing" || document.hidden) {
      return;
    }

    const now = performance.now();
    updateClock(now);

    if (run.phase === "playing") {
      const pose = getPose(now);
      if (takeStep(run, direction)) {
        facing = direction;
        movement = { ...pose, startedAt: now };
        updateScore();
        fog.value = run.distance / maxDistance;
      } else {
        movement = undefined;
        finish();
      }
    }

    paint(now);
  }

  function syncVisibility() {
    if (document.hidden) {
      saveRecord(record);
      cancelAnimationFrame(frameId);
      frameId = 0;
    } else if (run.phase === "playing" && !frameId) {
      lastTick = performance.now();
      frameId = requestAnimationFrame(frame);
    }
  }

  start.addEventListener("click", begin, options);
  for (const button of buttons) {
    button.addEventListener("click", () => move(Number(button.dataset.direction)), options);
  }

  window.addEventListener("keydown", (event) => {
    if (run.phase !== "playing" || !Object.hasOwn(directionKeys, event.key)) {
      return;
    }

    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    event.preventDefault();
    if (!event.repeat) {
      move(directionKeys[event.key]);
    }
  }, options);

  document.addEventListener("visibilitychange", syncVisibility, options);
  window.addEventListener("pagehide", () => saveRecord(record), options);

  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  sprite.addEventListener("load", () => paint(), options);
  sprite.src = spriteURL.href;

  return () => {
    events.abort();
    observer.disconnect();
    cancelAnimationFrame(frameId);
    saveRecord(record);
  };
}

export const stairs = { id: "stairs", title: "전역 계단", mount };
