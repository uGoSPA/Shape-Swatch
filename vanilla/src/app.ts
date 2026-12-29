import { createSwatchBoard, type SwatchBoard } from "@shape-swatch/core";
import { ToolView } from "./toolView";
import { ListView } from "./listView";
import { EditView } from "./editView";
import { StatusView } from "./statusView";

export function mountVanillaApp(
  root: HTMLElement,
  board: SwatchBoard = createSwatchBoard()
): () => void {
  let shiftHeld = false;

  const toolView = new ToolView(board);
  const statusView = new StatusView(board);
  const listView = new ListView(board, () => shiftHeld);
  const editView = new EditView(board);

  const left = document.createElement("div");
  left.id = "left";
  left.append(toolView.root, listView.root, statusView.root);
  root.replaceChildren(left, editView.root);

  const setShift = (held: boolean) => {
    if (shiftHeld === held) return;
    shiftHeld = held;
    statusView.setShift(held);
  };

  const onKeyDown = (ke: KeyboardEvent) => {
    switch (ke.key) {
      case "Shift":
        setShift(true);
        break;
      case "z":
        if (ke.ctrlKey) {
          ke.preventDefault();
          board.undo();
        }
        break;
      case "Z":
        if (ke.ctrlKey) {
          ke.preventDefault();
          board.redo();
        }
        break;
    }
  };

  const onKeyUp = (ke: KeyboardEvent) => {
    if (ke.key === "Shift") {
      setShift(false);
    }
  };

  const onBlur = () => {
    setShift(false);
  };

  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  return () => {
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
    toolView.destroy();
    listView.destroy();
    statusView.destroy();
    editView.destroy();
  };
}
