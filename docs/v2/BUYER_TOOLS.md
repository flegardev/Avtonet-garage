# Od izbire do lastništva

## Primerjava

V razdelku Moj izbor označite od dve do štiri vozila ali jih dodajte neposredno v Primerjavi. Označene vrstice pomenijo, da se zapisi razlikujejo. Razlika lahko izhaja iz različnih zapisov merskih enot ali manjkajočega podatka. Razlika od najnižje cene uporablja le vnesene oglaševane cene izbranih vozil. Črtica označuje neznan podatek. Seznama udobja in varnosti uporabljata ključne besede iz vnesene opreme. Odsotnost navedbe ne potrjuje odsotnosti funkcije.

Z utežmi 0–3 določite vrstni red skupin za trenutni pogled. Nič skrije skupino. Primerjava vozilom ne dodeli skupne ocene. Za premikanje po široki tabeli jo izberite s Tab in uporabite puščice. Natisnete lahko filtrirano primerjavo. Pred deljenjem izključite zasebne skupine ali preverite predogled. V tabeli so lahko prikazani zapiski in dokazila.

## Stroški lastništva

Za vsako vozilo posebej izberite **Stroški lastništva**, prilagodite predpostavke in shranite izračun. Pri primerjanju uporabite enako predvideno letno razdaljo. Vrednosti se po spremembi oglasa ne osvežijo samodejno. Tako lahko primerjate dogovorjeni nakupni ceni tudi po poznejši spremembi oglasa.

- Začetna razdalja 15.000 km na leto je zgolj primer. Nakupna cena privzeto sledi vneseni ceni vozila. Druge postavke so sprva nič. Za uporabno oceno vnesite lastne predpostavke, tudi stroške, ki nastanejo redkeje kot enkrat na leto, preračunane na letno povprečje.
- Letni tekoči stroški vključujejo energijo in vsoto osmih letnih izdatkov. Energija znaša `km / 100 × (l/100 km × €/l + kWh/100 km × €/kWh)`. Pri priključnem hibridu vpišite povprečno porabo obeh virov na celotni poti.
- Primer za preizkus izračuna pri 10.000 km letno, 4 l po 1,55 €, 10 kWh po 0,20 € na 100 km in 700 € drugih stroškov na leto da 1.520 € letnih tekočih stroškov.
- Gotovinski nakup pomeni nič obrokov, nič pologa in nič obresti. Pri financiranju velja enaka mesečna anuiteta, mesečna obrestna mera je nominalna letna mera deljena z 12. Model izključuje provizije in končni odkup. Denarni tok loči začetni izdatek od obrokov ter sprotnih stroškov.
- Ekonomski strošek v 3 ali 5 letih vključuje tekoče stroške, obresti do konca izbranega obdobja in izgubo vrednosti. Padec vrednosti se vsako leto obračuna od preostanka po vaši predpostavki. Glavnica se v ekonomski strošek ne prišteje znova. Mesečno povprečje in cena na kilometer temeljita na petih letih. Pri nič kilometrih je cena na kilometer nedoločena.

## Pregled vozila

Ob ogledu zabeležite izid, opombe in predvideni strošek po posameznih sklopih. Po potrebi dodajte lastno postavko. Vnesite ciljno ceno in skupni proračun. Opozorilo upošteva vsoto ciljne cene in vseh vpisanih takojšnjih del. Vaša pogajalska izhodišča ostanejo ločena od predloge sporočila.

Po urejanju vprašanj izberite **Obnovi osnutek iz vprašanj**. Preverite končno besedilo in izberite **Shrani pregled**. Shrani se osnutek, ločeno polje predlaganih vprašanj pa se ob ponovnem odprtju znova izpelje iz oglasa. Kopiranje prenese izbrano besedilo v sistemsko odložišče. Razširitev ne pošlje sporočila.

## Moja garaža

Vozilo označite kot kupljeno. Vnesite dogodek vrste Nakup z datumom in dejanskim zneskom. Datum in znesek se ne sklepata iz oglasa. Zapis vrste Števec brez zneska je namenjen samostojnemu beleženju kilometrov. Gorivo in polnjenje podpirata količino v litrih oziroma kWh. Leto izberite nad prikazom izdatkov po mesecih. Seštevki vključujejo vse izdatke, tudi nakup in stroške iz prejšnjih različic.

Naslednji servis ima samostojen datum. Za dodatne enkratne roke dodajte poimenovane opomnike. Opomniki so vidni v garaži. Po opravilu zaključite opomnik in po potrebi dodajte nov rok. Izvoz dnevnika JSON pokriva izbrano vozilo. Za obnovitev celotne garaže uporabite varnostno kopijo iz Nastavitev.

## Meje izdelka in preverjanje

[Auto Life Logger](https://github.com/flegardev/Auto-life-logger#readme) je po pregledu README 14. decembra 2026 namenjen pregledu spletne aktivnosti in zbranosti. AvtoNetGaraža ostaja pri ročno izbranih vozilih in stroških posameznega vozila. Dnevnik ne potrebuje dostopa do zgodovine brskanja ali podatkov druge razširitve.

Preverjanje iz imenika extension je potekalo z `npm test -- tests/cost.test.ts tests/draft.test.ts`. Vseh 16 preizkusov je uspelo. Primeri so sintetični. Dodatno so bili štirje pogledi preizkušeni v začasni lokalni strani Vite s Playwrightom in Chromiumom, z nadomestnim shranjevanjem v pomnilnik. Uspeli so shranjevanje financiranja, ocena zunanjosti, vnos polnjenja, servisni opomnik in filter razlik. Pri širinah 360, 800 in 1.440 px širina dokumenta ni presegla okna. Pri emulaciji tiskanja je bila primerjava vidna in obrazec stroškov skrit. Ločen preizkus komponent ne dokazuje delovanja celotne razširitve ali pravilnosti natisnjene strani.

