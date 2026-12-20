import * as THREE from 'three';

const finish = (color, roughness = 0.65, metalness = 0) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness, envMapIntensity: 0.45});

export function buildMall(stoneMap) {
  const mall = new THREE.Group();
  mall.name = 'Mall architecture';
  const plaster = finish(0xc8bfb1);
  const limestone = finish(0xc8bfb1, 0.56);
  limestone.map = stoneMap;
  limestone.bumpMap = stoneMap;
  limestone.bumpScale = 0.0008;
  const reveal = finish(0x393632);
  const bronze = finish(0x4c4239, 0.42, 0.62);
  const roof = new THREE.Group();
  roof.name = 'Ceiling';
  mall.add(roof);
  const slot = reveal.clone();
  const ceiling = finish(0xc3bcb1);
  const darkOak = finish(0x74604d, 0.58);
  const source = color => new THREE.MeshBasicMaterial({color});
  const cove = source(0xffe0b4);
  const downlight = source(0xffefd8);
  const displayLight = source(0xe6c4a0);
  const glazing = new THREE.MeshPhysicalMaterial({
    color: 0xb1afa7,
    roughness: 0.18,
    clearcoat: 0.8,
    envMapIntensity: 0.8,
    transparent: true,
    opacity: 0.14,
    depthWrite: false
  });

  // Batch the static architecture by material. The floors and storefronts also
  // show up in the planar reflection, so keep draw calls low in both views.
  const batches = new Map();
  function block(material, x, y, z, w, h, d, angle = 0) {
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push([x, y, z, w, h, d, angle]);
    return [material, batches.get(material).length - 1];
  }
  const columns = [];   // {x, z, refs}: hidden when a bigger booth stands on them

  // Opposite retail frontage, recessed shop bays and stone piers.
  const back = -7.8;
  block(ceiling, 0, 4.47, 0, 35, 0.18, 32);
  block(plaster, 0, 3.91, back, 35, 0.72, 0.52);
  block(bronze, 0, 3.53, back + 0.24, 35, 0.045, 0.08);
  block(cove, 0, 4.13, back + 0.32, 35, 0.035, 0.055);
  block(reveal, 0, 1.82, back - 2.15, 35, 3.64, 0.2);
  block(limestone, 0, 0.07, back + 0.12, 35, 0.14, 0.18);

  const backings = [finish(0x8f7c65), finish(0x92958a), finish(0x776f6a)];
  const products = [finish(0xc7b99e), finish(0x9f8171), finish(0x655a50), finish(0xaa9b87)];
  for (let bay = -3; bay <= 3; bay++) {
    const x = bay * 4.65;
    const left = x - 2.32;
    const background = backings[(bay + backings.length) % backings.length];
    block(limestone, left, 1.8, back + 0.08, 0.44, 3.6, 0.54);
    block(bronze, x, 3.27, back, 4.2, 0.075, 0.1);
    block(reveal, x, 3.1, back - 0.13, 4.12, 0.28, 0.12);
    block(background, x, 1.72, back - 1.8, 4.35, 3.44, 0.12);
    block(darkOak, x - 2.04, 1.6, back - 0.92, 0.12, 3.2, 1.75);
    block(darkOak, x + 2.04, 1.6, back - 0.92, 0.12, 3.2, 1.75);
    const windowWidth = bay % 2 === 0 ? 1.58 : 1.25;
    for (const sign of [-1, 1]) {
      const side = x + sign * (2.04 - windowWidth / 2);
      // Slim panes sit in the outer window sections, leaving the entry open.
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(windowWidth, 2.9), glazing);
      pane.position.set(side, 1.55, back + 0.014);
      mall.add(pane);
      block(bronze, x + sign * (2.04 - windowWidth), 1.62, back, 0.042, 3.24, 0.085);
      block(darkOak, side, 0.42, back - 1.1, windowWidth - 0.14, 0.84, 0.64);
      block(displayLight, side, 0.836, back - 0.81, windowWidth - 0.17, 0.023, 0.035);
      if (bay % 2) {
        for (const shelfHeight of [1.46, 2.08]) {
          block(darkOak, side, shelfHeight, back - 1.58, windowWidth - 0.16, 0.055, 0.36);
          block(displayLight, side, shelfHeight - 0.042, back - 1.42,
            windowWidth - 0.22, 0.014, 0.022);
          block(products[(bay + 4) % products.length], side + sign * 0.23,
            shelfHeight + 0.14, back - 1.58, 0.23, 0.23, 0.15, sign * 0.18);
        }
      }
      for (let item = 0; item < 3; item++) {
        const height = 0.18 + ((item + bay + 3) % 3) * 0.12;
        block(products[(item + bay + 4) % products.length],
          side + (item - 1) * 0.33, 0.85 + height / 2, back - 1.05,
          0.16 + height / 4, height, 0.17, (item - 1) * 0.16);
      }
    }
    block(reveal, x, 3.22, back - 1.16, 2.8, 0.06, 0.055);
    block(displayLight, x, 3.185, back - 1.16, 2.74, 0.024, 0.035);
  }

  // Side returns keep the room enclosed when the camera turns away from the front.
  for (const x of [-15.4, 15.4]) {
    block(plaster, x, 3.9, 2, 0.4, 1.0, 24);
    block(backings[x < 0 ? 1 : 2], x, 1.8, 2, 0.23, 3.6, 24);
    block(bronze, x - Math.sign(x) * 0.23, 3.48, 2, 0.08, 0.06, 24);
    for (const z of [-4, 0, 4, 8, 12]) {
      block(limestone, x - Math.sign(x) * 0.28, 1.8, z, 0.52, 3.6, 0.44);
    }
  }
  block(plaster, 0, 2.2, 14, 31, 4.4, 0.36);

  // Structural columns, a dropped ceiling and narrow slots for aisle lighting.
  for (const x of [-10.6, 8.0]) {
    for (const z of [-4.2, 3.65, 11.5]) {
      columns.push({x, z, refs: [block(limestone, x, 2.15, z, 0.72, 4.3, 0.72), block(bronze, x, 0.112, z, 0.75, 0.22, 0.75)]});
      block(plaster, x, 4.23, z, 0.86, 0.26, 0.86);
    }
    block(plaster, x, 4.16, 2, 0.92, 0.42, 27);
    block(cove, x - Math.sign(x) * 0.48, 4.18, 2, 0.032, 0.037, 26.5);
  }
  for (const z of [-5.6, 1.5, 8.6]) {
    block(slot, 0, 4.345, z, 31, 0.035, 0.25);
    for (let x = -13; x <= 13; x += 2.6) {
      block(downlight, x, 4.326, z, 0.27, 0.018, 0.09);
    }
  }

  const unitBox = new THREE.BoxGeometry();
  const transform = new THREE.Object3D();
  const instanced = new Map();
  const place = (meshes, [x, y, z, w, h, d, angle], i, k = 1) => {
    transform.position.set(x, y, z);
    transform.rotation.y = angle;
    transform.scale.set(w * k, h * k, d * k);
    transform.updateMatrix();
    meshes.setMatrixAt(i, transform.matrix);
  };
  for (const [material, blocks] of batches) {
    const meshes = new THREE.InstancedMesh(unitBox, material, blocks.length);
    instanced.set(material, meshes);
    blocks.forEach((b, i) => place(meshes, b, i));
    meshes.computeBoundingSphere();
    const parent = [ceiling,slot,downlight].includes(material) ? roof : mall;
    parent.add(meshes);
  }
  // booth bounds (platform, m): hide each column whose footprint is inside the booth + 30 cm
  mall.userData.fitBooth = b => {
    const touched = new Set();
    for (const c of columns) {
      const inside = c.x + 0.45 > b.minX - 0.4 && c.x - 0.45 < b.maxX + 0.4 && c.z + 0.45 > b.minZ - 0.4 && c.z - 0.45 < b.maxZ + 0.4;
      for (const [material, i] of c.refs) { const m = instanced.get(material); place(m, batches.get(material)[i], i, inside ? 0 : 1); touched.add(m); }
    }
    touched.forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); });
  };
  return mall;
}
