// Texture generator for Voxel Craft (global namespace style)
(function () {
    const TILE_SIZE = 64;
    const ATLAS_SIZE = 1024;

    const BLOCKS = {
        AIR: 0,
        GRASS: 1,
        DIRT: 2,
        STONE: 3,
        WOOD: 4,
        LEAVES: 5,
        WATER: 6,
        SAND: 7,
        SNOW: 8,
        COAL_ORE: 9,
        IRON_ORE: 10,
        BEDROCK: 11
    };

    const TEXTURE_UV = {
        GRASS_TOP: 0,
        GRASS_SIDE: 1,
        DIRT: 2,
        STONE: 3,
        WOOD_SIDE: 4,
        WOOD_TOP: 5,
        LEAVES: 6,
        WATER: 7,
        SAND: 8,
        SNOW: 9,
        COAL_ORE: 10,
        IRON_ORE: 11,
        BEDROCK: 12
    };

    function getUVs(tileIndex) {
        const tilesPerRow = ATLAS_SIZE / TILE_SIZE;
        const x = tileIndex % tilesPerRow;
        const y = Math.floor(tileIndex / tilesPerRow);
        return {
            u0: x / tilesPerRow,
            v0: 1 - (y + 1) / tilesPerRow,
            u1: (x + 1) / tilesPerRow,
            v1: 1 - y / tilesPerRow
        };
    }

    function getBlockUV(blockId, normalY) {
        switch (blockId) {
            case BLOCKS.GRASS:
                if (normalY === 1) return TEXTURE_UV.GRASS_TOP;
                if (normalY === -1) return TEXTURE_UV.DIRT;
                return TEXTURE_UV.GRASS_SIDE;
            case BLOCKS.DIRT: return TEXTURE_UV.DIRT;
            case BLOCKS.STONE: return TEXTURE_UV.STONE;
            case BLOCKS.WOOD: return normalY !== 0 ? TEXTURE_UV.WOOD_TOP : TEXTURE_UV.WOOD_SIDE;
            case BLOCKS.LEAVES: return TEXTURE_UV.LEAVES;
            case BLOCKS.WATER: return TEXTURE_UV.WATER;
            case BLOCKS.SAND: return TEXTURE_UV.SAND;
            case BLOCKS.SNOW: return TEXTURE_UV.SNOW;
            case BLOCKS.COAL_ORE: return TEXTURE_UV.COAL_ORE;
            case BLOCKS.IRON_ORE: return TEXTURE_UV.IRON_ORE;
            case BLOCKS.BEDROCK: return TEXTURE_UV.BEDROCK;
            default: return TEXTURE_UV.DIRT;
        }
    }

    class TextureAtlas {
        constructor() {
            this.canvas = document.createElement("canvas");
            this.canvas.width = ATLAS_SIZE;
            this.canvas.height = ATLAS_SIZE;
            this.ctx = this.canvas.getContext("2d");
            this.ctx.imageSmoothingEnabled = false;
            this.generateAllTextures();
            this.texture = new THREE.CanvasTexture(this.canvas);
            this.texture.magFilter = THREE.NearestFilter;
            this.texture.minFilter = THREE.NearestFilter;
            this.texture.format = THREE.RGBAFormat;
        }

        rand(min, max) {
            return Math.floor(Math.random() * (max - min + 1)) + min;
        }

        drawTile(index, renderFunc) {
            const x = (index % (ATLAS_SIZE / TILE_SIZE)) * TILE_SIZE;
            const y = Math.floor(index / (ATLAS_SIZE / TILE_SIZE)) * TILE_SIZE;
            const tempCanvas = document.createElement("canvas");
            tempCanvas.width = 16;
            tempCanvas.height = 16;
            const tempCtx = tempCanvas.getContext("2d");
            renderFunc(tempCtx);

            const scaledCanvas = document.createElement("canvas");
            scaledCanvas.width = TILE_SIZE;
            scaledCanvas.height = TILE_SIZE;
            const scaledCtx = scaledCanvas.getContext("2d");
            scaledCtx.imageSmoothingEnabled = false;
            scaledCtx.drawImage(tempCanvas, 0, 0, TILE_SIZE, TILE_SIZE);
            this.ctx.drawImage(scaledCanvas, x, y);
        }

        generateAllTextures() {
            this.ctx.clearRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);
            this.drawTile(TEXTURE_UV.GRASS_TOP, (ctx) => {
                for (let py = 0; py < 16; py += 4) {
                    for (let px = 0; px < 16; px += 4) {
                        const lum = this.rand(100, 130);
                        ctx.fillStyle = `rgb(40,${lum},40)`;
                        ctx.fillRect(px, py, 4, 4);
                    }
                }
            });
            this.drawTile(TEXTURE_UV.DIRT, (ctx) => this.fillNoise(ctx, "#4a3320", "#5c4033", 0.2));
            this.drawTile(TEXTURE_UV.GRASS_SIDE, (ctx) => {
                this.fillNoise(ctx, "#4a3320", "#5c4033", 0.2);
                for (let px = 0; px < 16; px += 1) {
                    const depth = this.rand(3, 5);
                    for (let py = 0; py < depth; py++) {
                        ctx.fillStyle = `rgb(40,${this.rand(100, 130)},40)`;
                        ctx.fillRect(px, py, 1, 1);
                    }
                }
            });
            this.drawTile(TEXTURE_UV.STONE, (ctx) => this.fillGray(ctx, 100, 150, 0.1));
            this.drawTile(TEXTURE_UV.WOOD_SIDE, (ctx) => {
                for (let y = 0; y < 16; y++) {
                    for (let x = 0; x < 16; x++) {
                        ctx.fillStyle = (x % 4 === 0 || Math.random() > 0.8) ? "#3d2817" : "#5c4033";
                        ctx.fillRect(x, y, 1, 1);
                    }
                }
            });
            this.drawTile(TEXTURE_UV.WOOD_TOP, (ctx) => this.drawWoodRings(ctx));
            this.drawTile(TEXTURE_UV.LEAVES, (ctx) => {
                ctx.clearRect(0, 0, 16, 16);
                for (let y = 0; y < 16; y++) {
                    for (let x = 0; x < 16; x++) {
                        if ((x + y) % 2 === 0 || Math.random() > 0.7) {
                            ctx.fillStyle = `rgb(20,${this.rand(80, 120)},20)`;
                            ctx.fillRect(x, y, 1, 1);
                        }
                    }
                }
            });
            this.drawTile(TEXTURE_UV.WATER, (ctx) => {
                ctx.clearRect(0, 0, 16, 16);
                ctx.fillStyle = "rgba(50, 100, 200, 0.7)";
                ctx.fillRect(0, 0, 16, 16);
                for (let i = 0; i < 40; i++) {
                    ctx.fillStyle = "rgba(100, 150, 255, 0.8)";
                    ctx.fillRect(this.rand(0, 15), this.rand(0, 15), 1, 1);
                }
            });
            this.drawTile(TEXTURE_UV.SAND, (ctx) => {
                for (let y = 0; y < 16; y++) {
                    for (let x = 0; x < 16; x++) {
                        const v = this.rand(200, 230);
                        ctx.fillStyle = `rgb(${v},${v},${v - 50})`;
                        ctx.fillRect(x, y, 1, 1);
                    }
                }
            });
            this.drawTile(TEXTURE_UV.SNOW, (ctx) => this.fillGray(ctx, 240, 255, 0.2));
            this.drawTile(TEXTURE_UV.COAL_ORE, (ctx) => this.drawOre(ctx, "#222"));
            this.drawTile(TEXTURE_UV.IRON_ORE, (ctx) => this.drawOre(ctx, "#e6b49e"));
            this.drawTile(TEXTURE_UV.BEDROCK, (ctx) => this.fillGray(ctx, 20, 50, 0.5));
        }

        fillNoise(ctx, dark, base, pDark) {
            for (let y = 0; y < 16; y++) {
                for (let x = 0; x < 16; x++) {
                    ctx.fillStyle = Math.random() < pDark ? dark : base;
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }

        fillGray(ctx, min, max, pBright) {
            for (let y = 0; y < 16; y++) {
                for (let x = 0; x < 16; x++) {
                    const base = this.rand(min, max);
                    const v = Math.random() < pBright ? Math.min(255, base + 20) : base;
                    ctx.fillStyle = `rgb(${v},${v},${v})`;
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }

        drawWoodRings(ctx) {
            const cx = 8;
            const cy = 8;
            for (let y = 0; y < 16; y++) {
                for (let x = 0; x < 16; x++) {
                    const dist = Math.hypot(x - cx, y - cy);
                    ctx.fillStyle = Math.sin(dist * 1.5) > 0 ? "#cda077" : "#b0835b";
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }

        drawOre(ctx, oreColor) {
            this.fillGray(ctx, 100, 120, 0.1);
            ctx.fillStyle = oreColor;
            for (let i = 0; i < 8; i++) {
                ctx.fillRect(this.rand(0, 14), this.rand(0, 14), 2, 2);
            }
        }
    }

    window.VoxelTextures = { TILE_SIZE, ATLAS_SIZE, BLOCKS, TEXTURE_UV, getUVs, getBlockUV, TextureAtlas };
})();
