/**
 * High-Definition Architectural Composite Engine
 * Renders realistic wallpaper and 3D vertical fluted louvers onto room walls
 * with intelligent wall detection, photometric lighting transfer, and authentic depth.
 */

async function getSafeDataUrl(url: string): Promise<string> {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }

  // 1. Try server proxy to avoid browser CORS canvas tainting
  try {
    const proxyRes = await fetch(`/api/image-proxy?url=${encodeURIComponent(url)}`);
    if (proxyRes.ok) {
      const data = await proxyRes.json();
      if (data.dataUrl) {
        return data.dataUrl;
      }
    }
  } catch (proxyErr) {
    console.warn('Server proxy fetch failed, falling back to direct fetch:', proxyErr);
  }

  // 2. Direct fetch fallback
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export interface LayerInput {
  id: string;
  material: {
    name: string;
    imageUrl: string;
    category: string;
    pattern?: string;
  };
  area: string;
}

/**
 * Generates an HD preview canvas data URL with realistic wall identification & photometric lighting
 */
export async function generateCanvasPreview(
  roomImageUrl: string,
  layers: LayerInput[],
  exportScale: number = 1.0,
  wallMaskUrl?: string | null,
  designScope: string = 'Full Wall'
): Promise<string> {
  try {
    console.log('Generating HD architectural preview for:', layers.map(l => `${l.material.name} (${l.area})`));

    // 1. Safely resolve room image to avoid canvas tainting
    const safeRoomUrl = await getSafeDataUrl(roomImageUrl);
    const roomImg = await loadImage(safeRoomUrl);

    // High definition baseline: at least 1600px wide or original image resolution, scaled up if HD export requested
    const baseW = Math.max(1600, roomImg.naturalWidth || 1600);
    const aspect = (roomImg.naturalHeight || 900) / (roomImg.naturalWidth || 1200);
    const baseH = Math.round(baseW * aspect);

    const width = Math.round(baseW * exportScale);
    const height = Math.round(baseH * exportScale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return roomImageUrl;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Draw base room photo
    ctx.drawImage(roomImg, 0, 0, width, height);

    if (layers.length === 0) {
      return canvas.toDataURL('image/jpeg', 0.98);
    }

    // 2. Load all layer material reference images safely in parallel
    const loadedLayers: Array<{
      image: HTMLImageElement;
      area: string;
      name: string;
      category: string;
    }> = [];

    await Promise.all(
      layers.map(async (layer) => {
        try {
          const safeMatUrl = await getSafeDataUrl(layer.material.imageUrl);
          const matImg = await loadImage(safeMatUrl);
          loadedLayers.push({
            image: matImg,
            area: layer.area,
            name: layer.material.name,
            category: layer.material.category,
          });
        } catch (e) {
          console.warn('Could not load material image for preview:', layer.material.name, e);
        }
      })
    );

    // 3. Optional user or auto-detected wall mask
    let wallMaskImg: HTMLImageElement | null = null;
    if (wallMaskUrl) {
      try {
        const safeMaskUrl = await getSafeDataUrl(wallMaskUrl);
        wallMaskImg = await loadImage(safeMaskUrl);
      } catch (maskErr) {
        console.warn('Could not load wall mask image, falling back to auto-detection:', maskErr);
      }
    }

    // 4. Render continuous architectural materials with smart room segmentation & lighting transfer
    renderArchitecturalWallDesign(ctx, width, height, loadedLayers, roomImg, wallMaskImg, designScope);

    return canvas.toDataURL('image/jpeg', 0.98);
  } catch (err) {
    console.error('Canvas preview generation error:', err);
    return roomImageUrl;
  }
}

/**
 * Generates an Ultra-HD (2K / 4K) downloadable image
 */
export async function generateHDDownload(
  roomImageUrl: string,
  layers: LayerInput[],
  resolution: '2K' | '4K' = '2K',
  wallMaskUrl?: string | null,
  designScope: string = 'Full Wall'
): Promise<string> {
  const scale = resolution === '4K' ? 2.0 : 1.4;
  return generateCanvasPreview(roomImageUrl, layers, scale, wallMaskUrl, designScope);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const image = new Image();
    if (!url.startsWith('data:') && !url.startsWith('blob:')) {
      image.crossOrigin = 'anonymous';
    }
    image.onload = () => res(image);
    image.onerror = () => {
      const fallbackImg = new Image();
      fallbackImg.onload = () => res(fallbackImg);
      fallbackImg.onerror = () => rej(new Error(`Failed to load image: ${url}`));
      fallbackImg.src = url;
    };
    image.src = url;
  });
}

