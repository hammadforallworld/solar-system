/**
 * Cosmos 3D - Main Application
 * Integrates Three.js 3D WebGL viewport, orbital mechanics, camera controls,
 * procedural texture mapping, and responsive glassmorphic UI bindings.
 */

// Application State
const state = {
    isPaused: false,
    speedFactor: 1.0,
    scaleMode: 'artistic', // 'artistic' or 'realistic'
    renderOrbits: true,
    castShadows: true,
    showLabels: true,
    atmosphereGlow: true,
    focusedPlanet: null, // Planet object currently tracking
    isTransitioning: false,
    transitionProgress: 0,
    time: 0
};

// Planet Configuration Data (Raw physical details & visual mappings)
const PLANET_CONFIGS = {
    sun: {
        name: "SUN",
        subtitle: "YELLOW DWARF STAR",
        description: "The heart of our solar system. An almost perfect sphere of hot plasma, the Sun accounts for 99.86% of the solar system's total mass and radiates the light and heat that sustains all planetary life.",
        diameter: "1,392,700 km",
        distance: "0 AU (Center)",
        orbit: "N/A",
        rotation: "27 Earth Days",
        temp: "5,500°C Surface",
        moons: "0 Moons",
        // Orrery Scale (Visual layout)
        artisticDistance: 0,
        artisticRadius: 15,
        // Realistic Scale (Relative dimensions)
        realisticDistance: 0,
        realisticRadius: 18.0,
        // Rotation details
        tilt: 7.25, // degrees
        orbitSpeed: 0,
        rotationSpeed: 0.005,
        color: '#ffaa00',
        textureFunc: 'generateSunTexture'
    },
    mercury: {
        name: "MERCURY",
        subtitle: "THE CRATERED WORLD",
        description: "The smallest and closest planet to the Sun. Mercury is a desolate, heavily cratered rocky world with virtually no atmosphere, resulting in extreme temperature swings ranging from freezing nights to scorching days.",
        diameter: "4,879 km",
        distance: "57.9M km (0.39 AU)",
        orbit: "88 Days",
        rotation: "59 Earth Days",
        temp: "-180°C to 430°C",
        moons: "0 Moons",
        artisticDistance: 28,
        artisticRadius: 1.6,
        realisticDistance: 32,
        realisticRadius: 1.2,
        tilt: 0.03,
        orbitSpeed: 0.04,
        rotationSpeed: 0.002,
        color: '#85858b',
        textureFunc: 'generateMercuryTexture'
    },
    venus: {
        name: "VENUS",
        subtitle: "VEILED IN ACID",
        description: "Earth's sister planet in size, but radically different. Venus is wrapped in a dense, toxic atmosphere of carbon dioxide that traps heat, creating a runaway greenhouse effect that makes it the hottest planet in our solar system.",
        diameter: "12,104 km",
        distance: "108.2M km (0.72 AU)",
        orbit: "224.7 Days",
        rotation: "243 Earth Days (Retrograde)",
        temp: "465°C Avg",
        moons: "0 Moons",
        artisticDistance: 38,
        artisticRadius: 2.5,
        realisticDistance: 44,
        realisticRadius: 2.2,
        tilt: 177.3,
        orbitSpeed: 0.025,
        rotationSpeed: -0.001, // Negative for retrograde
        color: '#e3bb76',
        textureFunc: 'generateVenusTexture'
    },
    earth: {
        name: "EARTH",
        subtitle: "OUR BLUE SANCTUARY",
        description: "The third planet from the Sun and the only known harbor for life in the universe. Earth boasts an active atmosphere, liquid water oceans, and a protective magnetic field that together nurture a thriving biosphere.",
        diameter: "12,742 km",
        distance: "149.6M km (1.0 AU)",
        orbit: "365.25 Days",
        rotation: "24 Hours",
        temp: "15°C Avg",
        moons: "1 Moon",
        artisticDistance: 50,
        artisticRadius: 2.8,
        realisticDistance: 58,
        realisticRadius: 2.4,
        tilt: 23.44,
        orbitSpeed: 0.018,
        rotationSpeed: 0.015,
        color: '#2a9df4',
        textureFunc: 'generateEarthTexture',
        hasClouds: true,
        hasAtmosphere: true,
        moonsList: [{ name: "Moon", radius: 0.6, distance: 4.8, speed: 0.05, color: '#dddddd' }]
    },
    mars: {
        name: "MARS",
        subtitle: "THE RED FRONTIER",
        description: "A cold, dusty desert world with a very thin atmosphere. Mars features polar ice caps, grand canyons, and Olympus Mons—the largest volcano in the solar system. Evidence suggests liquid water flowed here billions of years ago.",
        diameter: "6,779 km",
        distance: "227.9M km (1.52 AU)",
        orbit: "687 Days",
        rotation: "24.6 Hours",
        temp: "-62°C Avg",
        moons: "2 Moons",
        artisticDistance: 64,
        artisticRadius: 2.0,
        realisticDistance: 72,
        realisticRadius: 1.8,
        tilt: 25.19,
        orbitSpeed: 0.012,
        rotationSpeed: 0.014,
        color: '#e03a3a',
        textureFunc: 'generateMarsTexture',
        moonsList: [
            { name: "Phobos", radius: 0.2, distance: 3.0, speed: 0.08, color: '#888888' },
            { name: "Deimos", radius: 0.15, distance: 4.2, speed: 0.06, color: '#aaaaaa' }
        ]
    },
    jupiter: {
        name: "JUPITER",
        subtitle: "KING OF GAS GIANTS",
        description: "The largest planet in our solar system, holding more mass than all other planets combined. Jupiter is a massive sphere of hydrogen and helium gas, famous for its colorful cloud bands and the Great Red Spot storm.",
        diameter: "139,820 km",
        distance: "778.5M km (5.20 AU)",
        orbit: "11.86 Years",
        rotation: "9.9 Hours",
        temp: "-108°C Avg",
        moons: "95 Moons",
        artisticDistance: 88,
        artisticRadius: 5.6,
        realisticDistance: 96,
        realisticRadius: 4.8,
        tilt: 3.13,
        orbitSpeed: 0.007,
        rotationSpeed: 0.035,
        color: '#d4a373',
        textureFunc: 'generateJupiterTexture'
    },
    saturn: {
        name: "SATURN",
        subtitle: "JEWEL OF THE SOLAR SYSTEM",
        description: "The second-largest planet, adorned with a dazzling, complex ring system composed of billions of ice particles, rocky debris, and dust. Saturn is a gas giant with the lowest density in the solar system.",
        diameter: "116,460 km",
        distance: "1.43B km (9.58 AU)",
        orbit: "29.45 Years",
        rotation: "10.7 Hours",
        temp: "-139°C Avg",
        moons: "146 Moons",
        artisticDistance: 114,
        artisticRadius: 4.8,
        realisticDistance: 124,
        realisticRadius: 4.0,
        tilt: 26.73,
        orbitSpeed: 0.005,
        rotationSpeed: 0.030,
        color: '#e9c46a',
        textureFunc: 'generateSaturnTexture',
        hasRings: true
    },
    uranus: {
        name: "URANUS",
        subtitle: "THE TILTED ICE GIANT",
        description: "An ice giant planet with a pale cyan atmosphere made of water, ammonia, and methane. Uranus is unique for its extreme axial tilt of 97.77 degrees, causing it to literally roll on its side as it orbits the Sun.",
        diameter: "50,724 km",
        distance: "2.87B km (19.2 AU)",
        orbit: "84 Years",
        rotation: "17.2 Hours",
        temp: "-197°C Avg",
        moons: "28 Moons",
        artisticDistance: 136,
        artisticRadius: 3.5,
        realisticDistance: 150,
        realisticRadius: 3.0,
        tilt: 97.77,
        orbitSpeed: 0.003,
        rotationSpeed: -0.020, // Retrograde
        color: '#52b788',
        textureFunc: 'generateUranusTexture'
    },
    neptune: {
        name: "NEPTUNE",
        subtitle: "WINDSWEPT BLUE WORLD",
        description: "The most distant planet from the Sun. Neptune is a deep-blue ice giant swept by supersonic winds reaching up to 2,100 km/h. It harbors dynamic dark storm spots and is accompanied by the active volcanic moon Triton.",
        diameter: "49,244 km",
        distance: "4.50B km (30.1 AU)",
        orbit: "164.8 Years",
        rotation: "16 Hours",
        temp: "-201°C Avg",
        moons: "16 Moons",
        artisticDistance: 156,
        artisticRadius: 3.4,
        realisticDistance: 172,
        realisticRadius: 2.8,
        tilt: 28.32,
        orbitSpeed: 0.002,
        rotationSpeed: 0.022,
        color: '#4361ee',
        textureFunc: 'generateNeptuneTexture'
    }
};

