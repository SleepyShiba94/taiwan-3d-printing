// STL / 3MF viewer (three.js). Loaded only when someone opens a preview.
import { AmbientLight, Box3, BufferAttribute, Color, DirectionalLight, DoubleSide, GridHelper, Mesh, MeshStandardMaterial, type Object3D, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ThreeMFLoader } from 'three/addons/loaders/3MFLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

export interface Viewer { size: [number, number, number]; volumeCm3: number | null; snapshot(): Promise<Blob>; dispose(): void }
export const previewable = (name: string) => /\.(stl|3mf)$/i.test(name);

/** Signed volume of a closed mesh in mm³. */
function volume(object: Object3D): number {
  let total = 0; const a = new Vector3(), b = new Vector3(), c = new Vector3();
  object.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const p = node.geometry.getAttribute('position') as BufferAttribute; const index = node.geometry.index; const n = index ? index.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const [i0, i1, i2] = index ? [index.getX(i), index.getX(i + 1), index.getX(i + 2)] : [i, i + 1, i + 2];
      a.fromBufferAttribute(p, i0).applyMatrix4(node.matrixWorld); b.fromBufferAttribute(p, i1).applyMatrix4(node.matrixWorld); c.fromBufferAttribute(p, i2).applyMatrix4(node.matrixWorld);
      total += a.dot(b.cross(c)) / 6;
    }
  });
  return Math.abs(total);
}

export async function mountViewer(container: HTMLElement, data: ArrayBuffer, filename: string): Promise<Viewer> {
  let object: Object3D;
  const material = new MeshStandardMaterial({ color: '#2a9d8f', roughness: 0.65, side: DoubleSide });
  if (/\.stl$/i.test(filename)) { const g = new STLLoader().parse(data); g.computeVertexNormals(); object = new Mesh(g, material); }
  else object = new ThreeMFLoader().parse(data);
  object.updateMatrixWorld(true);
  const box = new Box3().setFromObject(object); const size = box.getSize(new Vector3()); const center = box.getCenter(new Vector3());
  if (box.isEmpty() || !(size.length() > 0)) throw new Error('這個檔案沒有可以顯示的模型。');
  const mm3 = volume(object);

  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.domElement.setAttribute('role', 'img'); renderer.domElement.setAttribute('aria-label', '3D 模型預覽，可拖曳旋轉、縮放'); renderer.domElement.tabIndex = 0;
  const scene = new Scene(); scene.background = new Color('#edf3f3');
  // Printer coordinates are Z-up; three.js is Y-up.
  const pivot = new Scene(); object.position.sub(new Vector3(center.x, center.y, box.min.z)); pivot.add(object); pivot.rotation.x = -Math.PI / 2; scene.add(pivot);
  const reach = Math.max(size.x, size.y, size.z);
  const grid = new GridHelper(Math.ceil(Math.max(size.x, size.y) * 1.6 / 10) * 10, Math.min(60, Math.ceil(Math.max(size.x, size.y) * 1.6 / 10)), '#9fb5b5', '#c9d8d8'); scene.add(grid);
  const key = new DirectionalLight('#fff', 2.4); key.position.set(3, 6, 5); const fill = new DirectionalLight('#fff', 0.9); fill.position.set(-5, 3, -4); scene.add(key, fill, new AmbientLight('#fff', 0.9));
  const camera = new PerspectiveCamera(35, 1, reach / 500, reach * 50);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, size.z / 2, 0); camera.position.set(reach * 1.35, size.z / 2 + reach * 1.05, reach * 1.75); controls.minDistance = reach * 0.3; controls.maxDistance = reach * 8; controls.update();
  // Draw only when something changed, so an open page does not keep the GPU and battery busy.
  let queued = 0; const draw = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; renderer.render(scene, camera); }); };
  controls.addEventListener('change', draw);
  renderer.domElement.addEventListener('keydown', (e) => {
    const turn = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]; if (!turn) return;
    e.preventDefault(); const offset = camera.position.clone().sub(controls.target); offset.applyAxisAngle(new Vector3(0, 1, 0), turn[0]); offset.y += turn[1] * reach; camera.position.copy(controls.target).add(offset); controls.update(); draw();
  });
  const resize = () => { const w = container.clientWidth || 1, t = container.clientHeight || 1; renderer.setSize(w, t, false); camera.aspect = w / t; camera.updateProjectionMatrix(); draw(); };
  container.replaceChildren(renderer.domElement); const observer = new ResizeObserver(resize); observer.observe(container); resize();
  return {
    size: [size.x, size.y, size.z].map((n) => Math.round(n * 10) / 10) as [number, number, number],
    volumeCm3: Number.isFinite(mm3) && mm3 > 0 ? mm3 / 1000 : null,
    snapshot: () => new Promise((resolve, reject) => {
      const w = container.clientWidth, t = container.clientHeight; grid.visible = false; renderer.setPixelRatio(1); renderer.setSize(960, 720, false); camera.aspect = 4 / 3; camera.updateProjectionMatrix(); renderer.render(scene, camera);
      renderer.domElement.toBlob((b) => { grid.visible = true; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, t, false); camera.aspect = w / t; camera.updateProjectionMatrix(); draw(); if (b) resolve(b); else reject(new Error('無法產生封面圖。')); }, 'image/jpeg', 0.88);
    }),
    dispose: () => { observer.disconnect(); controls.dispose(); cancelAnimationFrame(queued); object.traverse((n) => { if (n instanceof Mesh) n.geometry.dispose(); }); renderer.dispose(); renderer.domElement.remove(); },
  };
}
