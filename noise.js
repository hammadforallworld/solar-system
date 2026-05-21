/**
 * Cosmos 3D - Procedural Noise & Planet Texture Generator
 * Uses Perlin Noise algorithms to generate highly detailed planet surfaces dynamically on canvas.
 */

const TextureGenerator = {
    // Permutation table for Perlin Noise
    p: new Uint8Array(512),
    
    init() {
        const permutation = new Uint8Array(256);
        for (let i = 0; i < 256; i++) permutation[i] = i;
        // Shuffle
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = permutation[i];
            permutation[i] = permutation[j];
            permutation[j] = tmp;
        }
        // Duplicate to avoid overflow
        for (let i = 0; i < 512; i++) {
            this.p[i] = permutation[i & 255];
        }
    },
    
    fade(t) {
        return t * t * t * (t * (t * 6 - 15) + 10);
    },
    
    lerp(t, a, b) {
        return a + t * (b - a);
    },
    
    grad(hash, x, y, z) {
        const h = hash & 15;
        const u = h < 8 ? x : y;
        const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
        return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
    },
    
    noise(x, y, z = 0) {
        const X = Math.floor(x) & 255;
        const Y = Math.floor(y) & 255;
        const Z = Math.floor(z) & 255;
        
        x -= Math.floor(x);
        y -= Math.floor(y);
        z -= Math.floor(z);
        
        const u = this.fade(x);
        const v = this.fade(y);
        const w = this.fade(z);
        
        const A = this.p[X] + Y;
        const AA = this.p[A] + Z;
        const AB = this.p[A + 1] + Z;
        const B = this.p[X + 1] + Y;
        const BA = this.p[B] + Z;
        const BB = this.p[B + 1] + Z;
        
        return this.lerp(w, this.lerp(v, this.lerp(u, this.grad(this.p[AA], x, y, z),
                                                     this.grad(this.p[BA], x - 1, y, z)),
                                         this.lerp(u, this.grad(this.p[AB], x, y - 1, z),
                                                     this.grad(this.p[BB], x - 1, y - 1, z))),
                             this.lerp(v, this.lerp(u, this.grad(this.p[AA + 1], x, y, z - 1),
                                                     this.grad(this.p[BA + 1], x - 1, y, z - 1)),
                                         this.lerp(u, this.grad(this.p[AB + 1], x, y - 1, z - 1),
                                                     this.grad(this.p[BB + 1], x - 1, y - 1, z - 1))));
    },
    
    // Fractional Brownian Motion (Multiple Octaves of noise)
    fbm(x, y, z = 0, octaves = 6, lacunarity = 2.0, gain = 0.5) {
        let total = 0;
        let amplitude = 1.0;
        let frequency = 1.0;
        let maxValue = 0;
        for (let i = 0; i < octaves; i++) {
            total += this.noise(x * frequency, y * frequency, z * frequency) * amplitude;
            maxValue += amplitude;
            amplitude *= gain;
            frequency *= lacunarity;
        }
        return total / maxValue;
    },

    // Helper to create a canvas
    createCanvas(width, height) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        return { canvas, ctx };
    },

    // 1. SUN TEXTURE (Active solar flares, plasma flows)
    generateSunTexture(width = 1024, height = 512) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            // spherical map coordinates
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                
                // 3D coordinates for seamless textures
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Sun noise scale
                const n = (this.fbm(nx * 4, ny * 4, nz * 4, 5, 2.1, 0.55) + 1) / 2;
                
                // Colors: Deep orange to glowing yellow/white
                const r = Math.floor(255);
                const g = Math.floor(130 + n * 125);
                const b = Math.floor(n * n * 100);
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        return canvas;
    },

    // 2. MERCURY TEXTURE (Grey, dry, cratered basalt)
    generateMercuryTexture(width = 512, height = 256) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Base rocky noise
                const n = (this.fbm(nx * 8, ny * 8, nz * 8, 6, 2.0, 0.5) + 1) / 2;
                
                // Base colour: shades of grey/brown
                const c = Math.floor(95 + n * 60);
                const idx = (y * width + x) * 4;
                imgData.data[idx] = c;
                imgData.data[idx+1] = c - 5;
                imgData.data[idx+2] = c - 10;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        
        // Add random craters on top of base texture
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        for (let i = 0; i < 80; i++) {
            const cx = Math.random() * width;
            const cy = Math.random() * height;
            const r = 2 + Math.random() * 8;
            
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, 2 * Math.PI);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, 2 * Math.PI);
            ctx.stroke();
        }
        
        return canvas;
    },

    // 3. VENUS TEXTURE (Acidic yellowish sulfuric cloud layers)
    generateVenusTexture(width = 512, height = 256) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                
                // Venus clouds stretch horizontally, so scale nx, ny less, nz more
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Stretch horizontally by dividing angles, create banding effect
                const n = (this.fbm(nx * 1.5, ny * 1.5, nz * 8, 5, 2.2, 0.45) + 1) / 2;
                
                // Soft yellow-orange atmospheric colors
                const r = Math.floor(210 + n * 45);
                const g = Math.floor(170 + n * 50);
                const b = Math.floor(100 + n * 60);
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        return canvas;
    },

    // 4. EARTH TEXTURE (Blue oceans, realistic green/brown landmasses, ice caps)
    generateEarthTexture(width = 1024, height = 512) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            
            // Polar boundaries for ice caps
            const lat = (0.5 - y / height) * 180; // Latitude degrees -90 to +90
            
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Multi-octave FBM for complex continents shape
                const n = this.fbm(nx * 2.8, ny * 2.8, nz * 2.8, 6, 2.0, 0.52);
                
                let r, g, b;
                
                // Ice Caps (Poles)
                if (Math.abs(lat) > 74 + this.noise(nx * 5, ny * 5, nz * 5) * 6) {
                    r = 245; g = 245; b = 255; // White snow
                }
                // Land (above threshold)
                else if (n > -0.05) {
                    // Height variations
                    const h = (n + 0.05) / 1.05; // 0 to 1
                    
                    if (h < 0.15) {
                        // Sandy coasts
                        r = 210; g = 195; b = 145;
                    } else if (h < 0.5) {
                        // Lush green forests
                        r = Math.floor(45 + h * 30);
                        g = Math.floor(125 - h * 40);
                        b = Math.floor(40 + h * 20);
                    } else {
                        // Mountainous dark green/brown
                        r = Math.floor(100 - (h - 0.5) * 60);
                        g = Math.floor(85 - (h - 0.5) * 50);
                        b = Math.floor(65 - (h - 0.5) * 45);
                    }
                    
                    // Add subtle green/brown details
                    const detail = this.noise(nx * 20, ny * 20, nz * 20) * 15;
                    r = Math.max(0, Math.min(255, r + detail));
                    g = Math.max(0, Math.min(255, g + detail));
                    b = Math.max(0, Math.min(255, b + detail));
                } 
                // Ocean
                else {
                    const depth = Math.abs(n + 0.05) * 1.5; // Depth factor
                    r = Math.floor(10 - depth * 15);
                    g = Math.floor(40 + depth * 35);
                    b = Math.floor(120 + depth * 105);
                    
                    // Clip min/max
                    r = Math.max(5, r);
                    g = Math.max(25, g);
                    b = Math.max(70, b);
                }
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        return canvas;
    },

    // 5. EARTH CLOUDS TEXTURE (Transparent alpha map with white clouds)
    generateEarthCloudsTexture(width = 1024, height = 512) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Clouds noise: stretched a bit horizontally
                const n = this.fbm(nx * 3.5, ny * 3.5, nz * 3.5, 5, 2.0, 0.55);
                
                // Threshold clouds to create gaps
                let alpha = 0;
                if (n > -0.05) {
                    alpha = Math.floor(((n + 0.05) / 0.8) * 255);
                    alpha = Math.min(240, Math.max(0, alpha));
                }
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = 255;     // White cloud
                imgData.data[idx+1] = 255;
                imgData.data[idx+2] = 255;
                imgData.data[idx+3] = alpha; // Transparency
            }
        }
        ctx.putImageData(imgData, 0, 0);
        return canvas;
    },

    // 6. MARS TEXTURE (Rusted orange soil, dark valleys, white carbon-dioxide poles)
    generateMarsTexture(width = 512, height = 256) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            const lat = (0.5 - y / height) * 180;
            
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Multi-scale noise for geographic features
                const n1 = this.fbm(nx * 2, ny * 2, nz * 2, 4, 2.0, 0.5);
                const n2 = this.fbm(nx * 8, ny * 8, nz * 8, 3, 2.2, 0.4);
                const n = n1 * 0.7 + n2 * 0.3;
                
                let r, g, b;
                
                // Polar Ice Caps
                if (Math.abs(lat) > 80 + this.noise(nx * 10, ny * 10, nz * 10) * 4) {
                    r = 250; g = 245; b = 245; // White/dry ice
                } else {
                    // Rusted iron oxide base (shades of dark-red to light-orange)
                    const factor = (n + 1) / 2; // 0 to 1
                    r = Math.floor(165 + factor * 65);
                    g = Math.floor(65 + factor * 50);
                    b = Math.floor(35 + factor * 35);
                    
                    // Darker canyon patches
                    if (n1 < -0.15) {
                        r = Math.floor(r * 0.75);
                        g = Math.floor(g * 0.75);
                        b = Math.floor(b * 0.85);
                    }
                }
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        return canvas;
    },

    // 7. JUPITER TEXTURE (Vibrant gaseous bands, swirling storm details, Great Red Spot)
    generateJupiterTexture(width = 1024, height = 512) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Jupiter's turbulent bands are horizontal. Use sine wave warped by FBM
                const warp = this.fbm(nx * 3, ny * 3, nz * 8, 4, 2.0, 0.5);
                const bandVal = Math.sin(nz * 25 + warp * 5.0);
                
                const n = (bandVal + 1) / 2; // 0 to 1
                
                // Colors: Brown, beige, cream, dark orange
                let r = Math.floor(180 + n * 65);
                let g = Math.floor(140 + n * 45);
                let b = Math.floor(100 + n * 45);
                
                // Alternating band shades
                if (nz > -0.6 && nz < 0.6) {
                    const swirl = this.noise(nx * 12, ny * 12, nz * 12);
                    r = Math.max(0, Math.min(255, r + swirl * 15));
                    g = Math.max(0, Math.min(255, g + swirl * 10));
                    b = Math.max(0, Math.min(255, b + swirl * 5));
                }
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        
        // Draw the Great Red Spot directly on the texture map!
        // The Great Red Spot is around 22 degrees South, i.e. lat = -22.
        // On map: y = height * (90 - (-22)) / 180 = height * 112 / 180 = ~height * 0.62.
        // Let's place it at x = width * 0.55 (around 200 degrees longitude).
        const spotX = width * 0.55;
        const spotY = height * 0.62;
        const radiusX = width * 0.04;
        const radiusY = height * 0.045;
        
        // Use standard canvas graphics to draw an oval gradient for the Red Spot
        const grad = ctx.createRadialGradient(spotX, spotY, 2, spotX, spotY, radiusX);
        grad.addColorStop(0, 'rgba(180, 40, 20, 0.95)');
        grad.addColorStop(0.5, 'rgba(150, 30, 15, 0.85)');
        grad.addColorStop(1, 'rgba(120, 80, 60, 0)');
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(spotX, spotY, radiusX, radiusY, Math.PI / 12, 0, 2 * Math.PI);
        ctx.fill();
        
        // Add some white oval storms
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        for (let i = 0; i < 5; i++) {
            const sx = spotX - 100 - Math.random() * 200;
            const sy = spotY + 30 + (Math.random() - 0.5) * 40;
            ctx.beginPath();
            ctx.ellipse(sx, sy, width * 0.015, height * 0.012, 0, 0, 2 * Math.PI);
            ctx.fill();
        }
        
        return canvas;
    },

    // 8. SATURN TEXTURE (Subtle golden-amber gas bands)
    generateSaturnTexture(width = 512, height = 256) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Saturn has extremely uniform bands. Minimal warp.
                const warp = this.fbm(nx * 1, ny * 1, nz * 4, 3, 2.0, 0.5);
                const bandVal = Math.sin(nz * 18 + warp * 1.5);
                const n = (bandVal + 1) / 2;
                
                // Pale yellow, beige, amber colors
                const r = Math.floor(215 + n * 35);
                const g = Math.floor(185 + n * 30);
                const b = Math.floor(130 + n * 30);
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        return canvas;
    },

    // 9. SATURN RINGS TEXTURE (Concentric rings with transparency gaps)
    generateSaturnRingsTexture(width = 1024, height = 2) {
        // Rings are 1D technically, mapped radially. We draw a horizontal strip representing center out.
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let x = 0; x < width; x++) {
            const rFactor = x / width; // 0 (inner edge) to 1 (outer edge)
            
            // Core rings color: cream, gold, grey
            let r = 210, g = 190, b = 155;
            let alpha = 0;
            
            // Cassini division (major gap around 70%-75% of ring width)
            if (rFactor > 0.70 && rFactor < 0.74) {
                alpha = 5; // near transparent
            } 
            // Encke gap (narrow gap near outer edge)
            else if (rFactor > 0.93 && rFactor < 0.94) {
                alpha = 2;
            }
            // Ring structure bands (varying opacity based on noise)
            else {
                // Procedural rings structure
                const noiseVal = (this.noise(rFactor * 120, 0) + 1) / 2;
                alpha = Math.floor(80 + noiseVal * 155);
                
                // Adjust colors for variations in rings
                if (rFactor < 0.3) { // Inner C Ring (greyish)
                    r -= 40; g -= 40; b -= 30;
                    alpha = Math.floor(alpha * 0.5);
                } else if (rFactor > 0.3 && rFactor < 0.7) { // B Ring (brightest, golden)
                    r += 25; g += 20; b += 10;
                    alpha = Math.floor(alpha * 0.95);
                } else { // A Ring (medium bright)
                    r -= 10; g -= 10; b -= 10;
                    alpha = Math.floor(alpha * 0.75);
                }
            }
            
            // Put colors in pixel grid (for all y)
            for (let y = 0; y < height; y++) {
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = alpha;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        return canvas;
    },

    // 10. URANUS TEXTURE (Cyan-aquamarine pale sphere, smooth)
    generateUranusTexture(width = 256, height = 128) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                const n = (this.fbm(nx * 2, ny * 2, nz * 2, 2, 2.0, 0.5) + 1) / 2;
                
                // Pale aquamarine
                const r = Math.floor(180 + n * 15);
                const g = Math.floor(225 + n * 15);
                const b = Math.floor(225 + n * 20);
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        return canvas;
    },

    // 11. NEPTUNE TEXTURE (Rich azure-cobalt blue, faint bands, white storm clouds)
    generateNeptuneTexture(width = 512, height = 256) {
        const { canvas, ctx } = this.createCanvas(width, height);
        const imgData = ctx.createImageData(width, height);
        
        for (let y = 0; y < height; y++) {
            const theta = (y / height) * Math.PI;
            const sinTheta = Math.sin(theta);
            
            for (let x = 0; x < width; x++) {
                const phi = (x / width) * 2 * Math.PI;
                const nx = Math.cos(phi) * sinTheta;
                const ny = Math.sin(phi) * sinTheta;
                const nz = Math.cos(theta);
                
                // Soft banding
                const warp = this.fbm(nx * 1.5, ny * 1.5, nz * 6, 3, 2.0, 0.5);
                const bandVal = Math.sin(nz * 12 + warp * 2.0);
                const n = (bandVal + 1) / 2;
                
                // Deep royal blue colors
                let r = Math.floor(25 + n * 25);
                let g = Math.floor(65 + n * 35);
                let b = Math.floor(190 + n * 55);
                
                // Add Neptune's white cirrus clouds (methane clouds)
                const cloudNoise = this.fbm(nx * 5, ny * 5, nz * 5, 4, 2.2, 0.6);
                if (cloudNoise > 0.2) {
                    const blend = (cloudNoise - 0.2) / 0.5; // 0 to 1
                    r = Math.floor(r * (1 - blend) + 220 * blend);
                    g = Math.floor(g * (1 - blend) + 230 * blend);
                    b = Math.floor(b * (1 - blend) + 255 * blend);
                }
                
                const idx = (y * width + x) * 4;
                imgData.data[idx] = r;
                imgData.data[idx+1] = g;
                imgData.data[idx+2] = b;
                imgData.data[idx+3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        
        // Draw the Great Dark Spot
        const spotX = width * 0.45;
        const spotY = height * 0.58;
        const radiusX = width * 0.035;
        const radiusY = height * 0.025;
        
        const grad = ctx.createRadialGradient(spotX, spotY, 2, spotX, spotY, radiusX);
        grad.addColorStop(0, 'rgba(10, 30, 110, 0.9)');
        grad.addColorStop(0.6, 'rgba(15, 45, 140, 0.7)');
        grad.addColorStop(1, 'rgba(25, 65, 190, 0)');
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(spotX, spotY, radiusX, radiusY, Math.PI / 10, 0, 2 * Math.PI);
        ctx.fill();
        
        return canvas;
    }
};

// Auto-initialize noise arrays
TextureGenerator.init();
window.TextureGenerator = TextureGenerator;
