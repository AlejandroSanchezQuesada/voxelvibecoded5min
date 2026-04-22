class Game {
    constructor() {
        this.container = document.getElementById("game-container");
        this.menuScreen = document.getElementById("menu-screen");
        this.hud = document.getElementById("hud");
        this.debugScreen = document.getElementById("debug-screen");
        this.debugFps = document.getElementById("debug-fps");
        this.debugXYZ = document.getElementById("debug-xyz");
        this.debugChunk = document.getElementById("debug-chunk");
        this.debugBlocks = document.getElementById("debug-blocks");
        this.healthBar = document.getElementById("health-bar");
        this.hungerBar = document.getElementById("hunger-bar");
        this.xpBar = document.getElementById("xp-bar");
        this.inventoryScreen = document.getElementById("inventory-screen");
        this.modeLabel = null;
        this.isCreative = false;
        this.lastDamageAt = 0;
        this.xp = 0;
        this.gameStarted = false;

        this.initThree();
        this.initSystems();
        this.setupUI();
        this.setupActions();

        this.lastTime = performance.now();
        this.frameCounter = 0;
        this.frameElapsed = 0;
        this.animate = this.animate.bind(this);
        requestAnimationFrame(this.animate);
    }

    initThree() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
        this.renderer = new THREE.WebGLRenderer({ antialias: false });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.container.appendChild(this.renderer.domElement);
        window.addEventListener("resize", () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    initSystems() {
        this.atlas = new window.VoxelTextures.TextureAtlas();
        this.world = new window.VoxelChunk.ChunkManager(this.scene, this.atlas);
        this.controls = new window.VoxelControls.PlayerControls(this.camera, this.renderer.domElement);
        this.controls.attach();
        this.player = new window.VoxelPhysics.PlayerPhysics(this.world);
        this.raycast = new window.VoxelRaycast.BlockRaycast(this.camera);
        this.inventory = new window.VoxelInventory.Inventory();
        this.audio = new window.VoxelAudio.SoundSystem();
        this.sky = new window.VoxelSky.SkySystem(this.scene, this.renderer);
        this.entities = new window.VoxelEntities.EntityRenderer(this.scene);
        this.drops = [];

        const saved = window.VoxelSave.SaveSystem.loadPlayer();
        if (saved) {
            this.player.setPosition(new THREE.Vector3(saved.x, saved.y, saved.z));
            this.controls.yaw = saved.yaw || 0;
            this.controls.pitch = saved.pitch || 0;
            this.inventory.selected = saved.selected || 0;
            this.player.health = saved.health || 20;
            this.player.hunger = saved.hunger || 20;
            if (Array.isArray(saved.hotbar)) this.inventory.hotbar = saved.hotbar;
            this.inventory.sync();
        }
        this.world.requestAround(this.player.position);
    }

    setupUI() {
        const playBtn = document.getElementById("btn-play");
        const loadBtn = document.getElementById("btn-load");
        playBtn.addEventListener("click", () => this.startGame());
        loadBtn.addEventListener("click", () => this.startGame());
        document.addEventListener("keydown", (e) => {
            if (e.code === "F3") {
                this.debugScreen.style.display = this.debugScreen.style.display === "none" ? "block" : "none";
                e.preventDefault();
            }
            if (e.code === "KeyC") {
                this.isCreative = !this.isCreative;
                this.controls.flying = this.isCreative;
                this.inventory.setCreativeMode(this.isCreative);
                if (this.modeLabel) this.modeLabel.textContent = this.isCreative ? "CREATIVO" : "SUPERVIVENCIA";
            }
        });
        this.modeLabel = document.createElement("div");
        this.modeLabel.id = "mode-label";
        this.modeLabel.textContent = "SUPERVIVENCIA";
        document.getElementById("hud").appendChild(this.modeLabel);
    }

    setupActions() {
        this.renderer.domElement.addEventListener("mousedown", (e) => {
            if (!this.gameStarted) return;
            if (this.inventory.isOpen) return;
            if (!this.controls.enabled) {
                this.controls.lock();
                return;
            }
            const hit = this.raycast.cast(this.scene);
            if (!hit) return;

            if (e.button === 0) {
                const blockHit = this.world.getBlock(hit.breakPos.x, hit.breakPos.y, hit.breakPos.z);
                this.world.setBlock(hit.breakPos.x, hit.breakPos.y, hit.breakPos.z, window.VoxelTextures.BLOCKS.AIR);
                if (blockHit !== window.VoxelTextures.BLOCKS.AIR) this.spawnDrop(hit.breakPos.x, hit.breakPos.y, hit.breakPos.z, blockHit);
                this.audio.breakBlock();
            } else if (e.button === 2) {
                if (!this.isCreative && !this.inventory.hasSelectedCount()) return;
                const p = this.player.position;
                if (Math.abs(hit.placePos.x + 0.5 - p.x) < 0.8 && Math.abs(hit.placePos.y - p.y) < 2.2 && Math.abs(hit.placePos.z + 0.5 - p.z) < 0.8) return;
                this.world.setBlock(hit.placePos.x, hit.placePos.y, hit.placePos.z, this.inventory.getSelectedBlock());
                if (!this.isCreative) this.inventory.consumeSelected(1);
                this.audio.placeBlock();
            }
        });
        this.renderer.domElement.addEventListener("contextmenu", (e) => e.preventDefault());
        setInterval(() => {
            window.VoxelSave.SaveSystem.savePlayer(this.player, this.controls, this.inventory);
        }, 60000);
    }

    startGame() {
        if (this.gameStarted) return;
        this.gameStarted = true;
        this.menuScreen.style.display = "none";
        this.hud.style.display = "block";
        this.world.ensureSpawnArea(this.player.position, 1);
        this.world.requestAround(this.player.position);
        this.updateHUD();
        this.controls.lock();
    }

    update(dt) {
        this.sky.update(dt);
        if (!this.gameStarted) {
            this.world.processQueue(1);
            this.updateDebug(dt);
            return;
        }
        if (this.inventory.isOpen) {
            this.controls.enabled = false;
        } else {
            this.controls.enabled = document.pointerLockElement === this.renderer.domElement;
        }

        this.player.update(dt, this.controls);
        if (this.isCreative) {
            this.player.health = 20;
            this.player.hunger = 20;
        }
        this.camera.position.set(
            this.player.position.x,
            this.player.position.y + 1.62,
            this.player.position.z
        );
        this.camera.rotation.set(this.controls.pitch, this.controls.yaw, 0, "YXZ");
        this.world.requestAround(this.player.position);
        this.world.processQueue(2);
        this.entities.update(performance.now() * 0.001, dt, this.player.position);
        this.spawnFloraNearPlayer();
        this.spawnFaunaNearPlayer();
        this.updateDrops(dt);
        this.damageFromFauna(dt);
        this.updateHUD();
        this.updateDebug(dt);
    }

    spawnFloraNearPlayer() {
        if (Math.random() > 0.05) return;
        const x = Math.floor(this.player.position.x + (Math.random() - 0.5) * 24);
        const z = Math.floor(this.player.position.z + (Math.random() - 0.5) * 24);
        for (let y = window.VoxelChunk.CHUNK_HEIGHT - 2; y >= 2; y--) {
            const b = this.world.getBlock(x, y, z);
            if (b !== window.VoxelTextures.BLOCKS.AIR && b !== window.VoxelTextures.BLOCKS.WATER) {
                if (this.world.getBlock(x, y + 1, z) === window.VoxelTextures.BLOCKS.AIR) {
                    this.entities.spawnAt(x, y + 1, z);
                }
                return;
            }
        }
    }

    spawnFaunaNearPlayer() {
        if (Math.random() > 0.02) return;
        const x = Math.floor(this.player.position.x + (Math.random() - 0.5) * 36);
        const z = Math.floor(this.player.position.z + (Math.random() - 0.5) * 36);
        for (let y = window.VoxelChunk.CHUNK_HEIGHT - 2; y >= 2; y--) {
            const b = this.world.getBlock(x, y, z);
            if (b !== window.VoxelTextures.BLOCKS.AIR && b !== window.VoxelTextures.BLOCKS.WATER) {
                if (this.world.getBlock(x, y + 1, z) === window.VoxelTextures.BLOCKS.AIR) {
                    this.entities.spawnAnimalAt(x, y + 1, z);
                }
                return;
            }
        }
    }

    spawnDrop(x, y, z, block) {
        const geo = new THREE.PlaneGeometry(0.35, 0.35);
        const mat = new THREE.MeshBasicMaterial({ map: this.atlas.texture, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide });
        const a = new THREE.Mesh(geo, mat);
        const b = new THREE.Mesh(geo.clone(), mat);
        b.rotation.y = Math.PI / 2;
        const g = new THREE.Group();
        g.add(a);
        g.add(b);
        g.position.set(x + 0.5, y + 0.5, z + 0.5);
        g.userData.block = block;
        g.userData.vy = 1.5;
        g.userData.life = 12;
        this.scene.add(g);
        this.drops.push(g);
    }

    updateDrops(dt) {
        for (let i = this.drops.length - 1; i >= 0; i--) {
            const d = this.drops[i];
            d.rotation.y += dt * 3;
            d.userData.vy -= dt * 3.2;
            d.position.y += d.userData.vy * dt;
            if (d.position.y < 0.5) {
                d.position.y = 0.5;
                d.userData.vy *= -0.3;
            }
            d.userData.life -= dt;
            if (d.position.distanceTo(this.player.position) < 1.5) {
                this.inventory.addBlock(d.userData.block, 1);
                this.xp = Math.min(1, this.xp + 0.02);
                this.scene.remove(d);
                this.drops.splice(i, 1);
                continue;
            }
            if (d.userData.life <= 0) {
                this.scene.remove(d);
                this.drops.splice(i, 1);
            }
        }
    }

    damageFromFauna(dt) {
        if (this.isCreative || this.player.health <= 0) return;
        const now = performance.now();
        for (const e of this.entities.entities) {
            if (e.userData.type !== "animal") continue;
            if (e.position.distanceTo(this.player.position) < 1.1) {
                if (now - this.lastDamageAt > 800) {
                    this.player.health = Math.max(0, this.player.health - 1);
                    this.lastDamageAt = now;
                }
                return;
            }
        }
        if (this.player.health <= 0) {
            this.player.setPosition(new THREE.Vector3(8, 60, 8));
            this.player.health = 20;
            this.player.hunger = 20;
        }
    }

    updateHUD() {
        const hp = Math.round(this.player.health / 2);
        const hg = Math.round(this.player.hunger / 2);
        this.healthBar.textContent = "HP " + "#".repeat(Math.max(0, hp)) + "-".repeat(Math.max(0, 10 - hp));
        this.hungerBar.textContent = "HG " + "#".repeat(Math.max(0, hg)) + "-".repeat(Math.max(0, 10 - hg));
        this.xpBar.style.width = `${Math.round(this.xp * 100)}%`;
    }

    updateDebug(dt) {
        this.frameCounter++;
        this.frameElapsed += dt;
        if (this.frameElapsed >= 0.5) {
            this.debugFps.textContent = Math.round(this.frameCounter / this.frameElapsed).toString();
            this.frameCounter = 0;
            this.frameElapsed = 0;
            const p = this.player.position;
            this.debugXYZ.textContent = `${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`;
            this.debugChunk.textContent = `${Math.floor(p.x / window.VoxelChunk.CHUNK_SIZE)}, ${Math.floor(p.z / window.VoxelChunk.CHUNK_SIZE)}`;
            this.debugBlocks.textContent = `${this.world.chunks.size * window.VoxelChunk.CHUNK_SIZE * window.VoxelChunk.CHUNK_SIZE * 24}`;
        }
    }

    animate() {
        requestAnimationFrame(this.animate);
        const now = performance.now();
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.update(dt);
        this.renderer.render(this.scene, this.camera);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.game = new Game();
});
