import { SHAPE_KINDS, type ShapeKind } from "@shape-swatch/core";
import { useBoard } from "./boardAdapter";

export default function Tool() {
  const board = useBoard();
  const handleAdd = () => board.add();
  const handleTypeChange = (e: Event) => {
    const select = e.currentTarget as HTMLSelectElement;
    board.setNextKind(select.value as ShapeKind);
  };
  const handleDelete = () => board.deleteSelected();
  const handleClear = () => board.clear();

  return (
    <div class="h-[50px] bg-neutral-300 flex gap-2.5 p-2.5 items-center">
      <button onClick={handleAdd} disabled={board.isFull.value}>
        Add
      </button>
      <select
        class="w-[85px]"
        onChange={handleTypeChange}
        value={board.nextKind.value}
      >
        {SHAPE_KINDS.map((kind) => (
          <option key={kind} value={kind}>
            {kind}
          </option>
        ))}
      </select>
      <button onClick={handleDelete} disabled={board.selectedCount.value === 0}>
        Delete
      </button>
      <button onClick={handleClear} disabled={board.count.value === 0}>
        Clear
      </button>
    </div>
  );
}
