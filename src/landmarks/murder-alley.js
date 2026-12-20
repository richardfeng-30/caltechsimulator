// murder-alley.js: the service road from Annenberg to Red Door, past Watson, Central Engineering, Transportation and
// the Facilities shops. The route is the real one from the map; the clutter along it is invented to fit the name.
export const ROUTE = [
  [110, -199],
  [108.3, -190.2],
  [108.4, -168.9],
  [111.3, -149.1],
  [112, -133.2],
  [114.3, -130],
  [131.2, -127.5],
  [130.8, -95],
  [130.3, -59.5],
  [123.5, -48.8],
  [122.6, -20],
  [122.4, -8.2],
  [116, 15.5],
  [112.5, 25],
];
export default function build({
  THREE,
  heightAt,
  paint,
  mergeGeometries,
  material,
  records,
  inside,
}) {
  const parts = [],
    solids = [],
    lamps = [],
    root = new THREE.Group(),
    H = heightAt;
  let s = 11;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const blocked = (x, z) =>
    records.some(
      (b) =>
        x > b.box[0] &&
        x < b.box[2] &&
        z > b.box[1] &&
        z < b.box[3] &&
        inside(b.rings, x, z),
    );
  // put(x, z, yaw, list) places painted parts built around a local origin on the ground
  const put = (x, z, yaw, list, solid) => {
    if (blocked(x, z)) return false;
    const y = H(x, z);
    for (const [g, c, o] of list)
      parts.push(paint(g.rotateY(yaw).translate(x, y, z), c, o));
    if (solid) {
      const [w, d, h] = solid,
        c = Math.cos(yaw),
        n = Math.sin(yaw);
      solids.push({
        rings: [
          [
            [-w, -d],
            [w, -d],
            [w, d],
            [-w, d],
          ].map(([a, b]) => [x + a * c + b * n, z - a * n + b * c]),
        ],
        base: y - 1,
        top: y + h,
      });
    }
    return true;
  };
  const B = (w, h, d, x = 0, y = 0, z = 0) =>
      new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z),
    C = (r0, r1, h, x = 0, y = 0, z = 0, n = 14) =>
      new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y + h / 2, z);
  const dumpster = (c) => [
    [B(2.1, 1.1, 1.25, 0, 0.18), c],
    [B(2.2, 0.09, 1.35, 0, 1.28), "#2f3432"],
    [B(0.08, 0.9, 1.3, -0.7, 0.25), c, { shade: 0.8 }],
    [B(0.08, 0.9, 1.3, 0.7, 0.25), c, { shade: 0.8 }],
    ...[-0.85, 0.85].flatMap((x) =>
      [-0.5, 0.5].map((z) => [C(0.09, 0.09, 0.18, x, 0, z, 8), "#222"]),
    ),
  ];
  const barrel = (c) => [
    [C(0.29, 0.29, 0.88), c],
    [C(0.305, 0.305, 0.035, 0, 0.28), c, { shade: 0.75 }],
    [C(0.305, 0.305, 0.035, 0, 0.58), c, { shade: 0.75 }],
    [C(0.26, 0.26, 0.02, 0, 0.88), "#3b3d40"],
  ];
  const pallets = (n) =>
    Array.from({ length: n }, (_, i) => [
      [B(1.2, 0.03, 1, 0, i * 0.15 + 0.11), "#a07d52"],
      ...[-0.52, 0, 0.52].map((x) => [B(0.09, 0.1, 1, x, i * 0.15), "#8a6841"]),
    ]).flat();
  const crate = (k, c = "#9a7347") => [
    [B(k, k, k), c],
    ...[0, k - 0.09].flatMap((y) => [
      [B(k + 0.05, 0.09, k + 0.05, 0, y), c, { shade: 0.75 }],
    ]),
  ];
  const cone = () => [
    [B(0.36, 0.03, 0.36), "#2c2c2c"],
    [new THREE.ConeGeometry(0.14, 0.62, 12).translate(0, 0.33, 0), "#ff6c0c"],
    [C(0.075, 0.1, 0.1, 0, 0.3), "#f4efe4"],
  ];
  const tanks = () => [
    ...[-0.5, -0.18, 0.16, 0.48].map((x, i) => [
      C(0.12, 0.12, 1.25, x, 0.04),
      ["#3f6f8f", "#6d7f5a", "#b04a38", "#c9c3b4"][i],
    ]),
    ...[-0.5, -0.18, 0.16, 0.48].map((x) => [
      new THREE.SphereGeometry(0.12, 12, 6).translate(x, 1.29, 0),
      "#aeb2b4",
    ]),
    [B(1.4, 0.05, 0.06, 0, 0.85, 0.15), "#55585b"],
    [B(1.4, 0.06, 0.4), "#55585b"],
  ];
  const dewar = () => [
    [C(1.15, 1.15, 4.1, 0, 0.9, 0, 24), "#eceae2"],
    [
      new THREE.SphereGeometry(1.15, 24, 10)
        .scale(1, 0.45, 1)
        .translate(0, 5, 0),
      "#eceae2",
    ],
    [
      new THREE.SphereGeometry(1.15, 24, 10)
        .scale(1, 0.4, 1)
        .translate(0, 0.9, 0),
      "#d8d6cd",
    ],
    [C(1.17, 1.17, 0.5, 0, 3.4, 0, 24), "#3f6f8f"],
    ...[0, 1, 2].map((i) => [
      C(
        0.07,
        0.07,
        1,
        Math.cos(i * 2.1) * 0.85,
        0,
        Math.sin(i * 2.1) * 0.85,
        8,
      ),
      "#6f7376",
    ]),
    [C(0.05, 0.05, 4.6, 1.27, 0.4, 0, 8), "#b9bdbf"],
    [B(0.5, 0.7, 0.3, 1.2, 1), "#55585b"],
  ];
  const reel = () => [
    [
      new THREE.CylinderGeometry(0.72, 0.72, 0.08, 20)
        .rotateZ(Math.PI / 2)
        .translate(-0.36, 0.72, 0),
      "#a07d52",
    ],
    [
      new THREE.CylinderGeometry(0.72, 0.72, 0.08, 20)
        .rotateZ(Math.PI / 2)
        .translate(0.36, 0.72, 0),
      "#a07d52",
    ],
    [
      new THREE.CylinderGeometry(0.44, 0.44, 0.66, 16)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.72, 0),
      "#2b2b2d",
    ],
  ];
  const hvac = () => [
    [B(1.9, 1.5, 1.2, 0, 0.12), "#b5b2a8"],
    ...Array.from({ length: 8 }, (_, i) => [
      B(1.6, 0.05, 0.03, 0, 0.34 + i * 0.14, 0.615),
      "#7d7c75",
    ]),
    [C(0.46, 0.46, 0.06, 0, 1.62, 0, 18), "#4a4b4d"],
    [B(2, 0.12, 1.3), "#8f8d85"],
  ];
  const van = (c) => [
    [B(1.9, 1.5, 4.5, 0, 0.42), c],
    [B(1.82, 0.62, 3.5, 0, 1.9, 0.35), c],
    [B(1.7, 0.5, 0.08, 0, 1.42, -2.0).rotateX(-0.16), "#3d4a52"],
    [B(1.93, 0.42, 0.9, 0, 1.4, -1.2), "#3d4a52"],
    [B(1.93, 0.1, 4.3, 0, 0.95), "#ff6c0c"],
    [B(1.6, 0.16, 0.06, 0, 0.78, -2.27), "#fff0c0", { glow: 0.5 }],
    ...[-0.86, 0.86].flatMap((x) =>
      [-1.45, 1.4].map((z) => [
        new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16)
          .rotateZ(Math.PI / 2)
          .translate(x, 0.36, z),
        "#232323",
      ]),
    ),
  ];
  // clutter pairs with the walls: [x, z, yaw, what, solid half-size and height]
  const L = [
    [113, -182, 1.57, dumpster("#3c6b50"), [1.1, 0.7, 1.35]],
    [112.9, -179, 1.5, dumpster("#34507c"), [1.1, 0.7, 1.35]],
    [112.8, -174, 0.2, barrel("#34507c"), [0.3, 0.3, 0.9]],
    [112.9, -173.2, 0, barrel("#b8862c"), [0.3, 0.3, 0.9]],
    [112.4, -165, 1.57, hvac(), [1, 0.7, 1.65]],
    [103.5, -172, 1.57, tanks(), [0.75, 0.25, 1.4]],
    [100.2, -160, 0, dewar(), [1.2, 1.2, 5.4]],
    [102.6, -151.5, 0.1, pallets(6), [0.6, 0.5, 0.95]],
    [103.9, -150.2, 0.4, pallets(3), [0.6, 0.5, 0.5]],
    [116.5, -146, 1.6, hvac(), [1, 0.7, 1.65]],
    [117.5, -142.6, 0, crate(1.1), [0.55, 0.55, 1.1]],
    [118.6, -141.3, 0.3, crate(0.8), [0.4, 0.4, 0.8]],
    [
      117.6,
      -142.5,
      0.5,
      crate(0.7).map(([g, c, o]) => [g.translate(0, 1.1, 0), c, o]),
    ],
    [106, -137, 0.8, reel(), [0.45, 0.72, 1.44]],
    [107.2, -131.5, 0.2, barrel("#a8452f"), [0.3, 0.3, 0.9]],
    [106.5, -131, 0, barrel("#4a4b4d"), [0.3, 0.3, 0.9]],
    [119, -133.4, 0.1, cone()],
    [121.5, -133.2, 0.4, cone()],
    [124, -133.1, 0.2, cone()],
    [137.4, -112, 0, van("#f1ece0"), [1, 2.3, 2.4]],
    [137.2, -104, 0.06, van("#cfc6b6"), [1, 2.3, 2.4]],
    [126.2, -112, 1.57, dumpster("#6b5a3a"), [0.7, 1.1, 1.35]],
    [126.1, -97, 1.57, tanks(), [0.25, 0.75, 1.4]],
    [125.7, -93, 0, barrel("#34507c"), [0.3, 0.3, 0.9]],
    [126.3, -92.4, 0, barrel("#34507c"), [0.3, 0.3, 0.9]],
    [126.2, -84, 0.2, pallets(8), [0.6, 0.5, 1.25]],
    [125.8, -77, 1.5, reel(), [0.72, 0.45, 1.44]],
    [126.5, -73, 0.3, reel(), [0.45, 0.72, 1.44]],
    [121.8, -60, 1.57, hvac(), [0.7, 1, 1.65]],
    [126.5, -38, 1.57, dumpster("#3c6b50"), [0.7, 1.1, 1.35]],
    [118.4, -27, 0.2, crate(1), [0.5, 0.5, 1]],
    [118.6, -25.6, 0.1, crate(0.75), [0.4, 0.4, 0.75]],
    [126.3, -24, 0, barrel("#b8862c"), [0.3, 0.3, 0.9]],
    [118, -14, 0, cone()],
    [126.3, -30, 1.57, tanks(), [0.25, 0.75, 1.4]],
  ];
  for (const [x, z, a, list, solid] of L) put(x, z, a, list, solid);
  // pipe runs and cable trays along the flanking walls, with elbows down to the ground
  const pipe = (a, b, r, c) => {
    const A = new THREE.Vector3(...a),
      d = new THREE.Vector3(...b).sub(A),
      l = d.length();
    parts.push(
      paint(
        new THREE.CylinderGeometry(r, r, l, 10)
          .translate(0, l / 2, 0)
          .applyQuaternion(
            new THREE.Quaternion().setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              d.normalize(),
            ),
          )
          .translate(...a),
        c,
      ),
    );
  };
  const run = (x, z0, z1, side, ys) =>
    ys.forEach(([y, r, c], i) => {
      const g = Math.max(H(x, z0), H(x, z1)),
        X = x + side * (0.16 + i * 0.05);
      pipe([X, g + y, z0], [X, g + y, z1], r, c);
      pipe([X, g + y, z1], [X, g - 0.5, z1], r, c);
      for (let z = z0 + 2; z < z1; z += 4)
        parts.push(
          paint(
            B(0.34, 0.05, 0.07).translate(x + side * 0.1, g + y - r - 0.06, z),
            "#55585b",
          ),
        );
    });
  run(113.75, -186, -156, -1, [
    [4.4, 0.13, "#c9c3b4"],
    [4.0, 0.09, "#a8452f"],
    [3.65, 0.07, "#8d9296"],
  ]);
  run(141.1, -113, -90, -1, [
    [4.8, 0.16, "#c9c3b4"],
    [4.3, 0.09, "#3f6f8f"],
  ]);
  run(124.2, -109, -93, 1, [
    [3.2, 0.11, "#8d9296"],
    [2.85, 0.07, "#b8862c"],
  ]);
  run(121, -62, -34, 1, [
    [3.9, 0.13, "#c9c3b4"],
    [3.5, 0.08, "#a8452f"],
  ]);
  // pipe bridges overhead: the sky narrows
  for (const [x0, x1, z] of [
    [89.6, 114, -158],
    [113.8, 120.5, -139.3],
    [121, 142, -83],
    [120.5, 142, -47],
  ]) {
    const g = H((x0 + x1) / 2, z);
    for (const [dy, r, c, dz] of [
      [5.6, 0.17, "#c9c3b4", 0],
      [5.5, 0.1, "#a8452f", 0.4],
      [5.5, 0.1, "#3f6f8f", -0.35],
    ])
      pipe([x0, g + dy, z + dz], [x1, g + dy, z + dz], r, c);
    for (let x = x0; x < x1; x += 2.2)
      parts.push(
        paint(B(0.07, 0.06, 1.2).translate(x, g + 5.24, z), "#55585b"),
      );
    parts.push(
      paint(
        B(x1 - x0, 0.07, 0.07).translate((x0 + x1) / 2, g + 5.2, z + 0.58),
        "#55585b",
      ),
      paint(
        B(x1 - x0, 0.07, 0.07).translate((x0 + x1) / 2, g + 5.2, z - 0.58),
        "#55585b",
      ),
    );
  }
  // wall lamps on brackets: some steady, some dying
  const flick = [];
  for (const [x, z, d, bad] of [
    [113.5, -188, -1, 0],
    [113.5, -171, -1, 1],
    [89.8 + 4.2, -167, 1, 0],
    [120.2, -147.5, -1, 0],
    [125.4, -138, -1, 1],
    [124.3, -101, 1, 1],
    [141, -95, -1, 0],
    [125.3, -72, 1, 0],
    [121.1, -52, 1, 1],
    [121.1, -35, 1, 0],
    [125, -20, -1, 0],
  ]) {
    const y = H(x, z) + 4.1;
    parts.push(
      paint(B(0.5, 0.05, 0.05).translate(x + d * 0.25, y + 0.12, z), "#3b3d40"),
      paint(
        new THREE.CylinderGeometry(0.06, 0.24, 0.2, 12).translate(
          x + d * 0.5,
          y + 0.04,
          z,
        ),
        "#3b4a44",
      ),
      paint(
        new THREE.SphereGeometry(0.1, 10, 8).translate(
          x + d * 0.5,
          y - 0.06,
          z,
        ),
        "#fff0c8",
        { glow: bad ? 0.35 : 1 },
      ),
    );
    if (bad) flick.push({ x: x + d * 0.6, y: y - 0.2, z });
    else
      lamps.push({
        x: x + d * 0.8,
        y: y - 0.2,
        z,
        r: 7.5,
        c: [1.0, 0.66, 0.3],
      });
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), material);
  root.add(mesh);
  const band = (a, b, w) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz),
      nx = (-dz / l) * w,
      nz = (dx / l) * w;
    return [
      [a[0] + nx, a[1] + nz],
      [b[0] + nx, b[1] + nz],
      [b[0] - nx, b[1] - nz],
      [a[0] - nx, a[1] - nz],
    ];
  };
  const yard = [
    [
      [95, -196],
      [114, -196],
      [114, -152],
      [120, -152],
      [122, -138],
      [143, -138],
      [143, -120],
      [104, -127],
      [97, -134],
      [90, -135],
      [90, -181],
      [95, -181],
    ],
    [
      [125, -128],
      [142, -128],
      [142, -18],
      [121, -8],
      [121, -66],
      [125, -92],
    ],
  ];
  root.userData = {
    solids,
    lamps,
    paint: [
      ...yard.map((r) => ({
        rings: [r],
        color: "#6c6862",
        under: true,
        mask: "#00f",
      })),
      ...ROUTE.slice(1, 9).map((a, i) => ({
        rings: [band(a, ROUTE[i + 2], 2.1)],
        color: "#5f5c59",
        under: true,
        mask: "#00f",
      })),
    ],
    keep: yard,
    spots: {
      alley: ROUTE,
      flick,
      vents: [
        [106, -177],
        [109.5, -154],
        [127.5, -104],
        [133.5, -79],
        [124.5, -43],
      ].map(([x, z]) => ({ x, y: H(x, z), z })),
    },
  };
  return root;
}
