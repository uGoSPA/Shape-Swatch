// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { createSwatchBoard } from "@shape-swatch/core";
import { mountVanillaApp } from "./app";

describe("Vanilla adapter", () => {
  let root: HTMLDivElement;

  beforeEach(() => {
    root = document.createElement("div");
    root.id = "app";
    document.body.replaceChildren(root);
  });

  it("mounts views with Undo/Redo parity, local Shift status, blur reset, and clean teardown", () => {
    const board = createSwatchBoard({ initialCount: 2, rng: () => 0 });
    const dispose = mountVanillaApp(root, board);

    const shapeMenu = root.querySelector("#shapeMenu") as HTMLSelectElement;
    const addBtn = root.querySelector("#tool button") as HTMLButtonElement;
    const undoBtn = root.querySelector("#undo") as HTMLButtonElement;
    const redoBtn = root.querySelector("#redo") as HTMLButtonElement;
    const numLabel = root.querySelector("#num") as HTMLLabelElement;
    const selectedLabel = root.querySelector("#numSelected") as HTMLLabelElement;
    const listEl = root.querySelector("#list") as HTMLDivElement;

    expect(undoBtn.disabled).toBe(true);
    expect(redoBtn.disabled).toBe(true);
    expect(numLabel.innerText).toBe("2 Shapes");

    // Local toolbar kind selection + Add
    shapeMenu.value = "Star";
    shapeMenu.dispatchEvent(new Event("change"));
    addBtn.click();
    expect(board.snapshot().swatches).toHaveLength(3);
    expect(board.snapshot().swatches[2].kind).toBe("Star");
    expect(undoBtn.disabled).toBe(false);
    expect(numLabel.innerText).toBe("3 Shapes");

    // Shift updates status label without rebuilding #list DOM nodes
    const firstSwatchNode = listEl.children[0];
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));
    expect(selectedLabel.innerText).toBe("SHIFT Selected 0");
    expect(listEl.children[0]).toBe(firstSwatchNode);

    // Window blur resets Shift
    window.dispatchEvent(new Event("blur"));
    expect(selectedLabel.innerText).toBe("Selected 0");

    // Select Star and test invalid vs valid single-field edit
    (listEl.children[2] as HTMLElement).click();
    const hueInput = root.querySelector("#hue") as HTMLInputElement;
    hueInput.value = "999";
    hueInput.dispatchEvent(new Event("input"));
    expect(board.snapshot().selectedSwatch?.hue1).toBe(0);

    const pointsInput = root.querySelector("#points") as HTMLInputElement;
    pointsInput.value = "7";
    pointsInput.dispatchEvent(new Event("input"));
    expect(board.snapshot().selectedSwatch).toMatchObject({
      hue1: 0,
      points: 7,
    });

    // Undo / Redo parity buttons in #status
    undoBtn.click();
    expect(board.snapshot().selectedSwatch?.points).toBe(3);
    expect(redoBtn.disabled).toBe(false);
    redoBtn.click();
    expect(board.snapshot().selectedSwatch?.points).toBe(7);

    // Dispose removes document listeners and unsubscribes views
    dispose();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));
    expect(selectedLabel.innerText).toBe("Selected 1");
    board.clear();
    expect(numLabel.innerText).toBe("3 Shapes");
  });
});
