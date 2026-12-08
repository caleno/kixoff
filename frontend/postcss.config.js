import path from 'path';
import { fileURLToPath } from 'url';

// This config lives under frontend/, but the root build invokes Vite from the
// repo root (`vite build --config frontend/vite.config.ts`). Tailwind's
// PostCSS plugin resolves `tailwind.config.*` from the process cwd when no
// config path is given, so from the repo root it finds nothing and silently
// falls back to an empty config ("The `content` option ... is missing or
// empty"), which makes every kix-* utility unavailable to @apply.
// Pass the absolute config path explicitly so resolution is cwd-independent.
const configDir = path.dirname(fileURLToPath(import.meta.url));

export default {
  plugins: {
    tailwindcss: {
      config: path.join(configDir, 'tailwind.config.js'),
    },
    autoprefixer: {},
  },
};
