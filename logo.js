// The real PIXELS logo for the 3D signs. The page carries the CI outlines once, in <symbol id="pxlogo"> (same shapes as
// assets/pixels-logo-letters.svg and -dot.svg): the header, the loading screen and every sign use them, and nothing has to
// be downloaded before the signs can be built and measured.
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
const parsed = new Map();
// same call as SVGLoader.load, answered at once
export const logoLoader = {load(url, done) {
  const part = /dot/.test(url) ? 'dot' : 'letters';
  if (!parsed.has(part)) {
    const d = document.querySelector('#pxlogo [data-part=' + part + ']').getAttribute('d');
    parsed.set(part, new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1915 327"><g transform="translate(0,327) scale(0.1,-0.1)" fill="#000"><path d="' + d + '"/></g></svg>'));
  }
  done(parsed.get(part));
}};
export const logoShapes = SVGLoader.createShapes;

// The film curve (AgX) greys strong colours, so the CI teal came out as a pale mint. This gives the light value that comes
// out of the curve as exactly the CI colour: a sign's dot is #00B5B8 on screen, in pictures and in the PDF.
import * as THREE from 'three';
const inset = new THREE.Matrix3().set(0.856627153315983, 0.0951212405381588, 0.0482516061458583, 0.137318972929847, 0.761241990602591, 0.101439036467562, 0.11189821299995, 0.0767994186031903, 0.811302368396859);
const outset = new THREE.Matrix3().set(1.1271005818144368, -0.11060664309660323, -0.016493938717834573, -0.1413297634984383, 1.157823702216272, -0.016493938717834257, -0.14132976349843826, -0.11060664309660294, 1.2519364065950405);
const toRec = new THREE.Matrix3().set(0.6274, 0.3293, 0.0433, 0.0691, 0.9195, 0.0113, 0.0164, 0.088, 0.8956), fromRec = new THREE.Matrix3().set(1.6605, -0.5876, -0.0728, -0.1246, 1.1329, -0.0083, -0.0182, -0.1006, 1.1187);
const curve = x => { const a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232; };
export function through(hex, exposure = 1.18) {
  const v = new THREE.Vector3(...new THREE.Color(hex).toArray()).applyMatrix3(fromRec.clone().invert());
  v.set(...v.toArray().map(n => Math.pow(Math.max(0, n), 1 / 2.2))).applyMatrix3(outset.clone().invert());
  v.set(...v.toArray().map(n => { let lo = 0, hi = 1; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; curve(m) < n ? lo = m : hi = m; } return 2 ** (lo * (4.026069 + 12.47393) - 12.47393); }));
  v.applyMatrix3(inset.clone().invert()).applyMatrix3(toRec.clone().invert()).divideScalar(exposure);
  return new THREE.Color().setRGB(v.x, v.y, v.z);
}
export const brandTeal = (share = 1, more = {}) => new THREE.MeshPhysicalMaterial({color: 0x000000, roughness: 0.5, specularIntensity: 0.25, emissive: through('#00b5b8').multiplyScalar(share), side: THREE.DoubleSide, envMapIntensity: 0.3, ...more});
