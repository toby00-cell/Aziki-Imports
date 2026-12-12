import { useEffect, useMemo, useState } from "react";
import { geoMercator, geoNaturalEarth1, geoPath, type GeoProjection } from "d3-geo";
import { feature } from "topojson-client";
import type { VisitorReport } from "@/services/api";

type Shapes = { type: "FeatureCollection"; features: { type: "Feature"; id?: string | number; geometry: any; properties: any }[] };

const W = 640;
const NIGERIA_BOX = { type: "Feature", properties: {}, geometry: { type: "MultiPoint", coordinates: [[2.4, 3.9], [15.0, 14.2]] } } as const;

/** Where visitors come from. Land is drawn from a small bundled atlas; each dot is a town, sized by visitors. */
export function VisitorMap({ places, view }: { places: VisitorReport["places"]; view: "nigeria" | "world" }) {
  const [land, setLand] = useState<Shapes | null>(null);
  const [failed, setFailed] = useState(false);
  const [tip, setTip] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    import("world-atlas/countries-110m.json")
      .then((m: any) => {
        const topo = m.default ?? m;
        if (live) setLand(feature(topo, topo.objects.countries) as unknown as Shapes);
      })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
  }, []);

  const H = view === "nigeria" ? 520 : 340;
  const projection: GeoProjection = useMemo(() => {
    if (view === "nigeria") return geoMercator().fitExtent([[8, 8], [W - 8, H - 8]], NIGERIA_BOX as any);
    return geoNaturalEarth1().fitExtent([[4, 4], [W - 4, H - 4]], { type: "Sphere" } as any);
  }, [view, H]);
  const path = useMemo(() => geoPath(projection), [projection]);

  const shown = view === "nigeria" ? places.filter(p => p.country === "NG") : places;
  const max = Math.max(1, ...shown.map(p => p.visitors));
  const radius = (n: number) => 5 + 15 * Math.sqrt(n / max);

  if (failed) return <div className="grid h-48 place-items-center rounded-xl border bg-card text-sm text-on-surface-variant">The map could not load. The lists below still work.</div>;

  return (
    <div className="relative overflow-hidden rounded-xl border bg-ink">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={view === "nigeria" ? "Map of Nigeria with visitor locations" : "World map with visitor locations"} className="block h-auto w-full">
        {land?.features.map((f, i) => (
          <path key={i} d={path(f as any) ?? ""} className={String(f.id) === "566" ? "fill-white/20" : "fill-white/10"} stroke="rgba(255,255,255,.28)" strokeWidth={0.6} />
        ))}
        {shown.map((p, i) => {
          const xy = projection([p.lng, p.lat]);
          if (!xy) return null;
          const label = `${[p.city, p.region].filter(Boolean).join(", ") || p.country}: ${p.visitors} ${p.visitors === 1 ? "visit" : "visits"}`;
          return (
            <g key={i} transform={`translate(${xy[0]},${xy[1]})`} onMouseEnter={() => setTip(label)} onMouseLeave={() => setTip(null)} onClick={() => setTip(label)}>
              <circle r={radius(p.visitors)} fill="#FFC107" fillOpacity={0.35} />
              <circle r={Math.max(3, radius(p.visitors) / 3)} fill="#FFC107" stroke="#1a1d21" strokeWidth={1}><title>{label}</title></circle>
            </g>
          );
        })}
      </svg>
      <div className="hazard" />
      <div className="min-h-9 px-4 py-2 text-xs text-ink-foreground/80" aria-live="polite">
        {tip ?? (shown.length === 0 ? "No located visits in this period yet." : "Tap a dot to see the town.")}
      </div>
    </div>
  );
}
