export const SHAPE_KINDS = ["Square", "Star", "Bullseye", "Cat"] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];

export const LOOK_OPTIONS = ["left", "center", "right"] as const;
export type LookDirection = (typeof LOOK_OPTIONS)[number];

export const BOARD_CAPACITY = 25;
export const DEFAULT_INITIAL_COUNT = 8;

export const SWATCH_BOUNDS = {
  hue1: { min: 0, max: 360, integer: false },
  hue2: { min: 0, max: 360, integer: false },
  radius: { min: 20, max: 45, integer: false },
  points: { min: 3, max: 10, integer: true },
  rings: { min: 2, max: 5, integer: true },
} as const;

export type NumericSwatchField = keyof typeof SWATCH_BOUNDS;

export type Swatch = {
  readonly kind: ShapeKind;
  readonly hue1: number;
  readonly hue2: number;
  readonly radius: number;
  readonly points: number;
  readonly rings: number;
  readonly look: LookDirection;
};

export type SwatchPatch = Partial<Omit<Swatch, "kind">>;

export type SwatchBoardSnapshot = {
  readonly swatches: readonly Swatch[];
  readonly selected: readonly number[];
  readonly selectedSwatch: Swatch | null;
  readonly capacity: number;
  readonly isFull: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
};

export type BoardChange =
  | {
      readonly type: "swatch-added";
      readonly index: number;
      readonly swatch: Swatch;
    }
  | {
      readonly type: "swatch-edited";
      readonly index: number;
      readonly swatch: Swatch;
      readonly previous: Swatch;
    }
  | {
      readonly type: "selection-changed";
      readonly added: readonly number[];
      readonly removed: readonly number[];
    }
  | {
      readonly type: "board-replaced";
      readonly reason: "delete" | "clear" | "undo" | "redo";
    };

export type SwatchBoardListener = (
  snapshot: SwatchBoardSnapshot,
  change: BoardChange
) => void;

export type Unsubscribe = () => void;
export type Rng = () => number;

export type SelectOptions = {
  readonly multi?: boolean;
};

export type SwatchBoardOptions = {
  readonly rng?: Rng;
  readonly capacity?: number;
  readonly initialCount?: number;
  readonly initialSwatches?: readonly Swatch[];
};

export type SwatchBoard = {
  snapshot(): SwatchBoardSnapshot;
  add(kind?: ShapeKind): BoardChange | null;
  editSelected(patch: SwatchPatch): BoardChange | null;
  deleteSelected(): BoardChange | null;
  clear(): BoardChange | null;
  select(index: number, options?: SelectOptions): BoardChange | null;
  clearSelection(): BoardChange | null;
  undo(): BoardChange | null;
  redo(): BoardChange | null;
  subscribe(listener: SwatchBoardListener): Unsubscribe;
};

type BoardState = {
  readonly swatches: readonly Swatch[];
  readonly selected: readonly number[];
};

type HistoryEntry = {
  readonly before: BoardState;
  readonly after: BoardState;
};

type Subscriber = {
  readonly listener: SwatchBoardListener;
  active: boolean;
};

const EDITABLE_KEYS = new Set<string>([
  "hue1",
  "hue2",
  "radius",
  "points",
  "rings",
  "look",
]);

function normalizeNumber(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

function isShapeKind(value: unknown): value is ShapeKind {
  return (
    typeof value === "string" &&
    (SHAPE_KINDS as readonly string[]).includes(value)
  );
}

function isLookDirection(value: unknown): value is LookDirection {
  return (
    typeof value === "string" &&
    (LOOK_OPTIONS as readonly string[]).includes(value)
  );
}

function isValidNumericField(
  field: NumericSwatchField,
  value: unknown
): value is number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return false;
  }
  const spec = SWATCH_BOUNDS[field];
  if (spec.integer && !Number.isInteger(value)) {
    return false;
  }
  const normalized = normalizeNumber(value);
  return normalized >= spec.min && normalized <= spec.max;
}

function isValidSwatch(value: unknown): value is Swatch {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    isShapeKind(candidate.kind) &&
    isValidNumericField("hue1", candidate.hue1) &&
    isValidNumericField("hue2", candidate.hue2) &&
    isValidNumericField("radius", candidate.radius) &&
    isValidNumericField("points", candidate.points) &&
    isValidNumericField("rings", candidate.rings) &&
    isLookDirection(candidate.look)
  );
}

function freezeSwatch(swatch: Swatch): Swatch {
  return Object.freeze({
    kind: swatch.kind,
    hue1: normalizeNumber(swatch.hue1),
    hue2: normalizeNumber(swatch.hue2),
    radius: normalizeNumber(swatch.radius),
    points: normalizeNumber(swatch.points),
    rings: normalizeNumber(swatch.rings),
    look: swatch.look,
  });
}

