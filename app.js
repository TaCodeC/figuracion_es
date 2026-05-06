import * as THREE from "./assets/vendor/three.module.min.js";
import { OrbitControls } from "./assets/vendor/OrbitControls.js";
import { FBXLoader } from "./assets/vendor/FBXLoader.js";

const MUSEUM_MODEL_URL = "./assets/models/MuseoBevelLambert.fbx";
const ARTWORKS = [
  {
    title: "Alan Josué Morales Figón",
    seriesLabel: "1/5",
    src: "./assets/obras/01-alan-josue-morales-figon-1.jpg",
    width: 1400,
    height: 1400,
  },
  {
    title: "Alan Josué Morales Figón",
    seriesLabel: "2/5",
    src: "./assets/obras/02-alan-josue-morales-figon-2.jpg",
    width: 1400,
    height: 1400,
  },
  {
    title: "Alan Josué Morales Figón",
    seriesLabel: "3/5",
    src: "./assets/obras/03-alan-josue-morales-figon-3.jpg",
    width: 1400,
    height: 1400,
  },
  {
    title: "Alan Josué Morales Figón",
    seriesLabel: "4/5",
    src: "./assets/obras/04-alan-josue-morales-figon-4.jpg",
    width: 1400,
    height: 1400,
  },
  {
    title: "Alan Josué Morales Figón",
    seriesLabel: "5/5",
    src: "./assets/obras/05-alan-josue-morales-figon-5.jpg",
    width: 1400,
    height: 1400,
  },
  {
    title: "Alberto del Valle",
    src: "./assets/obras/06-alberto-del-valle.jpg",
    width: 1400,
    height: 974,
  },
  {
    title: "Daniela Villagómez",
    src: "./assets/obras/07-daniela-villagomez.jpg",
    width: 1050,
    height: 1400,
  },
  {
    title: "Dulce Avilés",
    src: "./assets/obras/08-dulce-aviles.jpg",
    width: 1135,
    height: 1400,
  },
  {
    title: "Maite Daniela Cu Matadamas",
    src: "./assets/obras/09-foto-seleccionada.jpg",
    width: 1400,
    height: 953,
  },
  {
    title: "Ibarra Euresti",
    src: "./assets/obras/10-ibarra-euresti.jpg",
    width: 1400,
    height: 933,
  },
  {
    title: "Karol Maureen Ballesteros Rangel",
    src: "./assets/obras/11-karol-maureen-ballesteros-rangel.jpg",
    width: 1400,
    height: 1400,
  },
  {
    title: "Lluvia Nahomi",
    src: "./assets/obras/12-lluvia-nahomi.jpg",
    width: 1053,
    height: 1400,
  },
  {
    title: "García Torres",
    src: "./assets/obras/13-garcia-torres.jpg",
    width: 1400,
    height: 787,
  },
  {
    title: "Paulina Jimena",
    src: "./assets/obras/16-paulina-jimena.jpg",
    width: 1152,
    height: 1400,
  },
  {
    title: "Rosales García Paulina Alejandra",
    src: "./assets/obras/17-rosales-garcia-paulina-alejandra.jpg",
    width: 1375,
    height: 1400,
  },
  {
    title: "Rosario Rodríguez",
    seriesLabel: "1/2",
    src: "./assets/obras/18-rosario-rodriguez-1.jpg",
    width: 788,
    height: 1400,
  },
  {
    title: "Rosario Rodríguez",
    seriesLabel: "2/2",
    src: "./assets/obras/19-rosario-rodriguez-2.jpg",
    width: 811,
    height: 1400,
  },
];

const body = document.body;
const navButtons = document.querySelectorAll("[data-panel]");
const panels = document.querySelectorAll("[data-panel-view]");
const modelViewer = document.querySelector("[data-model-viewer]");
const modelCanvas = document.querySelector("[data-model-canvas]");
const resetModelButton = document.querySelector("[data-reset-model]");
const artworkGrid = document.querySelector("[data-artwork-grid]");

