export const BALL_RADIUS = 24;
export const BALL_DIAMETER = BALL_RADIUS * 2;
export const BALL_SPACING = BALL_DIAMETER;

export const BALL_METRICS = {
  scale: 1,
  radius: BALL_RADIUS,
  diameter: BALL_DIAMETER,
  spacing: BALL_SPACING,
};

export function setBallScale(scale = 1) {
  BALL_METRICS.scale = scale;
  BALL_METRICS.radius = BALL_RADIUS * scale;
  BALL_METRICS.diameter = BALL_DIAMETER * scale;
  BALL_METRICS.spacing = BALL_SPACING * scale;
}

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
    color: '#E8612A',
    shade: '#BF4414',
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
    id: 'lapis',
    name: 'Lapis Ubi',
    color: '#8E5BC9',
    shade: '#6A3EA0',
    accent: '#C9A8F0',
  },
];

export const BALL_TYPE_MAP = Object.fromEntries(
  STANDARD_BALL_TYPES.map((t) => [t.id, t])
);