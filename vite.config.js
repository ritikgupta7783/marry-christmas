import { defineConfig } from 'vite';
const base = process.env.GITHUB_ACTIONS === 'true' ? '/marry-christmas/' : '/';
export default defineConfig({ base });