function initGridShader() {
  const canvas = document.querySelector("[data-grid-shader]");
  const gl = canvas?.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "low-power",
  });

  if (!canvas || !gl) {
    document.body.classList.add("no-webgl");
    return;
  }

  const vertexSource = `
    attribute vec2 a_position;
    void main() {
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  const fragmentSource = `
    precision mediump float;

    uniform vec2 u_resolution;
    uniform vec2 u_pointer;
    uniform float u_hover;
    uniform float u_pixelRatio;

    float lineMask(vec2 uv, float cellSize, float pixelRatio) {
      vec2 grid = abs(fract(uv / cellSize) - 0.5);
      float nearest = min(grid.x, grid.y);
      float lineWidth = pixelRatio / cellSize;
      return 1.0 - smoothstep(lineWidth, lineWidth * 2.0, nearest);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy;
      float cell = 72.0 * u_pixelRatio;
      float grid = lineMask(uv, cell, u_pixelRatio);
      float fade = 1.0 - smoothstep(u_resolution.y * 0.52, u_resolution.y, uv.y);
      vec3 base = vec3(0.365, 0.439, 0.345);
      vec3 glowColor = vec3(0.620, 0.790, 0.330);

      float pointerDistance = distance(uv, u_pointer);
      float glow = smoothstep(240.0 * u_pixelRatio, 0.0, pointerDistance) * u_hover;
      float alpha = grid * fade * (0.18 + glow * 0.46);
      vec3 color = mix(base, glowColor, glow);

      gl_FragColor = vec4(color, alpha);
    }
  `;

  function createShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
  }

  const vertexShader = createShader(gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = createShader(gl.FRAGMENT_SHADER, fragmentSource);

  if (!vertexShader || !fragmentShader) {
    document.body.classList.add("no-webgl");
    return;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    document.body.classList.add("no-webgl");
    return;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const positionLocation = gl.getAttribLocation(program, "a_position");
  const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
  const pointerLocation = gl.getUniformLocation(program, "u_pointer");
  const hoverLocation = gl.getUniformLocation(program, "u_hover");
  const pixelRatioLocation = gl.getUniformLocation(program, "u_pixelRatio");

  const state = {
    pixelRatio: 1,
    width: 1,
    height: 1,
    pointerX: -10000,
    pointerY: -10000,
    hover: 0,
    needsRender: true,
    frame: 0,
  };

  function requestRender() {
    if (state.frame) return;
    state.frame = window.requestAnimationFrame(render);
  }

  function resize() {
    state.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.35);
    state.width = Math.max(1, Math.floor(window.innerWidth * state.pixelRatio));
    state.height = Math.max(1, Math.floor(window.innerHeight * state.pixelRatio));

    if (canvas.width !== state.width || canvas.height !== state.height) {
      canvas.width = state.width;
      canvas.height = state.height;
    }

    state.needsRender = true;
    requestRender();
  }

  function render() {
    state.frame = 0;
    if (!state.needsRender) return;
    state.needsRender = false;

    gl.viewport(0, 0, state.width, state.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(resolutionLocation, state.width, state.height);
    gl.uniform2f(pointerLocation, state.pointerX, state.pointerY);
    gl.uniform1f(hoverLocation, state.hover);
    gl.uniform1f(pixelRatioLocation, state.pixelRatio);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      state.pointerX = event.clientX * state.pixelRatio;
      state.pointerY = (window.innerHeight - event.clientY) * state.pixelRatio;
      state.hover = 1;
      state.needsRender = true;
      requestRender();
    },
    { passive: true }
  );
  window.addEventListener(
    "pointerleave",
    () => {
      state.hover = 0;
      state.needsRender = true;
      requestRender();
    },
    { passive: true }
  );
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      state.needsRender = true;
      requestRender();
    }
  });

  resize();
}

function makeMesh(geometry, material, { position, rotation, scale } = {}) {
  const mesh = new THREE.Mesh(geometry, material);

  if (position) mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  if (scale) mesh.scale.set(...scale);

  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeBox(width, height, depth, material, { position, rotation } = {}) {
  return makeMesh(new THREE.BoxGeometry(width, height, depth), material, {
    position,
    rotation,
  });
}

function addEdges(object, color = 0x262b29, opacity = 0.2) {
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(object.geometry),
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
    })
  );
  edges.position.copy(object.position);
  edges.rotation.copy(object.rotation);
  edges.scale.copy(object.scale);
  object.parent?.add(edges);
  return edges;
}

function createArtwork(width, height, material, frameMaterial, position, rotation = [0, 0, 0]) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.rotation.set(...rotation);

  const frame = makeBox(width + 0.08, height + 0.08, 0.025, frameMaterial, {
    position: [0, 0, -0.012],
  });
  const art = makeBox(width, height, 0.028, material, {
    position: [0, 0, 0.006],
  });

  group.add(frame, art);
  return group;
}

function createImageArtwork(
  work,
  width,
  height,
  frameMaterial,
  position,
  rotation,
  textureLoader
) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.rotation.set(...rotation);

  const texture = textureLoader.load(work.src);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 6;

  const imageMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texture,
    roughness: 0.42,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const frame = makeBox(width + 0.08, height + 0.08, 0.035, frameMaterial, {
    position: [0, 0, -0.018],
  });
  const art = makeMesh(new THREE.PlaneGeometry(width, height), imageMaterial, {
    position: [0, 0, 0.004],
  });
  art.castShadow = false;

  group.add(frame, art);

  return group;
}

function createMuseumMaterials() {
  return {
    concrete: new THREE.MeshStandardMaterial({
      color: 0x97968d,
      roughness: 0.84,
      metalness: 0.02,
    }),
    wall: new THREE.MeshStandardMaterial({
      color: 0x777973,
      roughness: 0.8,
      metalness: 0.02,
    }),
    darkWall: new THREE.MeshStandardMaterial({
      color: 0x4d4e48,
      roughness: 0.86,
      metalness: 0.02,
    }),
    roofGhost: new THREE.MeshStandardMaterial({
      color: 0xb7b9b1,
      transparent: true,
      opacity: 0.14,
      roughness: 0.72,
      metalness: 0.01,
      depthWrite: false,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xd7fff2,
      transparent: true,
      opacity: 0.32,
      roughness: 0.05,
      metalness: 0.02,
      transmission: 0.35,
      thickness: 0.04,
    }),
    glassFrame: new THREE.MeshStandardMaterial({
      color: 0xdffff4,
      roughness: 0.34,
      metalness: 0.18,
      emissive: 0x244c41,
      emissiveIntensity: 0.1,
    }),
    frame: new THREE.MeshStandardMaterial({
      color: 0xf8f6ef,
      roughness: 0.46,
      metalness: 0.02,
    }),
    moss: new THREE.MeshStandardMaterial({
      color: 0x71885f,
      roughness: 0.72,
      metalness: 0.02,
    }),
    coral: new THREE.MeshStandardMaterial({
      color: 0xc06f55,
      roughness: 0.68,
      metalness: 0.02,
    }),
    ink: new THREE.MeshStandardMaterial({
      color: 0x24312b,
      roughness: 0.52,
      metalness: 0.05,
    }),
  };
}

function materialForMuseumObject(name, materials) {
  const lowerName = name.toLowerCase();

  if (lowerName.includes("cristal") || lowerName.includes("vidrio")) return materials.glass;
  if (lowerName.includes("barandal") || lowerName.includes("agarradera") || lowerName.includes("cylinder")) {
    return materials.glassFrame;
  }
  if (lowerName.includes("techo")) return materials.roofGhost;
  if (lowerName.includes("piso") || lowerName.includes("escalera") || lowerName.includes("entrada")) {
    return materials.concrete;
  }
  if (lowerName.includes("frente") || lowerName.includes("poly")) return materials.darkWall;
  return materials.wall;
}

function normalizeMuseumObject(object) {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = 6.8 / Math.max(size.x, size.z);

  object.scale.setScalar(scale);
  object.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  function mapPoint(x, y, z) {
    return [
      (x - center.x) * scale,
      (y - box.min.y) * scale,
      (z - center.z) * scale,
    ];
  }

  return { scale, mapPoint };
}

function addOriginalMuseumArtworks(root, mapPoint, scale, materials) {
  const textureLoader = new THREE.TextureLoader();
  const specs = [
    [0, 1.0, 0.88, [-10.6, 2.33, -19.47], [0, 0, 0]],
    [1, 1.0, 0.88, [-8.2, 2.33, -19.47], [0, 0, 0]],
    [2, 1.0, 0.88, [-5.8, 2.33, -19.47], [0, 0, 0]],
    [3, 1.0, 0.88, [-3.4, 2.33, -19.47], [0, 0, 0]],
    [4, 1.0, 0.88, [-1.0, 2.33, -19.47], [0, 0, 0]],
    [5, 1.2, 0.84, [2.2, 2.32, -19.47], [0, 0, 0]],
    [6, 0.8, 1.12, [5.6, 2.34, -19.47], [0, 0, 0]],
    [7, 0.82, 1.08, [-12.0, 1.86, 2.98], [0, Math.PI, 0]],
    [8, 1.08, 0.82, [-9.8, 1.9, 2.98], [0, Math.PI, 0]],
    [9, 1.08, 0.82, [-7.5, 1.9, 2.98], [0, Math.PI, 0]],
    [10, 0.9, 0.9, [-5.35, 1.88, 2.98], [0, Math.PI, 0]],
    [11, 0.72, 1.0, [-9.58, 1.72, -9.7], [0, Math.PI / 2, 0]],
    [12, 1.08, 0.76, [-2.55, 1.85, -14.43], [0, 0, 0]],
    [13, 0.74, 1.0, [1.55, 1.82, -11.18], [0, 0, 0]],
    [14, 0.9, 0.9, [-1.45, 1.78, -4.17], [0, 0, 0]],
    [15, 0.68, 1.0, [6.05, 1.75, -8.85], [0, -Math.PI / 2, 0]],
    [16, 0.68, 1.0, [-5.42, 1.75, -7.2], [0, Math.PI / 2, 0]],
  ];

  specs.forEach(([artworkIndex, maxWidth, maxHeight, position, rotation]) => {
    const work = ARTWORKS[artworkIndex];
    const aspect = work.width / work.height;
    let width = maxWidth * scale;
    let height = width / aspect;
    const maxScaledHeight = maxHeight * scale;

    if (height > maxScaledHeight) {
      height = maxScaledHeight;
      width = height * aspect;
    }

    root.add(createImageArtwork(work, width, height, materials.frame, mapPoint(...position), rotation, textureLoader));
  });

  const routePoints = [
    [0.3, 0.16, 5.2],
    [0.3, 0.16, 2.2],
    [-4.6, 0.16, -1.1],
    [-4.6, 0.16, -10.0],
    [0.0, 0.16, -14.4],
    [5.8, 0.16, -8.0],
  ].map((point) => new THREE.Vector3(...mapPoint(...point)));

  root.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(routePoints),
      new THREE.LineBasicMaterial({
        color: 0xc06f55,
        transparent: true,
        opacity: 0.46,
      })
    )
  );

  const markerGeometry = new THREE.SphereGeometry(0.32 * scale, 16, 10);
  [
    [0.3, 0.24, 5.2],
    [-4.6, 0.24, -1.1],
    [0.0, 0.24, -14.4],
    [5.8, 0.24, -8.0],
  ].forEach((position) => {
    root.add(makeMesh(markerGeometry, materials.coral, { position: mapPoint(...position) }));
  });
}

async function loadOriginalMuseumModel(materials) {
  const object = await new FBXLoader().loadAsync(MUSEUM_MODEL_URL);
  const root = new THREE.Group();
  root.rotation.set(0.04, -0.72, 0);

  object.traverse((child) => {
    if (!child.isMesh) return;
    const lowerName = child.name.toLowerCase();

    if (lowerName.includes("paredes_obras")) {
      child.visible = false;
      return;
    }

    child.material = materialForMuseumObject(child.name, materials);
    child.castShadow = true;
    child.receiveShadow = true;

    if (lowerName.includes("techo")) {
      child.renderOrder = 1;
      child.receiveShadow = false;
    }
  });

  const { scale, mapPoint } = normalizeMuseumObject(object);
  root.add(object);
  addOriginalMuseumArtworks(root, mapPoint, scale, materials);

  return root;
}

function createMuseumModel() {
  const group = new THREE.Group();
  group.rotation.set(0.08, -0.68, 0);

  const concrete = new THREE.MeshStandardMaterial({
    color: 0x8a8a84,
    roughness: 0.82,
    metalness: 0.02,
  });
  const wall = new THREE.MeshStandardMaterial({
    color: 0x777875,
    roughness: 0.78,
    metalness: 0.02,
  });
  const darkWall = new THREE.MeshStandardMaterial({
    color: 0x5d5f5d,
    roughness: 0.82,
    metalness: 0.02,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xbfeee3,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0,
    transmission: 0.28,
    thickness: 0.03,
  });
  const glassFrame = new THREE.MeshStandardMaterial({
    color: 0xcfffee,
    roughness: 0.36,
    metalness: 0.14,
    emissive: 0x21483d,
    emissiveIntensity: 0.08,
  });
  const frame = new THREE.MeshStandardMaterial({
    color: 0xf8f6ef,
    roughness: 0.46,
    metalness: 0.02,
  });
  const moss = new THREE.MeshStandardMaterial({
    color: 0x71885f,
    roughness: 0.72,
    metalness: 0.02,
  });
  const coral = new THREE.MeshStandardMaterial({
    color: 0xc06f55,
    roughness: 0.68,
    metalness: 0.02,
  });
  const ink = new THREE.MeshStandardMaterial({
    color: 0x24312b,
    roughness: 0.52,
    metalness: 0.05,
  });

  const base = makeBox(6.4, 0.18, 4.35, concrete, { position: [0, -0.09, 0] });
  group.add(base);
  addEdges(base, 0x222222, 0.24);

  const entryDeck = makeBox(1.95, 0.22, 1.6, concrete, { position: [2.18, 0.09, 1.32] });
  group.add(entryDeck);
  addEdges(entryDeck, 0x222222, 0.22);

  const walls = [
    [-0.15, 0.76, -2.08, 6.1, 1.34, 0.1, wall],
    [-3.08, 0.62, -0.2, 0.12, 1.06, 3.7, darkWall],
    [-1.72, 0.5, 1.76, 2.78, 0.9, 0.12, darkWall],
    [1.16, 0.54, 1.34, 0.14, 0.98, 1.72, darkWall],
    [2.98, 0.5, 0.74, 0.12, 0.86, 1.65, wall],
  ];

  walls.forEach(([x, y, z, width, height, depth, material]) => {
    const mesh = makeBox(width, height, depth, material, { position: [x, y, z] });
    group.add(mesh);
    addEdges(mesh, 0x151515, 0.22);
  });

  const partitions = [
    [-1.28, 0.53, -0.72, 2.38, 0.86, 0.1],
    [-0.62, 0.53, 0.1, 0.12, 0.86, 1.45],
    [0.5, 0.53, 0.78, 2.26, 0.86, 0.1],
    [1.1, 0.53, -0.6, 0.12, 0.86, 1.72],
    [0.06, 0.53, -1.28, 2.14, 0.86, 0.1],
  ];

  partitions.forEach(([x, y, z, width, height, depth]) => {
    const mesh = makeBox(width, height, depth, wall, { position: [x, y, z] });
    group.add(mesh);
    addEdges(mesh, 0x151515, 0.24);
  });

  for (let index = 0; index < 5; index += 1) {
    const step = makeBox(1.64, 0.075, 0.25, concrete, {
      position: [2.27, 0.05 + index * 0.07, 2.23 - index * 0.22],
    });
    group.add(step);
    addEdges(step, 0x282828, 0.18);
  }

  function addGlassPanel(x, z, width, rotation = 0) {
    const panelGroup = new THREE.Group();
    panelGroup.position.set(x, 0.68, z);
    panelGroup.rotation.y = rotation;

    const pane = makeBox(width, 1.15, 0.025, glass, { position: [0, 0, 0] });
    const top = makeBox(width + 0.04, 0.035, 0.055, glassFrame, { position: [0, 0.58, 0] });
    const bottom = makeBox(width + 0.04, 0.035, 0.055, glassFrame, { position: [0, -0.58, 0] });
    const left = makeBox(0.04, 1.2, 0.055, glassFrame, { position: [-width / 2, 0, 0] });
    const right = makeBox(0.04, 1.2, 0.055, glassFrame, { position: [width / 2, 0, 0] });

    panelGroup.add(pane, top, bottom, left, right);
    group.add(panelGroup);
  }

  [-1.0, -0.25, 0.5, 1.25, 2.0].forEach((x) => addGlassPanel(x, 1.95, 0.72, 0));
  [-0.88, -0.12, 0.64].forEach((z) => addGlassPanel(2.93, z, 0.72, Math.PI / 2));

  const artPlacements = [
    createArtwork(0.42, 0.32, moss, frame, [-1.8, 0.74, -2.02], [0, 0, 0]),
    createArtwork(0.36, 0.45, coral, frame, [-0.7, 0.77, -2.02], [0, 0, 0]),
    createArtwork(0.5, 0.3, ink, frame, [0.78, 0.72, -1.22], [0, 0, 0]),
    createArtwork(0.36, 0.42, coral, frame, [-1.7, 0.65, 1.69], [0, Math.PI, 0]),
    createArtwork(0.42, 0.32, moss, frame, [0.48, 0.68, 0.85], [0, Math.PI, 0]),
    createArtwork(0.34, 0.42, ink, frame, [1.02, 0.72, -0.52], [0, -Math.PI / 2, 0]),
  ];
  artPlacements.forEach((art) => group.add(art));

  const route = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(2.28, 0.205, 2.05),
      new THREE.Vector3(1.55, 0.205, 1.22),
      new THREE.Vector3(0.1, 0.205, 1.22),
      new THREE.Vector3(-1.95, 0.205, 0.65),
      new THREE.Vector3(-1.95, 0.205, -1.35),
      new THREE.Vector3(0.8, 0.205, -1.35),
    ]),
    new THREE.LineBasicMaterial({
      color: 0xc06f55,
      transparent: true,
      opacity: 0.42,
    })
  );
  group.add(route);

  const markerGeometry = new THREE.SphereGeometry(0.045, 16, 10);
  [
    [2.28, 0.24, 2.05],
    [0.1, 0.24, 1.22],
    [-1.95, 0.24, -1.35],
    [0.8, 0.24, -1.35],
  ].forEach((position) => {
    group.add(makeMesh(markerGeometry, coral, { position }));
  });

  return group;
}

function initModelViewer() {
  if (!modelViewer || !modelCanvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: modelCanvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch (error) {
    modelViewer.classList.add("is-unavailable");
    return;
  }

  renderer.setClearColor(0xffffff, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const initialCameraPosition = new THREE.Vector3(5.6, 2.35, 8.7);
  const initialTarget = new THREE.Vector3(0.04, 0.44, -0.12);
  camera.position.copy(initialCameraPosition);

  const controls = new OrbitControls(camera, modelCanvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 4.2;
  controls.maxDistance = 13;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.82;
  controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
  controls.mouseButtons.MIDDLE = THREE.MOUSE.DOLLY;
  controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
  controls.touches.ONE = THREE.TOUCH.ROTATE;
  controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
  controls.target.copy(initialTarget);
  controls.update();
  controls.saveState();

  const museumMaterials = createMuseumMaterials();
  modelViewer.dataset.modelStatus = "loading";

  const ambient = new THREE.HemisphereLight(0xffffff, 0xdce4c9, 2.2);
  const key = new THREE.DirectionalLight(0xffffff, 4.1);
  key.position.set(3.2, 4.3, 4.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(ambient, key);

  const fill = new THREE.DirectionalLight(0xc06f55, 1.0);
  fill.position.set(-3, 1.8, 2.4);
  scene.add(fill);

  let model = new THREE.Group();
  let initialModelRotation = model.rotation.clone();
  scene.add(model);

  loadOriginalMuseumModel(museumMaterials)
    .then((loadedModel) => {
      scene.remove(model);
      model = loadedModel;
      initialModelRotation = model.rotation.clone();
      scene.add(model);
      modelViewer.dataset.modelStatus = "fbx";
      resetModel();
    })
    .catch((error) => {
      console.error("No se pudo cargar el FBX del museo.", error);
      scene.remove(model);
      model = createMuseumModel();
      initialModelRotation = model.rotation.clone();
      scene.add(model);
      modelViewer.dataset.modelStatus = "fallback";
      resetModel();
    });

  const floor = new THREE.GridHelper(7.2, 12, 0x71885f, 0xdce4c9);
  floor.position.y = -0.12;
  floor.material.transparent = true;
  floor.material.opacity = 0.14;
  scene.add(floor);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(2.65, 64),
    new THREE.MeshBasicMaterial({
      color: 0x24312b,
      transparent: true,
      opacity: 0.04,
      depthWrite: false,
    })
  );
  shadow.position.set(0.08, -0.11, 0.15);
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  function resize() {
    const bounds = modelViewer.getBoundingClientRect();
    const width = Math.max(1, Math.floor(bounds.width));
    const height = Math.max(1, Math.floor(bounds.height));
    const needsResize = modelCanvas.width !== Math.floor(width * renderer.getPixelRatio())
      || modelCanvas.height !== Math.floor(height * renderer.getPixelRatio());

    if (needsResize) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
  }

  function resetModel() {
    camera.position.copy(initialCameraPosition);
    controls.target.copy(initialTarget);
    controls.reset();
    model.rotation.copy(initialModelRotation);
    controls.update();
  }

  controls.addEventListener("start", () => modelViewer.classList.add("is-dragging"));
  controls.addEventListener("end", () => modelViewer.classList.remove("is-dragging"));
  resetModelButton?.addEventListener("click", resetModel);

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(resize);
    observer.observe(modelViewer);
  } else {
    window.addEventListener("resize", resize, { passive: true });
  }

  resize();

  function animate() {
    controls.update();
    renderer.render(scene, camera);
  }

  renderer.setAnimationLoop(animate);
}

function renderArtworkCatalog() {
  if (!artworkGrid) return;

  const fragment = document.createDocumentFragment();
  ARTWORKS.forEach((work, index) => {
    const article = document.createElement("article");
    article.className = "artwork-item";

    const image = document.createElement("img");
    image.src = work.src;
    image.alt = `Obra de ${work.title}`;
    image.loading = "lazy";

    const content = document.createElement("div");
    content.className = "artwork-item-content";

    const number = document.createElement("span");
    number.className = "artwork-index";
    number.textContent = String(index + 1).padStart(2, "0");

    const title = document.createElement("h3");
    title.textContent = work.title;

    if (work.seriesLabel) {
      const series = document.createElement("span");
      series.className = "series-badge";
      series.textContent = work.seriesLabel;
      title.append(" ", series);
    }

    const description = document.createElement("p");
    description.textContent = "Próximamente.";

    content.append(number, title, description);
    article.append(image, content);
    fragment.append(article);
  });

  artworkGrid.replaceChildren(fragment);
}

function showPanel(panelName) {
  panels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.panelView === panelName);
  });

  navButtons.forEach((button) => {
    const isActive = button.dataset.panel === panelName;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-current", isActive ? "page" : "false");
  });

  window.location.hash = panelName;
}

navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showPanel(button.dataset.panel);
  });
});

const initialPanel = window.location.hash.replace("#", "");
if ([...panels].some((panel) => panel.dataset.panelView === initialPanel)) {
  showPanel(initialPanel);
} else {
  showPanel("experiencia");
}

initGridShader();
renderArtworkCatalog();
initModelViewer();

window.addEventListener("hashchange", () => {
  const panelName = window.location.hash.replace("#", "");
  const panelExists = [...panels].some((panel) => panel.dataset.panelView === panelName);

  if (panelExists) {
    showPanel(panelName);
  }
});
