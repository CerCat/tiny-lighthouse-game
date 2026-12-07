// The Clockwork Lighthouse — scenes, hotspots and puzzle actions.
//
// Every hotspot has a `look` line and a `use` function. `use` receives the
// state, mutates it, and returns either a line of dialogue (a string) or an
// object { text, go, dials, win } for scene changes, the dial puzzle and
// the win. Nothing here touches the DOM or the canvas.

import { giveItem, hasItem, say, takeItem } from './state.js';

export const CABINET_CODE = [4, 1, 3];

function hotspot(id, rect, label, look, use) {
  return { id, rect, label, look, use };
}

export const SCENES = {
  shore: {
    name: 'The Shore',
    ground: 560,
    nav: { left: null, right: { to: 'room', need: 'doorOpen', locked: 'The lighthouse door is locked. The keyhole is crusted with salt.' } },
    hotspots: [
      hotspot('boat', [90, 470, 220, 100], 'Rowboat',
        'A rowboat, beached and barnacled. Something glints under the seat.',
        (S) => {
          if (hasItem(S, 'key')) return 'Nothing else under the seat but sand and a crab with opinions.';
          giveItem(S, 'key');
          return 'Under the seat: a brass key! Green with salt, heavy as a promise.';
        }),
      hotspot('crate', [340, 490, 120, 80], 'Supply crate',
        'A supply crate, stencilled GREYHOOK. The lid is loose.',
        (S) => {
          if (hasItem(S, 'oilcan') || hasItem(S, 'oilcan_full')) return 'Empty crate. A mouse has made a nest in the straw.';
          giveItem(S, 'oilcan');
          return 'An oil can, bone dry. The lamp drinks oil, and this is the only can on the rock.';
        }),
      hotspot('door', [640, 300, 110, 260], 'Lighthouse door',
        'The lighthouse door. Iron-banded oak, locked tight against the storm.',
        (S) => {
          if (S.flags.doorOpen) return { text: 'The door stands open. Warmth and lamplight — well, lamplight eventually — wait inside.', go: 'room' };
          if (!hasItem(S, 'key')) return 'Locked. The keyhole is crusted with salt. I need the key.';
          S.flags.doorOpen = true;
          return 'The brass key turns with a shriek of rust. The door stands open.';
        }),
      hotspot('gull', [980, 150, 90, 60], 'Herring gull',
        'A herring gull, judging me from its rock.',
        (S) => {
          const lines = [
            'The gull screams. Somewhere out at sea, a ship’s horn answers.',
            'Four gulls on the roof. Four. I count them twice, just to be sure.',
            'The gull eyes my pockets. It has seen keepers come and go.',
          ];
          const n = S.flags.gullCount ?? 0;
          S.flags.gullCount = n + 1;
          return lines[n % lines.length];
        }),
      hotspot('barrel', [820, 480, 90, 90], 'Rain barrel',
        'A rain barrel, full to the brim.',
        () => 'Rainwater. Good for drinking, useless for a lamp. The lamp wants oil.',
      ),
      hotspot('sign', [1080, 420, 110, 140], 'Signpost',
        'GREYHOOK LIGHT — the paint is peeling, but the letters hold.',
        () => '“GREYHOOK LIGHT, est. 1843.” The lamp was first lit the year this rock got its name.',
      ),
    ],
  },

  room: {
    name: "The Keeper's Room",
    ground: 600,
    nav: { left: { to: 'shore' }, right: { to: 'lamp' } },
    hotspots: [
      hotspot('drawer', [180, 380, 200, 120], 'Desk drawer',
        'The keeper’s desk drawer. It sticks — someone forced it once.',
        (S) => {
          if (hasItem(S, 'matches')) return 'Just dust and a dead moth now. And one very smug spider.';
          giveItem(S, 'matches');
          giveItem(S, 'note');
          return 'Matches — and a note in a shaky hand: “Lens cabinet: 4 gulls, 1 boat, 3 stars.”';
        }),
      hotspot('drum', [520, 430, 130, 150], 'Oil drum',
        'A drum of whale oil, sealed and heavy. It smells of the deep sea.',
        (S) => {
          if (S.flags.oilFilled) return 'The drum is still half full. Whale oil keeps for years.';
          if (!hasItem(S, 'oilcan')) return 'Whale oil. I need something to carry it in — a can, a jug, anything.';
          takeItem(S, 'oilcan');
          giveItem(S, 'oilcan_full');
          S.flags.oilFilled = true;
          return 'I fill the can to the brim. It sloshes, dark and gold.';
        }),
      hotspot('fire', [820, 380, 180, 200], 'Fireplace',
        'A cold fireplace, laid but unlit. The wood is dry.',
        (S) => {
          if (S.flags.fireLit) return 'The fire crackles. By its light, the room feels less like a tomb.';
          if (!hasItem(S, 'matches')) return 'Laid and ready. I need a flame — matches, a lighter, anything.';
          S.flags.fireLit = true;
          return 'The fire catches. Warmth creeps back into the room, and the shadows retreat to the corners.';
        }),
      hotspot('stairs', [1100, 280, 130, 320], 'Winding stairs',
        'Stone stairs, winding up into the dark. The lamp room waits above.',
        () => ({ text: 'Up the stairs I go, one hand on the cold rail.', go: 'lamp' }),
      ),
      hotspot('portrait', [450, 180, 120, 150], 'Old keeper’s portrait',
        'A portrait of the old keeper. His eyes follow me around the room.',
        () => 'Beneath the portrait, in pencil: “The light is the promise.” I straighten it.',
      ),
      hotspot('kettle', [700, 500, 90, 70], 'Kettle',
        'A black kettle on the hob, cold as the sea.',
        () => 'Cold. Tea can wait until the lamp is lit.',
      ),
    ],
  },

  lamp: {
    name: 'The Lamp Room',
    ground: 610,
    nav: { left: { to: 'room' }, right: null },
    hotspots: [
      hotspot('lamp', [560, 220, 160, 300], 'The great lamp',
        'The great lamp. Its wick is dry as bone, and the sea is waiting.',
        (S) => {
          const f = S.flags;
          if (!f.lampOiled) {
            if (hasItem(S, 'oilcan_full')) {
              takeItem(S, 'oilcan_full');
              giveItem(S, 'oilcan');
              f.lampOiled = true;
              return 'I pour the oil in. The wick drinks it dark.';
            }
            if (hasItem(S, 'oilcan')) return 'The lamp is dry, and this can is empty. Fill it at the oil drum below.';
            return 'A dry wick. I need oil — and something to carry it in.';
          }
          if (!f.prismPlaced) return 'The lamp is oiled, but the lens housing gapes empty. No prism, no beam.';
          if (!hasItem(S, 'matches')) return 'Oiled and lensed. All it needs now is a flame.';
          f.lampLit = true;
          return { text: 'The match kisses the wick — light floods the lens, the prism catches it, and a white beam sweeps out to sea!', win: true };
        }),
      hotspot('cabinet', [180, 320, 170, 220], 'Lens cabinet',
        'A brass cabinet, three dials on its face. Locked.',
        (S) => {
          if (S.flags.cabinetOpen) return 'Empty. The prism is in my pack now.';
          return { text: 'Three dials, each 0 to 9. The keeper’s note knows the numbers.', dials: true };
        }),
      hotspot('housing', [880, 300, 180, 200], 'Lens housing',
        'The lens housing — a cradle of brass, waiting for its prism.',
        (S) => {
          if (S.flags.prismPlaced) return 'The prism sits in its cradle, ready to throw the light.';
          if (!hasItem(S, 'prism')) return 'An empty cradle. It wants a piece of glass — triangular, about so big.';
          takeItem(S, 'prism');
          S.flags.prismPlaced = true;
          return 'The prism settles into the cradle with a click. Now the light will have somewhere to go.';
        }),
      hotspot('window', [980, 120, 220, 160], 'Storm window',
        'Through the glass: the sea, the storm, and a ship’s lights.',
        (S) => {
          const mins = Math.max(0, Math.ceil(S.shipTime / 60));
          return `The ship holds offshore, waiting for our light. Perhaps ${mins} minutes before she must turn back.`;
        }),
      hotspot('logbook', [420, 480, 130, 100], 'Logbook',
        'The keeper’s logbook, open at today’s page.',
        () => 'Last entry: “Lamp dark. Oil low. If you are reading this, you are the keeper now. Do not let the light die.”',
      ),
    ],
  },
};

/** Resolve a dial-code attempt: returns true when the cabinet opens. */
export function tryCabinetCode(state) {
  const ok = state.dials[0] === CABINET_CODE[0] && state.dials[1] === CABINET_CODE[1] && state.dials[2] === CABINET_CODE[2];
  if (ok) {
    state.flags.cabinetOpen = true;
    giveItem(state, 'prism');
    say(state, 'Click — click — click. The cabinet sighs open. Inside: a glass prism, cold and clear.');
  } else {
    say(state, 'The dials click, but the cabinet stays shut. Wrong numbers.');
  }
  return ok;
}
