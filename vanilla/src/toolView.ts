import {
  SHAPE_KINDS,
  type ShapeKind,
  type SwatchBoard,
  type SwatchBoardSnapshot,
  type Unsubscribe,
} from "@shape-swatch/core";

import "./toolView.css";

export class ToolView {
  private container: HTMLDivElement;
  private add: HTMLButtonElement;
  private shapeMenu: HTMLSelectElement;
  private deleteBtn: HTMLButtonElement;
  private clearBtn: HTMLButtonElement;
  private nextKind: ShapeKind = SHAPE_KINDS[0];
  private unsubscribe: Unsubscribe;

  get root(): HTMLDivElement {
    return this.container;
  }

  constructor(private board: SwatchBoard) {
    this.container = document.createElement("div");
    this.container.id = "tool";

    this.add = document.createElement("button");
    this.add.innerText = "Add";
    this.add.addEventListener("click", () => this.board.add(this.nextKind));
    this.container.appendChild(this.add);

    this.shapeMenu = document.createElement("select");
    this.shapeMenu.id = "shapeMenu";
    for (const kind of SHAPE_KINDS) {
      const option = document.createElement("option");
      option.value = kind;
      option.textContent = kind;
      this.shapeMenu.appendChild(option);
    }
    this.shapeMenu.value = this.nextKind;
    this.shapeMenu.addEventListener("change", () => {
      this.nextKind = this.shapeMenu.value as ShapeKind;
    });
    this.container.appendChild(this.shapeMenu);

    this.deleteBtn = document.createElement("button");
    this.deleteBtn.innerText = "Delete";
    this.deleteBtn.addEventListener("click", () => this.board.deleteSelected());
    this.container.appendChild(this.deleteBtn);

    this.clearBtn = document.createElement("button");
    this.clearBtn.innerText = "Clear";
    this.clearBtn.addEventListener("click", () => this.board.clear());
    this.container.appendChild(this.clearBtn);

    this.render(this.board.snapshot());
    this.unsubscribe = this.board.subscribe((snap) => this.render(snap));
  }

  private render(snap: SwatchBoardSnapshot): void {
    this.add.disabled = snap.isFull;
    this.deleteBtn.disabled = snap.selected.length === 0;
    this.clearBtn.disabled = snap.swatches.length === 0;
  }

  destroy(): void {
    this.unsubscribe();
  }
}
