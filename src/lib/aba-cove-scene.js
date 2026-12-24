import * as THREE from 'three';

const PI = Math.PI;
const TAU = PI * 2;
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const COLOR_MAT = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    toneMapped: false,
});

const PALETTE = {
    aqua: [0.004, 0.647, 0.603],
    navy: [0.046, 0.123, 0.18],
    night: [0.021, 0.042, 0.079],
    gold: [0.93, 0.591, 0.077],
    pale: [1, 0.86, 0.42],
    ivory: [1, 0.926, 0.776],
    iris: [0.097, 0.082, 0.1],
    dot: [0.011, 0.32, 0.33],
    mint: [0.688, 0.807, 0.555],
    bowl: [0.46, 0.67, 0.458],
    light: [1, 1, 0.96],
    coral: [1, 0.45, 0.34],
    silver: [0.71, 0.74, 0.7],
    pink: [1, 0.46, 0.38],
};

function addMesh(parent, geometry, material = COLOR_MAT) {
    if (!geometry.index) {
        geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
    }
    if (!geometry.attributes.color) {
        geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
}

function paint(colors, index, name, nx, ny, nz, shade = 1, wet = 0) {
    const rgb = PALETTE[name];
    const aqua = name === 'aqua';
    const metal = name === 'gold' || name === 'pale' || name === 'silver';
    const specA = Math.max(0, nz * 0.78 - ny * 0.568 - nx * 0.271);
    const specB = Math.max(0, nz * 0.47 - ny * 0.771 + nx * 0.43);
    const rim = Math.max(0, 0.93 - nz);
    const light = clamp(0.45 - 0.38 * nx - 0.68 * ny + 0.545 * nz, 0.06, 1.25);
    let body = name === 'ivory' ? 0.79 + 0.21 * light + 0.05 * specB : aqua ? 0.285 + 0.64 * light + 0.07 * specB : 0.37 + 0.61 * light + 0.17 * specB;
    const fresnel = rim * rim * clamp(0.42 - 0.44 * ny + 0.24 * nx, 0.04, 0.85);
    let highlight = (metal ? 0.96 : aqua ? 0.28 : name === 'mint' ? 0.27 : 0.18) * specA ** (metal ? 17 : 27) + 0.25 * specB ** 23;
    if (name === 'navy' || name === 'night' || name === 'iris') highlight = 0.42 * specA ** 48 + 0.073 * specB ** 18;
    if (metal) {
        body = 0.29 + 0.78 * light + 0.26 * Math.sin(ny * 11 + nx * 4 + nz * 6);
        highlight += 0.31 * Math.max(0, Math.sin(ny * 12 - nx * 3 + 1.3)) ** 12;
    }
    if (name === 'light') {
        highlight = 1;
        body = 1;
    }
    if (aqua) {
        highlight += 0.33 * Math.max(0, 0.35 * nx + 0.35 * ny - 0.875 * nz) ** 6 + 0.28 * Math.max(0, nz * 0.34 - nx * 0.9 + ny * 0.267) ** 28;
    }
    const glow = (aqua ? 0.85 : metal ? 0.26 : name === 'navy' ? 0.55 : 0.15) * fresnel + (aqua ? 0.26 * Math.max(0, 1 - nz * 4) : 0);
    let r = rgb[0];
    let g = rgb[1];
    let b = rgb[2];
    if (wet > 0) {
        r += wet * 0.43;
        g += wet * 0.04;
        b -= wet * 0.14;
    }
    const i = index * 3;
    colors[i] = Math.min(1, (r * body + highlight + 0.62 * glow) * shade);
    colors[i + 1] = Math.min(1, (g * body + highlight * 0.84 + 0.88 * glow) * shade);
    colors[i + 2] = Math.min(1, (b * (body + (1 - light) * 0.14) + highlight * 0.87 + glow) * shade);
}

function shadeMesh(mesh, name, shadeFn) {
    const geometry = mesh.geometry;
    const normals = geometry.attributes.normal;
    const positions = geometry.attributes.position;
    const colors = geometry.attributes.color;
    const normal = vec();
    for (let i = 0; i < normals.count; i += 1) {
        normal.fromBufferAttribute(normals, i).applyQuaternion(mesh.quaternion);
        paint(
            colors.array,
            i,
            name,
            normal.x,
            normal.y,
            normal.z,
            shadeFn ? shadeFn(positions.getX(i), positions.getY(i), positions.getZ(i)) : 1,
        );
    }
    colors.needsUpdate = true;
    return mesh;
}

function group(parent, x = 0, y = 0, z = 0) {
    const node = new THREE.Group();
    parent.add(node);
    node.position.set(x, y, z);
    return node;
}

function sphere(parent, x, y, z, sx, sy, sz, color, segments = 24, shadeFn) {
    const mesh = addMesh(parent, new THREE.SphereGeometry(1, segments, Math.max(9, Math.ceil(segments * 0.62))));
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    return shadeMesh(mesh, color, shadeFn);
}

function torus(parent, x, y, z, radius, tube, color, segments = 64) {
    const mesh = addMesh(parent, new THREE.TorusGeometry(radius, tube, segments < 32 ? 7 : 14, segments));
    mesh.position.set(x, y, z);
    return shadeMesh(mesh, color);
}

function cylinder(parent, x, y, z, radiusTop, radiusBottom, height, color, segments = 22) {
    const mesh = addMesh(parent, new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments));
    mesh.position.set(x, y, z);
    return shadeMesh(mesh, color);
}

