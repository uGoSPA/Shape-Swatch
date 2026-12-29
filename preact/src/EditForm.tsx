import { useEffect, useState } from "preact/hooks";
import {
  LOOK_OPTIONS,
  SWATCH_BOUNDS,
  type LookDirection,
  type NumericSwatchField,
} from "@shape-swatch/core";
import { useBoard } from "./boardAdapter";

export function EditForm() {
  const board = useBoard();
  const committed = board.selectedSwatch.value;
  const [drafts, setDrafts] = useState<
    Partial<Record<NumericSwatchField, string>>
  >({});

  useEffect(() => {
    setDrafts({});
  }, [committed]);

  if (!committed) return null;

  const valueOf = (field: NumericSwatchField): string =>
    drafts[field] ?? String(committed[field]);

  const handleNumberInput = (field: NumericSwatchField) => (e: Event) => {
    const raw = (e.currentTarget as HTMLInputElement).value;
    setDrafts((prev) => ({ ...prev, [field]: raw }));
    if (raw.trim() === "") return;
    board.editSelected({ [field]: Number(raw) });
  };

  const resetFieldDraft = (field: NumericSwatchField) => () => {
    setDrafts((prev) => {
      if (!(field in prev)) return prev;
      const { [field]: _, ...rest } = prev;
      return rest;
    });
  };

  const handleLook = (e: Event) => {
    const el = e.currentTarget as HTMLSelectElement;
    board.editSelected({ look: el.value as LookDirection });
  };

  const formFieldStyle =
    "flex justify-end content-center w-[140px] h-[25px] gap-2.5";

  return (
    <form class="flex-1 border border-gray-500 w-full flex gap-2.5 flex-col p-5">
      <div class={formFieldStyle}>
        <label>{committed.kind === "Bullseye" ? "Hue1" : "Hue"}</label>
        <input
          type="number"
          min={SWATCH_BOUNDS.hue1.min}
          max={SWATCH_BOUNDS.hue1.max}
          value={valueOf("hue1")}
          onInput={handleNumberInput("hue1")}
          onChange={resetFieldDraft("hue1")}
          onBlur={resetFieldDraft("hue1")}
          required
        ></input>
      </div>
      {committed.kind === "Bullseye" && (
        <div class={formFieldStyle}>
          <label>Hue2</label>
          <input
            type="number"
            min={SWATCH_BOUNDS.hue2.min}
            max={SWATCH_BOUNDS.hue2.max}
            value={valueOf("hue2")}
            onInput={handleNumberInput("hue2")}
            onChange={resetFieldDraft("hue2")}
            onBlur={resetFieldDraft("hue2")}
            required
          ></input>
        </div>
      )}
      {committed.kind === "Star" && (
        <div class={formFieldStyle}>
          <label>Radius</label>
          <input
            type="number"
            min={SWATCH_BOUNDS.radius.min}
            max={SWATCH_BOUNDS.radius.max}
            value={valueOf("radius")}
            onInput={handleNumberInput("radius")}
            onChange={resetFieldDraft("radius")}
            onBlur={resetFieldDraft("radius")}
            required
          ></input>
        </div>
      )}
      {committed.kind === "Star" && (
        <div class={formFieldStyle}>
          <label>Points</label>
          <input
            type="number"
            min={SWATCH_BOUNDS.points.min}
            max={SWATCH_BOUNDS.points.max}
            value={valueOf("points")}
            onInput={handleNumberInput("points")}
            onChange={resetFieldDraft("points")}
            onBlur={resetFieldDraft("points")}
            required
          ></input>
        </div>
      )}
      {committed.kind === "Bullseye" && (
        <div class={formFieldStyle}>
          <label>Rings</label>
          <input
            type="number"
            min={SWATCH_BOUNDS.rings.min}
            max={SWATCH_BOUNDS.rings.max}
            value={valueOf("rings")}
            onInput={handleNumberInput("rings")}
            onChange={resetFieldDraft("rings")}
            onBlur={resetFieldDraft("rings")}
            required
          ></input>
        </div>
      )}
      {committed.kind === "Cat" && (
        <div class={formFieldStyle}>
          <label>Look</label>
          <select value={committed.look} onChange={handleLook} required>
            {LOOK_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      )}
    </form>
  );
}
