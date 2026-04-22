(function () {
    const { BLOCKS } = window.VoxelTextures;
    const HOTBAR_DEFAULT = [
        { block: BLOCKS.GRASS, count: 32 },
        { block: BLOCKS.DIRT, count: 32 },
        { block: BLOCKS.STONE, count: 32 },
        { block: BLOCKS.WOOD, count: 24 },
        { block: BLOCKS.LEAVES, count: 24 },
        { block: BLOCKS.SAND, count: 24 },
        { block: BLOCKS.SNOW, count: 16 },
        { block: BLOCKS.COAL_ORE, count: 12 },
        { block: BLOCKS.IRON_ORE, count: 8 }
    ];

    const RECIPES = [
        { in: [BLOCKS.WOOD], out: { block: BLOCKS.WOOD, count: 4 } },
        { in: [BLOCKS.STONE, BLOCKS.STONE], out: { block: BLOCKS.STONE, count: 1 } },
        { in: [BLOCKS.DIRT, BLOCKS.DIRT], out: { block: BLOCKS.GRASS, count: 1 } },
        { in: [BLOCKS.SAND, BLOCKS.SAND], out: { block: BLOCKS.SNOW, count: 1 } },
        { in: [BLOCKS.COAL_ORE, BLOCKS.STONE], out: { block: BLOCKS.IRON_ORE, count: 1 } },
        { in: [BLOCKS.LEAVES, BLOCKS.DIRT], out: { block: BLOCKS.GRASS, count: 2 } }
    ];

    const BLOCK_NAMES = {
        [BLOCKS.AIR]: "Air",
        [BLOCKS.GRASS]: "Grass Block",
        [BLOCKS.DIRT]: "Dirt",
        [BLOCKS.STONE]: "Stone",
        [BLOCKS.WOOD]: "Wood",
        [BLOCKS.LEAVES]: "Leaves",
        [BLOCKS.WATER]: "Water",
        [BLOCKS.SAND]: "Sand",
        [BLOCKS.SNOW]: "Snow",
        [BLOCKS.COAL_ORE]: "Coal Ore",
        [BLOCKS.IRON_ORE]: "Iron Ore",
        [BLOCKS.BEDROCK]: "Bedrock"
    };

    window.VoxelItems = { HOTBAR_DEFAULT, RECIPES, BLOCK_NAMES };
})();
