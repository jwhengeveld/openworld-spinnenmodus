# Waar dit vandaan komt

De slingerkern van [swingverse](https://github.com/earthtojake/swingverse), Copyright (c) 2026 Thompson Labs LLC, MIT (zie `LICENTIE-swingverse.txt`), stand 3760bcd. Alleen `src/game/motor.js` en `src/game/motion/`.

Wat hier anders is:

- `motion/body.js`: de straat ligt niet overal op dezelfde hoogte. `level(x, z, y)` zegt per plek hoe hoog de grond is, en binnen een gevel is dat het dak.
- `motion/hooks.js`: geen vaste laagste hoogte voor een aanhechtpunt.
- `motion/wind.js`: zonder de vaste kaart van hun stad.
- `motor.js`: geeft `ctx.level` door.

`../wereld.js` maakt van onze stad de dozen die de kern verwacht, op 2,5 keer de ware grootte: de kern is gemaakt voor hoge torens en onze huizen zijn laag.
