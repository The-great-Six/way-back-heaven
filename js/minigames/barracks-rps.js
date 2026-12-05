import { readRecord, saveRecord } from "../records.js";
import { paintOpponent } from "./barracks-rps-art.js";
import { drawOpponents, hands, playRound } from "./barracks-rps-rules.js";

const recordKey = "way-back-heaven:barracks-rps:record";
const handNames = { scissors: "가위", rock: "바위", paper: "보" };
const chant = ["가위", "바위", "보!"];
const seating = [
  [[50, 65]],
  [[29, 63], [71, 63]],
  [[18, 71], [50, 52], [82, 71]],
  [[30, 34], [70, 34], [18, 78], [82, 78]],
  [[17, 29], [50, 22], [83, 29], [31, 80], [69, 80]],
];

const markup = `
  <section class="barracks" aria-label="생활관 가위바위보 플레이">
    <div class="barracks-stage">
      <div class="barracks-hud">
        <div><span>점수</span><strong data-score>0</strong></div>
        <div class="barracks-best"><span>최고 기록</span><strong data-best>0</strong></div>
      </div>
      <ul class="barracks-opponents" aria-label="생활관 동료"></ul>
      <div class="barracks-my-hand" data-player hidden>
        <span class="barracks-gesture" aria-hidden="true"></span>
        <span data-my-hand></span>
      </div>
      <p class="barracks-cue" data-cue aria-hidden="true"></p>
    </div>
    <div class="barracks-actions">
      <div class="barracks-choices">
        ${hands.map((hand, index) => `
          <button type="button" data-choose="${hand}" aria-keyshortcuts="${index + 1}">
            <kbd aria-hidden="true">${index + 1}</kbd>
            <span class="barracks-gesture" data-hand="${hand}" aria-hidden="true"></span>
            <span>${handNames[hand]}</span>
          </button>
        `).join("")}
      </div>
      <button class="barracks-retry" type="button" hidden>다시 한 판 <span aria-hidden="true">↻</span></button>
    </div>
    <p class="barracks-status" role="status"></p>
  </section>
`;

function createSeat(id, position) {
  const [x, y] = position;
  const element = document.createElement("li");
  element.className = "barracks-seat";
  element.style.setProperty("--x", `${x}%`);
  element.style.setProperty("--y", `${y}%`);
  element.style.setProperty("--depth", 0.83 + y / 410);
  element.dataset.id = id;
  element.innerHTML = `
    <canvas class="barracks-avatar" width="24" height="27" aria-hidden="true"></canvas>
    <span class="barracks-seat-label">동료 ${id}</span>
    <span class="barracks-move" hidden>
      <span class="barracks-gesture" aria-hidden="true"></span>
      <span data-move></span>
    </span>
  `;
  paintOpponent(element.querySelector("canvas"), id);
  return {
    element,
    move: element.querySelector(".barracks-move"),
    gesture: element.querySelector(".barracks-gesture"),
    name: element.querySelector("[data-move]"),
  };
}

