(function () {
    class PlayerControls {
        constructor(camera, domElement) {
            this.camera = camera;
            this.domElement = domElement;
            this.enabled = false;
            this.pitch = 0;
            this.yaw = 0;
            this.keys = {};
            this.wantJump = false;
            this.flying = false;

            this._onMouseMove = this.onMouseMove.bind(this);
            this._onKeyDown = this.onKeyDown.bind(this);
            this._onKeyUp = this.onKeyUp.bind(this);
            this._onLockChange = this.onLockChange.bind(this);
            this._onClick = () => this.lock();
        }

        attach() {
            document.addEventListener("mousemove", this._onMouseMove);
            document.addEventListener("keydown", this._onKeyDown);
            document.addEventListener("keyup", this._onKeyUp);
            document.addEventListener("pointerlockchange", this._onLockChange);
            this.domElement.addEventListener("click", this._onClick);
        }

        detach() {
            document.removeEventListener("mousemove", this._onMouseMove);
            document.removeEventListener("keydown", this._onKeyDown);
            document.removeEventListener("keyup", this._onKeyUp);
            document.removeEventListener("pointerlockchange", this._onLockChange);
            this.domElement.removeEventListener("click", this._onClick);
        }

        lock() {
            if (this.domElement.requestPointerLock) this.domElement.requestPointerLock();
        }

        onLockChange() {
            this.enabled = document.pointerLockElement === this.domElement;
        }

        onMouseMove(e) {
            if (!this.enabled) return;
            const sensitivity = 0.0024;
            this.yaw -= e.movementX * sensitivity;
            this.pitch -= e.movementY * sensitivity;
            this.pitch = Math.max(-Math.PI / 2 + 0.017, Math.min(Math.PI / 2 - 0.017, this.pitch));
        }

        onKeyDown(e) {
            this.keys[e.code] = true;
            if (e.code === "Space") this.wantJump = true;
        }

        onKeyUp(e) {
            this.keys[e.code] = false;
        }

        getMoveInput() {
            const x = (this.keys["KeyD"] ? 1 : 0) - (this.keys["KeyA"] ? 1 : 0);
            const z = (this.keys["KeyS"] ? 1 : 0) - (this.keys["KeyW"] ? 1 : 0);
            return new THREE.Vector2(x, z);
        }
    }

    window.VoxelControls = { PlayerControls };
})();
