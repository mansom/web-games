# Webbspel

Små roliga spel i webbläsaren. Vanliga HTML-, CSS- och JS-filer, utan byggsteg och utan beroenden.

## Struktur
- `index.html` i roten är startsidan som länkar till projekten.
- Varje projekt ligger i en egen mapp med en egen `index.html`.
- Nytt projekt: lägg till ett kort på startsidan och en rad i tabellen i `README.md`.
- Sidan visas med GitHub Pages från `main` (roten).

## Kappys spelhörna (`kappy/`)
- Kapybaran Kappy ska vara med i alla spel.
- `kappy/shared.js` har det som spelen delar: Kappy-bilden, namn/inställningar och ljud.
  Använd den i nya spel i stället för att kopiera.
- Byt inte namn på nycklarna i localStorage, annars tappar spelarna sina framsteg.
- Kappy kan installeras som app (`manifest.webmanifest`, `sw.js`, `icons/`). Nya sidor i `kappy/` behöver
  samma `<link rel="manifest">`-rader i `<head>` och läggas till i `FILES` i `sw.js`.

## Surfplatta och mobil
- Allt ska fungera bra på iPad och mobil, med äldre Safari (iOS 16) som lägsta nivå.
  Undvik sådant som kom senare, till exempel CSS `light-dark()` och CSS-nesting.
- Lägg sidornas JavaScript i en funktion, `(function(){ 'use strict'; … })();`, inte i ett naket block `{ … }`.
  Safari på iOS 16 tappar bort variabler i block ("Can't find variable").
- Stora tryckytor, inga hover-beroenden, och ingen zoom vid dubbeltryck.
- Testa i iPad-storlek (stående och liggande) och i mobilstorlek innan du pushar.

## Text
- Texterna i spelen är på svenska och skrivna för barn.

## Commits
- Repot är publikt. Commit-meddelanden ska vara högst 2–3 ord, till exempel "Uppdaterade texter".
- Inga extra rader i commit-meddelanden (inga Co-Authored-By eller Claude-Session).
