# Taktdropp

Ett musikspel. Färgade regndroppar faller i takt med musiken, och man trycker när de når linjen lite under
mitten av skärmen. Då faller de ner i burken eller hinken. Ju fler man fångar, desto finare blir vädret.
Man kan inte förlora.

**Spela melodin** är som ett piano. Sex glasburkar har varsin ton, låga till vänster och höga till höger.
Kompet spelar av sig själv, men melodin hörs när man trycker. Långa toner håller man kvar.

**Spela med i musiken** är inspelade låtar och egna ljudfiler. Där räknar spelet ut banan genom att lyssna på låten.

## Poäng

- "Mitt i!" ger 10 poäng, lite tidigt eller sent ger 5.
- Långa toner ger 10 poäng i sekunden så länge man håller, och 10 till om man håller ut.
- Många i rad gör allt värt mer: ×2 efter 10, ×3 efter 20 och ×4 efter 30.
- Glittrande droppar ger dubbelt. Tar man alla i en glittersvit blir det stjärnregn och 100 poäng extra.
- Rekordet sparas i webbläsaren för varje låt och svårighetsgrad.

## Svårighetsgrader

Tre stycken: Duggregn (lugnast, färre droppar), Regn och Ösregn (tätast, ibland två droppar samtidigt).
På dator spelar man med S, D, F, J, K och L i pianolåtarna, och med D, F, J och K i de andra.

## Filer

- `index.html`: spelet
- `latar.js`: listan med låtar, och de låtar som är gjorda i kod
- `latar/`: inspelade låtar
- `analys.js`: hittar takten i en låt och gör banan
- `manifest.webmanifest`, `sw.js`, `icons/`: gör att spelet kan läggas på hemskärmen och spelas utan internet

## Lägga till en ljudfil

Lägg filen i mappen `latar/` och en rad i listan sist i `latar.js`:

```js
{id:'min-lat', namn:'Min låt', info:'Glad', av:'Vem som gjort den', fil:'latar/min-lat.mp3'}
```

Lägg också till filen i `FILES` i `sw.js`, så att den fungerar utan internet.

Banan görs av sig själv när låten spelas. Använd bara låtar med fri licens (CC0 eller CC BY), och skriv upp dem här:

| Låt | Av | Licens | Länk |
|---|---|---|---|
| Sing Along with Jim | Kevin MacLeod (incompetech.com) | [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/) | [incompetech.com](https://incompetech.com/music/royalty-free/music.html) |
| Cheery Monday | Kevin MacLeod (incompetech.com) | [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/) | [incompetech.com](https://incompetech.com/music/royalty-free/music.html) |
| Fluffing a Duck | Kevin MacLeod (incompetech.com) | [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/) | [incompetech.com](https://incompetech.com/music/royalty-free/music.html) |
| Move Forward | Kevin MacLeod (incompetech.com) | [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/) | [incompetech.com](https://incompetech.com/music/royalty-free/music.html) |

Filerna är omkodade till 128 kbit/s för att gå snabbare att hämta.

Med knappen **Egen låt** kan man spela till en ljudfil från sin egen enhet. Den laddas inte upp någonstans.

**Ställ in takten** behövs om ljudet är sent, till exempel med en Bluetooth-högtalare.
