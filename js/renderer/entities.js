(function () {
    class EntityRenderer {
        constructor(scene) {
            this.scene = scene;
            this.entities = [];
            this.group = new THREE.Group();
            this.scene.add(this.group);
            this.texture = this.makeBillboardTexture();
            this.material = new THREE.MeshLambertMaterial({
                map: this.texture,
                transparent: true,
                alphaTest: 0.5,
                side: THREE.DoubleSide
            });
        }

        makeBillboardTexture() {
            const c = document.createElement("canvas");
            c.width = 16;
            c.height = 16;
            const ctx = c.getContext("2d");
            ctx.clearRect(0, 0, 16, 16);
            ctx.fillStyle = "#3c9a35";
            for (let y = 2; y < 14; y++) {
                for (let x = 2; x < 14; x++) {
                    if (Math.random() > 0.25) ctx.fillRect(x, y, 1, 1);
                }
            }
            const tex = new THREE.CanvasTexture(c);
            tex.magFilter = THREE.NearestFilter;
            tex.minFilter = THREE.NearestFilter;
            return tex;
        }

        spawnAt(x, y, z) {
            if (Math.random() > 0.02) return null;
            const g1 = new THREE.PlaneGeometry(0.9, 1.2);
            const g2 = g1.clone();
            const m1 = new THREE.Mesh(g1, this.material);
            const m2 = new THREE.Mesh(g2, this.material);
            m2.rotation.y = Math.PI / 2;
            const g = new THREE.Group();
            g.add(m1);
            g.add(m2);
            g.position.set(x + 0.5, y + 0.6, z + 0.5);
            g.userData.phase = Math.random() * Math.PI * 2;
            g.userData.type = "flora";
            this.group.add(g);
            this.entities.push(g);
            return g;
        }

        spawnAnimalAt(x, y, z) {
            if (Math.random() > 0.01) return;
            const c = document.createElement("canvas");
            c.width = 16;
            c.height = 16;
            const ctx = c.getContext("2d");
            ctx.fillStyle = "#ffb3c1";
            ctx.fillRect(2, 2, 12, 12);
            ctx.fillStyle = "#5c4033";
            ctx.fillRect(5, 10, 2, 4);
            ctx.fillRect(9, 10, 2, 4);
            const tex = new THREE.CanvasTexture(c);
            tex.magFilter = THREE.NearestFilter;
            tex.minFilter = THREE.NearestFilter;
            const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });

            const g1 = new THREE.PlaneGeometry(1.2, 1.2);
            const g2 = g1.clone();
            const m1 = new THREE.Mesh(g1, mat);
            const m2 = new THREE.Mesh(g2, mat);
            m2.rotation.y = Math.PI / 2;
            const g = new THREE.Group();
            g.add(m1);
            g.add(m2);
            g.position.set(x + 0.5, y + 0.6, z + 0.5);
            g.userData.phase = Math.random() * Math.PI * 2;
            g.userData.type = "animal";
            g.userData.vx = (Math.random() - 0.5) * 0.8;
            g.userData.vz = (Math.random() - 0.5) * 0.8;
            this.group.add(g);
            this.entities.push(g);
        }

        update(t, dt, playerPos) {
            for (const e of this.entities) {
                e.rotation.y = Math.sin(t + e.userData.phase) * 0.15;
                if (e.userData.type === "animal") {
                    const dx = playerPos.x - e.position.x;
                    const dz = playerPos.z - e.position.z;
                    const dist = Math.hypot(dx, dz);
                    if (dist < 8) {
                        e.userData.vx += (dx / Math.max(1, dist)) * dt * 0.6;
                        e.userData.vz += (dz / Math.max(1, dist)) * dt * 0.6;
                    } else if (Math.random() < 0.02) {
                        e.userData.vx += (Math.random() - 0.5) * 0.3;
                        e.userData.vz += (Math.random() - 0.5) * 0.3;
                    }
                    e.userData.vx *= 0.96;
                    e.userData.vz *= 0.96;
                    e.position.x += e.userData.vx * dt;
                    e.position.z += e.userData.vz * dt;
                }
            }
        }
    }

    window.VoxelEntities = { EntityRenderer };
})();
