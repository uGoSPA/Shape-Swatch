import type {
  SwatchBoard,
  SwatchBoardSnapshot,
  Unsubscribe,
} from "@shape-swatch/core";

import "./statusView.css";

export class StatusView {
  private container: HTMLDivElement;
  private num = document.createElement("label");
  private undoBtn = document.createElement("button");
  private redoBtn = document.createElement("button");
  private numSelected = document.createElement("label");
  private shiftHeld = false;
  private lastSelectedCount = 0;
  private unsubscribe: Unsubscribe;

  get root(): HTMLDivElement {
    return this.container;
  }

  constructor(private board: SwatchBoard) {
    this.container = document.createElement("div");
    this.container.id = "status";

    this.num.id = "num";
    this.undoBtn.innerText = "Undo";
    this.undoBtn.id = "undo";
    this.undoBtn.addEventListener("click", () => this.board.undo());

    this.redoBtn.innerText = "Redo";
    this.redoBtn.id = "redo";
    this.redoBtn.addEventListener("click", () => this.board.redo());

    this.numSelected.id = "numSelected";

    this.container.appendChild(this.num);
    this.container.appendChild(this.undoBtn);
    this.container.appendChild(this.redoBtn);
    this.container.appendChild(this.numSelected);

    this.render(this.board.snapshot());
    this.unsubscribe = this.board.subscribe((snap) => this.render(snap));
  }

  setShift(held: boolean): void {
    if (this.shiftHeld === held) return;
    this.shiftHeld = held;
    this.renderSelectedLabel();
  }

  private render(snap: SwatchBoardSnapshot): void {
    this.num.innerText = `${snap.swatches.length} Shapes${
      snap.isFull ? " FULL" : ""
    }`;
    this.undoBtn.disabled = !snap.canUndo;
    this.redoBtn.disabled = !snap.canRedo;
    this.lastSelectedCount = snap.selected.length;
    this.renderSelectedLabel();
  }

  private renderSelectedLabel(): void {
    this.numSelected.innerText = `${
      this.shiftHeld ? "SHIFT " : ""
    }Selected ${this.lastSelectedCount}`;
  }

  destroy(): void {
    this.unsubscribe();
  }
}