function tube(parent, points, radius, color, tubular = 26, radial = 10) {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => vec(...point)));
    const geometry = new THREE.TubeGeometry(curve, tubular, 1, radial, false);
    const positions = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const cursor = vec();
    for (let i = 0; i <= tubular; i += 1) {
        const nextRadius = typeof radius === 'function' ? radius(i / tubular) : radius;
        curve.getPointAt(i / tubular, cursor);
        for (let j = 0; j <= radial; j += 1) {
            const index = i * (radial + 1) + j;
            positions.setXYZ(
                index,
                cursor.x + normals.getX(index) * nextRadius,
                cursor.y + normals.getY(index) * nextRadius,
                cursor.z + normals.getZ(index) * nextRadius,
            );
        }
    }
    return shadeMesh(addMesh(parent, geometry), color);
}

function sucker(parent, scale) {
    const node = group(parent);
    sphere(node, 0, 0, -0.18, 0.99, 0.99, 0.43, 'bowl', 12);
    torus(node, 0, 0, 0.015, 0.723, 0.301, 'mint', 16);
    sphere(node, 0, 0.045, 0.02, 0.51, 0.51, 0.124, 'bowl', 10);
    node.scale.setScalar(scale);
    return node;
}

function makeEye(parent, right) {
    const eye = group(parent, right ? 87 : -88, right ? 21 : 7, 138);
    const radius = right ? 65 : 78;
    eye.rotation.z = right ? -0.103 : 0.272;
    const rings = group(eye);
    torus(rings, 0, 0, 9, radius + 4, 13, 'navy');
    torus(rings, 0, 0, 16, radius + 4, 6, 'night');
    torus(rings, 0, 0, 14, radius - 4, 3.5, 'dot');
    sphere(eye, 0, 0, 0, radius - 2, radius - 1, 53, 'ivory', 56, (_x, y, z) => 0.91 + 0.13 * Math.max(z, 0) - 0.05 * y);
    const ball = group(eye);
    ball.scale.set(radius - 2, radius - 1, 53);
    const iris = group(ball);
    const pupil = group(iris, 0, 0, 1);
    const look = vec();
    const forward = vec(0, 0, 1);
    sphere(pupil, 0, 0, -0.063, 0.36, 0.46, 0.133, 'iris', 34);
    sphere(pupil, 0, -0.006, -0.048, 0.338, 0.43, 0.133, 'night', 32);
    sphere(pupil, 0.105, -0.114, 0.085, 0.078, 0.086, 0.032, 'light', 16);
    sphere(pupil, -0.095, 0.052, 0.089, 0.035, 0.034, 0.02, 'light', 12);
    const lidRoot = group(eye);
    lidRoot.scale.z = 62 / radius;
    const lid = group(lidRoot);
    const lidMesh = addMesh(lid, new THREE.SphereGeometry(1, 48, 23, 0, TAU, PI / 2, PI / 2));
    lidMesh.scale.set(radius, radius, radius);
    shadeMesh(lidMesh, 'aqua', (_x, _y, z) => 0.88 + 0.095 * z);
    const lidEdge = Array.from({ length: 15 }, (_, i) => [Math.cos((PI * i) / 14) * (radius - 0.2), 0, Math.sin((PI * i) / 14) * radius]);
    tube(lid, lidEdge, (t) => 2.7 + 2.3 * Math.sin(t * PI), 'night', 38);
    const brow = group(eye, 0, -radius - 13, 36);
    tube(brow, [[-63, -11, 0], [-42, 6, 2], [-6, -8, 4], [29, -16, 2], [57, -8, 0]], (t) => 0.6 + Math.sin(t * PI) ** 0.7 * 7.6, 'night');
    brow.visible = !!right;
    return (dx, dy, closed, wow, focus, time) => {
        const px = clamp((right ? -1 : 1) * 23 * focus + dx * 22, -radius * 0.54, radius * 0.54);
        const py = clamp(9 + dy * 19, -17, 25);
        look.set(px / radius, py / radius, Math.sqrt(Math.max(0.05, 1 - (px / radius) ** 2 - (py / radius) ** 2)));
        iris.quaternion.setFromUnitVectors(forward, look);
        pupil.visible = closed < 0.94;
        pupil.scale.setScalar(Math.max(0.66, 1 - 0.28 * wow));
        lid.rotation.x = 0.014 + wow * 0.78 - (1.61 + wow * 0.8) * closed;
        brow.position.y = -radius - 21 - 18 * wow + Math.sin(time * 2.6) * 2;
        brow.rotation.z = 0.16 * wow;
    };
}

function makePen(parent) {
    const pen = group(parent);
    cylinder(pen, 0, 0, 0, 10.5, 10.5, 126, 'gold', 8);
    cylinder(pen, 0, -67, 0, 10.8, 11, 12, 'silver');
    cylinder(pen, 0, -80, 0, 10.5, 10.5, 16, 'coral');
    cylinder(pen, 0, 76, 0, 2.6, 10.5, 26, 'ivory', 8);
    cylinder(pen, 0, 92, 0, 0.1, 3.7, 10, 'night', 8);
    return pen;
}

function makeLens(parent) {
    const lens = group(parent);
    const handle = group(lens);
    handle.rotation.z = 0.8;
    cylinder(handle, 0, 157, 0, 18, 18, 95, 'navy');
    for (const y of [111, 125, 202]) cylinder(handle, 0, y, 0, 20, 20, y === 111 ? 19 : 9, 'gold');
    sphere(handle, 0, 207, 0, 18, 3, 18, 'pale', 24);
    torus(lens, 0, 0, 0, 108, 12, 'gold', 108);
    torus(lens, 0, 0, 7, 101, 4.5, 'pale', 90);
    torus(lens, 0, 0, 3, 97, 3.8, 'navy', 86);
    tube(lens, [[-81, -29, 2], [-65, -56, 6], [-42, -73, 7], [-23, -79, 6]], (t) => 0.12 + Math.sin(t * PI) * 2.5, 'light', 32);
    sphere(lens, -47, -59, 5, 10, 4, 2, 'light', 20).rotation.z = -0.45;
    return lens;
}

