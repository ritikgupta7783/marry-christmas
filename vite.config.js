import { defineConfig } from 'vite';

// GitHub Pages serves this project from a repository sub-path.
// Vercel serves it from the domain root.
const base = process.env.GITHUB_ACTIONS === 'true' ? '/marry-christmas/' : '/';

export default defineConfig({ base });
