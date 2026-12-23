# Taktdropp

Ett musikspel. Färgade regndroppar faller i takt med musiken, och man trycker när de landar i hinken,
stöveln, vattenkannan eller koppen. Ju fler man fångar, desto finare blir vädret. Man kan inte förlora.

Tre svårighetsgrader: Duggregn (tre banor, bara på slagen), Regn och Ösregn (fyra banor, tätare droppar).
På dator spelar man med D, F, J och K eller piltangenterna.

## Filer

- `index.html`: spelet
- `latar.js`: listan med låtar, och de låtar som är gjorda i kod
- `latar/`: inspelade låtar
- `analys.js`: hittar takten i en låt och gör banan

## Lägga till en ljudfil

Lägg filen i mappen `latar/` och en rad i listan sist i `latar.js`:

```js
{id:'min-lat', namn:'Min låt', info:'Glad', av:'Vem som gjort den', fil:'latar/min-lat.mp3'}
```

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
