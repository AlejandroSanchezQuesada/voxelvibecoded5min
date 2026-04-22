(function () {
    class BlockRaycast {
        constructor(camera) {
            this.camera = camera;
            this.raycaster = new THREE.Raycaster();
            this.raycaster.far = 5;
            this.raycaster.near = 0.1;
            this.tmp = new THREE.Vector2(0, 0);
        }

        cast(scene) {
            this.raycaster.setFromCamera(this.tmp, this.camera);
            const meshes = [];
            scene.traverse((obj) => {
                if (obj.isMesh && obj.userData && obj.userData.chunkKey) meshes.push(obj);
            });
            const hits = this.raycaster.intersectObjects(meshes, false);
            if (hits.length === 0) return null;
            const hit = hits[0];
            const p = hit.point.clone().subScaledVector(hit.face.normal, 0.01);
            const place = hit.point.clone().addScaledVector(hit.face.normal, 0.01);
            return {
                breakPos: new THREE.Vector3(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)),
                placePos: new THREE.Vector3(Math.floor(place.x), Math.floor(place.y), Math.floor(place.z))
            };
        }
    }

    window.VoxelRaycast = { BlockRaycast };
})();
