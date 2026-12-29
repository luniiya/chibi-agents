/** The two context calls all room art is made of. Whole pixels only. */
export type Surface = {
  fillStyle: string | CanvasGradient | CanvasPattern;
  fillRect(x: number, y: number, w: number, h: number): void;
  clearRect(x: number, y: number, w: number, h: number): void;
};

/** A stable pseudo-random number from 0 to 1 for a pixel position. */
export function noise(x: number, y: number) {
  let n = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export class Pen {
  constructor(
    private g: Surface,
    private ox = 0,
    private oy = 0,
  ) {}
  /** The same surface with its origin moved. */
  at(x: number, y: number) {
    return new Pen(this.g, this.ox + Math.round(x), this.oy + Math.round(y));
  }
  rect(color: string, x: number, y: number, w: number, h: number) {
    if (w <= 0 || h <= 0) return this;
    this.g.fillStyle = color;
    this.g.fillRect(this.ox + x, this.oy + y, w, h);
    return this;
  }
  px(color: string, ...points: [number, number][]) {
    for (const [x, y] of points) this.rect(color, x, y, 1, 1);
    return this;
  }
  /** A box with its four corner pixels left out. */
  soft(color: string, x: number, y: number, w: number, h: number) {
    return this.rect(color, x + 1, y, w - 2, h)
      .rect(color, x, y + 1, 1, h - 2)
      .rect(color, x + w - 1, y + 1, 1, h - 2);
  }
  /** A soft box with a one pixel outline. */
  outlined(
    color: string,
    line: string,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    return this.soft(line, x, y, w, h).rect(color, x + 1, y + 1, w - 2, h - 2);
  }
  /** Every other pixel, to blend two flat colors. */
  dither(color: string, x: number, y: number, w: number, h: number) {
    for (let dy = 0; dy < h; dy++)
      for (let dx = dy % 2; dx < w; dx += 2)
        this.rect(color, x + dx, y + dy, 1, 1);
    return this;
  }
  /** A stepped ellipse made of rows. */
  disc(color: string, cx: number, cy: number, rx: number, ry = rx) {
    for (let y = -ry; y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2));
      this.rect(color, cx - half, cy + y, half * 2 + 1, 1);
    }
    return this;
  }
  /** Rows of characters, each looked up in the palette. */
  map(x: number, y: number, rows: string[], palette: Record<string, string>) {
    rows.forEach((row, dy) =>
      [...row].forEach((key, dx) => {
        if (palette[key]) this.rect(palette[key], x + dx, y + dy, 1, 1);
      }),
    );
    return this;
  }
  clear(x: number, y: number, w: number, h: number) {
    this.g.clearRect(this.ox + x, this.oy + y, w, h);
    return this;
  }
}
