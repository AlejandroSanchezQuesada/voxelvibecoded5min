(function () {
    class SkySystem {
        constructor(scene, renderer) {
            this.scene = scene;
            this.renderer = renderer;
            this.time = 0.25;
            this.ambient = new THREE.AmbientLight(0xffffff, 0.4);
            this.sun = new THREE.DirectionalLight(0xffffff, 0.7);
            scene.add(this.ambient);
            scene.add(this.sun);
            this.scene.fog = new THREE.Fog(0x87ceeb, 60, 180);
        }

        update(dt) {
            this.time = (this.time + dt / 1200) % 1;
            const angle = this.time * Math.PI * 2;
            const sunHeight = Math.sin(angle);
            const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.2) / 1.2, 0, 1);
            const r = Math.floor(15 + dayFactor * 120);
            const g = Math.floor(20 + dayFactor * 180);
            const b = Math.floor(40 + dayFactor * 180);
            const color = (r << 16) | (g << 8) | b;
            this.renderer.setClearColor(color);
            this.scene.fog.color.setHex(color);
            this.ambient.intensity = 0.1 + dayFactor * 0.5;
            this.sun.intensity = 0.05 + dayFactor * 0.95;
            this.sun.position.set(Math.cos(angle) * 120, sunHeight * 120, Math.sin(angle) * 120);
        }
    }

    window.VoxelSky = { SkySystem };
})();
