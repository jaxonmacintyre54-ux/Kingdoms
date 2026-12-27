# Kingdoms

A browser-based 3D medieval strategy simulator where AI-controlled kingdoms gather resources, build defenses, recruit troops, and compete for territory.

## Run locally
Open the project through a local web server because JavaScript ES modules require HTTP. For example, run `python -m http.server` in the project folder, then open `http://localhost:8000`.

## Deploy with GitHub Pages
1. Open **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions**.
3. The workflow in `.github/workflows/pages.yml` will deploy the game after a push to `main`.

## Controls
- Left mouse drag: rotate camera
- Right mouse drag: pan camera
- Mouse wheel: zoom
- WASD / arrow keys: move camera
- Use the side panel to pause, change speed, or create a new world.

## Technology
Three.js WebGL renderer, native JavaScript ES modules, and CSS. Three.js is loaded from jsDelivr, so an internet connection is required.

## Project structure
- `index.html` — game shell and HUD
- `styles.css` — interface styling
- `src/main.js` — 3D scene, simulation, camera, economy and AI
