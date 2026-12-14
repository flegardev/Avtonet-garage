import React, { useState } from "react";
import {
  Bars,
  Metrics,
  useFeedback,
  useDraftSave,
  type VehicleTool,
} from "./toolkit";
import { estimate, groups, money, scenario, type Assumptions } from "./cost";

export default function Costs({ vehicle, save: write }: VehicleTool) {
  const save = useDraftSave({ vehicle, save: write });
  const [inputs, setInputs] = useState<Record<string, number | string>>(
    () =>
      vehicle.costs ?? {
        ...scenario(vehicle.priceNum),
        price: vehicle.priceNum ?? "",
      },
  );
  const { busy, run, status, clear } = useFeedback();
  const a: Assumptions = Object.fromEntries(
    Object.entries(inputs).map(([k, v]) => [k, v === "" ? NaN : Number(v)]),
  );
  let result: ReturnType<typeof estimate> | undefined,
    warning = "";
  try {
    result = estimate(a);
  } catch (err) {
    warning = (err as Error).message;
  }

  return (
    <form
      className="ag-tools ag-costs"
      onChange={clear}
      onSubmit={(event) => {
        event.preventDefault();
        if (result)
          void run(
            () => save({ costs: a }),
            "Izračun je shranjen in na voljo v primerjavi.",
          );
      }}
    >
      <div className="panel">
        <h3>Predpostavke</h3>
        <p>
          Cena je ob prvem izračunu povzeta iz oglasa. Izhodišče je 15.000 km na
          leto. Vnesite svoje ocene. Nič pomeni, da postavka ne prispeva k
          stroškom. Za gotovinski nakup pustite obroke, polog in obresti na nič.
        </p>
        {groups.map(([group, items]) => (
          <fieldset key={group}>
            <legend>{group}</legend>
            <div className="ag-fields">
              {items.map(([key, title, max]) => (
                <label key={key}>
                  {title}
                  <input
                    type="number"
                    required
                    min={key === "price" ? 0.01 : 0}
                    max={max ?? 10000000}
                    step={["months", "km"].includes(key) ? 1 : "any"}
                    value={inputs[key] ?? ""}
                    onChange={(e) =>
                      setInputs({ ...inputs, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="panel ag-cost-summary">
        <h3>Ocena lastništva</h3>
        {result ? (
          <>
            <Metrics
              items={[
                ["Na mesec · 5 let", money(result.monthly)],
                ["Na km · 5 let", money(result.perKm, 3)],
                ["Skupaj v 3 letih", money(result.three.total)],
                ["Skupaj v 5 letih", money(result.five.total)],
                ["Tekoči na mesec", money(result.annual / 12)],
                ["Tekoči na leto", money(result.annual)],
              ]}
            />
            {!a.loss && (
              <p>
                Izguba vrednosti je trenutno izključena. Za vključitev
                prilagodite letni padec vrednosti.
              </p>
            )}
            <h4>Letni tekoči stroški</h4>
            {result.annual ? (
              <Bars items={result.breakdown.filter(([, value]) => value > 0)} />
            ) : (
              <p>Vnesite porabo in letne izdatke za razčlenitev.</p>
            )}
            <h4>Denarni tok</h4>
            <p>
              Ob nakupu {money(result.upfront)}.{" "}
              {a.months > 0 && (
                <>
                  Nato {a.months} × {money(result.payment)} in tekoči stroški,
                  skupaj povprečno {money(result.payment + result.annual / 12)}{" "}
                  na mesec med odplačevanjem. Skupne obresti za celotno dobo
                  znašajo{" "}
                  {money(
                    Math.max(
                      0,
                      result.payment * a.months + result.upfront - a.price,
                    ),
                  )}
                  .
                </>
              )}
            </p>
            <details>
              <summary>Kako računamo?</summary>
              <p>
                V petih letih prištejemo tekočim stroškom izgubo vrednosti (
                {money(result.five.loss)}, vsako leto od preostale vrednosti) in
                obresti v tem obdobju ({money(result.five.interest)}). Glavnice
                ne prištejemo. Enako velja za tri leta.
              </p>
              <p>
                Računamo z enakimi mesečnimi obroki, fiksno nominalno letno mero
                in brez provizij. Pri hibridu vnesite povprečno porabo obeh
                virov na 100 km celotne vožnje. Predpostavke ostajajo enake vsa
                leta.
              </p>
            </details>
          </>
        ) : (
          <p role="alert">{warning}</p>
        )}
        <div className="row">
          <button className="primary" disabled={!result || busy}>
            Shrani izračun
          </button>
          {status}
        </div>
      </div>
    </form>
  );
}
