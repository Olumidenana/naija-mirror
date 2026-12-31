import * as THREE from 'three';

let cachedGradientMap: THREE.DataTexture | null = null;

/**
 * Crisp 3-band Anime / Afro-Comic cel-shading ramp (Shadow -> Midtone -> Sunlit Highlight).
 * Uses NearestFilter so light snaps cleanly into bold comic bands instead of muddy plastic gradients!
 */
export function getToonGradientMap(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const bands = new Uint8Array([
    108, 108, 108, 255, // Deep warm shadow band
    188, 188, 188, 255, // Crisp midtone band
    255, 255, 255, 255, // Bright sunlit highlight band
  ]);
  const tex = new THREE.DataTexture(bands, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

/**
 * Converts MeshStandardMaterial meshes inside a 3D group/scene into bold Afro-Comic MeshToonMaterial
 * and optionally adds crisp comic-book ink edge lines around architecture & vehicles!
 */
export function applyAfroComicStyle(
  root: THREE.Object3D,
  options: { addInkEdges?: boolean; inkColor?: number; edgeThreshold?: number } = {}
): void {
  const { addInkEdges = false, inkColor = 0x0d0908, edgeThreshold = 26 } = options;
  const gradMap = getToonGradientMap();
  const inkLineMat = addInkEdges
    ? new THREE.LineBasicMaterial({ color: inkColor, transparent: false, opacity: 1.0 })
    : null;

  const meshesToOutline: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.userData?.skipToon || mesh.userData?.isInkLine) return;

    // Skip huge sky dome / flat ground / road planes from ink edging
    const geo = mesh.geometry;
    const isPlane = geo.type === 'PlaneGeometry' || geo.type === 'RingGeometry';
    const isSky =
      geo.type === 'SphereGeometry' &&
      !Array.isArray(mesh.material) &&
      (mesh.material as THREE.Material).side === THREE.BackSide;
    if (isSky) return;

    const convertOne = (mat: THREE.Material): THREE.Material => {
      if (mat instanceof THREE.MeshStandardMaterial) {
        const toon = new THREE.MeshToonMaterial({
          color: mat.color.clone(),
          map: mat.map ?? null,
          gradientMap: gradMap,
          emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: mat.emissiveIntensity ?? 1,
          transparent: mat.transparent,
          opacity: mat.opacity,
          side: mat.side,
        });
        return toon;
      }
      return mat;
    };

    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(convertOne);
    } else if (mesh.material) {
      mesh.material = convertOne(mesh.material);
    }

    // Queue crisp hand-drawn comic ink outlines on solid non-skinned architecture & vehicles!
    if (
      addInkEdges &&
      inkLineMat &&
      !isPlane &&
      !(mesh as THREE.SkinnedMesh).isSkinnedMesh &&
      !mesh.userData?.hasInkEdges &&
      (geo.type === 'BoxGeometry' ||
        geo.type === 'ExtrudeGeometry' ||
        geo.type === 'CylinderGeometry' ||
        geo.type === 'ConeGeometry')
    ) {
      meshesToOutline.push(mesh);
    }
  });

  for (const mesh of meshesToOutline) {
    if (!inkLineMat) break;
    mesh.userData.hasInkEdges = true;
    const edges = new THREE.EdgesGeometry(mesh.geometry, edgeThreshold);
    const line = new THREE.LineSegments(edges, inkLineMat);
    line.userData.isInkLine = true;
    line.raycast = () => {}; // Never intercept floor/furniture raycasts!
    mesh.add(line);
  }
}
