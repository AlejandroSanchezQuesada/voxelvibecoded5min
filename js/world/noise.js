(function () {
class NoiseGenerator {
    constructor(seed = Math.random()) {
        // We assume SimplexNoise is available globally from the CDN script in index.html
        this.baseNoise = new SimplexNoise(seed);
        this.detailNoise = new SimplexNoise(seed + 1);
        this.fineNoise = new SimplexNoise(seed + 2);
        this.caveNoise = new SimplexNoise(seed + 3);
        
        this.tempNoise = new SimplexNoise(seed + 4);
        this.humidNoise = new SimplexNoise(seed + 5);
    }

    getElevation(x, z) {
        // heightmap base (freq 0.01, amp 40) + detalle medio (0.05, 10) + fino (0.1, 4)
        const base = this.baseNoise.noise2D(x * 0.01, z * 0.01) * 40;
        const detail = this.detailNoise.noise2D(x * 0.05, z * 0.05) * 10;
        const fine = this.fineNoise.noise2D(x * 0.1, z * 0.1) * 4;
        
        // Base terrain level around Y=40
        return Math.floor(40 + base + detail + fine);
    }

    getBiome(x, z) {
        const temp = (this.tempNoise.noise2D(x * 0.005, z * 0.005) + 1) / 2;
        const humid = (this.humidNoise.noise2D(x * 0.005, z * 0.005) + 1) / 2;

        if (temp > 0.6 && humid < 0.4) return 'DESERT';
        if (temp < 0.4 && humid > 0.5) return 'FOREST';
        if (temp < 0.3) return 'MOUNTAINS';
        return 'PLAINS';
    }

    isSolid(x, y, z) {
        const elevation = this.getElevation(x, z);
        
        if (y > elevation) {
            return false;
        }

        // cave 3D noise (freq 0.03, threshold 0.6)
        if (y < elevation - 4 && y > 2) {
            const cave = this.caveNoise.noise3D(x * 0.03, y * 0.03, z * 0.03);
            if (Math.abs(cave) > 0.6) {
                return false; // cave empty space
            }
        }

        return true;
    }
}
window.NoiseGenerator = NoiseGenerator;
})();