// Global Variables
let scene, camera, renderer, controls;
let celestialBodies = {}; // Map of planetKey -> PlanetObject containing meshes & settings
let orbitsGroup, starsGroup, dustGroup, labelsGroup;
let sunLight;
let lastTime = 0;
let sceneInitialized = false;

// Atmosphere Custom Shader Materials (Glowing Blue Rim)
const AtmosphereShader = {
    vertexShader: `
        varying vec3 vNormal;
        void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        varying vec3 vNormal;
        void main() {
            // High intensity near edge, falling off rapidly inward
            float intensity = pow(0.7 - dot(vNormal, vec3(0, 0, 1.0)), 2.5);
            gl_FragColor = vec4(0.35, 0.65, 1.0, 1.0) * intensity;
        }
    `
};

/**
 * INIT METHOD
 * Triggered on load. Generates textures sequentially, updating progress bar.
 */
window.addEventListener('DOMContentLoaded', () => {
    initializeLoaderAndBoot();
});

function initializeLoaderAndBoot() {
    const loaderProgress = document.getElementById('loader-progress');
    const loaderStatus = document.getElementById('loader-status');
    const loader = document.getElementById('loader');
    
    const textureKeys = Object.keys(PLANET_CONFIGS);
    let currentStep = 0;
    
    // Add extra steps for system boot
    const totalSteps = textureKeys.length + 3; 
    
    const textures = {};
    
    function nextProgressStep() {
        currentStep++;
        const percent = Math.floor((currentStep / totalSteps) * 100);
        loaderProgress.style.width = percent + '%';
        
        if (currentStep <= textureKeys.length) {
            const key = textureKeys[currentStep - 1];
            loaderStatus.innerText = `GENERATING CELESTIAL MATRIX: ${key.toUpperCase()}...`;
            
            // Allow browser to render UI before generating heavy texture
            setTimeout(() => {
                const config = PLANET_CONFIGS[key];
                const funcName = config.textureFunc;
                
                // Create canvas and generate texture
                if (window.TextureGenerator && window.TextureGenerator[funcName]) {
                    textures[key] = window.TextureGenerator[funcName]();
                    
                    // Generate clouds texture if needed
                    if (key === 'earth') {
                        textures['earth_clouds'] = window.TextureGenerator.generateEarthCloudsTexture();
                    }
                    // Generate Saturn rings if needed
                    if (key === 'saturn') {
                        textures['saturn_rings'] = window.TextureGenerator.generateSaturnRingsTexture();
                    }
                }
                
                nextProgressStep();
            }, 50);
        } else if (currentStep === totalSteps - 2) {
            loaderStatus.innerText = 'INITIALIZING GRAPHICS ENGINE...';
            setTimeout(() => {
                initThreeJS(textures);
                nextProgressStep();
            }, 100);
        } else if (currentStep === totalSteps - 1) {
            loaderStatus.innerText = 'BINDING CONTROLLERS & DATA...';
            setTimeout(() => {
                bindUIEvents();
                nextProgressStep();
            }, 100);
        } else {
            loaderStatus.innerText = 'COSMOS ONLINE';
            setTimeout(() => {
                loader.classList.add('fade-out');
                sceneInitialized = true;
                // Start animation loop
                requestAnimationFrame(animate);
                
                // Automatically select Sun on startup
                selectPlanet('sun');
            }, 500);
        }
    }
    
    // Start generating textures
    setTimeout(nextProgressStep, 500);
}

