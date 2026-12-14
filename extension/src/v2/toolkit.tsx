import React, { useState } from "react";
import { money } from "./cost";
import type { Vehicle } from "./store";
import "./tools.css";

export type VehicleTool = {
  vehicle: Vehicle;
  save: (patch: Partial<Vehicle>) => Promise<unknown>;
};

export function useFeedback() {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>, success = "Shranjeno.") {
    if (busy) return false;
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage(success);
      return true;
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Operacija ni uspela. Poskusite znova.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }
  return {
    run,
    busy,
    status: <span role="status">{message}</span>,
    clear: () => setMessage(""),
  };
}

export function Bars({ items }: { items: [string, number][] }) {
  const max = Math.max(1, ...items.map(([, value]) => value));
  return (
    <div className="ag-bars">
      {items.map(([name, value]) => (
        <div key={name}>
          <span>{name}</span>
          <meter min={0} max={max} value={value} aria-label={name} />
          <strong>{money(value)}</strong>
        </div>
      ))}
    </div>
  );
}

export function Metrics({ items }: { items: [string, string][] }) {
  return (
    <dl className="ag-metrics">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// The page refreshes props on storage events while form state stays local.
// Compare with the revision the user actually edited before requesting a locked write.
export function useDraftSave({ vehicle, save }: VehicleTool) {
  const snapshot = React.useRef(vehicle);
  return async (changes: Partial<Vehicle>) => {
    for (const key of Object.keys(changes)) {
      if (
        JSON.stringify(snapshot.current[key]) !==
          JSON.stringify(vehicle[key]) &&
        JSON.stringify(changes[key]) !== JSON.stringify(vehicle[key])
      ) {
        throw Error(
          "Podatki so se med urejanjem spremenili. Kopirajte svoj vnos in ponovno odprite vozilo.",
        );
      }
    }
    await save(changes);
    snapshot.current = { ...vehicle, ...changes };
  };
}
