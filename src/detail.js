// Sparprofil für Handys und Tablets: weniger Dreiecke, kleinere Texturen, weniger Grafikspeicher
const P = new URLSearchParams(location.search).get('lite');
export const LITE = P !== null ? P !== '0' : matchMedia('(pointer: coarse)').matches;
export const seg = n => LITE ? Math.max(12, Math.round(n * .42)) : n;