function makeHead(parent) {
    const head = group(parent);
    const positions = sphere(head, 0, 0, 0, 224, 205, 152, 'aqua', 108, (x, y, z) => {
        if (z < 0) return 1;
        const left = Math.hypot(x + 0.4, (y - 0.036) * 0.952);
        const right = Math.hypot(x - 0.395, (y - 0.1) * 0.965);
        const socket = Math.min(left - 0.39, right - 0.345);
        return (1 - 0.35 * Math.exp(-Math.abs(socket) * 10)) * (1 - 0.125 * Math.max(0, y)) * (1 + 0.018 * Math.sin(47 * x + 32 * y) * Math.sin(y * 37) + 0.095 * y);
    }).geometry.attributes.position;
    for (let i = 0; i < positions.count; i += 1) {
        const y = positions.getY(i);
        positions.setX(i, positions.getX(i) * (1 - 0.085 * y));
    }
    for (const [x, y, size] of [[113, -119, 22], [151, -82, 17], [171, -46, 11], [186, -26, 5], [-137, -120, 9], [-161, -89, 5]]) {
        const z = 152 * Math.sqrt(Math.max(0.01, 1 - (x / (224 * (1 - 0.085 * y / 205))) ** 2 - (y / 205) ** 2));
        const spot = sphere(head, x, y, z - 0.1, size * 1.15, size, 2.8, 'dot', 30);
        spot.quaternion.setFromUnitVectors(vec(0, 0, 1), vec(x / 224 ** 2, y / 205 ** 2, z / 152 ** 2).normalize());
        shadeMesh(spot, 'dot');
    }
    const eyes = [makeEye(head, 0), makeEye(head, 1)];
    tube(head, [[-20, 22, 154], [-3, 10, 156], [7, 10, 156], [22, 24, 154]], 8, 'navy');
    for (const side of [-1, 1]) {
        tube(head, [[side * 162, 21, 144], [side * 193, 17, 105], [side * 213, 12, 30], [side * 218, 15, -5]], 10, 'navy');
        sphere(head, side * 166, 21, 154, 6, 6, 7, 'gold');
    }
    const smile = group(head, 19, 112, 122);
    tube(smile, [[-49, 1, -6], [-21, 6, 3], [5, 4, 3], [21, -5, 3], [36, -23, 5]], (t) => 0.35 + 5.5 * Math.sin(PI * t) ** 0.75, 'night');
    const wowMouth = sphere(head, 15, 125, 122, 15, 21, 6, 'night');
    const blush = [-1, 1].map((side) => sphere(head, side * 131, 91, 106, 23, 6, 4, 'pink'));
    return {
        head,
        update(pose, time) {
            eyes.forEach((eye, index) => eye(pose.dx, pose.dy, Math.max(pose.closed, index ? pose.wink : 0), pose.wow, pose.focus, time));
            smile.visible = pose.wow < 0.55;
            wowMouth.visible = !smile.visible;
            smile.rotation.z = -0.06 * Math.sin(time * 2) - 0.07 * pose.dx;
            blush.forEach((spot) => {
                spot.visible = pose.blush > 0.45;
            });
        },
    };
}

function makeArm(parent, index) {
    const cardArm = index >= 1 && index <= 3;
    const lensArm = index === 0;
    const suckerArm = index === 4;
    const segments = 54;
    const sides = 22;
    const root = group(parent);
    const geometry = new THREE.PlaneGeometry(1, 1, sides, segments);
    const mesh = addMesh(root, geometry);
    const positions = geometry.attributes.position;
    const colors = geometry.attributes.color;
    const curve = new THREE.CatmullRomCurve3([], false, 'catmullrom', 0.445);
    const tipSucker = suckerArm ? sucker(root, 33) : null;
    const tip = suckerArm ? null : sphere(root, 0, 0, 0, 1, 1, 1, 'aqua', 16);
    const cups = Array.from({ length: cardArm ? 5 : 9 }, () => sucker(root, 1));
    const point = vec();
    const tangent = vec();
    const side = vec();
    const up = vec();
    const axis = vec(0, 0, 1);
    const offset = vec();
    const cupDir = vec();
    const circle = [];
    for (let i = 0; i <= sides; i += 1) circle.push([Math.cos((i / sides) * TAU), Math.sin((i / sides) * TAU)]);
    const rayPoints = Array.from({ length: segments + 1 }, () => vec());
    const radii = [];
    const twist = [-0.95, 0.85, -0.86, 0.8, -0.58, 0.76, -0.72, 0.72][index];

    function pose(knots, time, wave, scale) {
        curve.points = knots;
        for (let i = 0; i <= segments; i += 1) curve.getPoint(i / segments, rayPoints[i]);
        for (let i = 0; i <= segments; i += 1) {
            const t = i / segments;
            point.copy(rayPoints[i]);
            tangent.subVectors(rayPoints[Math.min(segments, i + 1)], rayPoints[Math.max(0, i - 1)]).normalize();
            side.crossVectors(axis, tangent);
            if (side.lengthSq() < 1e-5) side.set(1, 0, 0);
            else side.normalize();
            up.crossVectors(tangent, side).normalize();
            const start = (cardArm ? 40 : lensArm ? 43 : suckerArm ? 44 : 36) * scale;
            const end = (cardArm || lensArm ? 19 : suckerArm ? 32 : 12) * scale;
            const radius = (start * (1 - t) + end * t) * (1 + 0.1 * Math.sin(t * PI * 2 + time * 2 + index) * wave) * (suckerArm ? 1 : Math.sqrt(Math.max(1e-4, 1 - clamp((t - 0.912) / 0.088, 0, 1) ** 2)));
            radii[i] = radius;
            const angle = twist + 0.195 * Math.sin(t * 7 + time * 1.76 + index);
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            for (let j = 0; j <= sides; j += 1) {
                const [cx, cy] = circle[j];
                const vertex = i * (sides + 1) + j;
                offset.copy(up).multiplyScalar(cx).addScaledVector(side, cy);
                positions.setXYZ(vertex, point.x + offset.x * radius, point.y + offset.y * radius, point.z + offset.z * radius);
                const wet = clamp((cos * cx + sin * cy - 0.74) * 4.7, 0, 1);
                if (t > 0.91 && !suckerArm) offset.lerp(tangent, (t - 0.91) / 0.09).normalize();
                const shade = clamp(0.55 + t * 0.58 + clamp(point.z, -80, 320) * 0.00052, 0.34, 1);
                paint(colors.array, vertex, 'aqua', offset.x, offset.y, offset.z, shade, wet);
            }
            if (i >= 15 && i <= 47 && (i - 15) % 4 === 0) {
                const cup = cups[(i - 15) / 4];
                if (cup) {
                    cupDir.copy(up).multiplyScalar(cos).addScaledVector(side, sin);
                    cup.position.copy(point).addScaledVector(cupDir, radius * 0.99);
                    cup.scale.setScalar(radius * 0.451);
                    cup.quaternion.setFromUnitVectors(axis, cupDir);
                }
            }
        }
        if (tip) {
            tip.position.copy(rayPoints[51]);
            tip.scale.setScalar(radii[51] * 0.85);
        }
        if (tipSucker) {
            tipSucker.position.copy(rayPoints.at(-1));
            tipSucker.position.z += 18;
            tipSucker.scale.setScalar(33 * scale);
        }
        positions.needsUpdate = true;
        colors.needsUpdate = true;
    }

    return { parent: root, pose, rayPoints, radii };
}

