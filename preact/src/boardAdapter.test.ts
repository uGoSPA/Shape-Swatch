// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { createSwatchBoard } from "@shape-swatch/core";
import { createPreactBoardAdapter } from "./boardAdapter";

describe("Preact board adapter", () => {
  it("projects SwatchBoard snapshots into reactive signals and isolates UI-local state", () => {
    const board = createSwatchBoard({ initialCount: 1, rng: () => 0 });
    const adapter = createPreactBoardAdapter(board);

    expect(adapter.count.value).toBe(1);
    expect(adapter.selectedCount.value).toBe(0);
    expect(adapter.selectedSwatch.value).toBeNull();
    expect(adapter.canUndo.value).toBe(false);
    expect(adapter.canRedo.value).toBe(false);
    expect(adapter.isFull.value).toBe(false);

    // Adapter-local nextKind and shift
    adapter.setNextKind("Bullseye");
    adapter.add();
    expect(adapter.count.value).toBe(2);
    expect(adapter.swatches.value[1].kind).toBe("Bullseye");
    expect(adapter.canUndo.value).toBe(true);

    adapter.select(0);
    expect(adapter.selectedCount.value).toBe(1);
    expect(adapter.selectedSwatch.value?.kind).toBe("Square");

    adapter.setShift(true);
    adapter.select(1);
    expect(adapter.selected.value).toEqual([0, 1]);
    expect(adapter.selectedCount.value).toBe(2);

    // Single-field edit ignores invalid patch without dirty-draft bleed
    adapter.setShift(false);
    adapter.clearSelection();
    adapter.select(0);
    expect(adapter.editSelected({ hue1: 999 })).toBeNull();
    expect(adapter.editSelected({ hue1: 180 })?.type).toBe("swatch-edited");
    expect(adapter.selectedSwatch.value?.hue1).toBe(180);

    // Undo / Redo update signals cleanly
    adapter.undo();
    expect(adapter.selectedSwatch.value?.hue1).toBe(0);
    expect(adapter.canRedo.value).toBe(true);
    adapter.redo();
    expect(adapter.selectedSwatch.value?.hue1).toBe(180);

    // Dispose unsubscribes from future board updates
    adapter.dispose();
    board.clear();
    expect(adapter.count.value).toBe(2);
  });
});
