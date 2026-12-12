// Khephra, keeper of the Mothership: a procedural scarab in saffron and gold with a light-blue glow.
// Follows the visitor at a polite distance; during a tour it flies ahead along a route.
import * as pc from 'playcanvas';

export function buildKhephra(ctx) {
  const { app, device, std, hex, addMesh, sphereMesh, boxMesh, omni, PALETTE } = ctx;
  const P = PALETTE;
  const gold = std({ diffuse: hex(P.saffron), metalness: 0.15, gloss: 0.6, emissive: hex('#B07A00'), emissiveIntensity: 0.2 });
  const shell = std({ diffuse: hex('#E39A0E'), metalness: 0.2, gloss: 0.8, emissive: hex('#C46000'), emissiveIntensity: 0.2 });
  const dark = std({ diffuse: hex('#6E5200'), metalness: 0.1, gloss: 0.5 });
  const sun = std({ diffuse: new pc.Color(0, 0, 0), emissive: hex('#FF9A1A'), emissiveIntensity: 1.8, useLighting: false });
  const halo = std({ diffuse: new pc.Color(0, 0, 0), emissive: hex(P.light), emissiveIntensity: 1.0, useLighting: false, opacity: 0.16, blendType: pc.BLEND_ADDITIVE, depthWrite: false });
  const wingMat = std({ diffuse: new pc.Color(0, 0, 0), emissive: hex(P.light), emissiveIntensity: 0.7, useLighting: false, opacity: 0.1, blendType: pc.BLEND_ADDITIVE, depthWrite: false });
  wingMat.cull = pc.CULLFACE_NONE; wingMat.update();

  const root = new pc.Entity('khephra'); app.root.addChild(root);
  const body = new pc.Entity('kBody'); root.addChild(body);
  const o = { parent: body, cast: false };
  addMesh(sphereMesh, gold, { ...o, pos: [0, 0, 0.04], scale: [0.15, 0.085, 0.2], name: 'abdomen' });
  const elL = new pc.Entity('elL'), elR = new pc.Entity('elR');
  elL.setLocalPosition(-0.02, 0.04, -0.08); elR.setLocalPosition(0.02, 0.04, -0.08); body.addChild(elL); body.addChild(elR);
  addMesh(sphereMesh, shell, { parent: elL, cast: false, pos: [-0.06, 0, 0.13], scale: [0.085, 0.06, 0.19], name: 'elytraL' });
  addMesh(sphereMesh, shell, { parent: elR, cast: false, pos: [0.06, 0, 0.13], scale: [0.085, 0.06, 0.19], name: 'elytraR' });
  addMesh(sphereMesh, gold, { ...o, pos: [0, 0.02, -0.15], scale: [0.12, 0.07, 0.085], name: 'thorax' });
  addMesh(sphereMesh, dark, { ...o, pos: [0, 0.0, -0.25], scale: [0.075, 0.045, 0.06], name: 'head' });
  for (let i = -2; i <= 2; i++) addMesh(boxMesh, dark, { ...o, pos: [i * 0.022, -0.005, -0.31], rot: [0, i * 12, 0], scale: [0.012, 0.012, 0.04], name: 'rake' });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    addMesh(boxMesh, dark, { ...o, pos: [s * 0.13, -0.06, -0.12 + k * 0.1], rot: [0, s * (25 - k * 25), s * -35], scale: [0.14, 0.012, 0.012], name: 'leg' });
  }
  const wings = [];
  for (const s of [-1, 1]) {
    const hinge = new pc.Entity('wing'); hinge.setLocalPosition(s * 0.05, 0.06, -0.1); body.addChild(hinge);
    addMesh(sphereMesh, wingMat, { parent: hinge, cast: false, receive: false, pos: [s * 0.16, 0, 0.06], scale: [0.16, 0.004, 0.075], name: 'wingMem' });
    wings.push({ hinge, s });
  }
  addMesh(sphereMesh, sun, { ...o, pos: [0, 0.13, -0.29], scale: [0.042, 0.042, 0.042], name: 'sunDisk' });
  const sunGlow = std({ diffuse: new pc.Color(0, 0, 0), emissive: hex(P.saffron), emissiveIntensity: 1.0, useLighting: false, opacity: 0.18, blendType: pc.BLEND_ADDITIVE, depthWrite: false });
  addMesh(sphereMesh, sunGlow, { ...o, pos: [0, 0.13, -0.29], scale: [0.065, 0.065, 0.065], name: 'sunHalo' });
  void halo;
  const auraMat = std({ diffuse: new pc.Color(0, 0, 0), emissive: hex(P.light), emissiveIntensity: 0.7, useLighting: false, opacity: 0.03, blendType: pc.BLEND_ADDITIVE, depthWrite: false });
  // light-blue glow: a soft ring under the body plus a small light (a full aura sphere washed the colours out)
  const ringMat = std({ diffuse: new pc.Color(0, 0, 0), emissive: hex(P.light), emissiveIntensity: 2.4, useLighting: false });
  const aura = addMesh(pc.Mesh.fromGeometry(device, new pc.TorusGeometry({ ringRadius: 0.26, tubeRadius: 0.009, segments: 48, sides: 8 })), ringMat, { parent: root, cast: false, receive: false, pos: [0, -0.1, 0], name: 'aura' });
  void auraMat;
  root.setLocalScale(1.25, 1.25, 1.25);
  const light = omni([0, 0, 0], P.light, 0.6, 3.0);

  const pos = new pc.Vec3(0, 2.4, 10), vel = new pc.Vec3(), target = new pc.Vec3(0, 2.4, 10);
  let yaw = 0, mode = 'follow', path = null, onArrive = null, flying = 0;
  const aabb = new pc.BoundingBox(pos.clone(), new pc.Vec3(0.5, 0.45, 0.5));
  const tmp = new pc.Vec3();

  function follow(camPos, camYawDeg) {
    const yr = camYawDeg * Math.PI / 180;
    const fx = -Math.sin(yr), fz = -Math.cos(yr), rx = Math.cos(yr), rz = -Math.sin(yr);
    target.set(camPos.x + fx * 2.4 + rx * 1.1, camPos.y + 0.05, camPos.z + fz * 2.4 + rz * 1.1);
  }

  function update(dt, t, camPos, camYawDeg, clampFn) {
    if (mode === 'follow') follow(camPos, camYawDeg);
    else if (mode === 'lead' && path) {
      const p = path[0];
      target.set(p[0], p[1], p[2]);
      if (pos.distance(target) < 0.6) {
        path.shift();
        if (!path.length) { path = null; mode = 'hold'; const cb = onArrive; onArrive = null; if (cb) cb(); }
      }
    }
    // spring toward the target; lead flights are quicker
    const k = mode === 'lead' ? 14 : 6, damp = mode === 'lead' ? 7 : 5;
    tmp.sub2(target, pos).mulScalar(k * dt);
    vel.add(tmp);
    vel.mulScalar(Math.exp(-damp * dt));
    const maxV = mode === 'lead' ? 9 : 7;
    if (vel.length() > maxV) vel.normalize().mulScalar(maxV);
    pos.add(tmp.copy(vel).mulScalar(dt));
    if (clampFn) clampFn(pos);
    const speed = vel.length();
    flying += ((speed > 0.4 ? 1 : 0.25) - flying) * Math.min(1, dt * 4);
    if (speed > 0.15) {
      const want = Math.atan2(-vel.x, -vel.z) * 180 / Math.PI;
      let d = want - yaw; d = ((d + 540) % 360) - 180; yaw += d * Math.min(1, dt * 5);
    } else if (mode !== 'lead') {
      let d = camYawDeg + 180 - yaw; d = ((d + 540) % 360) - 180; yaw += d * Math.min(1, dt * 1.5);
    }
    const bob = Math.sin(t * 2.1) * 0.06;
    root.setPosition(pos.x, pos.y + bob, pos.z);
    root.setEulerAngles(0, yaw, 0);
    body.setLocalEulerAngles(-vel.y * 6 + Math.sin(t * 1.3) * 4, 0, Math.sin(t * 0.9) * 6);
    const flap = Math.sin(t * (18 + flying * 10)) * (12 + flying * 28);
    for (const w of wings) w.hinge.setLocalEulerAngles(0, w.s * (10 + 20 * flying), w.s * flap);
    elL.setLocalEulerAngles(0, 0, flying * 22); elR.setLocalEulerAngles(0, 0, -flying * 22);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    aura.setLocalScale(1 + pulse * 0.12, 1, 1 + pulse * 0.12); ringMat.emissiveIntensity = 1.6 + pulse * 1.4; ringMat.update();
    light.setPosition(pos.x, pos.y + bob + 0.1, pos.z);
    light.light.intensity = 0.45 + pulse * 0.25;
    aabb.center.copy(root.getPosition());
  }

  return {
    root, aabb,
    get pos() { return pos; },
    get mode() { return mode; },
    lead(points, cb) { mode = 'lead'; path = points.map((p) => p.slice()); onArrive = cb || null; },
    hold(p) { mode = 'hold'; path = null; target.set(p[0], p[1], p[2]); },
    follow() { mode = 'follow'; path = null; },
    place(p) { pos.set(p[0], p[1], p[2]); vel.set(0, 0, 0); },
    face(y) { yaw = y; },
    update
  };
}