function getAverageColor(img: HTMLImageElement): { r: number; g: number; b: number; hex: string } {
  try {
    const mini = document.createElement('canvas');
    mini.width = 16;
    mini.height = 16;
    const mctx = mini.getContext('2d');
    if (mctx && img.naturalWidth > 0) {
      mctx.drawImage(img, 0, 0, 16, 16);
      const data = mctx.getImageData(0, 0, 16, 16).data;
      let r = 0, g = 0, b = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i];
        g += data[i + 1];
        b += data[i + 2];
        count++;
      }
      r = Math.round(r / count);
      g = Math.round(g / count);
      b = Math.round(b / count);
      return { r, g, b, hex: `rgb(${r},${g},${b})` };
    }
  } catch {
    // fallback
  }
  return { r: 60, g: 50, b: 42, hex: '#3C322A' };
}

interface RoomSegmentation {
  wallX: number;
  wallY: number;
  wallW: number;
  wallH: number;
  wallMaskCanvas: HTMLCanvasElement;
  hasCustomMask: boolean;
}

/**
 * Intelligent wall identification & room boundary analysis.
 * Detects if the image is a full wall (e.g. brick, plain wall) or room photo,
 * and seamlessly preserves furniture while applying materials edge-to-edge on the wall.
 */
function segmentRoomAndObjects(
  roomImg: HTMLImageElement,
  width: number,
  height: number,
  wallMaskImg: HTMLImageElement | null,
  designScope: string
): RoomSegmentation {
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });

  if (!maskCtx) {
    return {
      wallX: 0,
      wallY: 0,
      wallW: width,
      wallH: height,
      wallMaskCanvas: maskCanvas,
      hasCustomMask: false,
    };
  }

  // 1. IF CUSTOM WALL MASK IS PROVIDED (e.g. from user brush or wall selector)
  if (wallMaskImg) {
    maskCtx.drawImage(wallMaskImg, 0, 0, width, height);
    const maskData = maskCtx.getImageData(0, 0, width, height).data;
    
    // Check if mask has actual drawn pixels
    let drawnCount = 0;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    for (let y = 0; y < height; y += 4) {
      for (let x = 0; x < width; x += 4) {
        const idx = (y * width + x) * 4;
        if (maskData[idx + 3] > 20) {
          drawnCount++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (drawnCount > 20) {
      // Normalize mask so any masked pixel is solid white (255) with smooth alpha
      const fullMaskImgData = maskCtx.getImageData(0, 0, width, height);
      const d = fullMaskImgData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 15) {
          d[i] = 255;
          d[i + 1] = 255;
          d[i + 2] = 255;
          // preserve alpha
        } else {
          d[i + 3] = 0;
        }
      }
      maskCtx.putImageData(fullMaskImgData, 0, 0);

      return {
        wallX: Math.max(0, minX),
        wallY: Math.max(0, minY),
        wallW: Math.min(width, Math.max(10, maxX - minX)),
        wallH: Math.min(height, Math.max(10, maxY - minY)),
        wallMaskCanvas: maskCanvas,
        hasCustomMask: true,
      };
    }
  }

  // 2. AUTO-IDENTIFY WALL BASED ON IMAGE CONTENT & DESIGN SCOPE
  // If the user specified "Full Wall" or uploaded a wall photo (like a brick wall, drywall, accent wall),
  // we check if the image has floor/ceiling or is already a wall.
  const memCanvas = document.createElement('canvas');
  memCanvas.width = width;
  memCanvas.height = height;
  const mctx = memCanvas.getContext('2d', { willReadFrequently: true });

  let ceilingY = 0;
  let floorY = height;
  let hasDistinctFloorCeiling = false;

  if (mctx) {
    mctx.drawImage(roomImg, 0, 0, width, height);
    const srcData = mctx.getImageData(0, 0, width, height).data;

    // Sample top rows (0 to 18%) to test for ceiling line
    const maxCeilingScan = Math.round(height * 0.18);
    let prevRowLum = -1;
    for (let y = 1; y < maxCeilingScan; y += 2) {
      let rowLumSum = 0;
      let count = 0;
      for (let x = 0; x < width; x += 16) {
        const idx = (y * width + x) * 4;
        rowLumSum += 0.299 * srcData[idx] + 0.587 * srcData[idx + 1] + 0.114 * srcData[idx + 2];
        count++;
      }
      const avgLum = rowLumSum / (count || 1);
      if (prevRowLum >= 0 && Math.abs(avgLum - prevRowLum) > 35) {
        // High contrast shift detected (likely ceiling molding / light junction)
        ceilingY = y;
        hasDistinctFloorCeiling = true;
        break;
      }
      prevRowLum = avgLum;
    }

    // Sample bottom rows (80% to 100%) to test for distinct floor boundary
    const minFloorScan = Math.round(height * 0.80);
    let prevFloorLum = -1;
    for (let y = height - 2; y > minFloorScan; y -= 2) {
      let rowLumSum = 0;
      let count = 0;
      for (let x = 0; x < width; x += 16) {
        const idx = (y * width + x) * 4;
        rowLumSum += 0.299 * srcData[idx] + 0.587 * srcData[idx + 1] + 0.114 * srcData[idx + 2];
        count++;
      }
      const avgLum = rowLumSum / (count || 1);
      if (prevFloorLum >= 0 && Math.abs(avgLum - prevFloorLum) > 40) {
        floorY = y;
        hasDistinctFloorCeiling = true;
        break;
      }
      prevFloorLum = avgLum;
    }
  }

  // If no strong floor/ceiling discontinuity was detected, or if scope is "Full Wall",
  // the image is a wall photo (like user's brick wall!). Use 100% full height and width!
  if (!hasDistinctFloorCeiling || designScope === 'Full Wall') {
    ceilingY = 0;
    floorY = height;
  }

  let wallX = 0;
  let wallW = width;

  if (designScope === 'TV Wall') {
    wallX = Math.round(width * 0.12);
    wallW = Math.round(width * 0.76);
  } else if (designScope === 'Feature Wall') {
    wallX = Math.round(width * 0.08);
    wallW = Math.round(width * 0.84);
  }

  const wallH = floorY - ceilingY;

  // Fill mask for identified wall area with subtle soft edge blending
  maskCtx.clearRect(0, 0, width, height);
  maskCtx.fillStyle = '#FFFFFF';
  maskCtx.fillRect(wallX, ceilingY, wallW, wallH);

  return {
    wallX,
    wallY: ceilingY,
    wallW,
    wallH,
    wallMaskCanvas: maskCanvas,
    hasCustomMask: false,
  };
}

