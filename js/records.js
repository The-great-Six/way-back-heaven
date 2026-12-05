export function readRecord(key) {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

export function saveRecord(key, score) {
  try {
    if (score > readRecord(key)) {
      localStorage.setItem(key, String(score));
    }
  } catch {
    return;
  }
}
