import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
// ============ Configurable Cable Length ============
let CABLE_LENGTH = {
    A: 50,
    B: 50
};

const CORNER = [0, -70, 0];
const DEPTH_MIN = -95;
const DEPTH_MAX = -10;
const UPDATE_INTERVAL = 5000;

let playbackSpeed = 1.0;
let isPlaying = true;
let lastDataUpdate = 0;

let sensorLayout = {};
let sensorOrder = [];
let groupColors = {};
let initialized = false;

function parseLayoutFromData(rawSensors) {
    const locGroups = {};
    rawSensors.forEach(s => {
        const loc = s['Deployment Location'] || 'Unknown';
        if (!locGroups[loc]) locGroups[loc] = [];
        locGroups[loc].push(s['Sensor Name']);
    });

    const sortedLocs = Object.keys(locGroups).sort((a, b) => {
        const aIsLow = a.includes('Low');
        const bIsLow = b.includes('Low');
        const aIsMid = a.includes('Mid');
        const bIsMid = b.includes('Mid');

        if (aIsLow && !bIsLow) return -1;
        if (!aIsLow && bIsLow) return 1;
        if (aIsMid && !bIsMid) return -1;
        if (!aIsMid && bIsMid) return 1;
        return a.localeCompare(b);
    });

    const midPoint = Math.ceil(sortedLocs.length / 2);
    const edgeAssignments = {};
    sortedLocs.forEach((loc, i) => {
        edgeAssignments[loc] = i < midPoint ? 'A' : 'B';
    });

    const layout = {};
    const order = [];
    const colors = [0xff3333, 0xffaa00, 0x33ff66, 0x3388ff, 0xff33ff, 0xffff33, 0x33ffff, 0xff6633];
    let colorIdx = 0;

    const edgeALocs = sortedLocs.filter(loc => edgeAssignments[loc] === 'A');
    const edgeBLocs = sortedLocs.filter(loc => edgeAssignments[loc] === 'B');

    edgeALocs.forEach((loc, locIdx) => {
        const sensors = locGroups[loc];
        const edge = 'A';
        const groupMatch = loc.match(/L\d+/);
        const group = groupMatch ? groupMatch[0] : loc.replace(/[^a-zA-Z0-9]/g, '_');

        if (!groupColors[group]) {
            groupColors[group] = colors[colorIdx % colors.length];
            colorIdx++;
        }

        sensors.sort();

        const nLocs = edgeALocs.length;
        const locCenterPos = (locIdx + 0.5) / nLocs;

        sensors.forEach((name, idx) => {
            order.push(name);
            const count = sensors.length;
            const intraSpacing = 0.02;
            const offset = (idx - (count - 1) / 2) * intraSpacing;

            layout[name] = {
                group: group,
                edge: edge,
                location: loc,
                basePos: locCenterPos,
                offset: offset
            };
        });
    });

    edgeBLocs.forEach((loc, locIdx) => {
        const sensors = locGroups[loc];
        const edge = 'B';
        const groupMatch = loc.match(/L\d+/);
        const group = groupMatch ? groupMatch[0] : loc.replace(/[^a-zA-Z0-9]/g, '_');

        if (!groupColors[group]) {
            groupColors[group] = colors[colorIdx % colors.length];
            colorIdx++;
        }

        sensors.sort();

        const nLocs = edgeBLocs.length;
        const locCenterPos = (locIdx + 0.5) / nLocs;

        sensors.forEach((name, idx) => {
            order.push(name);
            const count = sensors.length;
            const intraSpacing = 0.02;
            const offset = (idx - (count - 1) / 2) * intraSpacing;

            layout[name] = {
                group: group,
                edge: edge,
                location: loc,
                basePos: locCenterPos,
                offset: offset
            };
        });
    });

    return { layout, order, groupColors };
}

function getSensorPosition(name) {
    const layout = sensorLayout[name];
    if (!layout) return new THREE.Vector3(0, -70, 0);

    const corner = CORNER;
    const bLen = CABLE_LENGTH.B;

    if (layout.edge === 'A') {
        // Edge A: 单条垂直绳子，X=0, Z=0
        return new THREE.Vector3(corner[0], corner[1], corner[2]);
    } else {
        // Edge B: 水平排列，沿 X 轴，放在垂直绳子的右侧
        const x = corner[0] + 10 + layout.basePos * bLen + layout.offset; // +10 偏移，避免重叠
        return new THREE.Vector3(x, corner[1], corner[2]);
    }
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a5a7a);
scene.fog = new THREE.FogExp2(0x3a7a9a, 0.003);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 10;
controls.maxDistance = 400;

