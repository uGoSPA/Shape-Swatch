import { describe, expect, it, vi } from "vitest";
import {
  BOARD_CAPACITY,
  DEFAULT_INITIAL_COUNT,
  createSwatchBoard,
  type BoardChange,
  type Swatch,
} from "./index";

describe("SwatchBoard", () => {
  it("initializes with 8 Square Swatches and default invariants", () => {
    const board = createSwatchBoard({ rng: () => 0 });
    const snap = board.snapshot();

    expect(snap.swatches).toHaveLength(DEFAULT_INITIAL_COUNT);
    expect(snap.swatches.every((s) => s.kind === "Square")).toBe(true);
    expect(snap.selected).toEqual([]);
    expect(snap.selectedSwatch).toBeNull();
    expect(snap.capacity).toBe(BOARD_CAPACITY);
    expect(snap.isFull).toBe(false);
    expect(snap.canUndo).toBe(false);
    expect(snap.canRedo).toBe(false);
  });

  it("samples inclusive lower and upper bounds during generation", () => {
    const minBoard = createSwatchBoard({ rng: () => 0, initialCount: 0 });
    minBoard.add("Star");
    expect(minBoard.snapshot().swatches[0]).toEqual({
      kind: "Star",
      hue1: 0,
      hue2: 0,
      radius: 20,
      points: 3,
      rings: 2,
      look: "left",
    });

    const maxBoard = createSwatchBoard({
      rng: () => 0.999999,
      initialCount: 0,
    });
    maxBoard.add("Bullseye");
    expect(maxBoard.snapshot().swatches[0]).toEqual({
      kind: "Bullseye",
      hue1: 360,
      hue2: 360,
      radius: 45,
      points: 10,
      rings: 5,
      look: "right",
    });
  });

  it("fails fast on invalid configuration or out-of-range rng output", () => {
    expect(() => createSwatchBoard({ capacity: 0 })).toThrow(RangeError);
    expect(() => createSwatchBoard({ capacity: 2.5 })).toThrow(RangeError);
    expect(() => createSwatchBoard({ initialCount: -1 })).toThrow(RangeError);
    expect(() =>
      createSwatchBoard({ capacity: 2, initialCount: 3 })
    ).toThrow(RangeError);
    expect(() =>
      createSwatchBoard({ initialCount: 1.5 })
    ).toThrow(RangeError);
    expect(() =>
      createSwatchBoard({ rng: (() => "bad") as unknown as () => number })
    ).toThrow(RangeError);
    expect(() => createSwatchBoard({ rng: () => 1 })).toThrow(RangeError);
    expect(() => createSwatchBoard({ rng: () => -0.01 })).toThrow(RangeError);
    expect(() => createSwatchBoard({ rng: () => Number.NaN })).toThrow(
      RangeError
    );
    expect(() =>
      createSwatchBoard({ rng: "nope" as unknown as () => number })
    ).toThrow(TypeError);

    const invalidSwatch: Swatch = {
      kind: "Square",
      hue1: 361,
      hue2: 0,
      radius: 20,
      points: 3,
      rings: 2,
      look: "center",
    };
    expect(() =>
      createSwatchBoard({ initialSwatches: [invalidSwatch] })
    ).toThrow(RangeError);
    expect(() =>
      createSwatchBoard({
        capacity: 1,
        initialSwatches: [
          { ...invalidSwatch, hue1: 10 },
          { ...invalidSwatch, hue1: 20 },
        ],
      })
    ).toThrow(RangeError);
  });

  it("enforces capacity and leaves state intact when rng throws on add", () => {
    const board = createSwatchBoard({
      capacity: 2,
      initialCount: 1,
      rng: () => 0.5,
    });
    const listener = vi.fn();
    board.subscribe(listener);

    expect(board.add("Cat")?.type).toBe("swatch-added");
    expect(board.snapshot().isFull).toBe(true);
    expect(board.add("Square")).toBeNull();
    expect(board.snapshot().swatches).toHaveLength(2);
    expect(listener).toHaveBeenCalledTimes(1);

    let shouldThrow = false;
    const flakyBoard = createSwatchBoard({
      initialCount: 0,
      rng: () => {
        if (shouldThrow) return 1.5;
        return 0;
      },
    });
    shouldThrow = true;
    expect(() => flakyBoard.add("Star")).toThrow(RangeError);
    expect(flakyBoard.snapshot().swatches).toHaveLength(0);
    expect(flakyBoard.snapshot().canUndo).toBe(false);
  });

  it("handles canonical selection without touching history or swatches identity", () => {
    const board = createSwatchBoard({ initialCount: 3, rng: () => 0 });
    const listener = vi.fn();
    board.subscribe(listener);
    const initialSwatches = board.snapshot().swatches;

    expect(board.select(-1)).toBeNull();
    expect(board.select(3)).toBeNull();
    expect(board.select(1.5)).toBeNull();
    expect(board.clearSelection()).toBeNull();
    expect(listener).not.toHaveBeenCalled();

    expect(board.select(2)).toEqual({
      type: "selection-changed",
      added: [2],
      removed: [],
    });
    expect(board.select(0, { multi: true })).toEqual({
      type: "selection-changed",
      added: [0],
      removed: [],
    });
    expect(board.snapshot().selected).toEqual([0, 2]);
    expect(board.snapshot().selectedSwatch).toBeNull();

    // Toggle off
    expect(board.select(2, { multi: true })).toEqual({
      type: "selection-changed",
      added: [],
      removed: [2],
    });
    expect(board.snapshot().selected).toEqual([0]);
    expect(board.snapshot().selectedSwatch).toBe(initialSwatches[0]);

    // Single replace
    expect(board.select(1)).toEqual({
      type: "selection-changed",
      added: [1],
      removed: [0],
    });
    expect(board.snapshot().selected).toEqual([1]);

    // Clear selection
    expect(board.clearSelection()).toEqual({
      type: "selection-changed",
      added: [],
      removed: [1],
    });
    expect(board.snapshot().swatches).toBe(initialSwatches);
    expect(board.snapshot().canUndo).toBe(false);
    expect(board.snapshot().canRedo).toBe(false);
  });

  it("validates editSelected atomically and prevents dirty-draft leaks", () => {
    const board = createSwatchBoard({ initialCount: 2, rng: () => 0 });
    const listener = vi.fn();
    board.subscribe(listener);

    // Requires exactly one selected Swatch
    expect(board.editSelected({ hue1: 100 })).toBeNull();
    board.select(0);
    board.select(1, { multi: true });
    expect(board.editSelected({ hue1: 100 })).toBeNull();

    board.clearSelection();
    board.select(0);
    listener.mockClear();
    const otherBefore = board.snapshot().swatches[1];

    // Reject invalid values, non-integers, kind mutations, unknown keys, empty patches
    expect(board.editSelected({})).toBeNull();
    expect(board.editSelected({ hue1: Number.NaN })).toBeNull();
    expect(board.editSelected({ hue1: -1 })).toBeNull();
    expect(board.editSelected({ hue1: 361 })).toBeNull();
    expect(board.editSelected({ radius: 19.9 })).toBeNull();
    expect(board.editSelected({ points: 4.5 })).toBeNull();
    expect(board.editSelected({ rings: 6 })).toBeNull();
    expect(board.editSelected({ hue1: 999, points: 7 })).toBeNull();
    expect(
      board.editSelected({ kind: "Cat" } as unknown as Record<string, unknown>)
    ).toBeNull();
    expect(
      board.editSelected({ extra: 1 } as unknown as Record<string, unknown>)
    ).toBeNull();

    // Unchanged and -0 values are silent no-ops
    expect(board.editSelected({ hue1: 0 })).toBeNull();
    expect(board.editSelected({ hue1: -0 })).toBeNull();
    expect(listener).not.toHaveBeenCalled();
    expect(board.snapshot().canUndo).toBe(false);

    // Valid single-field patch commits cleanly without affecting untouched Swatches
    const change = board.editSelected({ points: 7 });
    expect(change?.type).toBe("swatch-edited");
    expect(board.snapshot().selectedSwatch).toMatchObject({
      hue1: 0,
      points: 7,
    });
    expect(board.snapshot().swatches[1]).toBe(otherBefore);
    expect(board.snapshot().canUndo).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("handles deleteSelected and clear with empty no-ops", () => {
    const board = createSwatchBoard({ initialCount: 2, rng: () => 0 });
    expect(board.deleteSelected()).toBeNull();

    board.select(0);
    expect(board.deleteSelected()).toEqual({
      type: "board-replaced",
      reason: "delete",
    });
    expect(board.snapshot().swatches).toHaveLength(1);
    expect(board.snapshot().selected).toEqual([]);

    expect(board.clear()).toEqual({
      type: "board-replaced",
      reason: "clear",
    });
    expect(board.snapshot().swatches).toHaveLength(0);
    expect(board.clear()).toBeNull();
  });

  it("fixes delete redo drift and round-trips paired { before, after } snapshots", () => {
    const board = createSwatchBoard({
      initialSwatches: [
        {
          kind: "Square",
          hue1: 10,
          hue2: 0,
          radius: 20,
          points: 3,
          rings: 2,
          look: "left",
        },
        {
          kind: "Star",
          hue1: 20,
          hue2: 0,
          radius: 30,
          points: 5,
          rings: 2,
          look: "center",
        },
        {
          kind: "Cat",
          hue1: 30,
          hue2: 0,
          radius: 40,
          points: 6,
          rings: 3,
          look: "right",
        },
      ],
    });

    // Regression: delete [0] -> undo -> change selection to [2] -> redo must delete [0], NOT [2]
    board.select(0);
    board.deleteSelected();
    expect(board.snapshot().swatches.map((s) => s.hue1)).toEqual([20, 30]);

    board.undo();
    expect(board.snapshot().swatches.map((s) => s.hue1)).toEqual([10, 20, 30]);
    expect(board.snapshot().selected).toEqual([0]);

    board.select(2);
    expect(board.snapshot().canRedo).toBe(true); // selection preserves redo stack

    board.redo();
    expect(board.snapshot().swatches.map((s) => s.hue1)).toEqual([20, 30]);
    expect(board.snapshot().selected).toEqual([]);

    // Paired snapshot round-trip: edit [0] -> clearSelection -> undo -> redo restores [0]
    board.select(0);
    board.editSelected({ hue1: 222 });
    board.clearSelection();
    expect(board.snapshot().selected).toEqual([]);

    board.undo();
    expect(board.snapshot().swatches[0].hue1).toBe(20);
    expect(board.snapshot().selected).toEqual([0]);

    board.redo();
    expect(board.snapshot().swatches[0].hue1).toBe(222);
    expect(board.snapshot().selected).toEqual([0]);

    // New mutation after undo clears redo stack
    board.undo();
    expect(board.snapshot().canRedo).toBe(true);
    board.add("Bullseye");
    expect(board.snapshot().canRedo).toBe(false);
  });

  it("exposes deeply frozen snapshots and safe idempotent subscriptions", () => {
    const board = createSwatchBoard({ initialCount: 1, rng: () => 0 });
    const snap = board.snapshot();
    expect(Object.isFrozen(snap)).toBe(true);
    expect(Object.isFrozen(snap.swatches)).toBe(true);
    expect(Object.isFrozen(snap.selected)).toBe(true);
    expect(Object.isFrozen(snap.swatches[0])).toBe(true);

    const events: BoardChange[] = [];
    let unsub2: () => void = () => {};
    let snapshotMatchesInsideListener = false;

    const unsub1 = board.subscribe((nextSnap, change) => {
      snapshotMatchesInsideListener = board.snapshot() === nextSnap;
      expect(Object.isFrozen(change)).toBe(true);
      events.push(change);
      unsub2();
    });
    const listener2 = vi.fn();
    unsub2 = board.subscribe(listener2);

    // Does not fire synchronously on subscribe
    expect(events).toHaveLength(0);

    board.select(0);
    expect(snapshotMatchesInsideListener).toBe(true);
    expect(events).toHaveLength(1);
    expect(listener2).not.toHaveBeenCalled();

    // Idempotent unsubscribe
    unsub1();
    unsub1();
    board.clearSelection();
    expect(events).toHaveLength(1);
  });
});
