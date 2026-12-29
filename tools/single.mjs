// Baut dist/ zu einer einzigen HTML-Datei zusammen (läuft per Doppelklick)
import fs from 'node:fs';
let h = fs.readFileSync('dist/index.html', 'utf8'); const m = h.match(/<script[^>]*src="\.\/(assets\/[^"]+)"[^>]*><\/script>/); let js = fs.readFileSync('dist/' + m[1], 'utf8');
for (const f of ['table.jpg', 'table_bump.jpg', 'table_s.jpg', 'table_bump_s.jpg']) { const n = './tex/' + f; if (!js.includes(n)) throw Error(f); js = js.replaceAll(n, 'data:image/jpeg;base64,' + fs.readFileSync('public/tex/' + f).toString('base64')); }
for (const f of ['foto1', 'foto2', 'render1', 'render2']) { const n = `./vergleich/${f}.jpg`; if (!js.includes(n)) throw Error(f); js = js.replaceAll(n, 'data:image/jpeg;base64,' + fs.readFileSync(`public/vergleich/${f}.jpg`).toString('base64')); }
h = h.replace(m[0], '').replace(/<link rel="modulepreload"[^>]*>/g, '').replace('</body>', () => '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script></body>');
fs.writeFileSync('Adventspyramide.html', h); console.log((h.length / 1e6).toFixed(1) + ' MB');