scene.add(new THREE.AmbientLight(0x88bbdd, 0.7));
const sunLight = new THREE.DirectionalLight(0xffffff, 1.2);
sunLight.position.set(50, 100, 50);
scene.add(sunLight);

const waterGeo = new THREE.PlaneGeometry(400, 400, 64, 64);
const waterMat = new THREE.MeshStandardMaterial({
    color: 0x5a9aaa, transparent: true, opacity: 0.45,
    roughness: 0.1, metalness: 0.3, side: THREE.DoubleSide
});
const waterSurface = new THREE.Mesh(waterGeo, waterMat);
waterSurface.rotation.x = -Math.PI / 2;
waterSurface.position.y = 0;
scene.add(waterSurface);

const seabed = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: 0x3a4a3a, roughness: 0.9 })
);
seabed.rotation.x = -Math.PI / 2;
seabed.position.y = -100;
scene.add(seabed);

const grid = new THREE.GridHelper(400, 40, 0x4a6a5a, 0x3a5a4a);
grid.position.y = -99.9;
scene.add(grid);

let shipMesh = null;

function initShip() {
    const group = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(8, 3, 15), new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.6 }));
    hull.position.y = 1.5;
    group.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, 14), new THREE.MeshStandardMaterial({ color: 0xA0522D }));
    deck.position.y = 3.25;
    group.add(deck);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 6), new THREE.MeshStandardMaterial({ color: 0xF5F5DC }));
    cabin.position.set(0, 5, -2);
    group.add(cabin);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0x555555 }));
    mast.position.set(0, 8, 0);
    group.add(mast);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshStandardMaterial({ color: 0xff3333, side: THREE.DoubleSide }));
    flag.position.set(1.5, 12, 0);
    group.add(flag);
    const light = new THREE.PointLight(0xffaa00, 1, 30);
    light.position.set(0, 6, 0);
    group.add(light);
    scene.add(group);
    shipMesh = group;
}

let cableMesh = null;
const CABLE_SEGMENTS = 200;

function initCable() {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array((CABLE_SEGMENTS + 1) * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
        color: 0x888888, linewidth: 2, transparent: true, opacity: 0.8,
        depthTest: false, depthWrite: false
    });
    cableMesh = new THREE.Line(geo, mat);
    scene.add(cableMesh);
}

function updateCable() {
    if (!cableMesh || !shipMesh || sensorOrder.length === 0) return;

    const positions = cableMesh.geometry.attributes.position.array;
    const corner = new THREE.Vector3(...CORNER);

    // Ship connection points
    const shipSurface = shipMesh.position.clone();
    const shipBottom = shipSurface.clone();
    shipBottom.y = -2;
    const verticalDrop = new THREE.Vector3(shipBottom.x, CORNER[1], shipBottom.z);

    // B-side end: last B-edge sensor position
    const bSensors = sensorOrder.filter(name => sensorLayout[name]?.edge === 'B');
    bSensors.sort((a, b) => sensorLayout[a].basePos - sensorLayout[b].basePos);
    const lastBSensor = bSensors[bSensors.length - 1];
    const lastBIdx = sensorOrder.indexOf(lastBSensor);
    const bEnd = lastBIdx >= 0 && lastBIdx < sensorMeshes.length
        ? sensorMeshes[lastBIdx].position.clone()
        : new THREE.Vector3(corner.x + CABLE_LENGTH.B, corner.y, corner.z);

    // Build path: Ship(surface) -> Ship(bottom) -> Drop to corner -> A sensors -> corner -> B sensors -> B-end
    const pathPoints = [shipSurface, shipBottom, verticalDrop];

    // A-side sensors (vertical rope, all at X=0)
    const aSensors = sensorOrder.filter(name => sensorLayout[name]?.edge === 'A');
    aSensors.sort((a, b) => {
        // Sort by depth (Y position) for vertical rope
        const idxA = sensorOrder.indexOf(a);
        const idxB = sensorOrder.indexOf(b);
        return sensorMeshes[idxA].position.y - sensorMeshes[idxB].position.y;
    });
    aSensors.forEach(name => {
        const idx = sensorOrder.indexOf(name);
        if (idx >= 0 && idx < sensorMeshes.length) {
            pathPoints.push(sensorMeshes[idx].position);
        }
    });

    // Corner junction
    pathPoints.push(corner);

    // B-side sensors (horizontal rope, along X axis)
    bSensors.sort((a, b) => sensorLayout[a].basePos - sensorLayout[b].basePos);
    bSensors.forEach(name => {
        const idx = sensorOrder.indexOf(name);
        if (idx >= 0 && idx < sensorMeshes.length) {
            pathPoints.push(sensorMeshes[idx].position);
        }
    });

    // End at last B sensor
    pathPoints.push(bEnd);

    // Interpolate with gravity drop
    let idx = 0;
    const totalSegs = pathPoints.length - 1;

    for (let i = 0; i < totalSegs && idx <= CABLE_SEGMENTS; i++) {
        const start = pathPoints[i];
        const end = pathPoints[i + 1];
        const segs = Math.max(1, Math.floor(CABLE_SEGMENTS / totalSegs));

        for (let j = 0; j <= segs && idx <= CABLE_SEGMENTS; j++) {
            const t = j / segs;
            const dist = start.distanceTo(end);
            let drop = 0;

            // Gravity sag for underwater segments (not vertical drop or ship)
            if (i >= 3 && i !== totalSegs - 1) {
                drop = Math.sin(t * Math.PI) * Math.min(dist * 0.02, 1);
            }

            positions[idx * 3] = start.x + (end.x - start.x) * t;
            positions[idx * 3 + 1] = start.y + (end.y - start.y) * t - drop;
            positions[idx * 3 + 2] = start.z + (end.z - start.z) * t;
            idx++;
        }
    }

    // Fill remaining points with last position
    while (idx <= CABLE_SEGMENTS) {
        const last = pathPoints[pathPoints.length - 1];
        positions[idx * 3] = last.x;
        positions[idx * 3 + 1] = last.y;
        positions[idx * 3 + 2] = last.z;
        idx++;
    }

    cableMesh.geometry.attributes.position.needsUpdate = true;
}

