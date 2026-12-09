import * as THREE from "three";

/**
 * Computes clean box-projected UVs (in real-world meters) for Blosm OSM meshes
 * that only export POSITION + NORMAL without TEXCOORD_0.
 */
export function ensureBoxUVs(geometry: THREE.BufferGeometry, tileMeters = 18): void {
  const pos = geometry.attributes.position;
  const norm = geometry.attributes.normal;
  if (!pos || !norm) return;

  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));

    let u = 0;
    let v = 0;
    if (ny >= nx && ny >= nz) {
      // Roof / horizontal face
      u = x / tileMeters;
      v = z / tileMeters;
    } else if (nx >= ny && nx >= nz) {
      // East / West wall
      u = z / tileMeters;
      v = y / tileMeters;
    } else {
      // North / South wall
      u = x / tileMeters;
      v = y / tileMeters;
    }

    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }

  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
}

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
  ctx.fillStyle = isThermal ? "#283242" : "#e6e1d7";
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical architectural bay ribs
  ctx.fillStyle = isThermal ? "rgba(255,255,255,0.05)" : "rgba(120,112,98,0.10)";
  for (let x = 0; x < size; x += 64) {
    ctx.fillRect(x, 0, 3, size);
  }

  // Horizontal floor slabs
  ctx.fillStyle = isThermal ? "rgba(255,255,255,0.08)" : "rgba(105,98,88,0.16)";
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
      const wx = c * cellW + 9;
      const wy = r * cellH + 14;
      const ww = cellW - 18;
      const wh = cellH - 26;

      const hash = ((r * 31 + c * 17) % 19) / 19;

      if (isThermal) {
        if (hash > 0.72) {
          ctx.fillStyle = "rgba(251, 168, 108, 0.45)";
        } else {
          ctx.fillStyle = "#161d28";
        }
      } else {
        ctx.fillStyle = hash > 0.65 ? "#7b8c9c" : "#90a0ae";
      }

      ctx.fillRect(wx, wy, ww, wh);

      // Subtle window sill highlight
      ctx.fillStyle = isThermal ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.6)";
      ctx.fillRect(wx, wy + wh, ww, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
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

  ctx.fillStyle = isThermal ? "#1d5740" : "#5e9e57";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = isThermal ? "rgba(52, 224, 161, 0.45)" : "rgba(232, 228, 218, 0.55)";
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, size - 24, size - 24);
  ctx.beginPath();
  ctx.moveTo(size / 2, 12);
  ctx.lineTo(size / 2, size - 12);
  ctx.moveTo(12, size / 2);
  ctx.lineTo(size - 12, size / 2);
  ctx.stroke();

  for (let i = 0; i < 140; i++) {
    const x = ((i * 73) % (size - 20)) + 10;
    const y = ((i * 41) % (size - 20)) + 10;
    const rad = 5 + (i % 9);
    ctx.fillStyle = isThermal
      ? i % 2 === 0
        ? "rgba(52, 224, 161, 0.35)"
        : "rgba(18, 92, 64, 0.45)"
      : i % 2 === 0
        ? "rgba(130, 186, 98, 0.5)"
        : "rgba(58, 122, 54, 0.45)";
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
