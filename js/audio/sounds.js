(function () {
    class SoundSystem {
        constructor() {
            this.ctx = null;
            this.muted = false;
            document.addEventListener("keydown", (e) => {
                if (e.code === "KeyM") this.muted = !this.muted;
            });
        }

        ensureCtx() {
            if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            if (this.ctx.state === "suspended") this.ctx.resume();
        }

        breakBlock() {
            if (this.muted) return;
            this.ensureCtx();
            const src = this.ctx.createBufferSource();
            const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
            src.buffer = buffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 1200;
            const gain = this.ctx.createGain();
            gain.gain.value = 0.2;
            src.connect(filter).connect(gain).connect(this.ctx.destination);
            src.start();
        }

        placeBlock() {
            if (this.muted) return;
            this.ensureCtx();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = "square";
            osc.frequency.value = 320;
            gain.gain.value = 0.0001;
            gain.gain.exponentialRampToValueAtTime(0.08, this.ctx.currentTime + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.06);
            osc.connect(gain).connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.07);
        }
    }

    window.VoxelAudio = { SoundSystem };
})();
