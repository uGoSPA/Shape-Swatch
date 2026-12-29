import { createContext } from "preact";
import { useContext } from "preact/hooks";
import { batch, computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import {
  SHAPE_KINDS,
  createSwatchBoard,
  type BoardChange,
  type ShapeKind,
  type Swatch,
  type SwatchBoard,
  type SwatchBoardSnapshot,
  type SwatchPatch,
} from "@shape-swatch/core";

export type PreactBoardAdapter = {
  readonly swatches: ReadonlySignal<readonly Swatch[]>;
  readonly selected: ReadonlySignal<readonly number[]>;
  readonly count: ReadonlySignal<number>;
  readonly selectedCount: ReadonlySignal<number>;
  readonly selectedSwatch: ReadonlySignal<Swatch | null>;
  readonly capacity: ReadonlySignal<number>;
  readonly isFull: ReadonlySignal<boolean>;
  readonly canUndo: ReadonlySignal<boolean>;
  readonly canRedo: ReadonlySignal<boolean>;
  readonly shift: Signal<boolean>;
  readonly nextKind: Signal<ShapeKind>;
  add(kind?: ShapeKind): BoardChange | null;
  select(index: number, multi?: boolean): BoardChange | null;
  clearSelection(): BoardChange | null;
  editSelected(patch: SwatchPatch): BoardChange | null;
  deleteSelected(): BoardChange | null;
  clear(): BoardChange | null;
  undo(): BoardChange | null;
  redo(): BoardChange | null;
  setShift(held: boolean): void;
  setNextKind(kind: ShapeKind): void;
  dispose(): void;
};

export function createPreactBoardAdapter(
  board: SwatchBoard = createSwatchBoard()
): PreactBoardAdapter {
  const initial = board.snapshot();

  const swatches = signal<readonly Swatch[]>(initial.swatches);
  const selected = signal<readonly number[]>(initial.selected);
  const canUndo = signal<boolean>(initial.canUndo);
  const canRedo = signal<boolean>(initial.canRedo);
  const capacity = signal<number>(initial.capacity);

  const count = computed(() => swatches.value.length);
  const selectedCount = computed(() => selected.value.length);
  const isFull = computed(() => swatches.value.length >= capacity.value);
  const selectedSwatch = computed<Swatch | null>(() =>
    selected.value.length === 1 ? swatches.value[selected.value[0]] : null
  );

  const shift = signal<boolean>(false);
  const nextKind = signal<ShapeKind>(SHAPE_KINDS[0]);

  const unsubscribe = board.subscribe(
    (snap: SwatchBoardSnapshot, change: BoardChange) => {
      switch (change.type) {
        case "selection-changed":
          selected.value = snap.selected;
          break;
        case "swatch-added":
        case "swatch-edited":
          batch(() => {
            swatches.value = snap.swatches;
            canUndo.value = snap.canUndo;
            canRedo.value = snap.canRedo;
          });
          break;
        case "board-replaced":
          batch(() => {
            swatches.value = snap.swatches;
            selected.value = snap.selected;
            canUndo.value = snap.canUndo;
            canRedo.value = snap.canRedo;
          });
          break;
      }
    }
  );

  return {
    swatches,
    selected,
    count,
    selectedCount,
    selectedSwatch,
    capacity,
    isFull,
    canUndo,
    canRedo,
    shift,
    nextKind,
    add: (kind: ShapeKind = nextKind.value) => board.add(kind),
    select: (index: number, multi: boolean = shift.value) =>
      board.select(index, { multi }),
    clearSelection: () => board.clearSelection(),
    editSelected: (patch: SwatchPatch) => board.editSelected(patch),
    deleteSelected: () => board.deleteSelected(),
    clear: () => board.clear(),
    undo: () => board.undo(),
    redo: () => board.redo(),
    setShift: (held: boolean) => {
      shift.value = held;
    },
    setNextKind: (kind: ShapeKind) => {
      nextKind.value = kind;
    },
    dispose: unsubscribe,
  };
}

export const BoardContext = createContext<PreactBoardAdapter | null>(null);

export function useBoard(): PreactBoardAdapter {
  const adapter = useContext(BoardContext);
  if (!adapter) {
    throw new Error("useBoard must be used within a BoardContext.Provider");
  }
  return adapter;
}
