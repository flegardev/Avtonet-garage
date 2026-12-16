# AvtoNetGaraža · Zasebnost

FlegarDev · 14. december 2026

Spodnja pravila veljajo za preizkusno različico 2.0.0. Če uporabljate različico 1.2.0 iz spletne trgovine Chrome, preberite ločeni razdelek o različici 1.2.0 na koncu te strani.

Chrome Web Store users of 1.2.0 can find the applicable policy under “AvtoNetGaraža 1.2.0” below. The 2.0.0 candidate policy applies only to the 2.0.0 build.

## AvtoNetGaraža 2.0.0 · Preizkusna različica

## Katere podatke uporablja razširitev?

V svoj izbor lahko vnesete podatke o vozilu, VIN, povezavo, opis, fotografijo in cene. Shranite lahko tudi priljubljena vozila, mape, oznake, zapiske, vprašanja za prodajalca, dokazila, preglede in ocene popravil. Dnevnik lastništva vključuje stroške, kilometre, datume in servisne opomnike. Razširitev hrani še vaše nastavitve, predloge vozil, izbor za primerjavo in obvestila. V starejših zapisih ali varnostnih kopijah so lahko tudi kontaktni podatki prodajalca in naslovi slik.

Podatki so namenjeni organizaciji nakupa, primerjavi, izračunu stroškov in spremljanju lastništva. Če vklopite beleženje ogledov, se shrani čas ogleda vozila v razširitvi. Razširitev ne bere zgodovine brskalnika.

## Kje so podatki?

Podatki ostanejo v lokalnem profilu brskalnika v chrome.storage.local. Za hiter prikaz razširitev shrani tudi povzetek z do tremi nazadnje dodanimi vozili, njihovimi oznakami, nazivi in cenami, številom vozil in izbranih primerjav, temo ter podatkom o neprebranih obvestilih ali datumu zadnjega vnosa. Vsakdo z dostopom do profila lahko vidi shranjene podatke.

Če pri dodajanju novega vozila izrecno shranite osnutek, se ta za posamezen zavihek začasno shrani v chrome.storage.session. Lahko vsebuje zasebne zapiske. Fotografija se v osnutek ne shrani. S ponastavitvijo izbrišete tudi osnutke. Ko se seja brskalnika konča, osnutki niso več na voljo. Izvoz vključuje le shranjene zapise.

Razširitev ne zahteva računa. Ne prodaja podatkov, ne uporablja analitike in jih ne pošilja razvijalcu. Oglasov ne bere in ne osvežuje v ozadju. Stare povezave do slik se ne nalagajo. Opozorila so vidna v razširitvi. Pri odpiranju zunanje povezave v brskalniku veljajo pravila ciljnega spletnega mesta.

## Kako upravljate podatke?

V nastavitvah lahko izvozite celotno varnostno kopijo JSON ali izbrane podatke vseh vozil v CSV. Datoteka CSV vsebuje tudi vaše zapiske za nakup. Preden jo delite z drugimi, preverite vsebino in odstranite zasebne podatke. Uvoz datotek poteka lokalno. Odprite samo datoteke iz zaupanja vrednih virov. Zapisi ostanejo v profilu do izbrisa, ponastavitve ali odstranitve razširitve. Izbris vozila ne odstrani nujno preteklih obvestil. Za odstranitev vseh zapisov uporabite ponastavitev.

Izvoz ni šifriran. Hranite ga na varnem. Ponastavitev ne izbriše prenesenih datotek, natisnjenih primerjav ali besedila, ki ga kopirate v odložišče. Sporočila prodajalcu pošljete sami.

## Vprašanja

Obrnite se na FlegarDev prek podpore za AvtoNetGaraža v spletni trgovini Chrome. Sporočilu ne prilagajte zasebnih zapisov ali varnostne kopije.

## AvtoNetGaraža 1.2.0 · Chrome Web Store

The original English policy below applies while you use version 1.2.0. It is reproduced from the 1.2.0 repository as of 14 December 2026, including the original revision date and historical note. The candidate policy above does not change the behavior of your installed version.

# Privacy Policy for AvtoNetGaraza

Last updated: April 11, 2026

AvtoNetGaraza is a Chrome extension for saving vehicle listings from avto.net, monitoring price changes, and showing notifications about saved listings.

## What data the extension accesses

The extension only works on `avto.net` pages selected in the extension manifest.

When you choose to save a vehicle listing, the extension may access and store:

- listing title
- listing URL
- listing price and detected price changes
- listing status, such as active, sold, or removed
- listing images
- listing description and vehicle specifications shown on the page
- seller information shown on the listing page
- folders, settings, and notification history created inside the extension
- personal buying notes, checklist selections, manual ownership expenses and service dates

## How data is used

The data is used only to provide the extension's core features:

- saving vehicle listings into your local garage
- organizing saved vehicles into folders
- checking saved avto.net listings for price or status changes
- showing local Chrome notifications about relevant changes

## Storage and transfer

- Data is stored locally in your browser using `chrome.storage.local`.
- The extension does not require account creation or sign-in.
- The extension does not sell user data.
- The extension does not transfer user data to third parties for advertising or marketing.
- The extension does not use user data for creditworthiness, lending, or data brokerage purposes.

## Network access

The extension may request pages from `avto.net` in order to check saved listings for updates. This access is limited to the extension's declared host permissions for `*://*.avto.net/*`.

The extension does not load remote code. All executable code is packaged with the extension.

## Notifications

If notifications are enabled, the extension may show local browser notifications when:

- a saved listing price changes
- a saved listing is marked sold
- a saved listing is removed
- a vehicle is saved to the garage

## Your choices

You can:

- remove saved vehicles at any time
- clear notifications inside the extension
- disable notifications in the extension settings
- export or clear local extension data from the extension settings
- uninstall the extension to stop all future access and monitoring

## Contact

If you have questions about this privacy policy, contact the developer through the Chrome Web Store support channel listed for the extension.

## Candidate 1.1.0
Ownership notes, expenses and service dates are stored locally under ag_ownership and included in JSON export. Listing checks access saved avto.net URLs; image requests may reach the original image hosts. No valuation data service or tracking backend is added.
