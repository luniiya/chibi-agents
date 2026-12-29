export type BubbleMessage = { kind: "speech" | "thought"; text: string };

/** Undefined follows the clip. Null explicitly silences it. */
export type BubbleSetting = BubbleMessage | null | undefined;

const defaults = new Map<string, BubbleMessage>([
  ["compacting", { kind: "speech", text: "Compacting..." }],
  ["thinking", { kind: "thought", text: "Thinking..." }],
  ["ultrathink", { kind: "thought", text: "Ultrathinking..." }],
  ["deploying", { kind: "speech", text: "Deploying..." }],
  ["approved", { kind: "speech", text: "LGTM!" }],
  ["debugging", { kind: "speech", text: "A bug!" }],
]);

export function messageFor(
  message: BubbleSetting,
  activity?: string,
  gesture?: BubbleMessage,
): BubbleMessage | undefined {
  if (message === null) return;
  if (message?.text.trim()) return message;
  return defaults.get(activity ?? "") ?? gesture;
}

/** Integer rectangles shared by sprite sheets, canvas and the React wrapper. */
export function bubbleFrame(
  kind: BubbleMessage["kind"],
  w: number,
  h: number,
  rect: (
    x: number,
    y: number,
    width: number,
    height: number,
    edge: boolean,
  ) => void,
  tip = Math.floor(w / 2),
) {
  for (let y = 0; y < h; y++) {
    const inset = Math.max(0, 2 - Math.min(y, h - 1 - y));
    rect(inset, y, w - 2 * inset, 1, true);
    if (y && y < h - 1) rect(inset + 1, y, w - 2 * inset - 2, 1, false);
  }
  if (kind === "speech") {
    rect(tip - 2, h, 5, 1, true);
    rect(tip - 1, h + 1, 3, 1, true);
    rect(tip, h + 2, 1, 1, true);
    rect(tip - 1, h - 1, 3, 2, false);
    rect(tip, h + 1, 1, 1, false);
  } else {
    rect(tip, h + 1, 3, 3, true);
    rect(tip + 1, h + 2, 1, 1, false);
    rect(tip - 2, h + 4, 2, 2, true);
  }
}

// Five columns per glyph, low bit at the top. Other scripts use the
// browser's font fallback in the same integer-sized line box.
const letters: Record<string, string> = {};
function alphabet(chars: string, columns: string) {
  columns.split(" ").forEach((value, i) => (letters[chars[i]] = value));
}
alphabet(
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  "7e0909097e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090901 3e41495132 7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f020c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e 7f09192946 2649494932 01017f0101 3f4040403f 1f2040201f 3f4038403f 6314081463 0304780403 6151494543",
);
alphabet(
  "abcdefghijklmnopqrstuvwxyz",
  "2054545478 7f44443800 3844444428 384444447f 3854545418 087e090100 085454543c 7f04040478 00447d4000 2040443d00 7f10284400 00417f4000 7c04180478 7c04040478 3844444438 7c14141408 081414147c 7c08040408 4854545420 043f444020 3c4040207c 1c2040201c 3c4030403c 4428102844 0c5050503c 4464544c44",
);
alphabet(
  "0123456789.!?#-/+:, ♥",
  "3e4549513e 00427f4000 6251494946 2241494936 1814127f10 2745454539 3e49494932 0171090503 3649494936 264949493e 0060600000 00005f0000 0201590906 147f147f14 0808080808 6010080403 08083e0808 0036360000 0040300000 0000000000 0e1f3e1f0e",
);

export function bubbleLayout(text: string, maxWidth = 142) {
  const limit = Math.max(1, Math.floor((maxWidth - 8) / 6));
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    if (line && [...(line + " " + word)].length > limit) {
      lines.push(line);
      line = "";
    }
    if (line) line += " ";
    for (const char of word) {
      if ([...line].length === limit) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  lines.push(line);
  return {
    lines,
    width: Math.max(15, 8 + 6 * Math.max(...lines.map((s) => [...s].length))),
    height: lines.length * 9 + 5,
  };
}

/** Draw with the pointer at (x,y), keeping the box inside the canvas. */
export function drawBubble(
  g: CanvasRenderingContext2D,
  message: BubbleMessage,
  x: number,
  y: number,
  dark = false,
  maxWidth = 142,
) {
  const {
    width: w,
    height: h,
    lines,
  } = bubbleLayout(message.text, Math.min(maxWidth, g.canvas.width));
  const left = Math.round(Math.max(0, Math.min(g.canvas.width - w, x - w / 2)));
  const top = Math.max(
    0,
    Math.round(y - h - (message.kind === "speech" ? 3 : 6)),
  );
  const ink = dark ? "#faf6ff" : "#302944";
  const fill = dark ? "#302944" : "#fffcf4";
  g.save();
  g.translate(left, top);
  bubbleFrame(
    message.kind,
    w,
    h,
    (a, b, c, d, edge) => {
      g.fillStyle = edge ? ink : fill;
      g.fillRect(a, b, c, d);
    },
    Math.max(4, Math.min(w - 5, Math.round(x - left))),
  );
  g.fillStyle = ink;
  g.font = "9px monospace";
  g.textAlign = "center";
  lines.forEach((line, i) => {
    const chars = [...line],
      y = 4 + i * 9;
    if (chars.some((c) => !letters[c])) {
      g.fillText(line, w / 2, y + 7, w - 6);
      return;
    }
    chars.forEach((c, j) => {
      const x = Math.round((w - chars.length * 6) / 2) + 6 * j;
      for (let col = 0; col < 5; col++) {
        const bits = parseInt(letters[c].slice(col * 2, col * 2 + 2), 16);
        for (let row = 0; row < 7; row++)
          if (bits & (1 << row)) g.fillRect(x + col, y + row, 1, 1);
      }
    });
  });
  g.restore();
}