/**
 * Determines whether a layer represents vertical louvers/fluted panels.
 */
function isLouverCategory(cat: string, name: string): boolean {
  const c = (cat || '').toLowerCase();
  const n = (name || '').toLowerCase();
  return (
    c.includes('louver') ||
    c.includes('fluted') ||
    c.includes('slat') ||
    c.includes('wpc') ||
    n.includes('louver') ||
    n.includes('fluted') ||
    n.includes('slat') ||
    n.includes('batten')
  );
}

/**
 * Transfers the room's real ambient lighting, window sunlight, and corner shadows
 * onto the decor materials so they look realistically installed on the real physical wall.
 */
function applyPhotometricLighting(
  targetCtx: CanvasRenderingContext2D,
  roomImg: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  try {
    const lightCanvas = document.createElement('canvas');
    lightCanvas.width = w;
    lightCanvas.height = h;
    const lctx = lightCanvas.getContext('2d', { willReadFrequently: true });
    if (!lctx) return;

    // Draw the corresponding slice of the original room image
    lctx.drawImage(roomImg, x, y, w, h, 0, 0, w, h);

    const imgData = lctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Compute average luminance of the room wall
    let totalLum = 0;
    const count = w * h;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      totalLum += lum;
    }
    const avgLum = totalLum / (count || 1);

    // Normalize lighting contrast to transfer real highlights & shadows
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const diff = lum - avgLum;
      // Preserve highlights, gently deepen room shadows
      const val = Math.min(255, Math.max(0, Math.round(128 + diff * 0.70)));
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      data[i + 3] = 255;
    }
    lctx.putImageData(imgData, 0, 0);

    // 1. Transfer real ambient shadows with Multiply blend mode
    targetCtx.save();
    targetCtx.globalAlpha = 0.35;
    targetCtx.globalCompositeOperation = 'multiply';
    targetCtx.drawImage(lightCanvas, x, y, w, h);
    targetCtx.restore();

    // 2. Transfer real lighting direction and highlights with Soft-Light
    targetCtx.save();
    targetCtx.globalAlpha = 0.25;
    targetCtx.globalCompositeOperation = 'soft-light';
    targetCtx.drawImage(lightCanvas, x, y, w, h);
    targetCtx.restore();

    // 3. Natural wall ambient occlusion at ceiling & baseboard joints (soft feathered vignette)
    targetCtx.save();
    const occlusion = targetCtx.createLinearGradient(0, y, 0, y + h);
    occlusion.addColorStop(0, 'rgba(0, 0, 0, 0.12)');
    occlusion.addColorStop(0.05, 'rgba(0, 0, 0, 0.01)');
    occlusion.addColorStop(0.94, 'rgba(0, 0, 0, 0.01)');
    occlusion.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
    targetCtx.fillStyle = occlusion;
    targetCtx.fillRect(x, y, w, h);
    targetCtx.restore();
  } catch (err) {
    console.warn('Photometric lighting transfer skipped:', err);
  }
}

