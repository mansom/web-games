# Taktdropp

Ett musikspel. Färgade regndroppar faller i takt med musiken, och man trycker när de landar i hinken,
stöveln, vattenkannan eller koppen. Ju fler man fångar, desto finare blir vädret. Man kan inte förlora.

Tre svårighetsgrader: Duggregn (tre banor, bara på slagen), Regn och Ösregn (fyra banor, tätare droppar).
På dator spelar man med D, F, J och K eller piltangenterna.

## Filer

- `index.html`: spelet
- `latar.js`: låtarna, gjorda i kod (inga ljudfiler)
- `analys.js`: hittar takten i en låt och gör banan

## Lägga till en ljudfil

Lägg filen i mappen `latar/` och en rad i listan sist i `latar.js`:

```js
{id:'min-lat', namn:'Min låt', info:'Glad', fil:'latar/min-lat.mp3'}
```

Banan görs av sig själv när låten spelas. Använd bara låtar med fri licens (CC0 eller CC BY), och skriv upp dem här:

| Låt | Av | Licens | Länk |
|---|---|---|---|

Med knappen **Egen låt** kan man spela till en ljudfil från sin egen enhet. Den laddas inte upp någonstans.

**Ställ in takten** behövs om ljudet är sent, till exempel med en Bluetooth-högtalare.
