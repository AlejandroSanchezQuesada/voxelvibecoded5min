(function () {
    class PlayerPhysics {
        constructor(world) {
            this.world = world;
            this.position = new THREE.Vector3(8, 60, 8);
            this.velocity = new THREE.Vector3();
            this.height = 1.8;
            this.radius = 0.3;
            this.isOnGround = false;
            this.health = 20;
            this.hunger = 20;
            this.fallStartY = this.position.y;
            this.wasGrounded = false;
        }

        setPosition(vec3) {
            this.position.copy(vec3);
            this.velocity.set(0, 0, 0);
        }

        update(dt, controls) {
            const sprinting = !!(controls.keys["ShiftLeft"] || controls.keys["ShiftRight"]);
            const walk = sprinting ? 7.0 : 4.5;
            const input = controls.getMoveInput();
            if (input.lengthSq() > 1) input.normalize();

            const forward = new THREE.Vector3(Math.sin(controls.yaw), 0, Math.cos(controls.yaw));
            const right = new THREE.Vector3(forward.z, 0, -forward.x);
            const desired = new THREE.Vector3()
                .addScaledVector(forward, input.y * walk)
                .addScaledVector(right, input.x * walk);

            if (controls.flying) {
                const flySpeed = walk * (sprinting ? 1.6 : 1.0);
                this.velocity.y = (controls.keys["Space"] ? 1 : 0) * flySpeed - (controls.keys["ControlLeft"] ? 1 : 0) * flySpeed;
                this.velocity.x = desired.x * (sprinting ? 1.5 : 1.0);
                this.velocity.z = desired.z * (sprinting ? 1.5 : 1.0);
            } else {
                this.velocity.y += -28 * dt;
                if (this.isOnGround && controls.wantJump) this.velocity.y = 10;
                this.velocity.x = desired.x;
                this.velocity.z = desired.z;
            }
            controls.wantJump = false;

            this.moveAxis("x", this.velocity.x * dt);
            this.moveAxis("y", this.velocity.y * dt);
            this.moveAxis("z", this.velocity.z * dt);
            this.applySurvival(dt, input.lengthSq() > 0.01);
        }

        moveAxis(axis, amount) {
            if (amount === 0) return;
            const sign = Math.sign(amount);
            const steps = Math.max(1, Math.ceil(Math.abs(amount) / 0.2));
            const step = amount / steps;
            for (let i = 0; i < steps; i++) {
                this.position[axis] += step;
                if (this.collides()) {
                    this.position[axis] -= step;
                    if (axis === "y") {
                        this.isOnGround = sign < 0;
                        if (this.isOnGround && !this.wasGrounded) this.onLanded();
                        this.velocity.y = 0;
                    } else {
                        this.velocity[axis] = 0;
                    }
                    break;
                } else if (axis === "y" && sign !== 0) {
                    this.isOnGround = false;
                }
            }
            if (axis === "y") {
                if (!this.isOnGround && this.velocity.y < -0.1 && this.position.y > this.fallStartY) this.fallStartY = this.position.y;
                this.wasGrounded = this.isOnGround;
            }
        }

        onLanded() {
            const fallDistance = Math.max(0, this.fallStartY - this.position.y);
            if (fallDistance > 4) this.health = Math.max(0, this.health - (fallDistance - 4) * 0.5);
            this.fallStartY = this.position.y;
        }

        applySurvival(dt, isMoving) {
            if (isMoving) this.hunger = Math.max(0, this.hunger - dt * 0.02);
            else this.hunger = Math.max(0, this.hunger - dt * 0.008);
            if (this.hunger > 18 && this.health < 20) this.health = Math.min(20, this.health + dt * 0.3);
            if (this.hunger <= 0) this.health = Math.max(0, this.health - dt * 0.5);
        }

        collides() {
            const minX = Math.floor(this.position.x - this.radius);
            const maxX = Math.floor(this.position.x + this.radius);
            const minY = Math.floor(this.position.y);
            const maxY = Math.floor(this.position.y + this.height);
            const minZ = Math.floor(this.position.z - this.radius);
            const maxZ = Math.floor(this.position.z + this.radius);
            for (let y = minY; y <= maxY; y++) {
                for (let z = minZ; z <= maxZ; z++) {
                    for (let x = minX; x <= maxX; x++) {
                        const b = this.world.getBlock(x, y, z);
                        if (b !== window.VoxelTextures.BLOCKS.AIR && b !== window.VoxelTextures.BLOCKS.WATER) return true;
                    }
                }
            }
            return false;
        }
    }

    window.VoxelPhysics = { PlayerPhysics };
})();
