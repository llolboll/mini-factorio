// Мини-Factorio: состояние игры
import { ORE_TYPES } from './config.js';

export const state = {
  grid: [],
  buildings: [],
  underground: [],
  items: [],
  parts: [],
  tool: 'miner',
  rot: 0,
  won: false,
  tick: 0,
  camX: 0,
  camY: 0,
  zoom: 1,
  mouseX: -1,
  mouseY: -1,
  selected: null,
  powerCap: 1000,
  beltMult: 1,
  minerBonus: 0,
  furnaceMult: 1,
  assemblerMult: 1,
  inserterMult: 1,
  powerUse: 1,
  pipeDirty: true,
  powerDirty: true,
  pipeNets: [],
  powerLinks: [],
  levels: {},
  techProgress: {},
  currentTech: null,
  history: [],
  keys: {},
  occupancy: new Map()
};

export function createResources() {
  return {
    ironOre: 0,
    copperOre: 0,
    coal: 0,
    ironPlate: 0,
    copperPlate: 0,
    gear: 0,
    wire: 0,
    circuit: 0,
    redScience: 0,
    greenScience: 0,
    wood: 0,
    power: 0
  };
}

export const resources = createResources();

export function resetState() {
  state.grid = [];
  state.buildings = [];
  state.underground = [];
  state.items = [];
  state.parts = [];
  state.tool = 'miner';
  state.rot = 0;
  state.won = false;
  state.tick = 0;
  state.selected = null;
  state.history = [];
  state.levels = {};
  state.techProgress = {};
  state.currentTech = null;
  state.occupancy.clear();
  Object.assign(resources, createResources());
}
