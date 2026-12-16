# Tehnična priloga · predlog za uskladitev

## Vmesnik in pravice

Za pilot prosimo za dokumentiran vmesnik s preizkusnimi identitetami, različico sheme, podatkom o poteku dovoljenja in možnostjo takojšnjega preklica. Naslovov storitev ne predpostavljamo. Skupni ključ v paketu razširitve ni primerna zaščita. Predlagamo kratkotrajno poverilnico z omejenimi pravicami po pravilih operaterja. Če je potreben posrednik, je treba pred pilotom ponovno potrditi arhitekturo in obvestilo o zasebnosti.

| Korak | Zahteva | Izid |
|---|---|---|
| Izbira | Dovoljena stran in klik, veljavno soglasje za zajem | Identifikator in izvirna povezava, preverjanje dvojnika |
| Predogled | En identifikator, dovoljena polja | Uporabnik potrdi omejen zapis z virom in časom |
| Osvežitev | Posebej izbrano vozilo ter pravica za spremljanje | Čas preverjanja, morebitna nova cena, izrecno stanje |
| Prekinitev | Preklic, potek ali izbris | Preklic opravil, odstranitev podatkov pod licenco |

Enote določimo skupaj. Predlagamo celo število kilometrov, zneske v centih EUR, letnik kot štirimestno število in čas UTC. Neznana vrednost ostane prazna. Pogojno ceno hranimo posebej. Stanje »prodano« zahteva izrecno potrditev. Neznana shema ali manjkajoča identiteta ustavi obdelavo brez nadomestnega branja spletne strani.

## Sprejem

Pred povezavo uskladimo dovoljene izvore in dovoljenja brskalnika, potrdimo primere uspeha, podvajanja, omejitve, preklica in izbrisa ter določimo skrbnika na vsaki strani. Preizkus trenutne različice uporablja samo [izmišljene odgovore](../integration/DATA_CONTRACT.md). Koda za povezavo, spletni gumbi in strežniški naslov niso del kandidata.
