# Ancilla Domini

A climb through the great organs of the world, drawn like an old engraving.

**https://grvvtyy.github.io/ancilla-domini/**

![A man with a lantern walks in front of a low sun, under the title Ancilla Domini](share.jpg)

A man walks along a road. The world tips over, the road stands up, and it turns out to be an organ pipe. Above him are eight organ lofts, most with a filmed concert, and a calendar of the next live streams.

*Ancilla Domini*, servant of the Lord, is one of the old names of the organ.

## Run it

There is no build step. Serve the folder with any static server, for example `python3 -m http.server`, and open it in a browser with WebGL 2.

## Change it

- `data.js`: the organs, the concerts and the live streams. Add a stream there and it appears in the calendar.
- `scene.js`: the 3D world and its engraving shaders.
- `sound.js`: the organ, synthesised in the browser.
- `app.js`: the climb, the captions and the dialogs.

## Credits

- Idea and art direction: [grvvtyy](https://github.com/grvvtyy). Code written with Claude.
- [three.js](https://threejs.org), MIT licence.
- Typefaces: Manufacturing Consent and IM Fell French Canon, SIL Open Font Licence. The licences are in `fonts/`.
- Music: J. S. Bach, *Herzlich tut mich verlangen*, BWV 727, from a public domain score of the [Mutopia Project](https://www.mutopiaproject.org).
- Concert videos belong to the churches, musicians and channels that publish them, and are played through YouTube.
