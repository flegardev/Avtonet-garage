import { useState, useRef, useEffect } from "react";
import { parseAmount } from "./intel";
import { listingIdentity } from "./identity";
import { X } from "lucide-react";
import { vehicleSchema, type Vehicle, type Garage } from "./store";
export const stages = [
  "Zanima me",
  "Ožji izbor",
  "Vzpostavljen stik",
  "Dogovorjen ogled",
  "Pregledano",
  "Pogajanja",
  "Kupljeno",
  "Zavrnjeno",
];
export const status: Record<string, string> = {
  unknown: "Neznano",
  active: "Aktiven",
  sold: "Prodano",
  removed: "Umaknjen",
  expired: "Potekel",
};
const fields = {
  make: "Znamka",
  model: "Model",
  generation: "Generacija",
  trim: "Izvedba",
  category: "Kategorija",
  firstRegistration: "Prva registracija",
  vin: "VIN",
  sellerType: "Vrsta prodajalca",
  priceConditions: "Pogoji cene",
};
const specs = {
  year: "Letnik",
  mileage: "Kilometri (km)",
  fuel: "Gorivo",
  transmission: "Menjalnik",
  engine: "Prostornina (cm³)",
  power: "Moč (kW)",
  hp: "Moč (KM)",
  drive: "Pogon",
  bodyType: "Karoserija",
  color: "Barva",
  doors: "Vrata",
  seats: "Sedeži",
  consumption: "Poraba na 100 km",
  acceleration: "0–100 km/h (s)",
  service: "Servisna dokumentacija",
};
export function download(data: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
  a.download =
    "AvtoNetGaraza-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function resize(file: File) {
  if (
    !["image/jpeg", "image/webp", "image/png"].includes(file.type) ||
    file.size > 8000000
  )
    throw Error("Izberite JPG, PNG ali WebP do 8 MB.");
  const bitmap = await createImageBitmap(file, { resizeWidth: 640 });
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = Math.min(640, bitmap.height);
  canvas
    .getContext("2d")!
    .drawImage(bitmap, 0, (canvas.height - bitmap.height) / 2);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}