function sampleRng(rng: Rng): number {
  const value = rng();
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError(
      `Expected rng() to return a finite number in [0, 1), received ${String(value)}`
    );
  }
  return value;
}

function randomIntInclusive(rng: Rng, min: number, max: number): number {
  return Math.min(max, min + Math.floor(sampleRng(rng) * (max - min + 1)));
}

function generateSwatch(kind: ShapeKind, rng: Rng): Swatch {
  return freezeSwatch({
    kind,
    hue1: randomIntInclusive(rng, SWATCH_BOUNDS.hue1.min, SWATCH_BOUNDS.hue1.max),
    hue2: randomIntInclusive(rng, SWATCH_BOUNDS.hue2.min, SWATCH_BOUNDS.hue2.max),
    radius: randomIntInclusive(rng, SWATCH_BOUNDS.radius.min, SWATCH_BOUNDS.radius.max),
    points: randomIntInclusive(rng, SWATCH_BOUNDS.points.min, SWATCH_BOUNDS.points.max),
    rings: randomIntInclusive(rng, SWATCH_BOUNDS.rings.min, SWATCH_BOUNDS.rings.max),
    look: LOOK_OPTIONS[randomIntInclusive(rng, 0, LOOK_OPTIONS.length - 1)],
  });
}

function insertAscending(sorted: readonly number[], index: number): readonly number[] {
  const next = [...sorted, index].sort((a, b) => a - b);
  return Object.freeze(next);
}

function buildSnapshot(
  state: BoardState,
  capacity: number,
  canUndo: boolean,
  canRedo: boolean
): SwatchBoardSnapshot {
  const selectedSwatch =
    state.selected.length === 1 ? state.swatches[state.selected[0]] : null;
  return Object.freeze({
    swatches: state.swatches,
    selected: state.selected,
    selectedSwatch,
    capacity,
    isFull: state.swatches.length >= capacity,
    canUndo,
    canRedo,
  });
}