let sensorMeshes = [];
let sensorArrows = [];
let anchorLines = [];
let segmentMeshes = [];

function initSensors() {
    if (initialized || sensorOrder.length === 0) return;
    initialized = true;

    const locSensors = {};
    sensorOrder.forEach(name => {
        const loc = sensorLayout[name].location;
        if (!locSensors[loc]) locSensors[loc] = [];
        locSensors[loc].push(name);
    });

    sensorOrder.forEach((name, i) => {
        const layout = sensorLayout[name];
        const color = groupColors[layout.group] || 0xffffff;
        const basePos = getSensorPosition(name);

        const mat = new THREE.MeshStandardMaterial({
            color: color, emissive: color, emissiveIntensity: 0.5,
            roughness: 0.3, metalness: 0.7
        });
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 20), mat);
        mesh.position.copy(basePos);
        scene.add(mesh);
        sensorMeshes.push(mesh);

        const arrow = createArrow(color);
        arrow.position.copy(basePos);
        scene.add(arrow);
        sensorArrows.push(arrow);

        const anchorGeo = new THREE.BufferGeometry();
        anchorGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
        const anchorLine = new THREE.Line(anchorGeo, new THREE.LineBasicMaterial({
            color: color, transparent: true, opacity: 0.3
        }));
        scene.add(anchorLine);
        anchorLines.push(anchorLine);
    });

    Object.entries(locSensors).forEach(([loc, sensors]) => {
        if (sensors.length < 2) return;
        const layout = sensorLayout[sensors[0]];
        const color = groupColors[layout.group];

        const points = sensors.map(name => getSensorPosition(name));

        const segGeo = new THREE.BufferGeometry();
        const positions = new Float32Array(points.length * 3);
        points.forEach((p, i) => {
            positions[i * 3] = p.x;
            positions[i * 3 + 1] = p.y;
            positions[i * 3 + 2] = p.z;
        });
        segGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const segMat = new THREE.LineBasicMaterial({
            color: color, linewidth: 3, transparent: true, opacity: 0.9
        });
        const segLine = new THREE.Line(segGeo, segMat);
        scene.add(segLine);
        segmentMeshes.push(segLine);

        const tubePath = new THREE.CatmullRomCurve3(points);
        const tubeGeo = new THREE.TubeGeometry(tubePath, 20, 0.2, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
            color: color, emissive: color, emissiveIntensity: 0.3,
            transparent: true, opacity: 0.4, roughness: 0.2, metalness: 0.8
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        scene.add(tube);
        segmentMeshes.push(tube);
    });

    if (shipMesh) {
        // 船放在垂直绳子正上方（X=0）
        const shipPos = new THREE.Vector3(CORNER[0], 2, CORNER[2]);
        shipMesh.position.copy(shipPos);
    }

    initCamera();
    initUI();
}

