import { minigames } from "./minigames.js";

const homeScreen = document.querySelector("#home");
const minigameScreen = document.querySelector("#minigames");
const gameScreen = document.querySelector("#game");
const gameList = document.querySelector("#game-list");
const emptyMinigames = document.querySelector("#empty-minigames");
const gameHeading = document.querySelector("#game-heading");
const gameContent = document.querySelector("#game-content");
const siteTitle = document.title;

let unmountGame;

for (const game of minigames) {
  const item = document.createElement("li");
  const link = document.createElement("a");

  link.className = "button game-link";
  link.href = `#game/${game.id}`;
  link.textContent = game.title;
  item.append(link);
  gameList.append(item);
}

gameList.hidden = minigames.length === 0;
emptyMinigames.hidden = !gameList.hidden;

function showScreen(moveFocus) {
  unmountGame?.();
  unmountGame = undefined;
  gameContent.replaceChildren();

  const hash = window.location.hash;
  const game = minigames.find(({ id }) => hash === `#game/${id}`);
  let screen = homeScreen;

  if (game) {
    gameHeading.textContent = game.title;
    screen = gameScreen;
  } else if (hash === "#minigames" || hash.startsWith("#game/")) {
    if (hash !== "#minigames") {
      window.history.replaceState(null, "", "#minigames");
    }
    screen = minigameScreen;
  }

  homeScreen.hidden = screen !== homeScreen;
  minigameScreen.hidden = screen !== minigameScreen;
  gameScreen.hidden = screen !== gameScreen;

  const heading = screen.querySelector("h1");
  document.title = screen === homeScreen ? siteTitle : `${heading.textContent} | ${siteTitle}`;

  if (moveFocus) {
    heading.focus();
  }

  if (game) {
    unmountGame = game.mount(gameContent);
  }
}

window.addEventListener("hashchange", () => showScreen(true));
showScreen(false);
