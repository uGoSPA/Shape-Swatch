import { ListShape } from "./Shape";
import { useBoard } from "./boardAdapter";

export default function List() {
  const board = useBoard();
  const handleClick = () => board.clearSelection();
  return (
    <div
      class="bg-white flex-wrap flex-1 overflow-y-scroll gap-[20px] p-[20px] flex content-start"
      onClick={handleClick}
    >
      {board.swatches.value.map((swatch, i) => (
        <ListShape
          key={i}
          swatch={swatch}
          i={i}
          selected={board.selected.value.includes(i)}
        />
      ))}
    </div>
  );
}
