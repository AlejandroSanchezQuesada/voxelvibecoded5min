(function () {
    const { BLOCKS, getUVs, getBlockUV } = window.VoxelTextures;

    const CHUNK_SIZE = 16;
    const CHUNK_HEIGHT = 96;
    const WATER_LEVEL = 32;
    const RENDER_DISTANCE = 4;
    const FACE_DEFS = [
        { n: [1, 0, 0], corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
        { n: [-1, 0, 0], corners: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
        { n: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
        { n: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
        { n: [0, 0, 1], corners: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
        { n: [0, 0, -1], corners: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] }
    ];

    class Chunk {
        constructor(cx, cz, world) {
            this.cx = cx;
            this.cz = cz;
            this.world = world;
            this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * CHUNK_HEIGHT);
            this.mesh = null;
        }

        key() {
            return `${this.cx},${this.cz}`;
        }

        index(x, y, z) {
            return x + z * CHUNK_SIZE + y * CHUNK_SIZE * CHUNK_SIZE;
        }

        get(x, y, z) {
            if (x < 0 || z < 0 || y < 0 || x >= CHUNK_SIZE || z >= CHUNK_SIZE || y >= CHUNK_HEIGHT) return BLOCKS.AIR;
            return this.blocks[this.index(x, y, z)];
        }

        set(x, y, z, v) {
            if (x < 0 || z < 0 || y < 0 || x >= CHUNK_SIZE || z >= CHUNK_SIZE || y >= CHUNK_HEIGHT) return;
            this.blocks[this.index(x, y, z)] = v;
        }

        generate() {
            const noise = this.world.noise;
            for (let x = 0; x < CHUNK_SIZE; x++) {
                for (let z = 0; z < CHUNK_SIZE; z++) {
                    const wx = this.cx * CHUNK_SIZE + x;
                    const wz = this.cz * CHUNK_SIZE + z;
                    const elevation = Math.max(2, Math.min(CHUNK_HEIGHT - 1, noise.getElevation(wx, wz)));
                    const biome = noise.getBiome(wx, wz);

                    for (let y = 0; y <= elevation; y++) {
                        let block = BLOCKS.STONE;
                        if (y === 0) block = BLOCKS.BEDROCK;
                        else if (y > elevation - 4) block = biome === "DESERT" ? BLOCKS.SAND : BLOCKS.DIRT;
                        if (y === elevation) {
                            if (biome === "DESERT") block = BLOCKS.SAND;
                            else if (biome === "MOUNTAINS") block = BLOCKS.SNOW;
                            else block = BLOCKS.GRASS;
                        }
                        if (y < elevation - 4 && y > 3 && !noise.isSolid(wx, y, wz)) block = BLOCKS.AIR;
                        this.set(x, y, z, block);
                    }

                    for (let y = elevation + 1; y <= WATER_LEVEL && y < CHUNK_HEIGHT; y++) {
                        this.set(x, y, z, BLOCKS.WATER);
                    }

                    this.world.tryPlantTree(this, x, elevation + 1, z, biome);
                }
            }

            this.world.applyChunkDiff(this);
        }

        rebuild() {
            if (this.mesh) {
                this.world.scene.remove(this.mesh);
                this.mesh.geometry.dispose();
            }

            const positions = [];
            const normals = [];
            const uvs = [];
            const colors = [];
            const indices = [];
            let vi = 0;

            for (let y = 0; y < CHUNK_HEIGHT; y++) {
                for (let z = 0; z < CHUNK_SIZE; z++) {
                    for (let x = 0; x < CHUNK_SIZE; x++) {
                        const block = this.get(x, y, z);
                        if (block === BLOCKS.AIR) continue;

                        for (let fi = 0; fi < FACE_DEFS.length; fi++) {
                            const face = FACE_DEFS[fi];
                            const nx = face.n[0];
                            const ny = face.n[1];
                            const nz = face.n[2];
                            const wx = this.cx * CHUNK_SIZE + x;
                            const wz = this.cz * CHUNK_SIZE + z;
                            const adjacent = this.world.getBlock(wx + nx, y + ny, wz + nz);
                            if (adjacent !== BLOCKS.AIR && !(block !== BLOCKS.WATER && adjacent === BLOCKS.WATER)) continue;

                            const uv = getUVs(getBlockUV(block, ny));
                            const uvCorners = [[uv.u1, uv.v0], [uv.u1, uv.v1], [uv.u0, uv.v1], [uv.u0, uv.v0]];

                            for (let ci = 0; ci < 4; ci++) {
                                const c = face.corners[ci];
                                positions.push(wx + c[0], y + c[1], wz + c[2]);
                                normals.push(nx, ny, nz);
                                uvs.push(uvCorners[ci][0], uvCorners[ci][1]);
                                const ao = this.world.getAO(wx + c[0], y + c[1], wz + c[2]);
                                const shade = 1.0 - ao * 0.15;
                                colors.push(shade, shade, shade);
                            }

                            indices.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
                            vi += 4;
                        }
                    }
                }
            }

            const geom = new THREE.BufferGeometry();
            geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
            geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
            geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
            geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
            geom.setIndex(indices);
            geom.computeBoundingSphere();

            this.mesh = new THREE.Mesh(geom, this.world.blockMaterial);
            this.mesh.frustumCulled = true;
            this.mesh.userData.chunkKey = this.key();
            this.world.scene.add(this.mesh);
        }
    }

    class ChunkManager {
        constructor(scene, atlas) {
            this.scene = scene;
            this.atlas = atlas;
            this.noise = new window.NoiseGenerator(Math.random() * 10000);
            this.chunks = new Map();
            this.chunkQueue = [];
            this.chunkQueued = new Set();
            this.diff = this.readDiff();
            this.blockMaterial = new THREE.MeshLambertMaterial({
                map: atlas.texture,
                vertexColors: true,
                transparent: true,
                alphaTest: 0.35
            });
        }

        readDiff() {
            try {
                return JSON.parse(localStorage.getItem("voxel_world_diff") || "{}");
            } catch {
                return {};
            }
        }

        saveDiff() {
            localStorage.setItem("voxel_world_diff", JSON.stringify(this.diff));
        }

        getChunkKey(cx, cz) {
            return `${cx},${cz}`;
        }

        getChunk(cx, cz) {
            return this.chunks.get(this.getChunkKey(cx, cz));
        }

        loadAround(position) {
            this.requestAround(position);
            this.processQueue(2);
        }

        requestAround(position) {
            const pCx = Math.floor(position.x / CHUNK_SIZE);
            const pCz = Math.floor(position.z / CHUNK_SIZE);
            for (let dz = -RENDER_DISTANCE; dz <= RENDER_DISTANCE; dz++) {
                for (let dx = -RENDER_DISTANCE; dx <= RENDER_DISTANCE; dx++) {
                    const cx = pCx + dx;
                    const cz = pCz + dz;
                    const key = this.getChunkKey(cx, cz);
                    if (this.getChunk(cx, cz) || this.chunkQueued.has(key)) continue;
                    this.chunkQueue.push({ cx, cz, dist: Math.abs(dx) + Math.abs(dz) });
                    this.chunkQueued.add(key);
                }
            }
            this.chunkQueue.sort((a, b) => a.dist - b.dist);
            this.pruneFarChunks(pCx, pCz);
        }

        processQueue(maxChunksPerTick) {
            for (let i = 0; i < maxChunksPerTick; i++) {
                const next = this.chunkQueue.shift();
                if (!next) return;
                const key = this.getChunkKey(next.cx, next.cz);
                if (this.chunks.has(key)) {
                    this.chunkQueued.delete(key);
                    continue;
                }
                const chunk = new Chunk(next.cx, next.cz, this);
                chunk.generate();
                chunk.rebuild();
                this.chunks.set(chunk.key(), chunk);
                this.chunkQueued.delete(key);
            }
        }

        ensureSpawnArea(position, radius = 1) {
            const pCx = Math.floor(position.x / CHUNK_SIZE);
            const pCz = Math.floor(position.z / CHUNK_SIZE);
            for (let dz = -radius; dz <= radius; dz++) {
                for (let dx = -radius; dx <= radius; dx++) {
                    const cx = pCx + dx;
                    const cz = pCz + dz;
                    const key = this.getChunkKey(cx, cz);
                    if (this.chunks.has(key)) continue;
                    const chunk = new Chunk(cx, cz, this);
                    chunk.generate();
                    chunk.rebuild();
                    this.chunks.set(chunk.key(), chunk);
                    this.chunkQueued.delete(key);
                }
            }
        }

        pruneFarChunks(pCx, pCz) {
            for (const [key, chunk] of this.chunks.entries()) {
                if (Math.abs(chunk.cx - pCx) > RENDER_DISTANCE + 1 || Math.abs(chunk.cz - pCz) > RENDER_DISTANCE + 1) {
                    if (chunk.mesh) {
                        this.scene.remove(chunk.mesh);
                        chunk.mesh.geometry.dispose();
                    }
                    this.chunks.delete(key);
                }
            }
        }

        applyChunkDiff(chunk) {
            const key = chunk.key();
            const entries = this.diff[key];
            if (!entries) return;
            for (const entry of entries) {
                chunk.set(entry.x, entry.y, entry.z, entry.block);
            }
        }

        addDiff(wx, y, wz, block) {
            const cx = Math.floor(wx / CHUNK_SIZE);
            const cz = Math.floor(wz / CHUNK_SIZE);
            const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            const key = this.getChunkKey(cx, cz);
            if (!this.diff[key]) this.diff[key] = [];
            const arr = this.diff[key];
            const idx = arr.findIndex((e) => e.x === lx && e.y === y && e.z === lz);
            const record = { x: lx, y, z: lz, block };
            if (idx >= 0) arr[idx] = record;
            else arr.push(record);
        }

        getBlock(wx, y, wz) {
            const cx = Math.floor(wx / CHUNK_SIZE);
            const cz = Math.floor(wz / CHUNK_SIZE);
            const chunk = this.getChunk(cx, cz);
            if (!chunk || y < 0 || y >= CHUNK_HEIGHT) return BLOCKS.AIR;
            const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            return chunk.get(lx, y, lz);
        }

        setBlock(wx, y, wz, block) {
            const cx = Math.floor(wx / CHUNK_SIZE);
            const cz = Math.floor(wz / CHUNK_SIZE);
            const chunk = this.getChunk(cx, cz);
            if (!chunk || y < 0 || y >= CHUNK_HEIGHT) return;
            const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
            chunk.set(lx, y, lz, block);
            this.addDiff(wx, y, wz, block);
            this.saveDiff();
            chunk.rebuild();
            const n = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (const d of n) {
                const nc = this.getChunk(cx + d[0], cz + d[1]);
                if (nc) nc.rebuild();
            }
        }

        getAO(wx, wy, wz) {
            let solids = 0;
            const checks = [
                [Math.floor(wx), Math.floor(wy) - 1, Math.floor(wz)],
                [Math.floor(wx) - 1, Math.floor(wy), Math.floor(wz)],
                [Math.floor(wx), Math.floor(wy), Math.floor(wz) - 1]
            ];
            for (const c of checks) {
                if (this.getBlock(c[0], c[1], c[2]) !== BLOCKS.AIR) solids++;
            }
            return solids;
        }

        tryPlantTree(chunk, x, y, z, biome) {
            if (biome !== "FOREST" || Math.random() > 0.012 || y < WATER_LEVEL + 1 || y > CHUNK_HEIGHT - 8) return;
            const h = 4 + Math.floor(Math.random() * 3);
            for (let i = 0; i < h; i++) chunk.set(x, y + i, z, BLOCKS.WOOD);
            const radius = 2;
            for (let oy = -1; oy <= 2; oy++) {
                for (let ox = -radius; ox <= radius; ox++) {
                    for (let oz = -radius; oz <= radius; oz++) {
                        if (Math.hypot(ox, oz, oy) > radius + 0.5) continue;
                        if (Math.random() < 0.3) continue;
                        const tx = x + ox;
                        const ty = y + h + oy;
                        const tz = z + oz;
                        if (tx < 0 || tz < 0 || tx >= CHUNK_SIZE || tz >= CHUNK_SIZE || ty < 0 || ty >= CHUNK_HEIGHT) continue;
                        if (chunk.get(tx, ty, tz) === BLOCKS.AIR) chunk.set(tx, ty, tz, BLOCKS.LEAVES);
                    }
                }
            }
        }
    }

    window.VoxelChunk = { CHUNK_SIZE, CHUNK_HEIGHT, WATER_LEVEL, RENDER_DISTANCE, ChunkManager };
})();
