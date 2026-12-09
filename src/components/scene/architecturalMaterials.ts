import * as THREE from "three";

/**
 * Generates a crisp procedural architectural window-grid CanvasTexture
 * so Blosm OpenStreetMap buildings look like a crafted Montreal maquette
 * in Daylight mode and a sleek dark infrared scanner in Thermal mode.
 */
export function createFacadeTexture(mode: "daylight" | "thermal"): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const isThermal = mode === "thermal";

  // Base wall color
  ctx.fillStyle = isThermal ? "#1f2733" : "#e3dfd5";
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical architectural bay ribs
  ctx.fillStyle = isThermal ? "rgba(255,255,255,0.03)" : "rgba(120,112,98,0.08)";
  for (let x = 0; x < size; x += 64) {
    ctx.fillRect(x, 0, 3, size);
  }

  // Horizontal floor slabs
  ctx.fillStyle = isThermal ? "rgba(255,255,255,0.045)" : "rgba(105,98,88,0.14)";
  for (let y = 0; y < size; y += 64) {
    ctx.fillRect(0, y, size, 6);
  }

  // Window grid
  const cols = 8;
  const rows = 8;
  const cellW = size / cols;
  const cellH = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = c * cellW + 10;
      const wy = r * cellH + 14;
      const ww = cellW - 20;
      const wh = cellH - 26;

      // Deterministic pseudo-random for subtle lit windows in thermal mode
      const hash = ((r * 31 + c * 17) % 19) / 19;

      if (isThermal) {
        if (hash > 0.78) {
          // Subtle warm interior window glow
          ctx.fillStyle = "rgba(236, 145, 92, 0.28)";
        } else {
          ctx.fillStyle = "#141a23";
        }
      } else {
        ctx.fillStyle = hash > 0.65 ? "#8b9aa8" : "#9aa8b4";
      }

      ctx.fillRect(wx, wy, ww, wh);

      // Subtle window sill highlight
      ctx.fillStyle = isThermal ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.55)";
      ctx.fillRect(wx, wy + wh, ww, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.08, 0.08); // scaled for Blosm meter-based UV/triplanar look
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a variegated sedum & planter-bed texture for cooled Green Roofs.
 */
export function createGreenRoofTexture(isThermal: boolean): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = isThermal ? "#194333" : "#5d9957";
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural gravel walkways / planter grid
  ctx.strokeStyle = isThermal ? "rgba(52, 195, 143, 0.35)" : "rgba(225, 222, 212, 0.45)";
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, size - 24, size - 24);
  ctx.beginPath();
  ctx.moveTo(size / 2, 12);
  ctx.lineTo(size / 2, size - 12);
  ctx.moveTo(12, size / 2);
  ctx.lineTo(size - 12, size / 2);
  ctx.stroke();

  // Organic sedum / moss patches
  for (let i = 0; i < 140; i++) {
    const x = ((i * 73) % (size - 20)) + 10;
    const y = ((i * 41) % (size - 20)) + 10;
    const rad = 5 + (i % 9);
    ctx.fillStyle = isThermal
      ? i % 2 === 0
        ? "rgba(52, 195, 143, 0.25)"
        : "rgba(20, 82, 58, 0.4)"
      : i % 2 === 0
        ? "rgba(122, 178, 92, 0.45)"
        : "rgba(62, 118, 59, 0.4)";
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.15, 0.15);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
