import { useRef, useLayoutEffect, useEffect, useState } from "preact/hooks";
import type { Swatch } from "@shape-swatch/core";
import { useBoard } from "./boardAdapter";

type ListShapeProp = {
  swatch: Swatch;
  i: number;
  selected: boolean;
};

export function ListShape({ swatch, i, selected }: ListShapeProp) {
  const board = useBoard();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleClick = (e: MouseEvent) => {
    board.select(i, e.shiftKey || board.shift.value);
    e.stopPropagation();
  };
  useLayoutEffect(() => {
    const gc = canvasRef.current?.getContext("2d");
    if (gc) {
      gc.canvas.width = 100;
      gc.canvas.height = 100;
      draw(gc, swatch);
    }
  }, [swatch, i, selected]);
  return (
    <div>
      {!selected && (
        <canvas
          class="w-[50px] h-[50px] border border-gray-300
      hover:outline hover:outline-[4px] hover:outline-[#ADD8E6]"
          ref={canvasRef}
          onClick={handleClick}
        ></canvas>
      )}
      {selected && (
        <canvas
          class="w-[50px] h-[50px] border border-gray-300 outline outline-offset-[2px] outline-[1px] outline-[#0000FF]
      hover:outline hover:outline-[4px] hover:outline-offset-0"
          ref={canvasRef}
          onClick={handleClick}
        ></canvas>
      )}
    </div>
  );
}

export function DisplayShape() {
  const board = useBoard();
  const swatch = board.selectedSwatch.value;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [len, setLen] = useState(100);

  useLayoutEffect(() => {
    const resizeObserver = new ResizeObserver((entries) => {
      const parent = entries[0];
      if (!canvasRef.current) throw new Error("Canvas not found");

      const w = parent.contentRect.width;
      const h = parent.contentRect.height;
      const l = Math.min(w, h);

      if (l != len) setLen(l);
    });

    if (canvasRef.current?.parentElement)
      resizeObserver.observe(canvasRef.current.parentElement);

    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const gc = canvasRef.current?.getContext("2d");
    if (gc && swatch) {
      gc.canvas.width = len;
      gc.canvas.height = len;
      draw(gc, swatch, true);
    }
  }, [len, swatch]);
  return <canvas ref={canvasRef}></canvas>;
}

function draw(gc: CanvasRenderingContext2D, swatch: Swatch, display = false) {
  switch (swatch.kind) {
    case "Square":
      drawSquare(gc, swatch, display);
      break;
    case "Star":
      drawStar(gc, swatch);
      break;
    case "Bullseye":
      drawBullseye(gc, swatch);
      break;
    case "Cat":
      drawCat(gc, swatch);
      break;
  }
}

function drawSquare(
  gc: CanvasRenderingContext2D,
  swatch: Swatch,
  display: boolean
) {
  gc.save();
  gc.fillStyle = `hsl(${swatch.hue1}, 100%, 50%)`;
  gc.fillRect(0, 0, gc.canvas.width, gc.canvas.height);
  if (display) gc.lineWidth = 10;
  gc.strokeRect(0, 0, gc.canvas.width, gc.canvas.height);
  gc.restore();
}

function drawStar(gc: CanvasRenderingContext2D, swatch: Swatch) {
  gc.save();
  gc.translate(gc.canvas.width / 2, gc.canvas.height / 2);
  gc.fillStyle = `hsl(${swatch.hue1}, 100%, 50%)`;
  const scale = gc.canvas.width / 100;
  gc.scale(scale, scale);

  gc.strokeStyle = "black";
  gc.lineWidth = 2;

  gc.beginPath();
  const startAngle = -Math.PI / 2;
  for (let i = 0; i < swatch.points * 2; i++) {
    const angle = startAngle + (Math.PI / swatch.points) * i;
    const radius = i % 2 === 0 ? swatch.radius : 15;
    gc.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  gc.closePath();

  gc.fill();
  gc.stroke();
  gc.restore();
}

function drawCat(gc: CanvasRenderingContext2D, swatch: Swatch) {
  gc.save();
  gc.translate(gc.canvas.width / 2, gc.canvas.height / 2);
  const scale = gc.canvas.width / 100;
  gc.scale(scale, scale);

  gc.fillStyle = `hsl(${swatch.hue1}, 100%, 50%)`;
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
  if (swatch.look === "left") {
    leye -= 3;
    reye -= 3;
  }
  if (swatch.look === "right") {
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

function drawBullseye(gc: CanvasRenderingContext2D, swatch: Swatch) {
  gc.save();
  gc.translate(gc.canvas.width / 2, gc.canvas.height / 2);
  const scale = gc.canvas.width / 100;
  gc.scale(scale, scale);

  gc.strokeStyle = "black";
  gc.lineWidth = 2;

  for (let i = 0; i < swatch.rings; i++) {
    const hue = i % 2 === 0 ? swatch.hue1 : swatch.hue2;
    gc.fillStyle = `hsl(${hue}, 100%, 50%)`;
    const radius = (45 * (swatch.rings - i)) / swatch.rings;
    gc.beginPath();
    gc.arc(0, 0, radius, 0, 2 * Math.PI);
    gc.fill();
    gc.stroke();
  }
  gc.restore();
}
