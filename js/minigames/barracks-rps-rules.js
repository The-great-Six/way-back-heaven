export const hands = ["scissors", "rock", "paper"];

const beats = { scissors: "paper", rock: "scissors", paper: "rock" };

export function drawOpponents(score, random = Math.random) {
  let limit = 3;
  if (score >= 20) {
    limit = 5;
  } else if (score >= 10) {
    limit = 4;
  }

  const count = 1 + Math.floor(random() * limit);
  return Array.from({ length: count }, (_, index) => index + 1);
}

export function playRound(playerHand, opponentIds, random = Math.random) {
  const moves = opponentIds.map((id) => ({ id, hand: hands[Math.floor(random() * hands.length)] }));
  const playedHands = new Set([playerHand, ...moves.map(({ hand }) => hand)]);
  const winningHand = playedHands.size === 2 && hands.find((hand) => playedHands.has(hand) && playedHands.has(beats[hand]));
  const losingHand = winningHand ? beats[winningHand] : undefined;
  const playerEliminated = playerHand === losingHand;
  const opponents = moves.map(({ id, hand }) => ({ id, hand, eliminated: hand === losingHand }));
  const survivors = opponents.filter(({ eliminated }) => !eliminated).map(({ id }) => id);

  return {
    opponents,
    survivors,
    draw: !winningHand,
    playerEliminated,
    points: playerEliminated ? 0 : opponentIds.length - survivors.length,
  };
}
