import type {
  BoardChange,
  Swatch,
  SwatchBoard,
  SwatchBoardSnapshot,
  Unsubscribe,
} from "@shape-swatch/core";
import { ShapeView } from "./shapeView";

import "./listView.css";

export class ListView {
  private container: HTMLDivElement;
  private swatchViews: ShapeView[] = [];
  private unsubscribe: Unsubscribe;

  get root(): HTMLDivElement {
    return this.container;
  }

  constructor(
    private board: SwatchBoard,
    private isShiftHeld: () => boolean
  ) {
    this.container = document.createElement("div");
    this.container.id = "list";
    this.container.addEventListener("click", () => {
      this.board.clearSelection();
    });

    this.replaceAll(this.board.snapshot());
    this.unsubscribe = this.board.subscribe((snap, change) =>
      this.handleChange(snap, change)
    );
  }

  private handleChange(snap: SwatchBoardSnapshot, change: BoardChange): void {
    switch (change.type) {
      case "selection-changed":
        for (const idx of change.removed) {
          this.swatchViews[idx]?.root.classList.remove("selected");
        }
        for (const idx of change.added) {
          this.swatchViews[idx]?.root.classList.add("selected");
        }
        break;
      case "swatch-added":
        this.appendSwatch(change.swatch, change.index);
        break;
      case "swatch-edited":
        this.swatchViews[change.index]?.setSwatch(change.swatch);
        break;
      case "board-replaced":
        this.replaceAll(snap);
        break;
    }
  }

  private appendSwatch(swatch: Swatch, index: number): void {
    const sv = new ShapeView(swatch);
    sv.root.addEventListener("click", (e) => {
      e.stopPropagation();
      this.board.select(index, { multi: e.shiftKey || this.isShiftHeld() });
    });
    this.swatchViews.push(sv);
    this.container.appendChild(sv.root);
  }

  private replaceAll(snap: SwatchBoardSnapshot): void {
    for (const sv of this.swatchViews) {
      sv.dispose();
    }
    this.swatchViews = [];
    this.container.replaceChildren();
    snap.swatches.forEach((swatch, index) => {
      this.appendSwatch(swatch, index);
    });
    for (const idx of snap.selected) {
      this.swatchViews[idx]?.root.classList.add("selected");
    }
  }

  destroy(): void {
    this.unsubscribe();
    for (const sv of this.swatchViews) {
      sv.dispose();
    }
    this.swatchViews = [];
  }
}