function layoutFor(tall, extra, rightBias) {
    const width = tall ? 680 : 1200;
    const height = (tall ? 861 : 604) + extra;
    const headX = rightBias ? width * (tall ? 0.68 : 0.74) : width / 2;
    const headY = (tall ? 224 : 214) + extra * 0.19;
    const lens = tall ? [headX - 95, headY + 5] : [headX - 93, headY + 5];
    const pressure = tall ? [Math.min(width - 70, headX + 168), headY - 118] : [Math.min(width - 80, headX + 220), headY - 67];
    return { W: width, H: height, x: headX, y: headY, tall, lens, pressure };
}

function restKnots(layout) {
    const { x, y, tall, lens, pressure } = layout;
    const hang = (side, drop) => [
        [x + side * 30, y + 117, -45],
        [x + side * (tall ? 120 : 150), y + (tall ? 200 : 161), 12],
        [x + side * (tall ? 150 : 190), y + drop, 95],
        [x + side * (tall ? 130 : 170), y + drop + 50, 180],
        [x + side * (tall ? 90 : 120), y + drop + 90, 240],
        [x + side * (tall ? 50 : 70), y + drop + 110, 290],
        [x + side * 20, y + drop + 120, 320],
    ];
    return [
        [
            [x - 77, y + 127, -48],
            [x - 180, y + 159, 12],
            [lens[0] - 163, lens[1] + 185, 125],
            [lens[0] - 191, lens[1] + 121, 371],
            [lens[0] - 161, lens[1] + 85, 444],
            [lens[0] - 118, lens[1] + 91, 477],
            [lens[0] - 103, lens[1] + 124, 488],
        ],
        hang(-1, tall ? 250 : 210),
        hang(-0.35, tall ? 270 : 230),
        hang(0.55, tall ? 250 : 210),
        [
            [x + 96, y + 134, -80],
            [x + 200, y + 179, -41],
            [tall ? Math.min(layout.W - 80, x + 160) : Math.min(layout.W - 90, x + 269), y + 159, 15],
            [pressure[0] - 40, pressure[1] + 101, 40],
            [pressure[0] - 32, pressure[1] + 15, 88],
            [pressure[0], pressure[1], 166],
        ],
        [
            [x + 46, y + 128, -72],
            [x + 124, y + 179, -22],
            [x + 223, y + 134, 10],
            [x + 255, y + 43, 49],
            [x + 212, y - 12, 94],
            [x + 174, y + 14, 148],
            [x + 202, y + 46, 177],
        ],
        tall
            ? [[x - 40, y + 152, -60], [139, y + 202, -25], [53, y + 98, 18], [47, y - 4, 40], [68, y - 93, 87], [123, y - 99, 116], [122, y - 58, 145], [87, y - 57, 167]]
            : [[x - 83, y + 143, -96], [x - 269, y + 129, -35], [x - 412, y + 136, 22], [x - 506, y + 73, 41], [x - 496, y - 40, 44], [x - 410, y - 69, 78], [x - 375, y + 4, 106], [x - 419, y + 34, 161], [x - 447, y + 8, 175]],
        tall
            ? [[x + 70, y + 149, -125], [Math.min(layout.W - 40, x + 130), y + 164, -36], [Math.min(layout.W - 30, x + 168), y + 86, 12], [Math.min(layout.W - 20, x + 208), y + 108, 71], [Math.min(layout.W - 20, x + 210), y + 186, 128], [Math.min(layout.W - 50, x + 156), y + 199, 175], [Math.min(layout.W - 70, x + 127), y + 163, 190], [Math.min(layout.W - 50, x + 151), y + 138, 211]]
            : [[x + 70, y + 141, -120], [Math.min(layout.W - 40, x + 290), y + 160, -80], [Math.min(layout.W - 20, x + 424), y + 105, -45], [Math.min(layout.W - 10, x + 494), y + 33, 9], [layout.W - 8, y + 61, 30], [layout.W - 11, y + 136, 66], [Math.min(layout.W - 20, x + 492), y + 162, 118], [Math.min(layout.W - 40, x + 460), y + 119, 142], [Math.min(layout.W - 20, x + 496), y + 101, 180]],
    ];
}