/**
 * THREE.JS SETUP ENGINE
 */
function initThreeJS(textures) {
    const container = document.getElementById('canvas-container');
    
    // 1. Scene setup
    scene = new THREE.Scene();
    
    // 2. Camera setup
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 100, 220);
    
    // 3. Renderer setup
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = state.castShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);
    
    // 4. OrbitControls
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 600;
    controls.minDistance = 6;
    
    // 5. Lighting Setup
    // Sun light source (point light inside the sun casting shadow)
    sunLight = new THREE.PointLight(0xffffff, 2.0, 600, 0.5); // color, intensity, distance, decay
    sunLight.castShadow = state.castShadows;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1.0;
    sunLight.shadow.camera.far = 400;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    
    // Ambient space reflection light (fill shadows slightly so dark side is visible)
    const ambientLight = new THREE.AmbientLight(0x0c0c1b, 0.55);
    scene.add(ambientLight);
    
    // 6. Create groups
    orbitsGroup = new THREE.Group();
    starsGroup = new THREE.Group();
    dustGroup = new THREE.Group();
    labelsGroup = new THREE.Group();
    scene.add(orbitsGroup);
    scene.add(starsGroup);
    scene.add(dustGroup);
    scene.add(labelsGroup);
    
    // 7. Add Starfield background
    createStarfield();
    
    // 8. Add Cosmic Floating Dust
    createCosmicDust();
    
    // 9. Model and Add Sun & Planets
    buildSystem(textures);
    
    // 10. Handle window resize
    window.addEventListener('resize', onWindowResize);
}