function mount(container) {
  container.innerHTML = markup;
  const game = container.querySelector(".barracks");
  const scoreText = game.querySelector("[data-score]");
  const recordText = game.querySelector("[data-best]");
  const opponentList = game.querySelector(".barracks-opponents");
  const cue = game.querySelector("[data-cue]");
  const player = game.querySelector("[data-player]");
  const playerGesture = player.querySelector(".barracks-gesture");
  const playerName = player.querySelector("[data-my-hand]");
  const status = game.querySelector("[role=status]");
  const choices = game.querySelector(".barracks-choices");
  const buttons = [...choices.querySelectorAll("button")];
  const retry = game.querySelector(".barracks-retry");
  const events = new AbortController();
  const { signal } = events;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const seats = new Map();

  let score = 0;
  let record = readRecord(recordKey);
  let opponentIds;
  let phase;
  let timer;

  function setPhase(next, hand) {
    phase = next;
    game.dataset.phase = next;
    for (const button of buttons) {
      button.setAttribute("aria-disabled", String(next !== "choose"));
      button.toggleAttribute("data-selected", button.dataset.choose === hand);
    }
  }

  function showCue(text, tone = "ready") {
    cue.textContent = text;
    cue.dataset.tone = tone;
  }

  function seatNewGroup() {
    opponentIds = drawOpponents(score);
    const positions = seating[opponentIds.length - 1];
    seats.clear();
    opponentList.dataset.count = opponentIds.length;
    opponentList.replaceChildren(...opponentIds.map((id, index) => {
      const seat = createSeat(id, positions[index]);
      seats.set(id, seat);
      return seat.element;
    }));
  }

  function waitForHand(text) {
    player.hidden = true;
    showCue(text);
    setPhase("choose");
  }

  function start() {
    score = 0;
    scoreText.textContent = score;
    recordText.textContent = record;
    choices.hidden = false;
    retry.hidden = true;
    seatNewGroup();
    waitForHand("손을 고르세요");
    status.textContent = `동료 ${opponentIds.length}명과 겨룹니다. 손을 고르세요.`;
  }

  function advance(result) {
    opponentIds = result.survivors;
    if (!opponentIds.length) {
      seatNewGroup();
      waitForHand(`다음 상대 ${opponentIds.length}명`);
      status.textContent = `동료 ${opponentIds.length}명이 새로 들어왔습니다.`;
      return;
    }

    for (const { id, eliminated } of result.opponents) {
      const seat = seats.get(id);
      if (eliminated) {
        seat.element.remove();
        seats.delete(id);
      } else {
        seat.move.hidden = true;
      }
    }
    waitForHand(result.draw ? "한 번 더!" : "손을 고르세요");
  }

  function reveal(result, hand) {
    for (const { id, hand: opponentHand, eliminated } of result.opponents) {
      const seat = seats.get(id);
      seat.move.hidden = false;
      seat.gesture.dataset.hand = opponentHand;
      seat.name.textContent = eliminated ? `${handNames[opponentHand]}·탈락` : handNames[opponentHand];
      seat.element.toggleAttribute("data-eliminated", eliminated);
    }

    if (result.playerEliminated) {
      setPhase("finished", hand);
      showCue("탈락", "loss");
      status.textContent = `탈락했습니다. 최종 점수는 ${score}점입니다.`;
      choices.hidden = true;
      retry.hidden = false;
      retry.focus({ preventScroll: true });
      return;
    }

    setPhase("result", hand);
    if (result.draw) {
      showCue("무승부", "draw");
      status.textContent = "무승부입니다. 모두 다시 냅니다.";
    } else {
      score += result.points;
      scoreText.textContent = score;
      if (score > record) {
        record = score;
        recordText.textContent = record;
        saveRecord(recordKey, record);
      }
      showCue(`+${result.points}점`, "win");
      status.textContent = `${result.points}점을 얻었습니다.`;
    }
    timer = window.setTimeout(() => advance(result), 900);
  }

  function choose(hand) {
    if (phase !== "choose") return;

    const result = playRound(hand, opponentIds);
    setPhase("reveal", hand);
    player.hidden = false;
    playerGesture.dataset.hand = hand;
    playerName.textContent = `내 손 · ${handNames[hand]}`;

    function beat(index) {
      showCue(chant[index], "beat");
      timer = window.setTimeout(() => {
        if (index + 1 < chant.length) beat(index + 1);
        else reveal(result, hand);
      }, 160);
    }

    if (reducedMotion.matches) reveal(result, hand);
    else beat(0);
  }

  for (const button of buttons) {
    button.addEventListener("click", () => choose(button.dataset.choose), { signal });
  }
  retry.addEventListener("click", () => {
    start();
    buttons[0].focus({ preventScroll: true });
  }, { signal });
  window.addEventListener("keydown", (event) => {
    if (!["1", "2", "3"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    choose(hands[Number(event.key) - 1]);
  }, { signal });

  start();
  return () => {
    events.abort();
    window.clearTimeout(timer);
  };
}

export const barracksRps = { id: "barracks-rps", title: "생활관 가위바위보", mount };