function createArrow(color) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.3 })
    );
    shaft.position.y = 0.3;
    g.add(shaft);

    const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.3, 8),
        new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 0.6 })
    );
    cone.position.y = 0.675;
    g.add(cone);

    return g;
}

function updateSensors(rawData) {
    if (!initialized) return;

    rawData.forEach(d => {
        const name = d['Sensor Name'];
        const idx = sensorOrder.indexOf(name);
        if (idx < 0 || idx >= sensorMeshes.length) return;

        const mesh = sensorMeshes[idx];
        const arrow = sensorArrows[idx];

        const target = new THREE.Vector3(
            mesh.position.x,
            d['Depth (m)'],
            mesh.position.z
        );

        mesh.position.lerp(target, 0.12);
        arrow.position.copy(mesh.position);

        const h = THREE.MathUtils.degToRad(d['Heading (°)']);
        const p = THREE.MathUtils.degToRad(d['Pitch (°)']);
        mesh.rotation.set(p, h, 0);
        arrow.rotation.set(0, h, 0);
        arrow.rotateX(-p);

        const ap = anchorLines[idx].geometry.attributes.position.array;
        ap[0] = mesh.position.x; ap[1] = mesh.position.y; ap[2] = mesh.position.z;
        ap[3] = mesh.position.x; ap[4] = -100; ap[5] = mesh.position.z;
        anchorLines[idx].geometry.attributes.position.needsUpdate = true;
    });

    updateSegmentLines();
    updateCable();
    updateUI(rawData);
}

function updateSegmentLines() {
    segmentMeshes.forEach(mesh => scene.remove(mesh));
    segmentMeshes = [];

    const locSensors = {};
    sensorOrder.forEach(name => {
        const loc = sensorLayout[name].location;
        if (!locSensors[loc]) locSensors[loc] = [];
        locSensors[loc].push(name);
    });

    Object.entries(locSensors).forEach(([loc, sensors]) => {
        if (sensors.length < 2) return;
        const layout = sensorLayout[sensors[0]];
        const color = groupColors[layout.group];

        const points = sensors.map(name => {
            const idx = sensorOrder.indexOf(name);
            return sensorMeshes[idx].position.clone();
        });

        const segGeo = new THREE.BufferGeometry();
        const positions = new Float32Array(points.length * 3);
        points.forEach((p, i) => {
            positions[i * 3] = p.x;
            positions[i * 3 + 1] = p.y;
            positions[i * 3 + 2] = p.z;
        });
        segGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const segMat = new THREE.LineBasicMaterial({
            color: color, linewidth: 3, transparent: true, opacity: 0.9
        });
        const segLine = new THREE.Line(segGeo, segMat);
        scene.add(segLine);
        segmentMeshes.push(segLine);

        const tubePath = new THREE.CatmullRomCurve3(points);
        const tubeGeo = new THREE.TubeGeometry(tubePath, 20, 0.1, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
            color: color, emissive: color, emissiveIntensity: 0.3,
            transparent: true, opacity: 0.4, roughness: 0.2, metalness: 0.8
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        scene.add(tube);
        segmentMeshes.push(tube);
    });
}

const uiCache = {};
let uiReady = false;

function initUI() {
    if (uiReady) return;
    uiReady = true;

    const list = document.getElementById('sensorDataList');
    list.innerHTML = '';

    const locGroups = {};
    sensorOrder.forEach(name => {
        const loc = sensorLayout[name].location;
        if (!locGroups[loc]) locGroups[loc] = [];
        locGroups[loc].push(name);
    });

    Object.entries(locGroups).forEach(([loc, sensors]) => {
        const firstSensor = sensors[0];
        const group = sensorLayout[firstSensor].group;
        const color = groupColors[group];
        const edge = sensorLayout[firstSensor].edge;

        const segHeader = document.createElement('div');
        segHeader.className = 'segment-header';
        segHeader.style.borderLeftColor = '#' + color.toString(16).padStart(6, '0');
        segHeader.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:bold;color:#${color.toString(16).padStart(6,'0')}">${loc}</span>
                <span style="font-size:10px;color:#aaa;">Edge ${edge} · ${sensors.length} sensors</span>
            </div>
        `;
        list.appendChild(segHeader);

        sensors.forEach(name => {
            const item = document.createElement('div');
            item.className = 'sensor-row';
            item.style.borderLeftColor = '#' + color.toString(16).padStart(6, '0');
            item.innerHTML = `
                <div>
                    <div class="sensor-name">${name}</div>
                    <div class="sensor-attitude" id="att-${name}">H:-- P:-- R:--</div>
                </div>
                <div class="sensor-metrics">
                    <div class="depth-bar-container"><div class="depth-bar-fill" id="bar-${name}" style="width:0%;background:#${color.toString(16).padStart(6,'0')}"></div></div>
                    <div class="depth-value" id="val-${name}">--m</div>
                </div>
            `;
            list.appendChild(item);

            uiCache[name] = {
                att: item.querySelector(`#att-${name}`),
                bar: item.querySelector(`#bar-${name}`),
                val: item.querySelector(`#val-${name}`)
            };
        });
    });
}

