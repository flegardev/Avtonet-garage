// @vitest-environment jsdom
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { vehicleSchema } from "../src/v2/store";
import { Advisor, Prices } from "../src/v2/Intelligence";

// Synthetic records only. No external API or marketplace requests.
const v = vehicleSchema.parse({
  id: "test1",
  title: "Test",
  priceNum: 100,
  priceHistory: [
    { ts: 40, price: 200 },
    { ts: 50, price: 100 },
  ],
  description: "Ni poškodovan. Ne dimi. <img src=x onerror=alert()> Dimi.",
});
const vehicles = [
  v,
  ...[170, 150, 180].map((priceNum, i) => ({
    ...v,
    id: "other" + i,
    priceNum,
    title: "Primer " + i,
    priceHistory: [{ ts: 50, price: priceNum }],
  })),
];
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  root = createRoot(document.body.appendChild(document.createElement("main")));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

it("shows claims as plain text and saves evidence separately from descriptions", () => {
  const patch = vi.fn();
  act(() => root.render(<Advisor v={v} vehicles={vehicles} patch={patch} />));
  expect(document.body.textContent).toContain("neskladje");
  expect(document.querySelector("img")).toBeNull();
  const field = document.querySelector<HTMLTextAreaElement>(
    "textarea[name=evidence]",
  )!;
  field.value = "Pregled računa";
  act(() => field.form!.requestSubmit());
  expect(patch).toHaveBeenCalledWith({ evidence: "Pregled računa" });
  const question = document.querySelector<HTMLInputElement>(
    "input[type=checkbox]",
  )!;
  act(() => question.click());
  expect(question.checked).toBe(false);
});

it("supports selection, sample statistics and Slovenian amount validation", () => {
  const patch = vi.fn();
  act(() => root.render(<Prices v={v} vehicles={vehicles} patch={patch} />));
  expect(document.body.textContent).toContain("Znižanje za");
  expect(document.body.textContent).toContain("Premalo primerjav");
  for (const option of document.querySelectorAll<HTMLInputElement>(
    "input[type=checkbox]",
  ))
    act(() => option.click());
  expect(document.body.textContent).toContain("Mediana 170");
  const field = document.querySelector<HTMLInputElement>("input[name=price]")!;
  field.value = "od 1.500 €";
  act(() => field.form!.requestSubmit());
  expect(document.querySelector("[role=alert]")).toBeTruthy();
  expect(patch).not.toHaveBeenCalled();
  field.value = "1.500,50 €";
  act(() => field.form!.requestSubmit());
  expect(patch).toHaveBeenCalledWith({ priceNum: 1500.5 });
});
it("discloses missing evidence, calculation basis and personal notes separately", () => {
  act(() =>
    root.render(<Advisor v={v} vehicles={vehicles} patch={() => {}} />),
  );
  expect(document.body.textContent).toContain("Dokazil še niste zabeležili");
  expect(document.body.textContent).toContain("Za kaj šteje vsaka točka?");
  expect(document.body.textContent).toContain(
    "Zasebna dokazila na odstotek ne vplivajo",
  );
});
it("does not describe conflicting history as current", () => {
  act(() =>
    root.render(
      <Prices
        v={{ ...v, priceNum: 50 }}
        vehicles={vehicles}
        patch={() => {}}
      />,
    ),
  );
  expect(document.body.textContent).toContain("se ne ujema");
});
