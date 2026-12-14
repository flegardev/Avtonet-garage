// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { createRoot } from "react-dom/client";
import { act, createElement } from "react";
import { useDraftSave, type VehicleTool } from "../src/v2/toolkit";
import { vehicleSchema } from "../src/v2/store";

it("rejects a stale inspection form after a cross-window refresh while unrelated edits remain safe", async () => {
  const vehicle = vehicleSchema.parse({
    id: "synthetic",
    title: "Test",
    maxBudget: 1200,
  });
  const save = vi.fn().mockResolvedValue(undefined);
  const root = createRoot(document.createElement("div"));
  let write: ReturnType<typeof useDraftSave> | undefined;
  function Form(props: VehicleTool) {
    write = useDraftSave(props);
    return null;
  }
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  try {
    act(() => root.render(createElement(Form, { vehicle, save })));
    act(() =>
      root.render(
        createElement(Form, {
          vehicle: { ...vehicle, buyerNotes: "Test" },
          save,
        }),
      ),
    );
    await write!({ maxBudget: 1400 });
    act(() =>
      root.render(
        createElement(Form, { vehicle: { ...vehicle, maxBudget: 1500 }, save }),
      ),
    );
    await expect(write!({ maxBudget: 1600 })).rejects.toThrow("spremenili");
    expect(save).toHaveBeenCalledTimes(1);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