let lastUIUpdate = 0;
function updateUI(rawData) {
    const now = performance.now();
    if (now - lastUIUpdate < 100) return;
    lastUIUpdate = now;
    if (!uiReady) return;

    rawData.forEach(d => {
        const name = d['Sensor Name'];
        const cache = uiCache[name];
        if (!cache) return;

        const depth = d['Depth (m)'];
        const pct = Math.max(0, Math.min(100, (depth - DEPTH_MAX) / (DEPTH_MIN - DEPTH_MAX) * 100));

        cache.att.textContent = `H:${d['Heading (°)'].toFixed(0)}° P:${d['Pitch (°)'].toFixed(0)}° R:${d['Roll (°)'].toFixed(0)}°`;
        cache.bar.style.width = pct + '%';
        cache.val.textContent = depth.toFixed(1) + 'm';
    });

    if (rawData[0] && rawData[0]['Reception Time']) {
        const time = rawData[0]['Reception Time'];
        document.getElementById('currentTime').textContent =
            time.includes(' ') ? time.split(' ')[1] : time;
    }
}

function initCamera() {
    const box = new THREE.Box3();
    const corner = new THREE.Vector3(...CORNER);

    // 添加所有传感器位置到包围盒
    sensorOrder.forEach(name => {
        box.expandByPoint(getSensorPosition(name));
    });

    // 扩展包围盒包含深度范围
    box.expandByPoint(new THREE.Vector3(corner.x, DEPTH_MIN, corner.z));
    box.expandByPoint(new THREE.Vector3(corner.x, 10, corner.z));

    // Edge B 的范围
    box.expandByPoint(new THREE.Vector3(corner.x + CABLE_LENGTH.B + 10, corner.y, corner.z));

    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z);

    // 相机放在侧面，能看到垂直绳子和水平排列
    const dist = maxDim * 1.5;
    camera.position.set(center.x + dist * 0.3, center.y + dist * 0.5, center.z + dist * 0.8);
    controls.target.copy(center);
    camera.lookAt(center);
    controls.update();
}

window.resetCamera = function() { initCamera(); };

window.togglePlay = function() {
    isPlaying = !isPlaying;
    document.getElementById('btnPlay').textContent = isPlaying ? '⏸ Pause' : '▶ Play';
};

window.changeSpeed = function(v) {
    playbackSpeed = parseFloat(v);
};

window.applyCableLength = function() {
    CABLE_LENGTH.A = parseInt(document.getElementById('aLengthSlider').value);
    CABLE_LENGTH.B = parseInt(document.getElementById('bLengthSlider').value);
    document.getElementById('edgeALen').textContent = CABLE_LENGTH.A + 'm';
    document.getElementById('edgeBLen').textContent = CABLE_LENGTH.B + 'm';

    sensorOrder.forEach((name, i) => {
        const newPos = getSensorPosition(name);
        sensorMeshes[i].position.copy(newPos);
        sensorArrows[i].position.copy(newPos);
    });

    if (shipMesh) {
        const aStart = new THREE.Vector3(CORNER[0] - CABLE_LENGTH.A / 2, 2, CORNER[2]);
        shipMesh.position.copy(aStart);
    }

    updateCable();
};

const logs = [];
function log(msg) {
    frameCount++;
    logs.push(`[${frameCount}] ${msg}`);
    if (logs.length > 15) logs.shift();
}

let lastLogFlush = 0;
function flushLog() {
    const now = performance.now();
    if (now - lastLogFlush < 500) return;
    lastLogFlush = now;
    const div = document.getElementById('debug-log');
    div.innerHTML = logs.join('<br>');
    div.scrollTop = div.scrollHeight;
}

