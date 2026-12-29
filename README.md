# Adventspyramide

Eine Adventspyramide aus Holz, nach Fotos in [three.js](https://threejs.org) nachgebaut.

**Ansehen: https://krix.github.io/Adventspyramide/**

- Mit der Maus oder dem Finger drehen und zoomen.
- Auf ein Teelicht klicken, um es anzuzünden oder zu löschen. „Kerzen anzünden“ schaltet alle vier.
- „Drehung“ regelt das Tempo, „Raumlicht“ die Helligkeit im Zimmer.
- „Fotovergleich“ zeigt Originalfoto und gerendertes Bild mit einem Schieberegler übereinander.
- „Fotomodus“ berechnet ein Standbild mit Pathtracing. Dafür braucht es einen Browser mit WebGPU.

## Entwickeln

```
npm install
npm run dev
npm run build
```

`npm run build` legt die Seite in `dist/` ab und erzeugt zusätzlich `Adventspyramide.html`, eine einzelne Datei, die per Doppelklick läuft. Die veröffentlichte Seite liegt im Branch `gh-pages`.
