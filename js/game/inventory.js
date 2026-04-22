(function () {
    class Inventory {
        constructor() {
            this.hotbar = window.VoxelItems.HOTBAR_DEFAULT.map((s) => ({ ...s }));
            this.survivalHotbar = this.hotbar.map((s) => ({ ...s }));
            this.storage = [];
            this.selected = 0;
            this.isOpen = false;
            this.isCreativeMode = false;
            this.slots = Array.from(document.querySelectorAll(".hotbar-slot"));
            this.inventoryScreen = document.getElementById("inventory-screen");
            this.inventoryGrid = this.inventoryScreen.querySelector(".inventory-grid");
            this.craftingGrid = this.inventoryScreen.querySelector(".crafting-grid");
            this.bindInput();
            this.buildInventoryUI();
            this.sync();
        }

        bindInput() {
            document.addEventListener("wheel", (e) => {
                if (this.isOpen) return;
                if (e.deltaY > 0) this.selected = (this.selected + 1) % 9;
                else this.selected = (this.selected + 8) % 9;
                this.sync();
            });
            document.addEventListener("keydown", (e) => {
                if (e.code === "KeyE") {
                    this.toggleOpen();
                    return;
                }
                if (e.code.startsWith("Digit")) {
                    const i = parseInt(e.code.slice(-1), 10) - 1;
                    if (i >= 0 && i < 9) {
                        this.selected = i;
                        this.sync();
                    }
                }
            });
        }

        sync() {
            for (let i = 0; i < this.slots.length; i++) {
                this.slots[i].classList.toggle("active", i === this.selected);
                const slot = this.hotbar[i];
                this.slots[i].dataset.block = String(slot.block);
                const shortName = (window.VoxelItems.BLOCK_NAMES[slot.block] || "Unknown").replace(" Block", "");
                this.slots[i].textContent = `${shortName}\nx${slot.count}`;
            }
            this.renderInventoryGrid();
        }

        getSelectedBlock() {
            return this.hotbar[this.selected].block;
        }

        hasSelectedCount() {
            return this.hotbar[this.selected].count > 0;
        }

        consumeSelected(amount) {
            this.hotbar[this.selected].count = Math.max(0, this.hotbar[this.selected].count - amount);
            this.sync();
        }

        addBlock(block, count = 1) {
            let slot = this.hotbar.find((s) => s.block === block && s.count < 99);
            if (!slot) {
                slot = this.hotbar.find((s) => s.count === 0);
                if (slot) slot.block = block;
            }
            if (slot) {
                slot.count = Math.min(99, slot.count + count);
            } else {
                this.storage.push({ block, count });
            }
            this.sync();
        }

        toggleOpen() {
            this.isOpen = !this.isOpen;
            this.inventoryScreen.style.display = this.isOpen ? "flex" : "none";
            if (this.isOpen && document.exitPointerLock) document.exitPointerLock();
        }

        buildInventoryUI() {
            this.inventoryGrid.innerHTML = "";
            this.craftingGrid.innerHTML = "";
            const title = document.createElement("div");
            title.className = "inventory-title";
            title.textContent = "Inventario";
            this.inventoryGrid.appendChild(title);
            this.renderInventoryGrid();
            this.renderCraftingUI();
        }

        renderInventoryGrid() {
            if (!this.inventoryGrid) return;
            const old = this.inventoryGrid.querySelector(".inventory-list");
            if (old) old.remove();
            const list = document.createElement("div");
            list.className = "inventory-list";
            this.hotbar.forEach((slot, i) => {
                const item = document.createElement("button");
                item.className = "inv-item";
                const blockName = window.VoxelItems.BLOCK_NAMES[slot.block] || `Block ${slot.block}`;
                item.textContent = `Slot ${i + 1}: ${blockName} x${slot.count}`;
                list.appendChild(item);
            });
            this.inventoryGrid.appendChild(list);
        }

        renderCraftingUI() {
            const label = document.createElement("div");
            label.className = "inventory-title";
            label.textContent = "Crafting rapido";
            this.craftingGrid.appendChild(label);
            window.VoxelItems.RECIPES.forEach((recipe) => {
                const btn = document.createElement("button");
                btn.className = "inv-item";
                const inNames = recipe.in.map((b) => window.VoxelItems.BLOCK_NAMES[b] || `Block ${b}`).join(" + ");
                const outName = window.VoxelItems.BLOCK_NAMES[recipe.out.block] || `Block ${recipe.out.block}`;
                btn.textContent = `${inNames} -> ${outName} x${recipe.out.count}`;
                btn.addEventListener("click", () => this.tryCraft(recipe));
                this.craftingGrid.appendChild(btn);
            });
        }

        tryCraft(recipe) {
            const counts = {};
            for (const s of this.hotbar) {
                counts[s.block] = (counts[s.block] || 0) + s.count;
            }
            const needed = {};
            for (const b of recipe.in) needed[b] = (needed[b] || 0) + 1;
            for (const key of Object.keys(needed)) {
                if ((counts[key] || 0) < needed[key]) return;
            }

            for (const b of recipe.in) {
                for (const slot of this.hotbar) {
                    if (slot.block === b && slot.count > 0) {
                        slot.count--;
                        break;
                    }
                }
            }
            this.addBlock(recipe.out.block, recipe.out.count);
        }

        setCreativeMode(enabled) {
            if (enabled === this.isCreativeMode) return;
            this.isCreativeMode = enabled;
            if (enabled) {
                this.survivalHotbar = this.hotbar.map((s) => ({ ...s }));
                const ids = Object.keys(window.VoxelItems.BLOCK_NAMES)
                    .map((k) => Number(k))
                    .filter((id) => id !== window.VoxelTextures.BLOCKS.AIR);
                this.hotbar = Array.from({ length: 9 }, (_, i) => ({
                    block: ids[i % ids.length],
                    count: 99
                }));
            } else if (this.survivalHotbar && this.survivalHotbar.length === 9) {
                this.hotbar = this.survivalHotbar.map((s) => ({ ...s }));
            }
            this.sync();
        }
    }

    window.VoxelInventory = { Inventory };
})();