function idlePose() {
    return {
        dx: 0,
        dy: 0,
        closed: 0,
        wow: 0,
        wink: 0,
        focus: 1,
        blush: 0,
        tilt: 0,
        lift: 0,
        stroke: Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 0, wiggle: 0 })),
        air: 0,
        swim: 0,
    };
}

function createWorld() {
    const scene = new THREE.Scene();
    const world = group(scene);
    world.scale.y = -1;
    const { head, update } = makeHead(world);
    const arms = Array.from({ length: 8 }, (_, index) => makeArm(world, index));
    const pen = makePen(world);
    const lens = makeLens(world);
    let current;
    let knots;
    let posed;

    function resize(next) {
        current = next;
        knots = restKnots(next);
        posed = knots.map((arm) => arm.map((point) => vec(...point)));
    }

    function pose(state, time) {
        const bob = 3.25 * Math.sin(time * 1.76);
        const sway = state.dx * 5 + 6 * Math.sin(time * 1.12) * state.swim;
        head.position.set(current.x + sway, current.y + bob + state.dy * 2 + state.lift, 0);
        head.rotation.set(0.079 * state.dy, 0.13 * state.dx, state.tilt + 0.013 * Math.sin(time * 1.97));
        head.scale.set(1 + 0.011 * Math.sin(time * 2.4), 1 - 0.009 * Math.sin(time * 2.4), 1);
        update(state, time);
        for (let i = 0; i < 8; i += 1) {
            const points = posed[i];
            const stroke = state.stroke[i];
            const wiggle = stroke.wiggle;
            const held = i === 1 || i === 2 || i === 3;
            const driftX = i === 0 ? sway * 0.72 : Math.sin(time * 1.49 + i * 4) * (held ? 2.1 : 5.4);
            const driftY = i === 0 ? bob * 0.82 : Math.sin(time * 1.77 + i * 2) * (held ? 2.4 : 5.6);
            for (let k = 0; k < points.length; k += 1) {
                const t = k / (points.length - 1);
                const [px, py, pz] = knots[i][k];
                const follow = THREE.MathUtils.smoothstep(t, 0.085, i === 0 ? 0.6 : held ? 0.59 : 1);
                const wave = Math.sin(t * PI);
                points[k].set(
                    px + follow * (stroke.x + driftX) + wave * (Math.cos(time * 2 + i) * 5 + wiggle * 24 * Math.sin(time * 14 + t * 7)) + sway * (1 - follow),
                    py + follow * (stroke.y + driftY) + wave * (Math.sin(time * 1.5 + i) * 4 + wiggle * 22 * Math.cos(time * 13 + t * 10)) + (state.lift + bob) * (1 - follow),
                    pz + follow * stroke.z + wave * 9 * Math.sin(t * 4 + time * 1.8 + i),
                );
            }
            arms[i].pose(points, time, 0.34 + wiggle, current.tall ? 0.82 : 1);
            if (i === 0) {
                lens.position.set(current.lens[0] + stroke.x + driftX, current.lens[1] + stroke.y + driftY, 429);
                lens.rotation.z = 0.013 * Math.cos(time * 2) + wiggle * 0.07;
                lens.rotation.y = -0.09 * state.dx;
            }
            if (i === 5) {
                const tip = points.at(-1);
                pen.position.set(tip.x + 23, tip.y - 58 - state.air * 140, tip.z - 29 + state.air * 118);
                pen.rotation.z = -2.6 + state.air * 6.28 + 0.08 * Math.sin(time * 1.83) + stroke.wiggle * 0.21;
            }
        }
    }

    function hit(px, py) {
        const lx = px - lens.position.x;
        const ly = py - lens.position.y;
        if (Math.hypot(lx, ly) <= 122 || (Math.abs(lx + ly) < 31 && lx < -70 && lx > -168)) return 0;
        if (Math.hypot(px - pen.position.x, py - pen.position.y) < 49) return 5;
        let found = -1;
        let depth = -1e3;
        for (let i = 0; i < 8; i += 1) {
            const { rayPoints, radii } = arms[i];
            for (let k = rayPoints.length - 1; k >= 9; k -= 1) {
                const point = rayPoints[k];
                const radius = radii[k] + (current.tall ? 15 : 8);
                if (Math.hypot(px - point.x, py - point.y) > radius) continue;
                if (point.z < 130 && ((px - head.position.x) / 214) ** 2 + ((py - head.position.y) / 200) ** 2 < 1) continue;
                if (point.z + radius > depth) {
                    depth = point.z + radius;
                    found = i;
                }
            }
        }
        if (found < 0 && ((px - head.position.x) / 227) ** 2 + ((py - head.position.y) / 205) ** 2 < 1) return 8;
        return found;
    }

    function dispose() {
        const materials = new Set();
        scene.traverse((node) => {
            if (node.isMesh) {
                node.geometry.dispose();
                materials.add(node.material);
            }
        });
        materials.forEach((material) => material.dispose());
    }

    return { scene, head, arms, pen, lens, resize, pose, hit, dispose };
}

