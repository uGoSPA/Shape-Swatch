import {
  LOOK_OPTIONS,
  SWATCH_BOUNDS,
  type BoardChange,
  type LookDirection,
  type NumericSwatchField,
  type Swatch,
  type SwatchBoard,
  type SwatchBoardSnapshot,
  type Unsubscribe,
} from "@shape-swatch/core";
import { ShapeView } from "./shapeView";

import "./editView.css";

export class EditView {
  private container: HTMLDivElement;
  private display = document.createElement("div");
  private form = document.createElement("div");
  private label = document.createElement("label");

  private hue = document.createElement("input");
  private hueLabel = document.createElement("label");
  private hue1Label = document.createElement("label");
  private hue1Div = document.createElement("div");
  private hue2 = document.createElement("input");
  private hue2Label = document.createElement("label");
  private hue2Div = document.createElement("div");
  private radius = document.createElement("input");
  private radiusLabel = document.createElement("label");
  private radiusDiv = document.createElement("div");
  private points = document.createElement("input");
  private pointsLabel = document.createElement("label");
  private pointsDiv = document.createElement("div");
  private rings = document.createElement("input");
  private ringsLabel = document.createElement("label");
  private ringsDiv = document.createElement("div");
  private look = document.createElement("select");
  private lookLabel = document.createElement("label");
  private lookDiv = document.createElement("div");

  private numericInputs: Record<NumericSwatchField, HTMLInputElement>;
  private displayView: ShapeView | null = null;
  private unsubscribe: Unsubscribe;

  get root(): HTMLDivElement {
    return this.container;
  }

  constructor(private board: SwatchBoard) {
    this.container = document.createElement("div");
    this.container.id = "edit";

    this.display.id = "display";
    this.form.id = "form";

    this.numericInputs = {
      hue1: this.hue,
      hue2: this.hue2,
      radius: this.radius,
      points: this.points,
      rings: this.rings,
    };

    const numericFields: NumericSwatchField[] = [
      "hue1",
      "hue2",
      "radius",
      "points",
      "rings",
    ];
    for (const field of numericFields) {
      const input = this.numericInputs[field];
      const bounds = SWATCH_BOUNDS[field];
      input.type = "number";
      input.min = String(bounds.min);
      input.max = String(bounds.max);
      input.id = field === "hue1" ? "hue" : field;
      input.required = true;
      input.classList.add("input");

      input.addEventListener("input", () => {
        if (input.value.trim() === "") return;
        this.board.editSelected({ [field]: Number(input.value) });
      });

      const resetToCommitted = () => {
        const committed = this.board.snapshot().selectedSwatch;
        if (committed) {
          input.value = String(committed[field]);
        }
      };
      input.addEventListener("blur", resetToCommitted);
      input.addEventListener("change", resetToCommitted);
    }

    for (const lookValue of LOOK_OPTIONS) {
      const option = document.createElement("option");
      option.value = lookValue;
      option.textContent = lookValue;
      this.look.appendChild(option);
    }
    this.look.id = "look";
    this.look.required = true;
    this.look.classList.add("input");
    this.look.addEventListener("change", () => {
      this.board.editSelected({ look: this.look.value as LookDirection });
    });

    this.hueLabel.innerText = "Hue";
    this.hue1Label.innerText = "Hue1";
    this.hue2Label.innerText = "Hue2";
    this.radiusLabel.innerText = "Radius";
    this.pointsLabel.innerText = "Points";
    this.ringsLabel.innerText = "Rings";
    this.lookLabel.innerText = "Look";

    this.hue1Div.classList.add("field");
    this.hue1Div.append(this.hueLabel, this.hue);

    this.hue2Div.classList.add("field");
    this.hue2Div.append(this.hue2Label, this.hue2);

    this.pointsDiv.classList.add("field");
    this.pointsDiv.append(this.pointsLabel, this.points);

    this.radiusDiv.classList.add("field");
    this.radiusDiv.append(this.radiusLabel, this.radius);

    this.ringsDiv.classList.add("field");
    this.ringsDiv.append(this.ringsLabel, this.rings);

    this.lookDiv.classList.add("field");
    this.lookDiv.append(this.lookLabel, this.look);

    this.renderSelection(this.board.snapshot());
    this.unsubscribe = this.board.subscribe((snap, change) =>
      this.handleChange(snap, change)
    );
  }

  private handleChange(snap: SwatchBoardSnapshot, change: BoardChange): void {
    switch (change.type) {
      case "swatch-added":
        break;
      case "swatch-edited":
        this.displayView?.setSwatch(change.swatch);
        this.syncInputs(change.swatch, true);
        break;
      case "selection-changed":
      case "board-replaced":
        this.renderSelection(snap);
        break;
    }
  }

  private syncInputs(swatch: Swatch, preserveActiveFocus: boolean): void {
    (
      Object.entries(this.numericInputs) as [
        NumericSwatchField,
        HTMLInputElement,
      ][]
    ).forEach(([field, input]) => {
      if (preserveActiveFocus && document.activeElement === input) {
        return;
      }
      input.value = String(swatch[field]);
    });
    if (!preserveActiveFocus || document.activeElement !== this.look) {
      this.look.value = swatch.look;
    }
  }

  private disposeDisplay(): void {
    if (this.displayView) {
      this.displayView.dispose();
      this.displayView = null;
    }
  }

  private renderSelection(snap: SwatchBoardSnapshot): void {
    this.disposeDisplay();
    this.container.replaceChildren();
    this.hue1Div.replaceChildren(this.hueLabel, this.hue);

    if (snap.selected.length === 0) {
      this.label.innerText = "Select One";
      this.container.appendChild(this.label);
      return;
    }

    if (snap.selectedSwatch) {
      const swatch = snap.selectedSwatch;
      this.display.replaceChildren();
      this.displayView = new ShapeView(swatch, true);
      this.display.appendChild(this.displayView.root);
      this.container.appendChild(this.display);

      this.form.replaceChildren();
      this.syncInputs(swatch, false);
      switch (swatch.kind) {
        case "Square":
          this.form.appendChild(this.hue1Div);
          break;
        case "Star":
          this.form.append(this.hue1Div, this.pointsDiv, this.radiusDiv);
          break;
        case "Bullseye":
          this.hue1Div.replaceChildren(this.hue1Label, this.hue);
          this.form.append(this.hue1Div, this.hue2Div, this.ringsDiv);
          break;
        case "Cat":
          this.form.append(this.hue1Div, this.lookDiv);
          break;
      }
      this.container.appendChild(this.form);
      return;
    }

    this.label.innerText = "Too Many Selected";
    this.container.appendChild(this.label);
  }

  destroy(): void {
    this.unsubscribe();
    this.disposeDisplay();
  }
}