/**
 * STARS GENERATION (Procedural soft circular points)
 */
function createStarfield() {
    const starCount = 5000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    
    // Procedural radial gradient circular texture for stars (looks miles better than square blocks!)
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.3, 'rgba(235, 245, 255, 0.8)');
    grad.addColorStop(0.7, 'rgba(150, 200, 255, 0.2)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
    const starTexture = new THREE.CanvasTexture(canvas);
    
    for (let i = 0; i < starCount; i++) {
        // Place stars in a huge hollow sphere
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = 500 + Math.random() * 300; // Far away radius
        
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);
        
        // Color variation: White, light-blue, light-yellow stars
        const rand = Math.random();
        if (rand > 0.8) { // Blue stars
            colors[i * 3] = 0.75; colors[i * 3 + 1] = 0.85; colors[i * 3 + 2] = 1.0;
        } else if (rand > 0.6) { // Red/Orange stars
            colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.85; colors[i * 3 + 2] = 0.75;
        } else { // Pure white stars
            colors[i * 3] = 1.0; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 1.0;
        }
        
        sizes[i] = 1.0 + Math.random() * 4.0;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    const material = new THREE.PointsMaterial({
        size: 2.2,
        map: starTexture,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    
    const starfield = new THREE.Points(geometry, material);
    starsGroup.add(starfield);
}

/**
 * COSMIC FLOATING DUST
 */
function createCosmicDust() {
    const dustCount = 800;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(dustCount * 3);
    
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(0, 242, 254, 0.4)');
    grad.addColorStop(0.5, 'rgba(79, 172, 254, 0.1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    const dustTexture = new THREE.CanvasTexture(canvas);
    
    for (let i = 0; i < dustCount; i++) {
        // Place dust in active solar orbital disk
        const radius = 20 + Math.random() * 200;
        const angle = Math.random() * Math.PI * 2;
        const yOffset = (Math.random() - 0.5) * 15; // flat disk shape
        
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = yOffset;
        positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
        size: 4.0,
        map: dustTexture,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    
    const dust = new THREE.Points(geometry, material);
    dustGroup.add(dust);
}

/**
 * SOLAR SYSTEM BUILDER
 */
function buildSystem(textures) {
    const sphereGeometry = new THREE.SphereGeometry(1, 64, 64);
    
    for (const [key, config] of Object.entries(PLANET_CONFIGS)) {
        const bodyObj = {
            key: key,
            config: config,
            angle: Math.random() * Math.PI * 2, // Random starting orbital position
            currentRadius: config.artisticRadius,
            targetRadius: config.artisticRadius,
            baseRadius: config.artisticRadius,
            currentDistance: config.artisticDistance,
            targetDistance: config.artisticDistance,
            baseDistance: config.artisticDistance
        };
        
        // 1. Pivot point for orbit revolution
        const pivot = new THREE.Group();
        scene.add(pivot);
        bodyObj.pivot = pivot;
        
        // 2. Planet container to handle axial tilt separately from revolution rotation
        const meshContainer = new THREE.Group();
        meshContainer.rotation.z = THREE.MathUtils.degToRad(config.tilt);
        pivot.add(meshContainer);
        bodyObj.meshContainer = meshContainer;
        
        // 3. Materials configuration
        let material;
        const canvasTex = textures[key];
        const texture = new THREE.CanvasTexture(canvasTex);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        
        if (key === 'sun') {
            // Emissive glowing material for the Sun
            material = new THREE.MeshBasicMaterial({
                map: texture
            });
            
            // Add a sub glow sprite or overlay for solar corona
            const glowGeo = new THREE.SphereGeometry(1.2, 32, 32);
            const glowMat = new THREE.ShaderMaterial({
                vertexShader: AtmosphereShader.vertexShader,
                fragmentShader: `
                    varying vec3 vNormal;
                    void main() {
                        float intensity = pow(0.78 - dot(vNormal, vec3(0, 0, 1.0)), 2.8);
                        gl_FragColor = vec4(1.0, 0.7, 0.2, 1.0) * intensity;
                    }
                `,
                side: THREE.BackSide,
                transparent: true,
                blending: THREE.AdditiveBlending
            });
            const sunGlow = new THREE.Mesh(glowGeo, glowMat);
            meshContainer.add(sunGlow);
            bodyObj.sunCorona = sunGlow;
        } else {
            // Standard lighting responsive material for planets
            material = new THREE.MeshStandardMaterial({
                map: texture,
                roughness: 0.85,
                metalness: 0.1,
                bumpScale: 0.05
            });
            
            // Add custom details per planet
            if (key === 'earth') {
                material.roughness = 0.55; // Shiny ocean
                material.metalness = 0.05;
            }
        }
        
        // 4. Create Core Mesh
        const mesh = new THREE.Mesh(sphereGeometry, material);
        mesh.scale.setScalar(bodyObj.currentRadius);
        
        // Shadows configuration
        if (key !== 'sun') {
            mesh.castShadow = state.castShadows;
            mesh.receiveShadow = state.castShadows;
        }
        
        // Anchor core mesh
        meshContainer.add(mesh);
        bodyObj.mesh = mesh;
        
        // Store click target logic
        mesh.userData = { planetKey: key };
        
        // 5. Special Layer: Earth Clouds and Atmosphere
        if (config.hasClouds) {
            const cloudsCanvas = textures['earth_clouds'];
            const cloudsTexture = new THREE.CanvasTexture(cloudsCanvas);
            const cloudsMat = new THREE.MeshStandardMaterial({
                map: cloudsTexture,
                transparent: true,
                opacity: 0.55,
                blending: THREE.NormalBlending,
                depthWrite: false
            });
            const cloudsMesh = new THREE.Mesh(new THREE.SphereGeometry(1.02, 64, 64), cloudsMat);
            meshContainer.add(cloudsMesh);
            bodyObj.clouds = cloudsMesh;
        }
        
        if (config.hasAtmosphere) {
            const atmosMat = new THREE.ShaderMaterial({
                vertexShader: AtmosphereShader.vertexShader,
                fragmentShader: AtmosphereShader.fragmentShader,
                side: THREE.BackSide,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            // Slightly larger than the cloud layer
            const atmosMesh = new THREE.Mesh(new THREE.SphereGeometry(1.08, 64, 64), atmosMat);
            meshContainer.add(atmosMesh);
            bodyObj.atmosphere = atmosMesh;
        }
        
        // 6. Special Layer: Saturn Rings
        if (config.hasRings) {
            const ringsCanvas = textures['saturn_rings'];
            const ringsTexture = new THREE.CanvasTexture(ringsCanvas);
            
            // Plane geometry is not double sided for rings. Custom RingGeometry maps texture radially.
            // Map UVs of RingGeometry to behave like radial mapping
            const ringGeo = new THREE.RingGeometry(1.35, 2.7, 128);
            
            // Adjust ring UV coordinates to stretch texture correctly across ring radius
            const pos = ringGeo.attributes.position;
            const uv = ringGeo.attributes.uv;
            for (let i = 0; i < pos.count; i++) {
                const x = pos.getX(i);
                const y = pos.getY(i);
                const distance = Math.sqrt(x*x + y*y);
                // Map distance to U (inner edge to outer edge)
                const u = (distance - 1.35) / (2.7 - 1.35);
                uv.setXY(i, u, 0.5);
            }
            
            const ringMat = new THREE.MeshStandardMaterial({
                map: ringsTexture,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.88,
                roughness: 0.6,
                metalness: 0.1
            });
            
            const ringsMesh = new THREE.Mesh(ringGeo, ringMat);
            ringsMesh.rotation.x = Math.PI / 2; // Flat relative to planet axis
            ringsMesh.castShadow = state.castShadows;
            ringsMesh.receiveShadow = state.castShadows;
            
            meshContainer.add(ringsMesh);
            bodyObj.rings = ringsMesh;
        }
        
        // 7. Create Orbit Lines Paths
        if (key !== 'sun') {
            const orbitGeo = new THREE.BufferGeometry();
            const segments = 256;
            const points = [];
            
            for (let i = 0; i <= segments; i++) {
                const theta = (i / segments) * Math.PI * 2;
                points.push(new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta)));
            }
            orbitGeo.setFromPoints(points);
            
            // Glowing, thin, technical line material
            const orbitMat = new THREE.LineBasicMaterial({
                color: new THREE.Color(config.color),
                transparent: true,
                opacity: 0.18,
                blending: THREE.AdditiveBlending
            });
            
            const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
            orbitLine.scale.setScalar(bodyObj.currentDistance);
            orbitsGroup.add(orbitLine);
            bodyObj.orbitLine = orbitLine;
        }
        
        // 8. Create Sub-Moons if specified
        if (config.moonsList && config.moonsList.length > 0) {
            bodyObj.moons = [];
            config.moonsList.forEach(moonConf => {
                const moonGeo = new THREE.SphereGeometry(moonConf.radius, 16, 16);
                const moonMat = new THREE.MeshStandardMaterial({
                    color: moonConf.color,
                    roughness: 0.9,
                    metalness: 0.05
                });
                const moonMesh = new THREE.Mesh(moonGeo, moonMat);
                moonMesh.castShadow = state.castShadows;
                moonMesh.receiveShadow = state.castShadows;
                moonMesh.userData = { isMoon: true };
                
                // Add orbit path for moon relative to Earth
                const moonOrbitGeo = new THREE.BufferGeometry();
                const moonPoints = [];
                for (let i = 0; i <= 64; i++) {
                    const theta = (i / 64) * Math.PI * 2;
                    moonPoints.push(new THREE.Vector3(Math.cos(theta) * moonConf.distance, 0, Math.sin(theta) * moonConf.distance));
                }
                moonOrbitGeo.setFromPoints(moonPoints);
                const moonOrbitLine = new THREE.LineLoop(moonOrbitGeo, new THREE.LineBasicMaterial({
                    color: 0x555566,
                    transparent: true,
                    opacity: 0.12
                }));
                
                // Add to pivot container
                meshContainer.add(moonMesh);
                meshContainer.add(moonOrbitLine);
                
                bodyObj.moons.push({
                    mesh: moonMesh,
                    orbitLine: moonOrbitLine,
                    config: moonConf,
                    angle: Math.random() * Math.PI * 2
                });
            });
        }
        
        // Save planet reference
        celestialBodies[key] = bodyObj;
    }
}

/**
 * RAYCASTER FOR 3D CLICK CLICK SELECTION
 */
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

window.addEventListener('click', (event) => {
    // Only raycast if user clicked outside controls cards
    if (event.target.closest('.panel') || event.target.closest('.audio-panel') || event.target.closest('.app-header')) {
        return;
    }
    
    // Calculate click coordinates in WebGL screen coordinates [-1, 1]
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    
    // Find intersections amongst core planet meshes
    const meshesToIntersect = [];
    Object.values(celestialBodies).forEach(body => {
        if (body.mesh) meshesToIntersect.push(body.mesh);
    });
    
    const intersects = raycaster.intersectObjects(meshesToIntersect);
    
    if (intersects.length > 0) {
        const clickedMesh = intersects[0].object;
        const planetKey = clickedMesh.userData.planetKey;
        if (planetKey) {
            selectPlanet(planetKey);
        }
    }
});

/**
 * PLANET SELECT & CAMERA FOCUS FLOW
 */
function selectPlanet(key) {
    const body = celestialBodies[key];
    if (!body) return;
    
    state.focusedPlanet = body;
    
    // Update Celestial Selector Grid UI active styles
    document.querySelectorAll('.planet-select-btn').forEach(btn => {
        if (btn.getAttribute('data-planet') === key) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Bind data to Right details HUD card
    const config = body.config;
    document.getElementById('detail-name').innerText = config.name;
    document.getElementById('detail-subtitle').innerText = config.subtitle;
    document.getElementById('detail-description').innerText = config.description;
    
    document.getElementById('stat-diameter').innerText = config.diameter;
    document.getElementById('stat-distance').innerText = config.distance;
    document.getElementById('stat-orbit').innerText = config.orbit;
    document.getElementById('stat-rotation').innerText = config.rotation;
    document.getElementById('stat-temp').innerText = config.temp;
    document.getElementById('stat-moons').innerText = config.moons;
    
    // Slide card in
    const detailsPanel = document.getElementById('details-panel');
    detailsPanel.classList.remove('hide');
    
    // Trigger smooth camera focus transition
    triggerCameraFlyTo(body);
}

function triggerCameraFlyTo(body) {
    state.isTransitioning = true;
    state.transitionProgress = 0;
    
    // Target position for camera controls target is the planet's coordinate
    const targetPos = new THREE.Vector3();
    body.mesh.getWorldPosition(targetPos);
    
    // Define an appropriate camera zoom distance based on planet size
    const currentRad = body.currentRadius;
    const focusDistance = currentRad * 3.5 + 4.0;
    
    // Set up camera interpolation parameters
    state.transitionCameraStart = camera.position.clone();
    state.transitionTargetStart = controls.target.clone();
    
    // Target camera pos (facing the planet from a beautiful oblique angle: elevated slightly)
    state.transitionCameraEndOffset = new THREE.Vector3(focusDistance * 0.8, focusDistance * 0.4, focusDistance);
}

/**
 * SIMULATION TIMELINE LOOP AND TICK RENDERER
 */
function animate(timeMs) {
    if (!sceneInitialized) return;
    
    requestAnimationFrame(animate);
    
    // Calculate Delta time
    const deltaTime = (timeMs - lastTime) * 0.001;
    lastTime = timeMs;
    
    // Update live timestamp in simulator title
    if (!state.isPaused) {
        state.time += deltaTime * state.speedFactor;
        
        // Render system time HH:MM:SS format
        const totalSec = Math.floor(state.time);
        const hours = String(Math.floor(totalSec / 3600) % 24).padStart(2, '0');
        const minutes = String(Math.floor(totalSec / 60) % 60).padStart(2, '0');
        const seconds = String(totalSec % 60).padStart(2, '0');
        document.getElementById('sim-time').innerText = `TIME: ${hours}:${minutes}:${seconds}`;
    }
    
    // Update celestial bodies positions
    updateOrbitsAndRotations(deltaTime);
    
    // Float cosmic dust slightly
    dustGroup.rotation.y += 0.0003;
    
    // Interpolate scales if user toggled Modes (Artistic vs Realistic)
    interpolateScales();
    
    // Update camera/controls positions
    updateCameraTransition();
    
    controls.update();
    renderer.render(scene, camera);
}

/**
 * REVOLUTIONS & ROTATIONS OF CELESTIAL SYSTEM
 */
function updateOrbitsAndRotations(deltaTime) {
    const tick = state.isPaused ? 0 : deltaTime * state.speedFactor;
    
    for (const [key, body] of Object.entries(celestialBodies)) {
        const config = body.config;
        
        // 1. Revolution (Orbit around the Sun)
        if (key !== 'sun') {
            body.angle += config.orbitSpeed * tick;
            // Place planet coordinates based on orbit radius
            body.pivot.position.x = Math.cos(body.angle) * body.currentDistance;
            body.pivot.position.z = Math.sin(body.angle) * body.currentDistance;
        }
        
        // 2. Rotation on its axis
        body.mesh.rotation.y += config.rotationSpeed * tick * 8.0; // scale up rotation speed slightly for visibility
        
        // 3. Clouds special rotation
        if (body.clouds) {
            body.clouds.rotation.y += (config.rotationSpeed * 1.15) * tick * 8.0;
        }
        
        // 4. Moons revolution around parent planet
        if (body.moons) {
            body.moons.forEach(moon => {
                moon.angle += moon.config.speed * tick * 4.0;
                moon.mesh.position.x = Math.cos(moon.angle) * moon.config.distance;
                moon.mesh.position.z = Math.sin(moon.angle) * moon.config.distance;
                // Sub-moon rotates
                moon.mesh.rotation.y += 0.015 * tick;
            });
        }
    }
}

/**
 * INTERPOLATE PLANETS SCALING ANIMATION
 */
function interpolateScales() {
    const lerpRate = 0.06;
    
    for (const [key, body] of Object.entries(celestialBodies)) {
        const config = body.config;
        
        // Check scale targets
        if (state.scaleMode === 'artistic') {
            body.targetDistance = config.artisticDistance;
            body.targetRadius = config.artisticRadius;
        } else {
            body.targetDistance = config.realisticDistance;
            body.targetRadius = config.realisticRadius;
        }
        
        // Lerp distance
        body.currentDistance = THREE.MathUtils.lerp(body.currentDistance, body.targetDistance, lerpRate);
        // Lerp radius
        body.currentRadius = THREE.MathUtils.lerp(body.currentRadius, body.targetRadius, lerpRate);
        
        // Apply scales to Meshes
        body.mesh.scale.setScalar(body.currentRadius);
        if (body.atmosphere) body.atmosphere.scale.setScalar(body.currentRadius * 1.08 / body.currentRadius);
        if (body.sunCorona) body.sunCorona.scale.setScalar(body.currentRadius * 1.25 / body.currentRadius);
        
        // Scale orbit lines
        if (body.orbitLine) {
            body.orbitLine.scale.setScalar(body.currentDistance);
            body.orbitLine.visible = state.renderOrbits;
        }
    }
}

/**
 * CAMERA FLIGHT INTERPOLATOR
 */
function updateCameraTransition() {
    if (state.focusedPlanet) {
        const targetWorldPos = new THREE.Vector3();
        state.focusedPlanet.mesh.getWorldPosition(targetWorldPos);
        
        if (state.isTransitioning) {
            state.transitionProgress += 0.018; // smooth increment
            
            if (state.transitionProgress >= 1.0) {
                state.transitionProgress = 1.0;
                state.isTransitioning = false;
            }
            
            // Cubic easing out
            const t = 1.0 - Math.pow(1.0 - state.transitionProgress, 3);
            
            // 1. Interpolate controls target to focus target
            controls.target.lerpVectors(state.transitionTargetStart, targetWorldPos, t);
            
            // 2. Interpolate camera position
            // Target camera position is target world position plus offset
            const finalCamPos = targetWorldPos.clone().add(state.transitionCameraEndOffset);
            camera.position.lerpVectors(state.transitionCameraStart, finalCamPos, t);
            
        } else {
            // Keep tracking planet as it orbits!
            controls.target.copy(targetWorldPos);
        }
    }
}

/**
 * BIND INTERACTIVE UI HTML EVENTS
 */
function bindUIEvents() {
    // 1. Planet Selection Buttons
    document.querySelectorAll('.planet-select-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const key = btn.getAttribute('data-planet');
            selectPlanet(key);
        });
    });
    
    // 2. Play / Pause simulation timeline
    const btnPlayPause = document.getElementById('btn-play-pause');
    btnPlayPause.addEventListener('click', () => {
        state.isPaused = !state.isPaused;
        
        const playIcon = btnPlayPause.querySelector('.icon-play');
        const pauseIcon = btnPlayPause.querySelector('.icon-pause');
        
        if (state.isPaused) {
            playIcon.classList.remove('hide');
            pauseIcon.classList.add('hide');
        } else {
            playIcon.classList.add('hide');
            pauseIcon.classList.remove('hide');
        }
    });
    
    // 3. Speed slider multiplier
    const speedSlider = document.getElementById('speed-slider');
    const speedValueLabel = document.getElementById('speed-value');
    speedSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        state.speedFactor = val;
        speedValueLabel.innerText = val.toFixed(1) + 'x';
    });
    
    // 4. Scale mode toggle
    const scaleArtistic = document.getElementById('scale-artistic');
    const scaleRealistic = document.getElementById('scale-realistic');
    
    scaleArtistic.addEventListener('click', () => {
        state.scaleMode = 'artistic';
        scaleArtistic.classList.add('active');
        scaleRealistic.classList.remove('active');
        
        // Retrigger camera fly-to so focus shifts nicely to scaled coordinates
        if (state.focusedPlanet) triggerCameraFlyTo(state.focusedPlanet);
    });
    scaleRealistic.addEventListener('click', () => {
        state.scaleMode = 'realistic';
        scaleRealistic.classList.add('active');
        scaleArtistic.classList.remove('active');
        
        if (state.focusedPlanet) triggerCameraFlyTo(state.focusedPlanet);
    });
    
    // 5. Visibility Checkboxes
    document.getElementById('chk-orbits').addEventListener('change', (e) => {
        state.renderOrbits = e.target.checked;
        orbitsGroup.visible = state.renderOrbits;
    });
    
    document.getElementById('chk-shadows').addEventListener('change', (e) => {
        state.castShadows = e.target.checked;
        renderer.shadowMap.enabled = state.castShadows;
        sunLight.castShadow = state.castShadows;
        
        // Clear shadow cache
        Object.values(celestialBodies).forEach(body => {
            if (body.mesh && body.key !== 'sun') {
                body.mesh.castShadow = state.castShadows;
                body.mesh.receiveShadow = state.castShadows;
                body.mesh.material.needsUpdate = true;
            }
        });
    });
    
    document.getElementById('chk-labels').addEventListener('change', (e) => {
        state.showLabels = e.target.checked;
        // Draw standard labels later or handle visibility
    });
    
    document.getElementById('chk-atmosphere').addEventListener('change', (e) => {
        state.atmosphereGlow = e.target.checked;
        Object.values(celestialBodies).forEach(body => {
            if (body.atmosphere) {
                body.atmosphere.visible = state.atmosphereGlow;
            }
        });
    });
    
    // 6. Camera focus retrigger
    document.getElementById('btn-focus').addEventListener('click', () => {
        if (state.focusedPlanet) {
            triggerCameraFlyTo(state.focusedPlanet);
        }
    });
    
    // 7. Ambient Audio Synthesiser Controller
    const btnAudioToggle = document.getElementById('btn-audio-toggle');
    const audioWaves = document.getElementById('audio-waves');
    const audioMuteIcon = document.getElementById('audio-icon-mute');
    const audioUnmuteIcon = document.getElementById('audio-icon-unmute');
    
    btnAudioToggle.addEventListener('click', () => {
        if (window.SpaceSynth) {
            const isPlaying = window.SpaceSynth.toggle();
            
            if (isPlaying) {
                audioWaves.classList.add('playing');
                audioMuteIcon.classList.add('hide');
                audioUnmuteIcon.classList.remove('hide');
            } else {
                audioWaves.classList.remove('playing');
                audioMuteIcon.classList.remove('hide');
                audioUnmuteIcon.classList.add('hide');
            }
        }
    });
}

/**
 * VIEWPORT WINDOW RESIZE HANDLER
 */
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