export function createSwatchBoard(options?: SwatchBoardOptions): SwatchBoard {
  const capacity = options?.capacity ?? BOARD_CAPACITY;
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new RangeError(
      `Expected capacity to be an integer >= 1, received ${String(capacity)}`
    );
  }

  const rng: Rng = options?.rng ?? Math.random;
  if (typeof rng !== "function") {
    throw new TypeError("Expected rng to be a function");
  }

  let initialSwatches: Swatch[];
  if (options?.initialSwatches !== undefined) {
    if (options.initialSwatches.length > capacity) {
      throw new RangeError(
        `initialSwatches length (${options.initialSwatches.length}) exceeds capacity (${capacity})`
      );
    }
    initialSwatches = options.initialSwatches.map((swatch, index) => {
      if (!isValidSwatch(swatch)) {
        throw new RangeError(`Invalid Swatch at initialSwatches[${index}]`);
      }
      return freezeSwatch(swatch);
    });
  } else {
    const count =
      options?.initialCount ?? Math.min(DEFAULT_INITIAL_COUNT, capacity);
    if (!Number.isInteger(count) || count < 0 || count > capacity) {
      throw new RangeError(
        `Expected initialCount to be an integer in [0, ${capacity}], received ${String(count)}`
      );
    }
    initialSwatches = Array.from({ length: count }, () =>
      generateSwatch("Square", rng)
    );
  }

  let state: BoardState = Object.freeze({
    swatches: Object.freeze(initialSwatches),
    selected: Object.freeze([] as number[]),
  });
  let undoStack: HistoryEntry[] = [];
  let redoStack: HistoryEntry[] = [];
  let currentSnapshot = buildSnapshot(state, capacity, false, false);
  const subscribers = new Set<Subscriber>();

  function commit(nextState: BoardState, change: BoardChange): BoardChange {
    state = Object.freeze(nextState);
    const frozenChange = Object.freeze(change);
    currentSnapshot = buildSnapshot(
      state,
      capacity,
      undoStack.length > 0,
      redoStack.length > 0
    );

    const activeSnapshot = Array.from(subscribers);
    for (const sub of activeSnapshot) {
      if (sub.active) {
        sub.listener(currentSnapshot, frozenChange);
      }
    }

    return frozenChange;
  }

  function commitHistoryMutation(
    nextState: BoardState,
    change: BoardChange
  ): BoardChange {
    undoStack.push(
      Object.freeze({
        before: state,
        after: Object.freeze(nextState),
      })
    );
    redoStack = [];
    return commit(nextState, change);
  }

  return {
    snapshot(): SwatchBoardSnapshot {
      return currentSnapshot;
    },

    add(kind: ShapeKind = "Square"): BoardChange | null {
      if (state.swatches.length >= capacity || !isShapeKind(kind)) {
        return null;
      }
      const swatch = generateSwatch(kind, rng);
      const index = state.swatches.length;
      const nextSwatches = Object.freeze([...state.swatches, swatch]);
      return commitHistoryMutation(
        { swatches: nextSwatches, selected: state.selected },
        { type: "swatch-added", index, swatch }
      );
    },

    editSelected(patch: SwatchPatch): BoardChange | null {
      if (
        state.selected.length !== 1 ||
        patch === null ||
        typeof patch !== "object"
      ) {
        return null;
      }
      if ("kind" in patch) {
        return null;
      }

      const entries = Object.entries(patch as Record<string, unknown>);
      const index = state.selected[0];
      const current = state.swatches[index];
      let hasDefinedField = false;

      const candidate: {
        kind: ShapeKind;
        hue1: number;
        hue2: number;
        radius: number;
        points: number;
        rings: number;
        look: LookDirection;
      } = {
        kind: current.kind,
        hue1: current.hue1,
        hue2: current.hue2,
        radius: current.radius,
        points: current.points,
        rings: current.rings,
        look: current.look,
      };

      for (const [key, value] of entries) {
        if (value === undefined) {
          continue;
        }
        if (!EDITABLE_KEYS.has(key)) {
          return null;
        }
        hasDefinedField = true;
        if (key === "look") {
          if (!isLookDirection(value)) {
            return null;
          }
          candidate.look = value;
        } else {
          const field = key as NumericSwatchField;
          if (!isValidNumericField(field, value)) {
            return null;
          }
          candidate[field] = normalizeNumber(value);
        }
      }

      if (!hasDefinedField) {
        return null;
      }

      const unchanged =
        candidate.hue1 === current.hue1 &&
        candidate.hue2 === current.hue2 &&
        candidate.radius === current.radius &&
        candidate.points === current.points &&
        candidate.rings === current.rings &&
        candidate.look === current.look;

      if (unchanged) {
        return null;
      }

      const nextSwatch = freezeSwatch(candidate);
      const nextSwatches = [...state.swatches];
      nextSwatches[index] = nextSwatch;

      return commitHistoryMutation(
        { swatches: Object.freeze(nextSwatches), selected: state.selected },
        {
          type: "swatch-edited",
          index,
          swatch: nextSwatch,
          previous: current,
        }
      );
    },

    deleteSelected(): BoardChange | null {
      if (state.selected.length === 0) {
        return null;
      }
      const removed = new Set(state.selected);
      const nextSwatches = Object.freeze(
        state.swatches.filter((_, i) => !removed.has(i))
      );
      return commitHistoryMutation(
        { swatches: nextSwatches, selected: Object.freeze([] as number[]) },
        { type: "board-replaced", reason: "delete" }
      );
    },

    clear(): BoardChange | null {
      if (state.swatches.length === 0) {
        return null;
      }
      return commitHistoryMutation(
        {
          swatches: Object.freeze([] as Swatch[]),
          selected: Object.freeze([] as number[]),
        },
        { type: "board-replaced", reason: "clear" }
      );
    },

    select(index: number, options?: SelectOptions): BoardChange | null {
      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= state.swatches.length
      ) {
        return null;
      }

      const multi = options?.multi ?? false;
      const alreadySelected = state.selected.includes(index);

      let nextSelected: readonly number[];
      let added: readonly number[];
      let removed: readonly number[];

      if (alreadySelected) {
        nextSelected = Object.freeze(state.selected.filter((i) => i !== index));
        added = Object.freeze([] as number[]);
        removed = Object.freeze([index]);
      } else if (multi) {
        nextSelected = insertAscending(state.selected, index);
        added = Object.freeze([index]);
        removed = Object.freeze([] as number[]);
      } else {
        nextSelected = Object.freeze([index]);
        added = Object.freeze([index]);
        removed = state.selected;
      }

      return commit(
        { swatches: state.swatches, selected: nextSelected },
        { type: "selection-changed", added, removed }
      );
    },

    clearSelection(): BoardChange | null {
      if (state.selected.length === 0) {
        return null;
      }
      const removed = state.selected;
      return commit(
        { swatches: state.swatches, selected: Object.freeze([] as number[]) },
        { type: "selection-changed", added: Object.freeze([] as number[]), removed }
      );
    },

    undo(): BoardChange | null {
      const entry = undoStack.pop();
      if (!entry) {
        return null;
      }
      redoStack.push(entry);
      return commit(entry.before, { type: "board-replaced", reason: "undo" });
    },

    redo(): BoardChange | null {
      const entry = redoStack.pop();
      if (!entry) {
        return null;
      }
      undoStack.push(entry);
      return commit(entry.after, { type: "board-replaced", reason: "redo" });
    },

    subscribe(listener: SwatchBoardListener): Unsubscribe {
      const subscriber: Subscriber = { listener, active: true };
      subscribers.add(subscriber);
      return () => {
        if (!subscriber.active) {
          return;
        }
        subscriber.active = false;
        subscribers.delete(subscriber);
      };
    },
  };
}
