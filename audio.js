/**
 * Cosmos 3D - Ambient Synthesizer
 * Uses Web Audio API to synthesize a dynamic, atmospheric space soundscape in real-time.
 * Completely self-contained, avoiding external audio asset loading.
 */

const SpaceSynth = {
    ctx: null,
    masterGain: null,
    isPlaying: false,
    oscillators: [],
    droneOscillators: [],
    filter: null,
    delayNode: null,
    feedbackGain: null,
    bellTimer: null,
    lfo: null,

    init() {
        // We initialize AudioContext on user interaction to comply with browser autoplay policies
    },

    toggle() {
        if (this.isPlaying) {
            this.stop();
            return false;
        } else {
            this.start();
            return true;
        }
    },

    start() {
        if (this.isPlaying) return;

        try {
            // 1. Create Audio Context
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContextClass();
            
            // 2. Setup Master Gain for smooth volume transitions
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
            this.masterGain.connect(this.ctx.destination);
            
            // Slow fade-in of volume
            this.masterGain.gain.linearRampToValueAtTime(0.25, this.ctx.currentTime + 3.0);

            // 3. Setup Lowpass Filter for a warm, dark, space atmosphere
            this.filter = this.ctx.createBiquadFilter();
            this.filter.type = 'lowpass';
            this.filter.frequency.setValueAtTime(240, this.ctx.currentTime);
            this.filter.Q.setValueAtTime(4.0, this.ctx.currentTime);
            this.filter.connect(this.masterGain);

            // 4. Setup Echo/Reverb Simulation (Delay Node with Feedback)
            this.delayNode = this.ctx.createDelay(3.0);
            this.delayNode.delayTime.setValueAtTime(0.75, this.ctx.currentTime); // 750ms delay
            
            this.feedbackGain = this.ctx.createGain();
            this.feedbackGain.gain.setValueAtTime(0.55, this.ctx.currentTime); // 55% feedback
            
            // Route filter through delay, feedback, and mix with master output
            this.filter.connect(this.delayNode);
            this.delayNode.connect(this.feedbackGain);
            this.feedbackGain.connect(this.delayNode); // feedback loop
            this.delayNode.connect(this.masterGain);   // mix echo with main channel

            // 5. Generate Low Space Drone Chords (detuned frequencies)
            // A1 Sub bass (55Hz), A2 Low (110Hz), E3 fifth (164.8Hz), C#4 minor-third (277.2Hz)
            this.createDrone(55.0, 'sine', 0.15);       // Deep base foundation
            this.createDrone(110.0, 'triangle', 0.08);   // Detuned core drone
            this.createDrone(164.8, 'triangle', 0.05);   // Harmonious fifth
            this.createDrone(277.2, 'sine', 0.02);       // Sweet minor third

            // 6. Setup LFO (Low Frequency Oscillator) to modulate the lowpass filter cutoff
            // This creates a gentle "breathing" or "filter sweep" effect over time
            this.lfo = this.ctx.createOscillator();
            this.lfo.frequency.setValueAtTime(0.05, this.ctx.currentTime); // Sweeps every 20 seconds
            
            const lfoGain = this.ctx.createGain();
            lfoGain.gain.setValueAtTime(80, this.ctx.currentTime); // Modulation depth: +/- 80Hz
            
            this.lfo.connect(lfoGain);
            lfoGain.connect(this.filter.frequency); // Modulates filter cutoff directly
            this.lfo.start();

            // 7. Schedule cosmic bell tones (random arpeggiating synthesiser)
            this.isPlaying = true;
            this.scheduleCosmicBell();
            
        } catch (e) {
            console.error("Failed to initialize SpaceSynth Web Audio:", e);
        }
    },

    createDrone(frequency, type, volume) {
        if (!this.ctx) return;
        
        const osc = this.ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
        
        // Add subtle detuning for chorusing effect
        osc.detune.setValueAtTime((Math.random() - 0.5) * 12, this.ctx.currentTime);
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
        
        osc.connect(gainNode);
        gainNode.connect(this.filter);
        osc.start();
        
        this.droneOscillators.push(osc);
    },

    scheduleCosmicBell() {
        if (!this.isPlaying) return;
        
        const nextBellMs = 4000 + Math.random() * 8000; // Trigger every 4 to 12 seconds
        
        this.bellTimer = setTimeout(() => {
            if (this.isPlaying) {
                this.triggerBell();
                this.scheduleCosmicBell();
            }
        }, nextBellMs);
    },

    triggerBell() {
        if (!this.ctx || this.ctx.state === 'suspended') return;
        
        // E Minor Pentatonic scale for pleasing space-like harmony
        // [E3, G3, A3, B3, D4, E4, G4, A4, B4, D5, E5]
        const scale = [164.81, 196.00, 220.00, 246.94, 293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25];
        const freq = scale[Math.floor(Math.random() * scale.length)];
        
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        
        // Draw bell envelope (quick attack, long reverb decay)
        gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.04, this.ctx.currentTime + 0.15); // soft attack
        gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 5.0); // long decay
        
        osc.connect(gainNode);
        
        // Connect to lowpass filter so it is processed with the echo delay
        gainNode.connect(this.filter);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 5.2);
    },

    stop() {
        if (!this.isPlaying) return;
        
        // Fade volume out before stopping nodes to avoid clicks
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.0);
        }

        setTimeout(() => {
            // Stop drone oscillators
            this.droneOscillators.forEach(osc => {
                try { osc.stop(); } catch (e) {}
            });
            this.droneOscillators = [];
            
            // Stop LFO
            if (this.lfo) {
                try { this.lfo.stop(); } catch (e) {}
                this.lfo = null;
            }

            // Close context
            if (this.ctx) {
                this.ctx.close();
                this.ctx = null;
            }
            
            this.isPlaying = false;
        }, 1000);

        if (this.bellTimer) {
            clearTimeout(this.bellTimer);
            this.bellTimer = null;
        }
    }
};

window.SpaceSynth = SpaceSynth;
