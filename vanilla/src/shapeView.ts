import type { Swatch } from "@shape-swatch/core";

import "./shapeView.css";

export class ShapeView {
  canvas = document.createElement("canvas");

  private container: HTMLDivElement;
  private resizeListener: (() => void) | null = null;
  private rafId: number | null = null;

  get root(): HTMLDivElement {
    return this.container;
  }

  constructor(private swatch: Swatch, private display = false) {
    this.container = document.createElement("div");
    this.container.className = "shape";

    this.canvas.width = 50;
    this.canvas.height = 50;
    if (this.display) {
      const resize = () => {
        const len = Math.min(
          this.container.offsetWidth,
          this.container.offsetHeight
        );
        this.canvas.width = this.canvas.height = len;
        this.draw();
      };
      this.resizeListener = resize;
      window.addEventListener("resize", resize);
      this.rafId = window.requestAnimationFrame(() => {
        this.rafId = null;
        resize();
      });
    }
    this.draw();
    this.container.appendChild(this.canvas);
  }

  setSwatch(swatch: Swatch): void {
    this.swatch = swatch;
    this.draw();
  }

  dispose(): void {
    if (this.resizeListener) {
      window.removeEventListener("resize", this.resizeListener);
      this.resizeListener = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  draw(): void {
    const gc = this.canvas.getContext("2d");
    if (!gc) return;
    switch (this.swatch.kind) {
      case "Square":
        this.drawSquare(gc);
        break;
      case "Star":
        this.drawStar(gc);
        break;
      case "Bullseye":
        this.drawBullseye(gc);
        break;
      case "Cat":
        this.drawCat(gc);
        break;
    }
  }

  private drawSquare(gc: CanvasRenderingContext2D): void {
    gc.save();
    gc.fillStyle = `hsl(${this.swatch.hue1}, 100%, 50%)`;
    if (this.display) gc.lineWidth = 10;
    gc.fillRect(0, 0, this.canvas.width, this.canvas.height);
    gc.strokeRect(0, 0, this.canvas.width, this.canvas.height);
    gc.restore();
  }

  private drawStar(gc: CanvasRenderingContext2D): void {
    gc.save();
    gc.translate(this.canvas.width / 2, this.canvas.height / 2);
    gc.fillStyle = `hsl(${this.swatch.hue1}, 100%, 50%)`;
    const scale = this.canvas.width / 100;
    gc.scale(scale, scale);

    gc.strokeStyle = "black";
    gc.lineWidth = 2;

    gc.beginPath();
    const startAngle = -Math.PI / 2;
    for (let i = 0; i < this.swatch.points * 2; i++) {
      const angle = startAngle + (Math.PI / this.swatch.points) * i;
      const radius = i % 2 === 0 ? this.swatch.radius : 15;
      gc.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    gc.closePath();

    gc.fill();
    gc.stroke();
    gc.restore();
  }

  private drawCat(gc: CanvasRenderingContext2D): void {
    gc.save();
    gc.translate(this.canvas.width / 2, this.canvas.height / 2);
    const scale = this.canvas.width / 100;
    gc.scale(scale, scale);

    gc.fillStyle = `hsl(${this.swatch.hue1}, 100%, 50%)`;
    gc.strokeStyle = "white";
    gc.lineWidth = 8;

    // head white outline
    gc.beginPath();
    gc.arc(0, 0, 40, 0, 2 * Math.PI);
    gc.stroke();

    // ears
    gc.beginPath();
    // left
    gc.moveTo(-40, -48);
    gc.lineTo(-8, -36);
    gc.lineTo(-35, -14);
    gc.closePath();
    // right
    gc.moveTo(40, -48);
    gc.lineTo(8, -36);
    gc.lineTo(35, -14);
    gc.closePath();
    gc.stroke();
    gc.fill();

    // head
    gc.beginPath();
    gc.arc(0, 0, 40, 0, 2 * Math.PI);
    gc.fill();

    // whites of eyes
    gc.strokeStyle = "black";
    gc.fillStyle = "white";
    gc.lineWidth = 1;
    gc.beginPath();
    // left
    gc.ellipse(-16, -9, 8, 14, 0, 0, Math.PI * 2);
    gc.fill();
    gc.stroke();
    // right
    gc.beginPath();
    gc.ellipse(16, -9, 8, 14, 0, 0, Math.PI * 2);
    gc.fill();
    gc.stroke();

    // eyeballs
    gc.fillStyle = "black";
    gc.beginPath();
    let leye = -16;
    let reye = 16;
    if (this.swatch.look === "left") {
      leye -= 3;
      reye -= 3;
    }
    if (this.swatch.look === "right") {
      leye += 3;
      reye += 3;
    }
    // left
    gc.arc(leye, -9, 5, 0, Math.PI * 2);
    gc.fill();
    // right
    gc.beginPath();
    gc.arc(reye, -9, 5, 0, Math.PI * 2);
    gc.closePath();
    gc.fill();

    gc.restore();
  }

  private drawBullseye(gc: CanvasRenderingContext2D): void {
    gc.save();
    gc.translate(this.canvas.width / 2, this.canvas.height / 2);
    const scale = this.canvas.width / 100;
    gc.scale(scale, scale);

    gc.strokeStyle = "black";
    gc.lineWidth = 2;

    for (let i = 0; i < this.swatch.rings; i++) {
      const hue = i % 2 === 0 ? this.swatch.hue1 : this.swatch.hue2;
      gc.fillStyle = `hsl(${hue}, 100%, 50%)`;
      const radius = (45 * (this.swatch.rings - i)) / this.swatch.rings;
      gc.beginPath();
      gc.arc(0, 0, radius, 0, 2 * Math.PI);
      gc.fill();
      gc.stroke();
    }
    gc.restore();
  }
}
