// One codebase, two targets:
//  - full portal (default): served by the Cloudflare Worker at the domain root, with the STLFormosa model platform;
//  - information only: GitHub Pages under /taiwan-3d-printing (PUBLIC_MODELS=0, set in the deploy workflow).
export const SITE_URL = process.env.SITE_URL || 'https://taiwan-3d-printing.example';
export const BASE_PATH = process.env.BASE_PATH || '/';
export const MODELS_ENABLED = process.env.PUBLIC_MODELS !== '0';