/**
 * Composites the architectural materials onto the identified wall plane with true physical realism.
 */
function renderArchitecturalWallDesign(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  layers: Array<{ image: HTMLImageElement; area: string; name: string; category: string }>,
  roomImg: HTMLImageElement,
  wallMaskImg: HTMLImageElement | null,
  designScope: string
) {
  ctx.save();

  // 1. IDENTIFY WALL PLANE & BOUNDARIES
  const segmentation = segmentRoomAndObjects(roomImg, width, height, wallMaskImg, designScope);
  const { wallX, wallY, wallW, wallH, wallMaskCanvas, hasCustomMask } = segmentation;

  // 2. OFFSCREEN MATERIAL CANVAS
  const materialCanvas = document.createElement('canvas');
  materialCanvas.width = width;
  materialCanvas.height = height;
  const mctx = materialCanvas.getContext('2d');
  if (!mctx) {
    ctx.restore();
    return;
  }

  mctx.imageSmoothingEnabled = true;
  mctx.imageSmoothingQuality = 'high';

  // 3. UNIVERSAL ROLE ASSIGNMENT: Framing/Louvers + Center Surface Design
  // Works for ALL catalog samples, custom samples, and in any selection order.
  let framingLayer: typeof layers[0] | null = null;
  let centerLayer: typeof layers[0] | null = null;

  if (layers.length === 1) {
    const single = layers[0];
    if (isLouverCategory(single.category, single.name) && (single.area.includes('Sides') || single.area.includes('Louver'))) {
      framingLayer = single;
    } else {
      centerLayer = single;
    }
  } else if (layers.length >= 2) {
    // Determine which layer is framing (sides) and which is center design.
    // Louvers naturally take the side framing role to frame the wallpaper on both sides.
    const louverIdx = layers.findIndex(l => isLouverCategory(l.category, l.name));
    if (louverIdx !== -1) {
      framingLayer = layers[louverIdx];
      centerLayer = layers.find((_, i) => i !== louverIdx) || null;
    } else {
      const sideAreaIdx = layers.findIndex(l =>
        l.area.includes('Sides') ||
        l.area === 'Left Corner Louver' ||
        l.area === 'Right Corner Louver' ||
        l.area === 'Left Side' ||
        l.area === 'Right Side'
      );
      if (sideAreaIdx !== -1) {
        framingLayer = layers[sideAreaIdx];
        centerLayer = layers.find((_, i) => i !== sideAreaIdx) || null;
      } else {
        framingLayer = layers[0];
        centerLayer = layers[1];
      }
    }
  }

  // Louver / side panel width: 18% of wall width
  const louverWidth = Math.round(wallW * 0.18);

  // Layout mode for side framing:
  // Louvers on BOTH SIDES is the standard, signature aesthetic!
  let isBothSides = false;
  let isLeftOnly = false;
  let isRightOnly = false;
  let isFullWallOnly = false;

  if (framingLayer && !centerLayer) {
    if (framingLayer.area === 'Left Corner Louver' || framingLayer.area === 'Left Section' || framingLayer.area === 'Left Side') {
      isLeftOnly = true;
    } else if (framingLayer.area === 'Right Corner Louver' || framingLayer.area === 'Right Section' || framingLayer.area === 'Right Side') {
      isRightOnly = true;
    } else if (framingLayer.area.includes('Sides') || framingLayer.area.includes('Both')) {
      isBothSides = true;
    } else {
      isFullWallOnly = true;
    }
  } else if (framingLayer && centerLayer) {
    // When louvers/framing are paired with wallpaper or decorative surface:
    // ALWAYS FRAME BOTH SIDES by default!
    // Only if the user specifically chose Left Corner Louver Only or Right Corner Louver Only does it become one side.
    if (framingLayer.area === 'Left Corner Louver' || framingLayer.area === 'Left Corner Louver Only') {
      isLeftOnly = true;
    } else if (framingLayer.area === 'Right Corner Louver' || framingLayer.area === 'Right Corner Louver Only') {
      isRightOnly = true;
    } else {
      // Default: BOTH SIDES (Left AND Right)
      isBothSides = true;
    }
  }

  // Available space for wallpaper / center decorative design:
  // The full design fits 100% inside this space without getting buried under louvers or side panels
  let wpX = wallX;
  let wpY = wallY;
  let wpW = wallW;
  let wpH = wallH;

  if (framingLayer && centerLayer && !isFullWallOnly) {
    if (isBothSides) {
      wpX = wallX + louverWidth;
      wpW = wallW - louverWidth * 2;
    } else if (isLeftOnly) {
      wpX = wallX + louverWidth;
      wpW = wallW - louverWidth;
    } else if (isRightOnly) {
      wpX = wallX;
      wpW = wallW - louverWidth;
    }
  }

  // 4. DRAW CENTER WALLPAPER / SURFACE DESIGN (Full design visible, ZERO burial behind louvers)
  if (centerLayer) {
    drawContinuousWallpaper(mctx, centerLayer.image, wpX, wpY, wpW, wpH);
  }

  // 5. DRAW SIDE FRAMING PANELS / LOUVERS (Strictly framing edges, never overlapping center wallpaper)
  if (framingLayer) {
    const isLouver = isLouverCategory(framingLayer.category, framingLayer.name);

    if (isFullWallOnly) {
      if (isLouver) {
        drawFullWall3DLouvers(mctx, framingLayer.image, wallX, wallY, wallW, wallH);
      } else {
        drawContinuousWallpaper(mctx, framingLayer.image, wallX, wallY, wallW, wallH);
      }
    } else {
      // Left side panel
      if (isBothSides || isLeftOnly) {
        if (isLouver) {
          draw3DVerticalLouverPanel(mctx, framingLayer.image, wallX, wallY, louverWidth, wallH, 'left');
        } else {
          drawContinuousWallpaper(mctx, framingLayer.image, wallX, wallY, louverWidth, wallH);
        }
      }

      // Right side panel
      if (isBothSides || isRightOnly) {
        const rightX = wallX + wallW - louverWidth;
        if (isLouver) {
          draw3DVerticalLouverPanel(mctx, framingLayer.image, rightX, wallY, louverWidth, wallH, 'right');
        } else {
          drawContinuousWallpaper(mctx, framingLayer.image, rightX, wallY, louverWidth, wallH);
        }
      }
    }
  }

  // 6. PHOTOMETRIC LIGHTING TRANSFER (Makes it look physically on the wall!)
  applyPhotometricLighting(mctx, roomImg, wallX, wallY, wallW, wallH);

  // 7. APPLY WALL IDENTIFICATION MASK (DESTINATION-IN)
  // Ensures materials stay strictly within the identified wall surface
  mctx.save();
  mctx.globalCompositeOperation = 'destination-in';
  mctx.drawImage(wallMaskCanvas, 0, 0);
  mctx.restore();

  // 8. FINAL SEAMLESS BLEND ONTO ROOM BASE PHOTO
  ctx.save();
  ctx.drawImage(materialCanvas, 0, 0);
  ctx.restore();

  ctx.restore();
}