export default function Editor({
  v,
  g,
  close,
  save,
  remove,
}: {
  v?: Vehicle;
  g: Garage;
  close: () => void;
  save: (v: Vehicle) => Promise<void>;
  remove: () => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <dialog ref={ref} aria-labelledby="editTitle" onCancel={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setBusy(true);
          const field = (k: string) => String(f.get(k) ?? "").trim();
          const list = (k: string) => [
            ...new Set(
              field(k)
                .split(/[,;\n]/)
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          ];
          const num = (k: string) => {
            if (!field(k)) return undefined;
            const n = parseAmount(field(k));
            if (n === null || n > 10000000)
              throw Error(
                "Vnesite veljaven znesek do 10.000.000 €, na primer 12.500,50.",
              );
            return n;
          };
          try {
            const file = f.get("photo") as File;
            const link = listingIdentity(field("url"));
            const url =
              field("url") === v?.url ? v.url : (link?.url ?? field("url"));
            const id = v?.id ?? link?.id ?? crypto.randomUUID();
            const data = vehicleSchema.safeParse({
              ...v,
              id,
              url,
              title: field("title"),
              savedAt: v?.savedAt ?? Date.now(),
              provenance: v?.provenance ?? "manual",
              photo: file.size
                ? await resize(file)
                : f.has("clear")
                  ? undefined
                  : v?.photo,
              priceNum: num("priceNum") ?? null,
              mileage: field("mileage"),
              targetPrice: num("targetPrice"),
              financePrice: num("financePrice"),
              description: field("description"),
              buyerNotes: field("buyerNotes"),
              tags: list("tags"),
              equipment:
                field("equipment") === v?.equipment.join(", ")
                  ? v.equipment
                  : list("equipment"),
              priority: field("priority"),
              rating: num("rating"),
              stage: field("stage"),
              folderId: field("folderId"),
              availability: field("availability"),
              ...Object.fromEntries(
                Object.keys(fields).map((k) => [k, field(k)]),
              ),
              specs: {
                ...v?.specs,
                ...Object.fromEntries(
                  Object.keys(specs).map((k) => [k, field(k)]),
                ),
              },
            });
            if (!data.success || !data.data.title)
              throw Error("Preverite naziv, zneske in povezavo na avto.net.");
            await save(data.data);
          } catch (err) {
            setError(
              err instanceof Error ? err.message : "Shranjevanje ni uspelo.",
            );
            setBusy(false);
          }
        }}
      >
        <header className="row">
          <h2 id="editTitle">{v ? "Uredi vozilo" : "Dodaj vozilo"}</h2>
          <button
            type="button"
            className="end"
            aria-label="Zapri"
            onClick={close}
          >
            <X />
          </button>
        </header>
        <div className="editor-body">
          <p>
            Vnesite lastne podatke ali podatke, za katere imate dovoljenje.
            Povezave ne odpiramo samodejno.
          </p>
          <div className="fields">
            <label className="wide">
              Naziv vozila
              <input
                name="title"
                autoFocus
                required
                maxLength={150}
                defaultValue={v?.title}
                placeholder="npr. Škoda Octavia Combi"
              />
            </label>
            {Object.entries(fields)
              .slice(0, 2)
              .map(([k, l]) => (
                <label key={k}>
                  {l}
                  <input name={k} defaultValue={String(v?.[k] ?? "")} />
                </label>
              ))}
            {Object.entries({
              priceNum: "Izklicna cena (€)",
              targetPrice: "Ciljna cena (€)",
            }).map(([k, l]) => (
              <label key={k}>
                {l}
                <input
                  inputMode="decimal"
                  name={k}
                  defaultValue={
                    typeof v?.[k] === "number"
                      ? v[k].toLocaleString("sl-SI", {
                          maximumFractionDigits: 2,
                        })
                      : ""
                  }
                />
              </label>
            ))}
            {Object.entries(specs)
              .slice(0, 4)
              .map(([k, l]) => (
                <label key={k}>
                  {l}
                  <input name={k} defaultValue={v?.specs[k]} />
                </label>
              ))}
            <label>
              Faza nakupa
              <select name="stage" defaultValue={v?.stage}>
                {stages.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Mapa
              <select name="folderId" defaultValue={v?.folderId}>
                {g.folders.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.id === "all" ? "Brez mape" : x.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="wide">
              Povezava do oglasa na avto.net
              <input name="url" type="url" defaultValue={v?.url} />
            </label>
            <label className="wide">
              Moji zapiski
              <textarea name="buyerNotes" defaultValue={v?.buyerNotes} />
            </label>
            <label>
              Oznake, ločene z vejico
              <input name="tags" defaultValue={v?.tags?.join(", ")} />
            </label>
            <label>
              Prednost
              <select name="priority" defaultValue={v?.priority}>
                {["Običajna", "Visoka", "Nizka"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Moja ocena
              <select name="rating" defaultValue={v?.rating}>
                <option value="">Brez ocene</option>
                {[1, 2, 3, 4, 5].map((x) => (
                  <option value={x} key={x}>
                    {"★".repeat(x)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Stanje oglasa
              <select name="availability" defaultValue={v?.availability}>
                {Object.entries(status).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="wide">
              Moja fotografija (do 8 MB)
              <input
                type="file"
                accept="image/jpeg,image/webp,image/png"
                name="photo"
              />
            </label>
            {v?.photo && (
              <label>
                <input type="checkbox" name="clear" /> Odstrani fotografijo
              </label>
            )}
          </div>
          {v?.sellerInfo && (
            <details>
              <summary>Podatki prodajalca iz prejšnjega zapisa</summary>
              <p>
                {[v.sellerInfo.name, v.sellerInfo.location, v.sellerInfo.phone]
                  .filter(Boolean)
                  .join(" · ") || "Ni podatkov"}
              </p>
            </details>
          )}
          <details open={!!v}>
            <summary>Tehnični podatki, oprema in opis</summary>
            <div className="fields">
              {Object.entries(fields)
                .slice(2)
                .map(([k, l]) => (
                  <label key={k}>
                    {l}
                    <input name={k} defaultValue={String(v?.[k] ?? "")} />
                  </label>
                ))}
              <label>
                Cena s financiranjem (€)
                <input
                  inputMode="decimal"
                  name="financePrice"
                  defaultValue={v?.financePrice?.toLocaleString("sl-SI", {
                    maximumFractionDigits: 2,
                  })}
                />
              </label>
              {Object.entries(specs)
                .slice(4)
                .map(([k, l]) => (
                  <label key={k}>
                    {l}
                    <input name={k} defaultValue={v?.specs[k]} />
                  </label>
                ))}
              <label className="wide">
                Oprema, ločena z vejico
                <textarea
                  name="equipment"
                  defaultValue={v?.equipment.join(", ")}
                />
              </label>
              <label className="wide">
                Opis in navedbe prodajalca
                <textarea name="description" defaultValue={v?.description} />
              </label>
            </div>
          </details>
        </div>
        <footer>
          {error && <p role="alert">{error}</p>}
          <div className="row">
            {v && (
              <button
                type="button"
                className="danger"
                onClick={() => {
                  if (confirm("Izbrišem vozilo skupaj z evidenco stroškov?"))
                    void remove().catch((err) => setError(err.message));
                }}
              >
                Izbriši
              </button>
            )}
            <button type="button" className="end" onClick={close}>
              Prekliči
            </button>
            <button className="primary" disabled={busy}>
              Shrani vozilo
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
