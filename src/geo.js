// Procedural geometry helpers.
import * as pc from 'playcanvas';

export function meshFrom(device, { positions, uvs, indices, normals, tangents = false }) {
  const mesh = new pc.Mesh(device);
  const n = normals || pc.calculateNormals(positions, indices);
  mesh.setPositions(positions);
  mesh.setNormals(n);
  if (uvs) mesh.setUvs(0, uvs);
  if (tangents && uvs) mesh.setVertexStream(pc.SEMANTIC_TANGENT, pc.calculateTangents(positions, n, uvs, indices), 4);
  mesh.setIndices(positions.length / 3 > 65535 ? new Uint32Array(indices) : indices);
  mesh.update(pc.PRIMITIVE_TRIANGLES);
  return mesh;
}

// Flat quad on XZ plane, y up, with explicit UV rule (v = 0 at +z edge).
export function floorQuad(device, halfW, zMax, zMin) {
  const positions = [-halfW, 0, zMax, halfW, 0, zMax, halfW, 0, zMin, -halfW, 0, zMin];
  const uvs = [0, 0, 1, 0, 1, 1, 0, 1];
  const indices = [0, 1, 2, 0, 2, 3];
  const normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
  return meshFrom(device, { positions, uvs, indices, normals });
}

// Vertical quad facing +z, centered at origin. uv (0,0) top-left so canvases map upright.
export function quad(device, w, h) {
  const x = w / 2, y = h / 2;
  const positions = [-x, y, 0, x, y, 0, x, -y, 0, -x, -y, 0];
  const uvs = [0, 0, 1, 0, 1, 1, 0, 1];
  const indices = [0, 2, 1, 0, 3, 2];
  const normals = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
  return meshFrom(device, { positions, uvs, indices, normals });
}

// Surface of revolution around Y. profile: [[radius, y], ...] bottom to top.
// flutes: { count, depth, y0, y1 } carves vertical channels into the shaft.
export function lathe(device, profile, segments = 48, flutes = null) {
  const positions = [], uvs = [], indices = [];
  const rows = profile.length;
  const yMin = profile[0][1], yMax = profile[rows - 1][1];
  for (let i = 0; i < rows; i++) {
    const [r, y] = profile[i];
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2;
      let rr = r;
      if (flutes && y >= flutes.y0 && y <= flutes.y1) {
        const edge = Math.min(1, (y - flutes.y0) / 0.35, (flutes.y1 - y) / 0.35);
        const f = Math.pow(Math.abs(Math.cos(a * flutes.count * 0.5)), 0.6);
        rr = r * (1 - flutes.depth * (1 - f) * edge);
      }
      positions.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
      uvs.push(s / segments, (y - yMin) / (yMax - yMin));
    }
  }
  const stride = segments + 1;
  for (let i = 0; i < rows - 1; i++) for (let s = 0; s < segments; s++) {
    const a = i * stride + s, b = a + 1, c = a + stride, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  return meshFrom(device, { positions, uvs, indices });
}

// Barrel vault: half cylinder along z, normals facing inward. Spring line at y=0, axis at y=0.
export function vault(device, radius, zMax, zMin, around = 48, along = 24, uvRepeat = 6) {
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j <= along; j++) {
    const z = zMax + (zMin - zMax) * (j / along);
    for (let i = 0; i <= around; i++) {
      const a = Math.PI * (i / around); // 0..PI from +x over the top to -x
      positions.push(Math.cos(a) * radius, Math.sin(a) * radius, z);
      uvs.push(i / around, (j / along) * uvRepeat);
    }
  }
  const stride = around + 1;
  for (let j = 0; j < along; j++) for (let i = 0; i < around; i++) {
    const a = j * stride + i, b = a + 1, c = a + stride, d = c + 1;
    indices.push(a, b, c, b, d, c); // inward winding
  }
  const normals = [];
  for (let k = 0; k < positions.length; k += 3) {
    const x = positions[k], y = positions[k + 1];
    const l = Math.hypot(x, y) || 1;
    normals.push(-x / l, -y / l, 0);
  }
  return meshFrom(device, { positions, uvs, indices, normals });
}