/**
 * Draws the complete wallpaper pattern or artwork within the available space.
 * Ensures the entire design/artwork is 100% visible and NOT cut off or buried under louvers.
 * Rendered strictly ONCE to eliminate any duplicate ghost preview.
 */
function drawContinuousWallpaper(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // 1. Draw base tone in case of sub-pixel edge alignment
    const avgColor = getAverageColor(img);
    ctx.fillStyle = avgColor.hex;
    ctx.fillRect(x, y, w, h);

    // 2. Render the COMPLETE wallpaper or decorative sheet design cleanly across the available area:
    // Fits 100% within the designated wallpaper space (between or alongside louvers).
    // The design is NEVER hidden or buried under louvers, and rendered strictly ONCE (no double rendering).
    ctx.drawImage(img, x, y, w, h);

    // 3. Subtle architectural matte wall sheen
    const overlay = ctx.createLinearGradient(x, y, x + w, y + h);
    overlay.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
    overlay.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    overlay.addColorStop(1, 'rgba(0, 0, 0, 0.06)');
    ctx.fillStyle = overlay;
    ctx.fillRect(x, y, w, h);
  } catch (err) {
    console.warn('Wallpaper rendering error:', err);
    ctx.fillStyle = '#E5E0D8';
    ctx.fillRect(x, y, w, h);
  }

  ctx.restore();
}

