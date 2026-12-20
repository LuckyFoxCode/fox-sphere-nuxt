// Гарантирует читаемость цвета ника Twitch на тёмном стекле Fox Glass:
// слишком тёмные оттенки мягко осветляются к тёплому белому без потери исходного тона.
const FALLBACK_NICK = '#f3e7cf';
const MIN_LUMINANCE = 0.28;

const parseHex = (input?: string | null): [number, number, number] | null => {
  if (!input) return null;
  const raw = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(raw)) {
    return [
      Number.parseInt(raw[0]! + raw[0]!, 16),
      Number.parseInt(raw[1]! + raw[1]!, 16),
      Number.parseInt(raw[2]! + raw[2]!, 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(raw)) {
    return [
      Number.parseInt(raw.slice(0, 2), 16),
      Number.parseInt(raw.slice(2, 4), 16),
      Number.parseInt(raw.slice(4, 6), 16),
    ];
  }
  return null;
};

const channelToLinear = (value: number): number => {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = ([r, g, b]: [number, number, number]): number =>
  0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);

export const ensureReadableNickColor = (color?: string | null): string => {
  const rgb = parseHex(color);
  if (!rgb) return FALLBACK_NICK;
  const lum = relativeLuminance(rgb);
  if (lum >= MIN_LUMINANCE) return color!.trim();
  const mix = Math.min(0.75, (MIN_LUMINANCE - lum) * 2.1 + 0.22);
  const lifted = rgb.map((channel) => Math.round(channel + (246 - channel) * mix));
  return `rgb(${lifted[0]}, ${lifted[1]}, ${lifted[2]})`;
};