function createSoftware(width, height, worldWidth) {
    const depth = new Float32Array(width * height);
    const scale = width / worldWidth;
    let projected = new Float32Array(0);
    const pixels = new Uint8ClampedArray(width * height * 4);
    const packed = new Uint32Array(pixels.buffer);

    function drawMesh(mesh) {
        if (!mesh.isMesh) return;
        const positions = mesh.geometry.attributes.position.array;
        const colors = mesh.geometry.attributes.color.array;
        const indices = mesh.geometry.index.array;
        const matrix = mesh.matrixWorld.elements;
        if (projected.length < positions.length) projected = new Float32Array(positions.length);
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i];
            const y = positions[i + 1];
            const z = positions[i + 2];
            projected[i] = (matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12]) * scale;
            projected[i + 1] = -(matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13]) * scale;
            projected[i + 2] = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
        }
        for (let i = 0; i < indices.length; i += 3) {
            const a = indices[i] * 3;
            const b = indices[i + 1] * 3;
            const c = indices[i + 2] * 3;
            const ax = projected[a];
            const ay = projected[a + 1];
            const bx = projected[b];
            const by = projected[b + 1];
            const cx = projected[c];
            const cy = projected[c + 1];
            const abx = bx - ax;
            const aby = by - ay;
            const acx = cx - ax;
            const acy = cy - ay;
            const area = abx * acy - acx * aby;
            if (Math.abs(area) < 1e-5) continue;
            const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx)));
            const maxX = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)));
            const minY = Math.max(0, Math.ceil(Math.min(ay, by, cy)));
            const maxY = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)));
            const inv = 1 / area;
            for (let y = minY; y <= maxY; y += 1) {
                let w1 = (minX - ax) * (acy * inv) - acx * (y - ay) * inv;
                let w2 = (minX - ax) * (-aby * inv) + abx * (y - ay) * inv;
                for (let x = minX; x <= maxX; x += 1, w1 += acy * inv, w2 += -aby * inv) {
                    const w0 = 1 - w1 - w2;
                    if (w0 < -0.002 || w1 < -0.002 || w2 < -0.002) continue;
                    const pixel = y * width + x;
                    const z = w0 * projected[a + 2] + w1 * projected[b + 2] + w2 * projected[c + 2];
                    if (z < depth[pixel]) continue;
                    depth[pixel] = z;
                    const p = pixel * 4;
                    pixels[p] = 255 * (colors[a] * w0 + colors[b] * w1 + colors[c] * w2);
                    pixels[p + 1] = 255 * (colors[a + 1] * w0 + colors[b + 1] * w1 + colors[c + 1] * w2);
                    pixels[p + 2] = 255 * (colors[a + 2] * w0 + colors[b + 2] * w1 + colors[c + 2] * w2);
                    pixels[p + 3] = 255;
                }
            }
        }
    }

    return {
        pixels,
        render(scene) {
            depth.fill(-2e3);
            packed.fill(0);
            scene.updateMatrixWorld();
            scene.traverseVisible(drawMesh);
            return pixels;
        },
    };
}

function createRenderer(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    if (gl) {
        const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(0x000000, 0);
        const camera = new THREE.OrthographicCamera(0, 1200, 0, -604, 0.01, 3000);
        camera.position.z = 1600;
        return {
            hardware: true,
            resize(pixelWidth, worldWidth, worldHeight) {
                camera.right = worldWidth;
                camera.bottom = -worldHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(pixelWidth, Math.round((pixelWidth * worldHeight) / worldWidth), false);
            },
            draw(scene) {
                renderer.render(scene, camera);
            },
            dispose() {
                renderer.dispose();
            },
        };
    }
    const ctx = canvas.getContext('2d');
    let software;
    let image;
    return {
        hardware: false,
        resize(pixelWidth, worldWidth, worldHeight) {
            const width = Math.min(1230, pixelWidth);
            const height = Math.round((width * worldHeight) / worldWidth);
            canvas.width = width;
            canvas.height = height;
            software = createSoftware(width, height, worldWidth);
            image = new ImageData(software.pixels, width, height);
        },
        draw(scene) {
            if (!ctx || !software) return;
            software.render(scene);
            ctx.putImageData(image, 0, 0);
        },
        dispose() {},
    };
}

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const pulse = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(t * PI));
const TRICKS = ['inspect', 'gold', 'left', 'right', 'glass', 'pen', 'tickle', 'ink'];