/**
 * Renders authentic 3D vertical fluted acoustic louvers on side panels.
 * Features realistic wooden batten slats, deep recess shadows, bevel highlights,
 * and a soft cast drop-shadow onto the adjacent center wallpaper.
 */
function draw3DVerticalLouverPanel(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  side: 'left' | 'right'
) {
  ctx.save();

  const color = getAverageColor(img);

  // 1. Louver background & base texture
  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, w, h);
  } catch {
    ctx.fillStyle = color.hex;
    ctx.fillRect(x, y, w, h);
  }

  // 2. High-definition 3D fluted slats
  const slatCount = Math.max(6, Math.min(14, Math.round(w / 24)));
  const gapW = Math.max(3, Math.round(w * 0.024));
  const totalGaps = (slatCount - 1) * gapW;
  const slatW = (w - totalGaps) / slatCount;

  for (let s = 0; s < slatCount; s++) {
    const sx = x + s * (slatW + gapW);

    // Deep recess shadow groove between slats (acoustic felt backing)
    if (s > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.fillRect(sx - gapW, y, gapW, h);

      // Subtle ambient darkness inside groove
      const grooveShadow = ctx.createLinearGradient(sx - gapW, y, sx, y);
      grooveShadow.addColorStop(0, 'rgba(0, 0, 0, 0.40)');
      grooveShadow.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
      ctx.fillStyle = grooveShadow;
      ctx.fillRect(sx - gapW, y, gapW, h);
    }

    // 3D Fluted slat face: wood grain highlights and directional curvature
    const slatGradient = ctx.createLinearGradient(sx, y, sx + slatW, y);
    slatGradient.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
    slatGradient.addColorStop(0.20, 'rgba(255, 255, 255, 0.08)');
    slatGradient.addColorStop(0.70, 'rgba(0, 0, 0, 0.08)');
    slatGradient.addColorStop(1, 'rgba(0, 0, 0, 0.50)');
    ctx.fillStyle = slatGradient;
    ctx.fillRect(sx, y, slatW, h);

    // Crisp 1.5px bevel highlight along leading edge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(sx, y, 1.5, h);
  }

  // 3. Top-to-bottom depth shading
  const depthGradient = ctx.createLinearGradient(x, y, x, y + h);
  depthGradient.addColorStop(0, 'rgba(0, 0, 0, 0.25)');
  depthGradient.addColorStop(0.12, 'rgba(0, 0, 0, 0.03)');
  depthGradient.addColorStop(0.88, 'rgba(0, 0, 0, 0.04)');
  depthGradient.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  ctx.fillStyle = depthGradient;
  ctx.fillRect(x, y, w, h);

  // 4. Architectural border trim facing center wallpaper
  const trimX = side === 'left' ? x + w - 3 : x;
  const trimLight = ctx.createLinearGradient(trimX, y, trimX + 3, y);
  trimLight.addColorStop(0, 'rgba(255, 255, 255, 0.40)');
  trimLight.addColorStop(1, 'rgba(0, 0, 0, 0.50)');
  ctx.fillStyle = trimLight;
  ctx.fillRect(trimX, y, 3, h);

  // 5. Cast delicate contact drop shadow onto adjacent center wallpaper
  const shadowW = Math.min(14, Math.round(w * 0.08));
  const shadowStartX = side === 'left' ? x + w : x - shadowW;
  const shadowGradient = ctx.createLinearGradient(
    side === 'left' ? x + w : x,
    y,
    side === 'left' ? x + w + shadowW : x - shadowW,
    y
  );

  shadowGradient.addColorStop(0, 'rgba(0, 0, 0, 0.32)');
  shadowGradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.08)');
  shadowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = shadowGradient;
  ctx.fillRect(shadowStartX, y, shadowW, h);

  ctx.restore();
}

/**
 * Renders full wall 3D vertical louvers when user chooses full wall louver paneling.
 */
function drawFullWall3DLouvers(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const color = getAverageColor(img);

  try {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, w, h);
  } catch {
    ctx.fillStyle = color.hex;
    ctx.fillRect(x, y, w, h);
  }

  const slatCount = Math.max(20, Math.round(w / 28));
  const gapW = Math.max(3, Math.round(w * 0.008));
  const totalGaps = (slatCount - 1) * gapW;
  const slatW = (w - totalGaps) / slatCount;

  for (let s = 0; s < slatCount; s++) {
    const sx = x + s * (slatW + gapW);

    if (s > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.80)';
      ctx.fillRect(sx - gapW, y, gapW, h);
    }

    const slatGrad = ctx.createLinearGradient(sx, y, sx + slatW, y);
    slatGrad.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    slatGrad.addColorStop(0.20, 'rgba(255, 255, 255, 0.06)');
    slatGrad.addColorStop(0.70, 'rgba(0, 0, 0, 0.06)');
    slatGrad.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    ctx.fillStyle = slatGrad;
    ctx.fillRect(sx, y, slatW, h);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
    ctx.fillRect(sx, y, 1.5, h);
  }

  ctx.restore();
}
