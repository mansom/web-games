# Webbspel

Små spel som fungerar direkt i webbläsaren, också på iPad (Safari på iOS 16 och nyare).
Inga byggsteg och inga beroenden: varje projekt är vanliga HTML- och JS-filer i en egen mapp.

| Mapp | Vad |
|---|---|
| [`kappy/`](kappy/) | **Kappys spelhörna**: Fruktpusslet och Pizzabageriet, med kapybaran Kappy |

`index.html` i roten är en startsida som länkar till projekten.

## Köra lokalt

Öppna `index.html` i en webbläsare, eller starta en enkel webbserver i mappen:

```bash
python3 -m http.server 8000
```

och gå till http://localhost:8000.

## Nytt projekt

Lägg det i en egen mapp med en `index.html`, och lägg till en länk på startsidan och i tabellen ovan.
