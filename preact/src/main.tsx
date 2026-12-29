import { render } from "preact";
import { useEffect, useMemo } from "preact/hooks";

import Tool from "./Tool";
import List from "./List";
import Status from "./Status";
import Edit from "./Edit";
import {
  BoardContext,
  createPreactBoardAdapter,
  type PreactBoardAdapter,
} from "./boardAdapter";

type AppProps = {
  adapter?: PreactBoardAdapter;
};

export default function App({ adapter: externalAdapter }: AppProps = {}) {
  const adapter = useMemo(
    () => externalAdapter ?? createPreactBoardAdapter(),
    [externalAdapter]
  );

  useEffect(() => {
    const onKeyDown = (ke: KeyboardEvent) => {
      switch (ke.key) {
        case "Shift":
          adapter.setShift(true);
          break;
        case "z":
          if (ke.ctrlKey) {
            ke.preventDefault();
            adapter.undo();
          }
          break;
        case "Z":
          if (ke.ctrlKey) {
            ke.preventDefault();
            adapter.redo();
          }
          break;
      }
    };

    const onKeyUp = (ke: KeyboardEvent) => {
      if (ke.key === "Shift") {
        adapter.setShift(false);
      }
    };

    const onBlur = () => {
      adapter.setShift(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      if (!externalAdapter) {
        adapter.dispose();
      }
    };
  }, [adapter, externalAdapter]);

  return (
    <BoardContext.Provider value={adapter}>
      <div class="flex-col flex flex-[2]">
        <Tool />
        <List />
        <Status />
      </div>
      <Edit />
    </BoardContext.Provider>
  );
}

const mountEl = document.querySelector("div#app");
if (mountEl) {
  render(<App />, mountEl);
}
