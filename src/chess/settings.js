export const TIME_CONTROLS = [
  { id: 'none', label: 'Senza limite', short: '∞', seconds: 0, increment: 0 },
  { id: '3+2', label: '3 + 2', short: '3′', seconds: 180, increment: 2 },
  { id: '5+0', label: '5 + 0', short: '5′', seconds: 300, increment: 0 },
  { id: '10+0', label: '10 + 0', short: '10′', seconds: 600, increment: 0 },
  { id: '15+10', label: '15 + 10', short: '15′', seconds: 900, increment: 10 },
  { id: '30+0', label: '30 + 0', short: '30′', seconds: 1800, increment: 0 },
];

export const DEFAULT_SETTINGS = {
  mode: 'computer',
  color: 'w',
  level: 2,
  timeId: '10+0',
};

export function findTimeControl(id) {
  return TIME_CONTROLS.find((control) => control.id === id) ?? TIME_CONTROLS[3];
}

export const COLOR_NAMES = { w: 'Bianco', b: 'Nero' };
