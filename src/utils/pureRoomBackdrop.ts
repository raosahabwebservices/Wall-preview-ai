/**
 * Pure Architectural Empty Room Generator
 * Creates an ultra-clean, high-resolution bare room with:
 * - 68% vertical architectural feature wall with subtle texture & top spotlight
 * - 32% natural wooden plank floor in perspective (zero furniture, zero scenery)
 * Exactly matching the minimalist studio room style requested by the user.
 */

let cachedRoomDataUrl: string | null = null;

export function getPureBareWallRoomUrl(): string {
  if (cachedRoomDataUrl) {
    return cachedRoomDataUrl;
  }

  // Create an offscreen canvas to render the pure empty room
  if (typeof document === 'undefined') {
    return '';
  }

  const width = 1600;
  const height = 1100;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const wallH = Math.round(height * 0.68);
  const floorH = height - wallH;

  // 1. WALL BACKDROP: Warm architectural vertical wood / panel wall
  // Base warm wood tone gradient
  const wallGrad = ctx.createLinearGradient(0, 0, 0, wallH);
  wallGrad.addColorStop(0, '#3d2516');
  wallGrad.addColorStop(0.25, '#6a4328');
  wallGrad.addColorStop(0.55, '#7a4e2f');
  wallGrad.addColorStop(0.85, '#5c371f');
  wallGrad.addColorStop(1, '#3b2213');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, width, wallH);

  // Vertical wood grain lines
  ctx.save();
  for (let x = 0; x < width; x += 1.5) {
    const grainAlpha = 0.04 + Math.sin(x * 0.12) * 0.03 + (Math.random() * 0.05);
    ctx.strokeStyle = Math.random() > 0.45 ? `rgba(255, 230, 200, ${grainAlpha})` : `rgba(20, 10, 5, ${grainAlpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (Math.random() - 0.5) * 2, wallH);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle vertical panel grooves
  ctx.save();
  const panelStep = 45;
  for (let px = panelStep; px < width; px += panelStep) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, wallH);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 1.5, 0);
    ctx.lineTo(px + 1.5, wallH);
    ctx.stroke();
  }
  ctx.restore();

  // Warm overhead spotlight wash on wall
  const spotGrad = ctx.createRadialGradient(width / 2, -50, 50, width / 2, wallH * 0.45, width * 0.7);
  spotGrad.addColorStop(0, 'rgba(255, 220, 170, 0.35)');
  spotGrad.addColorStop(0.4, 'rgba(255, 200, 140, 0.15)');
  spotGrad.addColorStop(0.8, 'rgba(0, 0, 0, 0.2)');
  spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, width, wallH);

  // Vignette left & right edges of the wall
  const edgeGrad = ctx.createLinearGradient(0, 0, width, 0);
  edgeGrad.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
  edgeGrad.addColorStop(0.12, 'rgba(0, 0, 0, 0)');
  edgeGrad.addColorStop(0.88, 'rgba(0, 0, 0, 0)');
  edgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, width, wallH);

  // 2. WALL-TO-FLOOR JUNCTION (Baseboard & Contact Shadow)
  ctx.fillStyle = '#1c1008';
  ctx.fillRect(0, wallH - 10, width, 10);

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, wallH);
  ctx.lineTo(width, wallH);
  ctx.stroke();

  // Contact shadow on the floor near wall
  const floorShadow = ctx.createLinearGradient(0, wallH, 0, wallH + 45);
  floorShadow.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  floorShadow.addColorStop(0.5, 'rgba(0, 0, 0, 0.25)');
  floorShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = floorShadow;
  ctx.fillRect(0, wallH, width, 45);

  // 3. FLOOR: Perspective Wooden Planks
  // Base wood floor tone
  const floorGrad = ctx.createLinearGradient(0, wallH, 0, height);
  floorGrad.addColorStop(0, '#785b46');
  floorGrad.addColorStop(0.4, '#a28065');
  floorGrad.addColorStop(0.8, '#bfa084');
  floorGrad.addColorStop(1, '#cbb096');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, wallH, width, floorH);

  // Draw perspective floor planks converging towards wall center horizon
  ctx.save();
  const vanishingY = wallH - 200;
  const vanishingX = width / 2;
  const numPlanks = 36;

  // Perspective floor seam lines
  for (let i = 0; i <= numPlanks; i++) {
    const bottomX = (width / numPlanks) * i;
    // Calculate wall junction X based on vanishing point
    const factor = (wallH - vanishingY) / (height - vanishingY);
    const topX = vanishingX + (bottomX - vanishingX) * factor;

    // Plank gap shadow
    ctx.strokeStyle = 'rgba(40, 25, 15, 0.55)';
    ctx.lineWidth = 1.5 + (i % 2 === 0 ? 0.5 : 0);
    ctx.beginPath();
    ctx.moveTo(topX, wallH);
    ctx.lineTo(bottomX, height);
    ctx.stroke();

    // Plank edge highlight
    ctx.strokeStyle = 'rgba(255, 245, 230, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(topX + 1, wallH);
    ctx.lineTo(bottomX + 1, height);
    ctx.stroke();
  }

  // Horizontal wood plank staggered seams
  const hSeams = [wallH + 50, wallH + 120, wallH + 210, wallH + 310];
  ctx.strokeStyle = 'rgba(45, 30, 18, 0.4)';
  ctx.lineWidth = 1;
  hSeams.forEach((hy) => {
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(width, hy);
    ctx.stroke();
  });

  // Floor ambient reflection / lighting sheen
  const floorSheen = ctx.createRadialGradient(width / 2, wallH, 10, width / 2, height * 0.85, width * 0.6);
  floorSheen.addColorStop(0, 'rgba(255, 235, 205, 0.22)');
  floorSheen.addColorStop(0.5, 'rgba(255, 220, 180, 0.08)');
  floorSheen.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
  ctx.fillStyle = floorSheen;
  ctx.fillRect(0, wallH, width, floorH);

  ctx.restore();

  cachedRoomDataUrl = canvas.toDataURL('image/jpeg', 0.95);
  return cachedRoomDataUrl;
}