let ws = null;
let frameCount = 0;
let lastFrame = null;

function connect() {
    ws = new WebSocket('ws://localhost:12345');

    ws.onopen = () => {
        log('Connected');
        document.getElementById('connStatus').className = 'status-dot active';
        document.getElementById('connText').textContent = 'Streaming';
    };

    ws.onmessage = (event) => {
        try {
            const frame = JSON.parse(event.data);
            if (!frame.sensors || !Array.isArray(frame.sensors)) return;

            lastFrame = frame;

            if (!initialized && frame.sensors.length > 0) {
                const parsed = parseLayoutFromData(frame.sensors);
                sensorLayout = parsed.layout;
                sensorOrder = parsed.order;
                groupColors = parsed.groupColors;
                initSensors();
            }

            if (initialized) {
                const now = performance.now();
                if (isPlaying && (now - lastDataUpdate >= UPDATE_INTERVAL / playbackSpeed)) {
                    lastDataUpdate = now;
                    updateSensors(frame.sensors);
                    document.getElementById('frameCount').textContent = frameCount;

                    if (frameCount % 10 === 0) {
                        log(`Frame ${frameCount} | ${frame.time || 'N/A'}`);
                    }
                }
            }
        } catch (e) {
            log('Parse error: ' + e.message);
        }
    };

    ws.onclose = () => {
        document.getElementById('connStatus').className = 'status-dot';
        document.getElementById('connText').textContent = 'Disconnected';
        setTimeout(connect, 5000);
    };
}

let flowParticles = null;
let flowParticleCount = 2000;
let flowSpeed = [];

function initParticles() {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(flowParticleCount * 3);
    const speeds = [];

    for (let i = 0; i < flowParticleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 300;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 100 - 50;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 300;
        speeds.push((Math.random() * 0.5 + 0.5) * (Math.random() > 0.5 ? 1 : -1));
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
        color: 0x88ccdd,
        size: 0.3,
        transparent: true,
        opacity: 0.4,
        sizeAttenuation: true
    });

    flowParticles = new THREE.Points(geo, mat);
    scene.add(flowParticles);
    flowSpeed = speeds;
}

let bubbles = null;
let bubbleCount = 500;

function initBubbles() {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(bubbleCount * 3);

    for (let i = 0; i < bubbleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 200;
        positions[i * 3 + 1] = -95 + Math.random() * 93;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
        color: 0xaaddff,
        size: 0.5,
        transparent: true,
        opacity: 0.3,
        sizeAttenuation: true
    });

    bubbles = new THREE.Points(geo, mat);
    scene.add(bubbles);
}

let animTime = 0;
let shipBob = 0;

function animate() {
    requestAnimationFrame(animate);
    animTime += 0.01;
    shipBob += 0.02;

    controls.update();

    if (shipMesh) {
        shipMesh.position.y = 2 + Math.sin(shipBob) * 0.3;
        shipMesh.rotation.z = Math.sin(shipBob * 0.7) * 0.02;
    }

    const pos = waterSurface.geometry.attributes.position.array;
    for (let i = 0; i < pos.length / 3; i++) {
        const x = pos[i * 3], y = pos[i * 3 + 1];
        pos[i * 3 + 2] = Math.sin(x * 0.05 + animTime * 2) * 0.8 + Math.cos(y * 0.08 + animTime * 1.5) * 0.5;
    }
    waterSurface.geometry.attributes.position.needsUpdate = true;

    if (flowParticles) {
        const fPos = flowParticles.geometry.attributes.position.array;
        for (let i = 0; i < flowParticleCount; i++) {
            fPos[i * 3] += flowSpeed[i] * 0.08;
            if (fPos[i * 3] > 150) fPos[i * 3] = -150;
        }
        flowParticles.geometry.attributes.position.needsUpdate = true;
    }

    if (bubbles) {
        const bPos = bubbles.geometry.attributes.position.array;
        for (let i = 0; i < bubbleCount; i++) {
            bPos[i * 3 + 1] += 0.04;
            if (bPos[i * 3 + 1] > -2) {
                bPos[i * 3 + 1] = -95;
                bPos[i * 3] = (Math.random() - 0.5) * 200;
                bPos[i * 3 + 2] = (Math.random() - 0.5) * 200;
            }
        }
        bubbles.geometry.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
    flushLog();
}

initShip();
initCable();
initParticles();
initBubbles();
connect();
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});