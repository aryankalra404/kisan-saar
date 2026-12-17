// Projects India's state boundaries (DataMeet, CC BY 4.0) into SVG paths once, at build time.
// Planar projection (x = lon·cos 23°, y = −lat): fine at India's scale, and unlike d3's spherical
// projections it doesn't depend on the polygons' winding order.
import { readFileSync, writeFileSync } from "node:fs";
import { geoPath, geoTransform } from "d3-geo";

const geo = JSON.parse(readFileSync(new URL("./india_states.geojson", import.meta.url)));
const W = 600;
const k = Math.cos((23 * Math.PI) / 180);
const flat = (lon, lat) => [lon * k, -lat];

let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
const walk = (c) =>
  typeof c[0] === "number"
    ? (() => {
        const [x, y] = flat(c[0], c[1]);
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      })()
    : c.forEach(walk);
geo.features.forEach((f) => walk(f.geometry.coordinates));

const s = W / (x1 - x0);
const H = Math.ceil((y1 - y0) * s);
const projection = geoTransform({
  point(lon, lat) {
    const [x, y] = flat(lon, lat);
    this.stream.point((x - x0) * s, (y - y0) * s);
  },
});
const path = geoPath(projection);
const r = (d) => d.replace(/\d+\.\d+/g, (n) => (+n).toFixed(1));
const states = geo.features.map((f) => ({ name: f.properties.ST_NM, d: r(path(f)) }));
writeFileSync(new URL("../public/data/india.json", import.meta.url), JSON.stringify({ width: W, height: H, states }));
console.log(`india.json: ${states.length} states, ${W}x${H}`);
