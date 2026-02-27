/**
 * Renders a recognizable world map using Natural Earth 110m TopoJSON.
 * Supports multiple map containers on the page (e.g. dashboard-staff, consular-intelligence).
 */
import { geoPath, geoEquirectangular } from "https://cdn.jsdelivr.net/npm/d3-geo@3/+esm";
import * as topojson from "https://cdn.jsdelivr.net/npm/topojson-client@3/+esm";

const TOPOJSON_URL = "/consular-intelligence/assets/world-110m.json";
const gradients = ["landGradY", "landGradO", "landGradR"];

function parseViewBox(svg) {
  const vb = svg.getAttribute("viewBox");
  if (vb) {
    const [,, w, h] = vb.split(/\s+/).map(Number);
    if (w && h) return { width: w, height: h };
  }
  const w = parseInt(svg.getAttribute("width"), 10) || 960;
  const h = parseInt(svg.getAttribute("height"), 10) || 500;
  return { width: w, height: h };
}

async function initMapFor(container) {
  const svg = container.closest("svg");
  if (!svg) return;
  const { width: WIDTH, height: HEIGHT } = parseViewBox(svg);

  try {
    const res = await fetch(TOPOJSON_URL);
    const world = await res.json();

    const projection = geoEquirectangular()
      .scale(WIDTH / (2 * Math.PI))
      .translate([WIDTH / 2, HEIGHT / 2]);

    const path = geoPath().projection(projection);
    const countries = topojson.feature(world, world.objects.countries);

    container.querySelectorAll("path").forEach((p) => p.remove());

    countries.features.forEach((feature, i) => {
      const d = path(feature);
      if (!d) return;
      const pathEl = document.createElementNS("http://www.w3.org/2000/svg", "path");
      pathEl.setAttribute("d", d);
      pathEl.setAttribute("fill", `url(#${gradients[i % gradients.length]})`);
      pathEl.setAttribute("filter", "url(#mapShadow)");
      container.appendChild(pathEl);
    });
  } catch (err) {
    console.error("Failed to load world map:", err);
    container.innerHTML = '<text x="50%" y="50%" text-anchor="middle" fill="#94a3b8" font-size="14">Map loading...</text>';
  }
}

function initAllMaps() {
  document.querySelectorAll(".world-map-paths").forEach(initMapFor);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAllMaps);
} else {
  initAllMaps();
}
