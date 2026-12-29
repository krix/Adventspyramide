// Fotovergleich: Originalfoto und vorgerechnetes Bild mit Schieberegler (läuft auch ohne WebGPU)
const $ = s => document.querySelector(s), SRC = { 1: ['./vergleich/foto1.jpg', './vergleich/render1.jpg'], 2: ['./vergleich/foto2.jpg', './vergleich/render2.jpg'] };
const pick = n => { $('#cf').src = SRC[n][0]; $('#cr').src = SRC[n][1]; document.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === String(n)))); };
const move = v => { $('#cx').value = v; $('#box').style.setProperty('--x', v + '%'); };
const close = () => { document.body.classList.remove('cmp'); $('#compare').focus(); };
$('#compare').onclick = () => { dispatchEvent(new Event('vergleich')); document.body.classList.add('cmp'); if (!$('#cf').src) pick(1); $('#cx').focus(); };
$('#cx').oninput = e => move(e.target.value); const at = e => { const r = $('#box').getBoundingClientRect(); move(Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100))); };
$('#cx').addEventListener('pointerdown', e => { e.preventDefault(); $('#cx').focus(); $('#cx').setPointerCapture(e.pointerId); at(e); }); $('#cx').addEventListener('pointermove', e => { if (e.buttons) at(e); });
document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => pick(b.dataset.c)); $('#cmpx').onclick = close; addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('cmp')) close(); });
