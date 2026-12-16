# Slovenian buyer review and participant plan

## Internal walkthroughs

These are engineering observations based on the packaged journeys and design review. No participant feedback is represented.

| Task | Friction observed and change | Remaining question |
|---|---|---|
| A · Three family cars | Entering each specification repeatedly was slow. A Škoda, VW and Toyota now reach comparison through keyboard entry and a two-row CSV. Reusable templates and cloning omit private history. Bulk priorities can be undone. | Can a first-time user distinguish comparing from selecting for bulk edits? |
| B · BMW estate | A statement about maintenance cannot establish repair cost. Separate seller wording from buyer evidence, record service documents and ask about exclusions. Use personal repair estimates only. | Does the user confuse completeness with condition? |
| C · Fixed monthly budget | A five-year average can conceal a larger current instalment. The temporary budget field shows headroom or excess during repayment. Example at €1,600 annual running costs and €331.46 instalment, €450 leaves a shortfall of about €14.79. Upfront payment is separate. | Test comprehension with irregular expenses and partially filled assumptions. |
| D · Inspection | Rewriting questions and losing edits between windows were risks. Use contextual questions, save an inspection outcome and keep an editable seller draft. No message is sent. | Check long-form use and paper report readability. |
| E · Annual expenses | Monthly and lifetime amounts need clear time boundaries. Use a dated expense, filter by year and check the monthly chart and odometer. | Is it clear that missing months imply missing entries? |
| F · Upgrading 1.2.0 | Legacy records survive a restart, but familiar site controls are gone. Document backup, source change, local price observations and recovery before rollout. | Can users find export without uninstalling the old version? |

## Five-person protocol · pending

Recruit five Slovenian-speaking adults with consent. Include a first-time family buyer, someone considering a premium used vehicle, a budget-constrained buyer, an owner who manages expenses and a 1.x user. Include a keyboard or assistive technology user where possible. Give everyone a disposable offline test profile with fictional data, local photos and a synthetic backup. Never request real VINs, seller contacts or browser history.

Allow 45 minutes each. Explain withdrawal and optional recording in Slovenian, collect consent separately and assign P1–P5. Start with a blank profile. Rotate A–E starting position by participant. Finish with F on a seeded profile. Offer no hints for the first two minutes of a task. Record any assistance and stop on potential data loss.

1. »V izbor dodajte tri družinska vozila in pokažite, kateri podatki manjkajo.«
2. »Kaj bi pred ogledom BMW-ja še želeli preveriti in zakaj?«
3. »Za vozilo imate 450 € na mesec. Koliko potrebujete ob nakupu in koliko med odplačevanjem?«
4. »Pripravite vprašanja in shranite ugotovitev z ogleda. Kaj se je poslalo prodajalcu?«
5. »Vnesite strošek servisa in poiščite vsoto za izbrano leto.«
6. »Pred posodobitvijo zavarujte podatke. Po njej preverite zapiske in pojasnite, kako se spremeni cena.«

Record task, time, wrong turns, independent/assisted/failed, data retained, explanation accuracy, ease 1–7 and optional verbatim comment. Debrief on privacy, shortcuts and trust. Report small-sample counts only. Proposed retest triggers are any data loss or privacy misconception and fewer than four independent completions per task. Delete disposable profiles after each session. Store de-identified notes separately from consent and set a retention date before recruiting.
