const uniforms = [
  { cloth: "#81996d", fold: "#53694e", skin: "#e6a971", shade: "#ad694a", hair: "#27251f" },
  { cloth: "#8d978d", fold: "#546c65", skin: "#eab681", shade: "#b97756", hair: "#362a25" },
  { cloth: "#929453", fold: "#5c623d", skin: "#c78459", shade: "#95543f", hair: "#272621" },
  { cloth: "#7f8a93", fold: "#505f6d", skin: "#dda172", shade: "#a7654d", hair: "#302a28" },
  { cloth: "#9a8b68", fold: "#695d45", skin: "#e8ad88", shade: "#b1755b", hair: "#392c24" },
];

export function paintOpponent(canvas, id) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const { cloth, fold, skin, shade, hair } = uniforms[id - 1];
  const ink = "#211b1c";
  function blocks(color, ...rectangles) {
    context.fillStyle = color;
    for (const rectangle of rectangles) context.fillRect(...rectangle);
  }

  blocks(ink, [7, 0, 10, 1], [5, 1, 14, 2], [4, 3, 16, 11], [3, 8, 18, 4], [5, 14, 14, 2], [7, 16, 10, 2], [4, 17, 16, 2], [2, 19, 20, 2], [1, 21, 22, 4], [3, 25, 18, 2]);
  blocks(hair, [7, 1, 10, 2], [5, 3, 14, 7]);
  blocks(shade, [4, 9, 16, 2], [6, 8, 12, 7], [8, 15, 8, 3]);
  blocks(skin, [7, 7, 10, 6], [8, 13, 8, 2], [9, 15, 6, 1]);
  blocks(hair, [6, 6, 12, 2], [6, 8, 2, 2], [16, 8, 2, 2]);
  blocks(ink, [8, 9, 2, 2], [14, 9, 2, 2], [11, 13, 2, 1]);
  blocks(fold, [5, 18, 14, 7], [3, 20, 18, 5], [5, 25, 14, 1]);
  blocks(cloth, [6, 18, 12, 5], [4, 20, 5, 3], [15, 20, 5, 3]);
  blocks(ink, [9, 18, 2, 2], [13, 18, 2, 2], [11, 20, 2, 4]);
  blocks(shade, [4, 22, 4, 2], [16, 22, 4, 2]);
  blocks(skin, [5, 22, 3, 1], [16, 22, 3, 1]);

  if (id === 2 || id === 5) {
    blocks(hair, [7, 8, 4, 1], [13, 8, 4, 1], [10, 9, 4, 1]);
  }
  if (id === 3) {
    blocks("#423a2d", [6, 4, 9, 1], [6, 5, 6, 1]);
  }
  if (id === 4) {
    blocks("#d1b07a", [8, 20, 2, 1]);
  }
}
