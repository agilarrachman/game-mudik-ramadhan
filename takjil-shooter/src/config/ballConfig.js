export const BALL_RADIUS = 24;
export const BALL_DIAMETER = BALL_RADIUS * 2;
export const BALL_SPACING = BALL_DIAMETER;

export const STANDARD_BALL_TYPES = [
  {
    id: 'kurma',
    name: 'Kurma',
    color: '#7A4A2B',
    shade: '#5B341C',
    accent: '#A46A42',
  },
  {
    id: 'nastar',
    name: 'Nastar',
    color: '#E8B93C',
    shade: '#C69620',
    accent: '#FFE07D',
  },
  {
    id: 'ketupat',
    name: 'Ketupat',
    color: '#3FA36A',
    shade: '#2B7A4D',
    accent: '#9AE38B',
  },
  {
    id: 'kolak',
    name: 'Kolak',
    color: '#E9822B',
    shade: '#C26116',
    accent: '#FFF1D6',
  },
  {
    id: 'putri_salju',
    name: 'Putri Salju',
    color: '#F5E9D0',
    shade: '#D6C4A4',
    accent: '#FFFFFF',
  },
  {
    id: 'kastengel',
    name: 'Kastengel',
    color: '#F2D24B',
    shade: '#CCA926',
    accent: '#D8503F',
  },
];

export const BALL_TYPE_MAP = Object.fromEntries(
  STANDARD_BALL_TYPES.map((t) => [t.id, t])
);
