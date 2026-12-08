// Files in public/ are served under Vite's base: "/" on GitHub Pages, "/julius/" on grossero.de.
export const asset = (path) => import.meta.env.BASE_URL + path.replace(/^\//, "");
