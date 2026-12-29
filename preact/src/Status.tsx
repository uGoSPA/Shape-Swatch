import { useBoard } from "./boardAdapter";

export default function Status() {
  const board = useBoard();
  return (
    <div class="h-[50px] bg-neutral-300 flex gap-2.5 p-2.5 items-center">
      <label class="flex-1">
        {board.count} Shapes{board.isFull.value ? " FULL" : ""}
      </label>
      <button onClick={() => board.undo()} disabled={!board.canUndo.value}>
        Undo
      </button>
      <button onClick={() => board.redo()} disabled={!board.canRedo.value}>
        Redo
      </button>
      <label class="flex flex-1 justify-end">
        {board.shift.value ? "SHIFT " : ""}Selected {board.selectedCount}
      </label>
    </div>
  );
}
