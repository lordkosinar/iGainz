# iGainz

[![Testy](https://github.com/lordkosinar/iGainz/actions/workflows/test.yml/badge.svg)](https://github.com/lordkosinar/iGainz/actions/workflows/test.yml)

Osobný tréningový denník do mobilu s AI Koučom. Otvorí sa z plochy iPhonu ako bežná appka, funguje aj bez signálu a každý tréning ukladá do vlastnej databázy na Cloudflare.

**Appka beží na [igainz.lordsonly.fans](https://igainz.lordsonly.fans).** Je pre pár kamarátov, prihlasuje sa osobným kódom od správcu.

| Tréning | História | Progres |
|---|---|---|
| ![Dnešný tréning](docs/screenshots/trening.png) | ![História tréningov](docs/screenshots/historia.png) | ![Graf progresu](docs/screenshots/progres.png) |

_Snímky sú z lokálnej kópie s vymyslenými údajmi._

## Čo vie

- **Vlastný plán.** Zvolíš si, koľkokrát týždenne cvičíš, a poskladáš si toľko zameraní z 14 partií. Na výber je 151 cvikov.
- **Návrh ďalšieho tréningu.** Cviky sa opakujú, aby bol progres merateľný, a váhy sa odvíjajú od toho, čo si naposledy odcvičil.
- **AI Kouč.** Zostaví tréning, v chate vymení cvik aj počas cvičenia a po tréningu ho vyhodnotí. Je dobrovoľný. Keď je vypnutý alebo nedostupný, tréning zostaví appka podľa pevných pravidiel.
- **Offline.** Tréning sa najprv uloží v mobile a odošle sa, keď je signál. Opakované odoslanie ho nezdvojí.
- **Demo bez kódu.** Kto nemá kód, vyskúša si appku s náhodným tréningom. Demo beží celé v prehliadači, nič neodosiela, AI Kouč je v ňom vypnutý a po zatvorení sa zmaže.
- **Oddelené denníky.** Každý vidí len svoje tréningy, môže si ich stiahnuť alebo účet zmazať.

## Ako je to postavené

```text
iPhone (PWA)  ──►  Cloudflare Worker  ──►  D1 (SQLite)
public/            src/worker.js           db/schema.sql
                          │
                          └──►  OpenAI (len keď je AI Kouč zapnutý)
```

Appka je jeden HTML súbor bez frameworku a bez zostavovania. Worker poskytuje API a zároveň aj súbory appky, ktoré sú uložené v tabuľke `app_files`.

| Cesta | Čo v nej je |
|---|---|
| `public/` | Appka: `index.html`, service worker pre offline režim a ikony |
| `src/worker.js` | API, prihlásenie, správa účtov a AI Kouč |
| `db/schema.sql` | Tabuľky databázy |
| `scripts/build-files.mjs` | Prevedie `public/` na SQL pre tabuľku `app_files` |
| `scripts/create-admin.mjs` | Vytvorí prvý účet správcu |
| `test/` | Testy API nad databázou v pamäti |

## Spustenie na počítači

Treba [Node.js](https://nodejs.org) 22.13 alebo novší. Účet na Cloudflare netreba, databáza beží lokálne.

```bash
git clone https://github.com/lordkosinar/iGainz.git
cd iGainz
npm install
npm run dev
```

V druhom termináli vytvor účet správcu. Prihlasovací kód sa vypíše len raz.

```bash
node scripts/create-admin.mjs "Tvoje meno" > admin.sql
npx wrangler d1 execute igainz --local --file admin.sql
```

Appka je na adrese, ktorú vypíše `npm run dev`, zvyčajne `http://localhost:8787`. Zmeny v `src/` sa prejavia hneď, po zmene v `public/` spusti `npm run files:local`.

AI Kouč potrebuje OpenAI kľúč: skopíruj `.dev.vars.example` ako `.dev.vars` a doplň ho.

## Testy

```bash
npm test
```

Testy nepotrebujú inštaláciu závislostí ani internet. Na GitHube sa spúšťajú pri každej zmene v `main`.

## Nasadenie

Zmena v GitHube sa do bežiacej appky **neprenesie sama**. Nasadzuje sa príkazom:

```bash
npx wrangler login
npm run deploy
```

Príkaz spustí testy, nasadí Worker, pripojí k nemu doménu z `wrangler.jsonc` a nahrá súbory z `public/` do databázy. Účty, tréningy ani OpenAI kľúč nemení.

### Stará adresa

`app.igainz.workers.dev` používa ten istý Worker aj databázu a zatiaľ ostáva zapnutá. Prihlásenie, rozrobený tréning a neodoslané tréningy sú totiž uložené v mobile a patria k adrese. Appka na starej adrese preto ponúkne **Skopírovať prenos** a text z neho sa na novej adrese vloží namiesto kódu. Vypnúť ju (`"workers_dev": false`) sa dá, až keď sú presunutí všetci.

### Vlastná kópia

1. `npx wrangler d1 create igainz` a vypísané `database_id` vlož do `wrangler.jsonc`. Riadok `routes` zmaž alebo v ňom nastav vlastnú doménu.
2. `npm run db:remote` vytvorí tabuľky.
3. `npm run deploy` nasadí appku.
4. `node scripts/create-admin.mjs "Tvoje meno" > admin.sql` a `npx wrangler d1 execute igainz --remote --file admin.sql` vytvoria správcu.
5. Pre AI Kouča spusti `npx wrangler secret put OPENAI_API_KEY`.

Ďalším ľuďom vytvoríš kódy priamo v appke v Nastaveniach.

## Súkromie a bezpečnosť

- Osobné kódy, kľúče ani tréningy do repozitára nepatria. OpenAI kľúč je uložený ako secret na Cloudflare.
- V databáze je len odtlačok (SHA-256) náhodného prihlasovacieho kódu, nie kód samotný.
- So zapnutým AI Koučom sa do OpenAI posielajú posledné tréningy vrátane poznámok. Limit je 15 použití denne na osobu.
- AI Kouč nenahrádza lekára ani trénera.
