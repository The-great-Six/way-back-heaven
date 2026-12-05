import { readRecord, saveRecord } from "../records.js";
import { drawOpponents, hands, playRound } from "./barracks-rps-rules.js";

const recordKey = "way-back-heaven:barracks-rps:record";
const handNames = { scissors: "가위", rock: "바위", paper: "보" };

const markup = `
  <section class="barracks" aria-label="생활관 가위바위보 플레이">
    <div class="barracks-hud">
      <div><span>점수</span><strong data-score>0</strong></div>
      <div><span>최고 기록</span><strong data-best>0</strong></div>
    </div>
    <div class="barracks-stage">
      <p class="barracks-count" data-count></p>
      <ul class="barracks-opponents" data-opponents aria-label="생활관 동료"></ul>
      <div class="barracks-player">
        <span>내 손</span>
        <span class="barracks-hand" data-my-hand-icon aria-hidden="true"></span>
        <strong data-my-hand>선택 전</strong>
      </div>
    </div>
    <p class="barracks-status" role="status"></p>
    <div class="barracks-actions">
      <div class="barracks-choices">
        ${hands.map((hand, index) => `
          <button type="button" data-choose="${hand}" aria-keyshortcuts="${index + 1}">
            <span class="barracks-hand" data-hand="${hand}" aria-hidden="true"></span>
            ${handNames[hand]}
            <kbd aria-hidden="true">${index + 1}</kbd>
          </button>
        `).join("")}
      </div>
      <button class="button barracks-retry" type="button" hidden>다시 도전</button>
    </div>
  </section>
`;

function mount(container) {
  container.innerHTML = markup;
  const game = container.querySelector(".barracks");
  const scoreText = game.querySelector("[data-score]");
  const recordText = game.querySelector("[data-best]");
  const opponentCount = game.querySelector("[data-count]");
  const opponentList = game.querySelector("[data-opponents]");
  const playerHandIcon = game.querySelector("[data-my-hand-icon]");
  const playerHandText = game.querySelector("[data-my-hand]");
  const status = game.querySelector("[role=status]");
  const choices = game.querySelector(".barracks-choices");
  const buttons = [...choices.querySelectorAll("button")];
  const retry = game.querySelector(".barracks-retry");
  const events = new AbortController();
  const { signal } = events;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let score = 0;
  let record = readRecord(recordKey);
  let opponentIds;
  let phase = "choose";
  let timer;

  function showOpponents(opponents) {
    opponentCount.textContent = `동료 ${opponents.length}명`;
    opponentList.innerHTML = opponents.map(({ id, hand, eliminated }) => `
      <li class="barracks-seat" data-eliminated="${Boolean(eliminated)}">
        <span class="barracks-seat-name">동료 ${id}</span>
        <span class="barracks-hand" data-hand="${hand ?? ""}" aria-hidden="true"></span>
        <span class="barracks-seat-result">${hand ? handNames[hand] : "대기"}${eliminated ? "·탈락" : ""}</span>
      </li>
    `).join("");
  }

  function showPlayerHand(hand) {
    playerHandIcon.dataset.hand = hand ?? "";
    playerHandText.textContent = hand ? handNames[hand] : "선택 전";
  }

  function setPhase(next) {
    phase = next;
    game.dataset.phase = phase;
    for (const button of buttons) {
      button.setAttribute("aria-disabled", String(phase !== "choose"));
    }
  }

  function waitForHand() {
    showOpponents(opponentIds.map((id) => ({ id })));
    showPlayerHand();
    setPhase("choose");
  }

  function start() {
    score = 0;
    scoreText.textContent = score;
    recordText.textContent = record;
    opponentIds = drawOpponents(score);
    choices.hidden = false;
    retry.hidden = true;
    waitForHand();
    status.textContent = "가위·바위·보 중 하나를 내세요.";
  }

  function reveal(result) {
    showOpponents(result.opponents);
    if (result.playerEliminated) {
      setPhase("finished");
      status.textContent = `탈락 · 최종 점수 ${score}점`;
      choices.hidden = true;
      retry.hidden = false;
      retry.focus({ preventScroll: true });
      return;
    }

    setPhase("result");
    if (result.draw) {
      status.textContent = "무승부입니다. 모두 다시 냅니다.";
    } else {
      score += result.points;
      scoreText.textContent = score;
      if (score > record) {
        record = score;
        recordText.textContent = record;
        saveRecord(recordKey, record);
      }
      status.textContent = `${result.points}점을 얻었습니다.`;
    }

    timer = window.setTimeout(() => {
      opponentIds = result.survivors;
      if (!opponentIds.length) {
        opponentIds = drawOpponents(score);
        status.textContent = `${result.points}점을 얻었습니다. 새 상대는 ${opponentIds.length}명입니다.`;
      }
      waitForHand();
    }, 1000);
  }

  function choose(hand) {
    if (phase !== "choose") {
      return;
    }

    const result = playRound(hand, opponentIds);
    setPhase("reveal");
    showPlayerHand(hand);
    status.textContent = "손을 공개합니다.";
    timer = window.setTimeout(() => reveal(result), reducedMotion.matches ? 0 : 350);
  }

  for (const button of buttons) {
    button.addEventListener("click", () => choose(button.dataset.choose), { signal });
  }
  retry.addEventListener("click", () => {
    start();
    buttons[0].focus({ preventScroll: true });
  }, { signal });
  window.addEventListener("keydown", (event) => {
    if (!["1", "2", "3"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.repeat) {
      return;
    }
    choose(hands[Number(event.key) - 1]);
  }, { signal });

  start();
  return () => {
    events.abort();
    window.clearTimeout(timer);
  };
}

export const barracksRps = { id: "barracks-rps", title: "생활관 가위바위보", mount };
