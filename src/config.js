// Мини-Factorio: конфигурация и игровые данные
export const W = 100;
export const H = 120;
export const S = 32;
export const UB_RANGE = 5;
export const TPS = 60;
export const BELT_STEP = 1 / 30;

export const MINER_POWER = 3;
export const LAB_POWER = 2;
export const LAB_TIME = 180;
export const MINER_TIME = 60;
export const PUMP_TIME = 12;
export const ASM_POWER = 2;
export const EFURNACE_POWER = 4;
export const EFURNACE_SPEED = 2;
export const TURBINE_POWER = 20;
export const SMELTS_PER_COAL = 4;
export const STEAM_PER_COAL = 4;

export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const ARROWS = ['→', '↓', '←', '↑'];
export const ORE_TYPES = ['ironOre', 'copperOre', 'coal'];

export const ITEM_NAMES = {
  ironOre: 'Железная руда',
  copperOre: 'Медная руда',
  coal: 'Уголь',
  ironPlate: 'Железная пластина',
  copperPlate: 'Медная пластина',
  gear: 'Шестерня',
  wire: 'Медный провод',
  circuit: 'Электронная схема',
  redScience: 'Красная наука',
  greenScience: 'Зелёная наука',
  beltPart: 'Деталь конвейера',
  inserterPart: 'Деталь манипулятора'
};

export const FURNACE_RECIPES = {
  ironPlate: { name: 'Железная пластина', input: { ironOre: 1 }, output: { ironPlate: 1 }, time: 120 },
  copperPlate: { name: 'Медная пластина', input: { copperOre: 1 }, output: { copperPlate: 1 }, time: 120 }
};

export const ASSEMBLER_RECIPES = {
  gear: { name: 'Шестерня', input: { ironPlate: 2 }, output: { gear: 1 }, time: 120 },
  wire: { name: 'Медный провод ×2', input: { copperPlate: 1 }, output: { wire: 2 }, time: 60 },
  circuit: { name: 'Электронная схема', input: { ironPlate: 1, wire: 3 }, output: { circuit: 1 }, time: 120 },
  redScience: { name: 'Красная наука', input: { copperPlate: 1, gear: 1 }, output: { redScience: 1 }, time: 300 },
  beltPart: { name: 'Деталь конвейера ×2', input: { gear: 1, ironPlate: 1 }, output: { beltPart: 2 }, time: 60 },
  inserterPart: { name: 'Деталь манипулятора', input: { circuit: 1, gear: 1, ironPlate: 1 }, output: { inserterPart: 1 }, time: 90 },
  greenScience: { name: 'Зелёная наука', input: { beltPart: 1, inserterPart: 1 }, output: { greenScience: 1 }, time: 360 }
};

// Технологии нужно дополнить данными из актуальной версии mini-factorio-1.1:
// зелёная наука, детали конвейера и манипулятора, сохранения.
export const TECHS = {};