export function createAbaCove(root) {
    const canvas = root.querySelector('canvas');
    const fx = root.querySelector('.aba-hero__fx');
    const world = createWorld();
    const pose = idlePose();
    const renderer = createRenderer(canvas);
    let layout;
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;
    let destroyed = false;
    let hidden = false;
    let drag = null;
    let time = 0;
    let clock = 0;
    let last = 0;
    let idleAt = 0;
    let blinkAt = 3;
    let frame = 0;
    let hover = -1;
    let lookX = 0;
    let lookY = 0;
    let tapCount = 0;
    let tapAt = -9;
    const stamps = new Map();
    const springs = Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
    const abort = new AbortController();
    const listen = { signal: abort.signal };

    const stampAge = (name) => time - (stamps.get(name) ?? -15);
    const stamp = (name) => stamps.set(name, time);

    function burst(kind, x, y, count = 12) {
        if (!fx) return;
        const box = root.getBoundingClientRect();
        const left = box.left + x * scale;
        const top = box.top + y * scale;
        for (let i = 0; i < count; i += 1) {
            const angle = (i * TAU) / count;
            const drop = document.createElement('i');
            drop.className = `aba-drop aba-drop--${kind}`;
            let size = 6 + Math.random() * 21;
            let dx = Math.cos(angle) * (40 + Math.random() * 85);
            let dy = 60 * Math.sin(angle) - 110;
            let duration = 930 + Math.random() * 470;
            if (kind === 'ink') {
                size = i === 0 ? 145 : 12 + Math.random() * 65;
                dx = i ? Math.cos(angle) * (59 + Math.random() * 54) : 0;
                dy = i ? Math.sin(angle) * (42 + Math.random() * 68) : 0;
                duration = 980;
            } else if (kind === 'heart') {
                size = 24;
                dx = Math.cos(angle) * 82;
                dy = Math.sin(angle) * 42 - 79;
            } else if (kind === 'ring') {
                size = 42;
                dx = 0;
                dy = 0;
                duration = 675;
            }
            drop.style.cssText = `left:${left}px;top:${top}px;width:${size}px;`;
            fx.appendChild(drop);
            drop.animate(
                [
                    { transform: 'translate(-50%,-50%) scale(.12)', opacity: 0 },
                    { transform: `translate(calc(-50% + ${dx * 0.32}px), calc(-50% + ${dy * 0.32}px)) scale(1)`, opacity: 1, offset: 0.16 },
                    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 0.94, offset: 0.58 },
                    { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + (kind === 'ink' ? 140 : -56)}px)) scale(1.16)`, opacity: 0 },
                ],
                { duration, easing: 'ease-out', fill: 'both' },
            ).onfinish = () => drop.remove();
            while (fx.childElementCount > 74) fx.firstElementChild.remove();
        }
    }

    function play(id) {
        const tip = id < 8 ? world.arms[id].rayPoints.at(-1) : world.head.position;
        if (id < 8) stamp(TRICKS[id]);
        if (id === 0) stamp('glass');
        if (id === 4) {
            burst('ring', tip.x, tip.y, 3);
            burst('bubble', tip.x, tip.y, 16);
            stamp('pop');
        }
        if (id === 5) stamp('pen');
        if (id === 6) {
            stamp('spin');
            burst('heart', tip.x, tip.y, 8);
        }
        if (id === 7) {
            burst('ink', tip.x, tip.y, 14);
            stamp('pop');
        }
        if (id === 8) {
            tapCount = time - tapAt < 0.89 ? tapCount + 1 : 1;
            tapAt = time;
            if (tapCount >= 3) {
                play(9);
                tapCount = 0;
                return;
            }
            stamp('wink');
            burst('bubble', layout.x, layout.y, 7);
        }
        if (id === 9) {
            stamp('spin');
            burst('heart', layout.x, layout.y, 8);
        }
        idleAt = time;
    }

    function localPoint(event) {
        const box = root.getBoundingClientRect();
        return {
            x: (event.clientX - box.left - offsetX) / scale,
            y: (event.clientY - box.top - offsetY) / scale,
        };
    }

    function resize() {
        const width = root.clientWidth;
        const height = root.clientHeight;
        if (!width || !height) return;
        const tall = width / height < 1.1;
        const worldWidth = tall ? 680 : 1200;
        const extra = clamp((height / width) * worldWidth - (tall ? 861 : 604), 0, tall ? 220 : 114);
        layout = layoutFor(tall, extra, true);
        scale = Math.min(width / layout.W, height / layout.H);
        offsetX = (width - layout.W * scale) / 2;
        offsetY = (height - layout.H * scale) / 2;
        canvas.style.width = `${layout.W}px`;
        canvas.style.height = `${layout.H}px`;
        canvas.style.transform = `translate3d(${offsetX}px,${offsetY}px,0) scale(${scale})`;
        world.resize(layout);
        renderer.resize(Math.min(tall ? 1190 : 1940, Math.round(layout.W * scale * Math.min(devicePixelRatio, 2))), layout.W, layout.H);
        tickPose(0);
    }

    function onPointerDown(event) {
        if (hidden || !layout || drag || !event.isPrimary || event.button !== 0) return;
        const point = localPoint(event);
        lookX = clamp((point.x - layout.x) / 289, -1, 1);
        lookY = clamp((point.y - layout.y) / 240, -1, 1);
        idleAt = time;
        const hit = world.hit(point.x, point.y);
        if (hit < 0) {
            burst('bubble', point.x, point.y, 5);
            return;
        }
        event.preventDefault();
        drag = {
            id: hit,
            x: point.x,
            y: point.y,
            mx: point.x,
            my: point.y,
            moved: false,
            pid: event.pointerId,
            originX: springs[hit]?.x || 0,
            originY: springs[hit]?.y || 0,
        };
        root.setPointerCapture(event.pointerId);
        root.classList.add('is-held');
    }

    function onPointerMove(event) {
        if (!layout || hidden) return;
        const point = localPoint(event);
        lookX = clamp((point.x - layout.x) / 289, -1, 1);
        lookY = clamp((point.y - layout.y) / 240, -1, 1);
        idleAt = time;
        if (drag) {
            if (drag.pid !== event.pointerId) return;
            drag.mx = point.x;
            drag.my = point.y;
            if (Math.hypot(drag.x - point.x, drag.y - point.y) * scale > 5) drag.moved = true;
        } else if (event.pointerType !== 'touch') {
            hover = world.hit(point.x, point.y);
            root.style.cursor = hover === 0 || hover === 8 ? 'grab' : hover >= 0 ? 'pointer' : 'default';
        }
    }

    function onPointerUp(event) {
        if (!drag || drag.pid !== event.pointerId) return;
        const current = drag;
        drag = null;
        root.classList.remove('is-held');
        if (root.hasPointerCapture(event.pointerId)) root.releasePointerCapture(event.pointerId);
        if (event.type === 'pointercancel') return;
        if (!current.moved) {
            play(current.id);
            return;
        }
        if (current.id === 8) {
            stamp('spin');
            burst('bubble', current.mx, current.my, 18);
        } else {
            play(current.id);
        }
    }

    function tickPose(dt) {
        if (!layout || destroyed) return;
        const asleep = time - idleAt > 18 && ((time - idleAt - 18) % 23) < 4.65;
        if (asleep && stampAge('snore') > 1.31) {
            stamp('snore');
            burst('bubble', layout.x + 12, layout.y + 106, 3);
        }
        if (time > blinkAt && !asleep) {
            blinkAt = time + 3.2 + Math.random() * 2.8;
            stamp('blink');
        }
        if (time - idleAt > 2.8) {
            lookX = 0;
            lookY = 0;
        }
        const spin = pulse(stampAge('spin') / 1.8);
        const pop = pulse(stampAge('pop') / 0.84);
        const spinAngle = stampAge('spin') * 12.3;
        const looking = drag?.id === 0;
        const follow = 1 - Math.exp(-dt * 14);
        const target = looking
            ? { x: (world.lens.position.x - layout.x) / 238, y: (world.lens.position.y - layout.y) / 190 }
            : { x: lookX, y: lookY };
        pose.dx = lerp(pose.dx, clamp(target.x, -1, 1) + spin * Math.cos(spinAngle), follow);
        pose.dy = lerp(pose.dy, clamp(target.y, -1, 1) + spin * Math.sin(spinAngle), follow);
        pose.wow = pop + spin * 0.68 + (looking ? 0.42 : 0);
        pose.focus = 1 - spin * 1.83;
        pose.closed = lerp(pose.closed, asleep ? 1 : 0, Math.min(1, dt * 6));
        if (!asleep) pose.closed = Math.max(pose.closed * 0.7, pulse(stampAge('blink') / 0.25));
        pose.wink = pulse(stampAge('wink') / 0.58);
        pose.blush = spin + pose.wink;
        pose.swim = spin;
        pose.tilt = lerp(pose.tilt, drag?.id === 8 ? clamp((drag.mx - drag.x) / 206, -0.56, 0.56) : spin * 0.16 * Math.sin(spinAngle), follow);
        pose.air = pulse(stampAge('pen') / 1.13);
        pose.lift = lerp(pose.lift, drag?.id === 8 ? clamp((drag.my - drag.y) * 0.17, -25, 29) : pop * -12 + 9 * spin * Math.sin(spinAngle) + 11 * pose.closed, follow);

        for (let i = 0; i < 8; i += 1) {
            const spring = springs[i];
            const stroke = pose.stroke[i];
            let tx = 0;
            let ty = 0;
            let tz = 0;
            if (drag?.id === i) {
                const dx = drag.mx - drag.x + drag.originX;
                const dy = drag.my - drag.y + drag.originY;
                if (i === 0) {
                    tx = clamp(layout.lens[0] + dx, 91, layout.W - 91) - layout.lens[0];
                    ty = clamp(layout.lens[1] + dy, 91, layout.H - 88) - layout.lens[1];
                } else if (i < 4) {
                    tx = Math.tanh(dx / 235) * 118;
                    ty = Math.tanh(dy / 212) * 88;
                    tz = 60;
                } else {
                    tx = dx * 0.91;
                    ty = dy * 0.91;
                    tz = 295;
                }
            } else if (i === 4) ty = -pulse(stampAge('glass') / 0.57) * 26;
            else if (i === 5) ty = 44 * pose.air;
            if (hover === i && !drag && i > 0) ty -= 9;
            const held = drag?.id === i;
            for (const axis of ['x', 'y', 'z']) {
                const targetValue = axis === 'x' ? tx : axis === 'y' ? ty : tz;
                const velocity = `v${axis}`;
                if (held) {
                    spring[axis] = targetValue;
                    spring[velocity] = 0;
                } else {
                    let remain = dt;
                    while (remain > 0) {
                        const step = Math.min(remain, 0.012);
                        spring[velocity] += ((targetValue - spring[axis]) * 230 - spring[velocity] * (i === 0 ? 23 : 13)) * step;
                        spring[axis] += step * spring[velocity];
                        remain -= step;
                    }
                }
                stroke[axis] = spring[axis];
            }
            stroke.wiggle = Math.max(pulse(stampAge(TRICKS[i]) / 0.87), spin * 0.86, drag?.id === i ? 0.76 : 0);
        }
        world.pose(pose, clock);
        renderer.draw(world.scene);
    }

    function loop(now) {
        if (destroyed || document.hidden) return;
        frame = requestAnimationFrame(loop);
        if (hidden) return;
        const delta = now - last;
        if (delta < (renderer.hardware ? (drag ? 13 : 21) : drag ? 26 : 46)) return;
        last = now;
        const dt = Math.min(0.09, delta / 1000);
        time += dt;
        clock += dt;
        tickPose(dt);
    }

    function onVisibility() {
        cancelAnimationFrame(frame);
        if (!document.hidden) {
            last = performance.now();
            frame = requestAnimationFrame(loop);
        }
    }

    root.addEventListener('pointerdown', onPointerDown, listen);
    root.addEventListener('pointermove', onPointerMove, listen);
    root.addEventListener('pointerup', onPointerUp, listen);
    root.addEventListener('pointercancel', onPointerUp, listen);
    root.addEventListener('lostpointercapture', (event) => {
        if (drag?.pid === event.pointerId) {
            drag = null;
            root.classList.remove('is-held');
        }
    }, listen);
    root.addEventListener('pointerleave', () => {
        hover = -1;
    }, listen);
    document.addEventListener('visibilitychange', onVisibility, listen);
    document.addEventListener('aba-burst', () => play(7), listen);
    document.addEventListener('aba-book-pencil', () => play(5), listen);
    document.addEventListener('aba-footer-hide', () => {
        root.style.opacity = document.body.classList.contains('aba-hide-peek') ? '0.35' : '1';
    }, listen);

    const observer = new ResizeObserver(resize);
    const io = new IntersectionObserver((entries) => {
        hidden = !(entries[0]?.isIntersecting ?? true);
    });
    resize();
    observer.observe(root);
    io.observe(root);
    onVisibility();
    root.dataset.render = renderer.hardware ? 'gl' : 'cpu';

    return {
        destroy() {
            destroyed = true;
            abort.abort();
            observer.disconnect();
            io.disconnect();
            cancelAnimationFrame(frame);
            renderer.dispose();
            world.dispose();
        },
    };
}