// Sweeps a rectangular profile (width across the path in-plane, depth along z) along a 2D path in XY.
export function sweep(device, path, width, depth, closed = false) {
  const positions = [], uvs = [], indices = [];
  const n = path.length;
  const frames = [];
  for (let i = 0; i < n; i++) {
    const p0 = path[Math.max(0, i - 1)], p1 = path[Math.min(n - 1, i + 1)];
    let tx = p1[0] - p0[0], ty = p1[1] - p0[1];
    const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    frames.push([path[i][0], path[i][1], -ty, tx]); // position, in-plane normal
  }
  const hw = width / 2, hd = depth / 2;
  // four sides: +normal face, -normal face, +z face, -z face
  const sides = [
    (f, t) => [f[0] + f[2] * hw, f[1] + f[3] * hw, t * hd * 2 - hd],
    (f, t) => [f[0] - f[2] * hw, f[1] - f[3] * hw, hd - t * hd * 2],
    (f, t) => [f[0] + f[2] * (hw - t * width), f[1] + f[3] * (hw - t * width), hd],
    (f, t) => [f[0] - f[2] * (hw - t * width), f[1] - f[3] * (hw - t * width), -hd]
  ];
  for (const side of sides) {
    const base = positions.length / 3;
    for (let i = 0; i < n; i++) {
      for (const t of [0, 1]) {
        const p = side(frames[i], t);
        positions.push(p[0], p[1], p[2]);
        uvs.push(t, i / (n - 1));
      }
    }
    for (let i = 0; i < n - 1; i++) {
      const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const mesh = meshFrom(device, { positions, uvs, indices });
  void closed;
  return mesh;
}

// Round-arched doorway frame path in XY: up the left jamb, over a semicircle, down the right.
export function archPath(halfW, jambH, steps = 32) {
  const pts = [[-halfW, 0], [-halfW, jambH]];
  for (let i = 1; i < steps; i++) {
    const a = Math.PI - (i / steps) * Math.PI;
    pts.push([Math.cos(a) * halfW, jambH + Math.sin(a) * halfW]);
  }
  pts.push([halfW, jambH], [halfW, 0]);
  return pts;
}

export function semicirclePath(r, steps = 48) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

// Flat arch-shaped panel (for the portal surface), facing +z, uv over its bounding box.
export function archPanel(device, halfW, jambH, steps = 32) {
  const positions = [0, (jambH + halfW) * 0.5, 0];
  const uvs = [0.5, 0.5];
  const outline = archPath(halfW, jambH, steps);
  const totalH = jambH + halfW;
  outline.push([-halfW, 0]);
  for (const [x, y] of outline) {
    positions.push(x, y, 0);
    uvs.push((x + halfW) / (halfW * 2), 1 - y / totalH);
  }
  const indices = [];
  for (let i = 1; i < outline.length; i++) indices.push(0, i + 1 > outline.length ? 1 : i + 1, i);
  const normals = [];
  for (let i = 0; i < positions.length / 3; i++) normals.push(0, 0, 1);
  return meshFrom(device, { positions, uvs, indices: indices.filter((v) => v <= outline.length), normals });
}

// Fill between a round arch and the flat top of its rectangular opening (both faces, use cull none).
// Facing +z, origin at the bottom center of the opening.
export function spandrel(device, halfW, jambH, steps = 24) {
  const positions = [], indices = [], uvs = [];
  const top = jambH + halfW;
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI - (i / steps) * Math.PI;
    const x = Math.cos(a) * halfW, y = jambH + Math.sin(a) * halfW;
    positions.push(x, y, 0, x, top, 0);
    uvs.push(i / steps, 1, i / steps, 0);
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  const normals = [];
  for (let i = 0; i < positions.length / 3; i++) normals.push(0, 0, 1);
  return meshFrom(device, { positions, uvs, indices, normals });
}

// Many boxes merged into one mesh (one draw call). items: [{ c: [x,y,z], s: [sx,sy,sz] }]
export function mergedBoxes(device, items) {
  const positions = [], normals = [], uvs = [], indices = [];
  const faces = [
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]
  ];
  for (const it of items) {
    const [cx, cy, cz] = it.c, [sx, sy, sz] = it.s;
    const h = [sx / 2, sy / 2, sz / 2];
    for (const [n, u, v] of faces) {
      const base = positions.length / 3;
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = [0, 1, 2].map((k) => (n[k] + u[k] * su + v[k] * sv) * h[k]);
        positions.push(cx + p[0], cy + p[1], cz + p[2]);
        normals.push(...n);
        uvs.push((su + 1) / 2, (sv + 1) / 2);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return meshFrom(device, { positions, normals, uvs, indices });
}

// Concave curved screen: arc of radius r around the origin, centered on -x, spanning `span` radians,
// from y0 to y1. Faces the origin. u runs left to right as seen from the origin.
export function curvedPanel(device, r, span, y0, y1, segs = 40) {
  const positions = [], uvs = [], indices = [], normals = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = Math.PI - span / 2 + span * t; // around -x
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    positions.push(x, y1, z, x, y0, z);
    uvs.push(t, 0, t, 1);
    normals.push(-Math.cos(a), 0, -Math.sin(a), -Math.cos(a), 0, -Math.sin(a));
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  return meshFrom(device, { positions, uvs, indices, normals });
}
