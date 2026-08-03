import { create } from 'zustand';

export type ColorTheme = 'blue' | 'violet' | 'rose' | 'emerald' | 'amber' | 'slate' | 'custom';

const COLOR_THEME_KEY = 'pharmacore_color_theme';
const CUSTOM_HEX_KEY = 'pharmacore_custom_hex';
const DEFAULT_CUSTOM_HEX = '#6366f1';

const SHADE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
type Shade = (typeof SHADE_STEPS)[number];

// Hex -> HSL -> a 10-step 50..900 scale, same curve Tailwind's own palettes
// roughly follow (lightness only changes; hue/saturation stay put).
function generateThemeShades(hex: string): Record<Shade, string> {
  let r = parseInt(hex.slice(1, 3), 16);
  let g = parseInt(hex.slice(3, 5), 16);
  let b = parseInt(hex.slice(5, 7), 16);
  r /= 255; g /= 255; b /= 255;

  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l0 = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l0 > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  const hslToHex = (h: number, s: number, l: number): string => {
    let r: number, g: number, b: number;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    const toHex = (x: number) => {
      const hexStr = Math.round(x * 255).toString(16);
      return hexStr.length === 1 ? '0' + hexStr : hexStr;
    };
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  };

  return {
    50:  hslToHex(h, s, 0.96),
    100: hslToHex(h, s, 0.90),
    200: hslToHex(h, s, 0.80),
    300: hslToHex(h, s, 0.70),
    400: hslToHex(h, s, 0.60),
    500: hslToHex(h, s, 0.50),
    600: hslToHex(h, s, 0.40),
    700: hslToHex(h, s, 0.30),
    800: hslToHex(h, s, 0.20),
    900: hslToHex(h, s, 0.15),
  };
}

const hexToRgb = (hex: string) => ({
  r: parseInt(hex.slice(1, 3), 16),
  g: parseInt(hex.slice(3, 5), 16),
  b: parseInt(hex.slice(5, 7), 16),
});

// Mirrors the light->dark shift used for the built-in presets in index.css:
// dark 50/100/200 become translucent tints of the mid shade, 300/400 stay put,
// 500/600 brighten to 400, 700 brightens to 300, 800/900 borrow 600/700.
function applyCustomColorTheme(hex: string) {
  const s = generateThemeShades(hex);
  const { r, g, b } = hexToRgb(s[500]);
  const root = document.documentElement.style;

  const light: Record<Shade, string> = s;
  const dark: Record<Shade, string> = {
    50: `rgba(${r}, ${g}, ${b}, 0.16)`,
    100: `rgba(${r}, ${g}, ${b}, 0.24)`,
    200: `rgba(${r}, ${g}, ${b}, 0.35)`,
    300: s[300],
    400: s[400],
    500: s[400],
    600: s[400],
    700: s[300],
    800: s[600],
    900: s[700],
  };

  SHADE_STEPS.forEach((step) => {
    root.setProperty(`--custom-light-indigo-${step}`, light[step]);
    root.setProperty(`--custom-dark-indigo-${step}`, dark[step]);
  });

  document.documentElement.setAttribute('data-color-theme', 'custom');
}

const clearCustomProperties = () => {
  const root = document.documentElement.style;
  SHADE_STEPS.forEach((step) => {
    root.removeProperty(`--custom-light-indigo-${step}`);
    root.removeProperty(`--custom-dark-indigo-${step}`);
  });
};

const isColorTheme = (v: string | null): v is ColorTheme =>
  v === 'blue' || v === 'violet' || v === 'rose' || v === 'emerald' || v === 'amber' || v === 'slate' || v === 'custom';

const getInitialColorTheme = (): ColorTheme => {
  if (typeof window === 'undefined') return 'blue';
  const saved = localStorage.getItem(COLOR_THEME_KEY);
  return isColorTheme(saved) ? saved : 'blue';
};

const getInitialCustomHex = (): string => {
  if (typeof window === 'undefined') return DEFAULT_CUSTOM_HEX;
  return localStorage.getItem(CUSTOM_HEX_KEY) || DEFAULT_CUSTOM_HEX;
};

const applyColorTheme = (colorTheme: ColorTheme) => {
  document.documentElement.setAttribute('data-color-theme', colorTheme);
  localStorage.setItem(COLOR_THEME_KEY, colorTheme);
};

interface ColorThemeState {
  colorTheme: ColorTheme;
  customHex: string;
  setColorTheme: (colorTheme: ColorTheme, customHex?: string) => void;
}

export const useColorThemeStore = create<ColorThemeState>((set) => ({
  colorTheme: getInitialColorTheme(),
  customHex: getInitialCustomHex(),
  setColorTheme(colorTheme, customHex) {
    if (colorTheme === 'custom') {
      const hex = customHex || DEFAULT_CUSTOM_HEX;
      localStorage.setItem(COLOR_THEME_KEY, 'custom');
      localStorage.setItem(CUSTOM_HEX_KEY, hex);
      applyCustomColorTheme(hex);
      set({ colorTheme: 'custom', customHex: hex });
    } else {
      clearCustomProperties();
      applyColorTheme(colorTheme);
      set({ colorTheme });
    }
  },
}));

// Apply the saved theme immediately on module load (before React mounts) so
// there's no flash of the default blue theme.
const initial = getInitialColorTheme();
if (initial === 'custom') {
  applyCustomColorTheme(getInitialCustomHex());
} else {
  applyColorTheme(initial);
}
