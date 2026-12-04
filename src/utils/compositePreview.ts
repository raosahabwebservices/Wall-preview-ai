export async function generateCompositePreview(
  wallImageUrl: string,
  maskBase64: string | null,
  material: { name: string; color: string; imageUrl?: string }
): Promise<string> {
  return new Promise((resolve) => {
    const wallImg = new Image();
    wallImg.crossOrigin = 'anonymous';
    wallImg.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = wallImg.naturalWidth || wallImg.width || 1200;
      canvas.height = wallImg.naturalHeight || wallImg.height || 800;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(wallImg.src);
        return;
      }

      // 1. Draw original wall photo
      ctx.drawImage(wallImg, 0, 0, canvas.width, canvas.height);

      if (!maskBase64) {
        resolve(canvas.toDataURL('image/jpeg', 0.9));
        return;
      }

      const maskImg = new Image();
      maskImg.crossOrigin = 'anonymous';
      maskImg.onload = () => {
        const matImg = new Image();
        matImg.crossOrigin = 'anonymous';
        matImg.onload = drawComposite;
        matImg.onerror = drawComposite;
        if (material.imageUrl) {
          matImg.src = material.imageUrl;
        } else {
          drawComposite();
        }

        function drawComposite() {
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = canvas.width;
          tempCanvas.height = canvas.height;
          const tempCtx = tempCanvas.getContext('2d');
          if (!tempCtx) {
            resolve(canvas.toDataURL('image/jpeg', 0.9));
            return;
          }

          // Draw material texture or true color cleanly
          if (matImg.complete && matImg.naturalWidth > 0) {
            try {
              tempCtx.drawImage(matImg, 0, 0, canvas.width, canvas.height);
            } catch (e) {
              tempCtx.fillStyle = material.color || '#D4AF37';
              tempCtx.fillRect(0, 0, canvas.width, canvas.height);
            }
          } else {
            tempCtx.fillStyle = material.color || '#D4AF37';
            tempCtx.fillRect(0, 0, canvas.width, canvas.height);
          }

          // Apply mask using destination-in
          tempCtx.globalCompositeOperation = 'destination-in';
          tempCtx.drawImage(maskImg, 0, 0, canvas.width, canvas.height);

          // Blend onto main canvas with pristine source-over so the exact real material color/texture is shown vividly
          ctx.save();
          ctx.globalAlpha = 0.95;
          ctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(tempCanvas, 0, 0);
          ctx.restore();

          // Add very soft multiply for subtle shadow integration without washing out color
          ctx.save();
          ctx.globalAlpha = 0.12;
          ctx.globalCompositeOperation = 'multiply';
          ctx.drawImage(tempCanvas, 0, 0);
          ctx.restore();

          resolve(canvas.toDataURL('image/jpeg', 0.95));
        }
      };
      maskImg.onerror = () => resolve(wallImg.src);
      maskImg.src = maskBase64;
    };
    wallImg.onerror = () => resolve(wallImageUrl);
    wallImg.src = wallImageUrl;
  });
}
