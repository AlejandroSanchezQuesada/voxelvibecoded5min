(function () {
    class SaveSystem {
        static loadPlayer() {
            try {
                return JSON.parse(localStorage.getItem("voxel_player_state") || "null");
            } catch {
                return null;
            }
        }

        static savePlayer(player, controls, inventory) {
            const state = {
                x: player.position.x,
                y: player.position.y,
                z: player.position.z,
                yaw: controls.yaw,
                pitch: controls.pitch,
                selected: inventory.selected,
                health: player.health,
                hunger: player.hunger,
                hotbar: inventory.hotbar
            };
            localStorage.setItem("voxel_player_state", JSON.stringify(state));
        }
    }

    window.VoxelSave = { SaveSystem };
})();
