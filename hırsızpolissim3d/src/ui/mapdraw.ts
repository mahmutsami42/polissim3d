import type { Hud } from '../game/store';
import { mapInfo } from '../game/engine/engine';

export function drawMap(c: CanvasRenderingContext2D, size: number, hud: Hud, labels: boolean) {
  const s = size / 210, o = 105;
  const X = (x: number) => (x + o) * s, Y = (z: number) => (z + o) * s;
  c.fillStyle = '#1f2a24'; c.fillRect(0, 0, size, size);
  // bloklar
  c.fillStyle = '#394450';
  for (const cx of [-45, 45]) for (const cz of [-45, 45]) c.fillRect(X(cx - 39), Y(cz - 39), 78 * s, 78 * s);
  // yollar
  c.fillStyle = '#12151a';
  for (const r of [-90, 0, 90]) { c.fillRect(X(-100), Y(r - 6), 200 * s, 12 * s); c.fillRect(X(r - 6), Y(-100), 12 * s, 200 * s); }
  c.strokeStyle = '#e2b53a'; c.lineWidth = 1; c.setLineDash([6, 6]);
  for (const r of [-90, 0, 90]) { c.beginPath(); c.moveTo(X(-100), Y(r)); c.lineTo(X(100), Y(r)); c.stroke(); c.beginPath(); c.moveTo(X(r), Y(-100)); c.lineTo(X(r), Y(100)); c.stroke(); }
  c.setLineDash([]);
  // yerler
  c.font = `${Math.max(9, size / 44)}px sans-serif`; c.textAlign = 'center';
  for (const sh of mapInfo.shops) {
    const col = sh.id === 'station' ? '#1d4ed8' : sh.id === 'park' ? '#2f7d32' : sh.id === 'otopark' ? '#52525b' : sh.id === 'ev' ? '#9d174d' : '#b45309';
    c.fillStyle = col; c.globalAlpha = 0.85;
    c.fillRect(X(sh.x - sh.w / 2), Y(sh.z - sh.d / 2), sh.w * s, sh.d * s);
    c.globalAlpha = 1;
    if (labels && sh.id !== 'parkkul' && sh.id !== 'otokul') { c.fillStyle = '#fff'; c.fillText(sh.name, X(sh.x), Y(sh.z) + 3); }
  }
  // rota
  if (hud.route.length > 1) {
    c.strokeStyle = '#22d3ee'; c.lineWidth = Math.max(2, size / 90); c.setLineDash([8, 5]);
    c.beginPath(); hud.route.forEach(([x, z], i) => (i ? c.lineTo(X(x), Y(z)) : c.moveTo(X(x), Y(z)))); c.stroke(); c.setLineDash([]);
  }
  if (hud.tx !== null && hud.tz !== null) {
    const pulse = 1 + Math.sin(performance.now() / 250) * 0.25;
    c.fillStyle = '#facc15'; c.strokeStyle = '#000'; c.lineWidth = 2;
    c.beginPath(); c.arc(X(hud.tx), Y(hud.tz), (size / 40) * pulse, 0, 7); c.fill(); c.stroke();
  }
  // oyuncu
  c.save(); c.translate(X(hud.px), Y(hud.pz)); c.rotate(hud.yaw);
  c.fillStyle = '#ffffff'; c.strokeStyle = '#000'; c.lineWidth = 2;
  const a = size / 34;
  c.beginPath(); c.moveTo(0, -a); c.lineTo(a * 0.75, a * 0.8); c.lineTo(0, a * 0.4); c.lineTo(-a * 0.75, a * 0.8); c.closePath(); c.fill(); c.stroke();
  c.restore();
  c.strokeStyle = '#64748b'; c.lineWidth = 2; c.strokeRect(0, 0, size, size);
  if (labels) { c.fillStyle = '#e2e8f0'; c.font = `bold ${size / 36}px sans-serif`; c.fillText('K', size / 2, size / 36 + 2); }
}
