// The Clockwork Lighthouse — game state and puzzle logic.
//
// This module holds no DOM or canvas references, so the solution path can be
// exercised headlessly (see ../test-play.js in the project folder). The
// canvas layer (render.js) and the input layer (main.js) only read and call
// into this state.

export const SHIP_TIME_START = 600; // seconds before the ship gives up waiting
export const MAX_HINTS = 99; // hints are unlimited; each one costs a star

export const ITEMS = {
  key: { name: 'Brass Key', blurb: 'A heavy brass key, green with salt.' },
  oilcan: { name: 'Oil Can', blurb: 'An oil can, bone dry.' },
  oilcan_full: { name: 'Oil Can (full)', blurb: 'An oil can, full of whale oil.' },
  matches: { name: 'Matches', blurb: 'A tin of matches. Three left.' },
  note: { name: "Keeper's Note", blurb: "'Lens cabinet: 4 gulls, 1 boat, 3 stars.'" },
  prism: { name: 'Glass Prism', blurb: 'A triangular prism, cold and clear.' },
};

export function newState() {
  return {
    mode: 'title', // title | playing | dials | won | lost
    scene: 'shore', // shore | room | lamp
    maraX: 300,
    maraTarget: 300,
    maraFace: 1, // 1 right, -1 left
    inventory: [], // item ids, in pickup order
    selected: null, // selected inventory item id, or null
    flags: {
      doorOpen: false,
      fireLit: false,
      oilFilled: false,
      lampOiled: false,
      cabinetOpen: false,
      prismPlaced: false,
      lampLit: false,
    },
    dials: [0, 0, 0],
    clicks: 0,
    hintsUsed: 0,
    hintHotspot: null, // { scene, id } highlighted by the last hint, or null
    shipTime: SHIP_TIME_START,
    elapsed: 0, // seconds since play began
    dialogue: 'Greyhook Light. The lamp is dark, and a ship is coming.',
    dialogueAt: 0,
    wonAt: null,
    lostAt: null,
  };
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function giveItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

export function takeItem(state, id) {
  state.inventory = state.inventory.filter((x) => x !== id);
  if (state.selected === id) state.selected = null;
}

export function say(state, text) {
  state.dialogue = text;
  state.dialogueAt = 0;
}

/** Stars for the win screen: 3 base, -1 per hint, -1 past 60 clicks, min 1. */
export function stars(state) {
  let s = 3;
  if (state.hintsUsed > 0) s -= 1;
  if (state.hintsUsed > 2) s -= 1;
  if (state.clicks > 60) s -= 1;
  return Math.max(1, s);
}

/**
 * The objective chain, in order. The hint system walks it and points at the
 * first step whose condition is not yet met.
 */
export function nextObjective(state) {
  const f = state.flags;
  if (!hasItem(state, 'key')) return { scene: 'shore', id: 'boat', text: 'Something in that beached rowboat glints. Worth a look.' };
  if (!f.doorOpen) return { scene: 'shore', id: 'door', text: 'The lighthouse door is locked. That brass key should fit.' };
  if (!hasItem(state, 'oilcan') && !hasItem(state, 'oilcan_full')) return { scene: 'shore', id: 'crate', text: 'The lamp drinks oil. There may be a can in that supply crate.' };
  if (!hasItem(state, 'matches')) return { scene: 'room', id: 'drawer', text: "The keeper's desk drawer sticks — but keepers keep matches in desks." };
  if (!f.oilFilled) return { scene: 'room', id: 'drum', text: 'That drum holds whale oil. The empty can wants filling.' };
  if (!f.lampOiled) return { scene: 'lamp', id: 'lamp', text: 'The great lamp is dry. Pour the oil in.' };
  if (!f.cabinetOpen) return { scene: 'lamp', id: 'cabinet', text: "The lens cabinet has three dials. The keeper's note knows the numbers." };
  if (!f.prismPlaced) return { scene: 'lamp', id: 'housing', text: 'The lens housing waits for its prism.' };
  return { scene: 'lamp', id: 'lamp', text: 'Oiled and lensed. All it needs now is a flame.' };
}

export function useHint(state) {
  state.hintsUsed += 1;
  const obj = nextObjective(state);
  state.hintHotspot = { scene: obj.scene, id: obj.id };
  say(state, obj.text);
  return obj;
}
