import { useEffect, useState, useRef } from "react";
import { GeoJSON, useMap } from "react-leaflet";
import axios from "axios";
import osmtogeojson from "osmtogeojson";
import L from "leaflet";

import type { MilitaryType, GeoJSONData } from "./constants/military";
import Legend from "./Legend";
import StylePanel from "./StylePanel";
import "./LayerButtons.css";

const MILITARY_TYPES: MilitaryType[] = [
  "barracks",
  "naval_base",
  "airfield",
  "training_area",
  "range",
  "danger_area",
  "bunker",
  "primary",
  "office",
  "shelter",
  "checkpoint",
];

const MILITARY_LABELS: Record<MilitaryType, string> = {
  barracks: "Koszary",
  naval_base: "Baza morska",
  airfield: "Lotnisko wojskowe",
  training_area: "Poligon",
  range: "Strzelnica",
  danger_area: "Strefa zagrożenia",
  bunker: "Bunkier",
  primary: "Punkty szczególne",
  office: "Biura armijne",
  shelter: "Schron",
  checkpoint: "Punkt kontrolny",
};

export default function MilitaryOSMLayer() {
  const [militaryType, setMilitaryType] =
    useState<MilitaryType>("naval_base");
  const [showAll, setShowAll] = useState(false);
  const [useLocalData, setUseLocalData] = useState(true);

  const [data, setData] = useState<GeoJSONData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [styleOptions, setStyleOptions] = useState({
    color: "#ff0000",
    weight: 4,
    opacity: 0.45,
  });

  const layerRef = useRef<L.GeoJSON | null>(null);
  const map = useMap();

  const fetchData = async (type: MilitaryType) => {
    setLoading(true);
    setError(null);
    setData(null);

    try {
      let geojson: GeoJSONData;

      if (useLocalData) {
        let filesToFetch = showAll ? MILITARY_TYPES : [type];

        const responses = await Promise.all(
          filesToFetch.map((t) => axios.get<GeoJSONData>(`/data/${t}.json`))
        );

        // Scalamy wszystkie pliki w jeden GeoJSON
        geojson = {
          type: "FeatureCollection",
          features: responses.flatMap((res) => res.data.features),
        };
      } else {
        // Pobieramy dane z Overpass API
        const typesToFetch = showAll ? MILITARY_TYPES : [type];

        const query = `
          [out:json][timeout:60];
          area["ISO3166-1"="PL"]->.a;
          (
            ${typesToFetch
            .map(
              (t) => `
              way["military"="${t}"](area.a);
              relation["military"="${t}"](area.a);
            `
            )
            .join("")}
          );
          out geom;
        `;

        const requestUrl =
          "https://overpass.kumi.systems/api/interpreter?data=" +
          encodeURIComponent(query);

        console.log("QUERY START\n" + query + "\nQUERY END");

        const res = await axios.get(requestUrl);
        geojson = osmtogeojson(res.data) as GeoJSONData;
      }

      setData(geojson);
    } catch (e) {
      setError("Nie udało się pobrać danych");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(militaryType);
  }, [militaryType, showAll]);

  useEffect(() => {
    if (!data || !layerRef.current) return;
    const bounds = layerRef.current.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { animate: true });
    }
  }, [data, map]);

  const featureCount = data?.features?.length ?? 0;

  return (
    <>
      {loading && <div className="loading-overlay">Ładowanie danych...</div>}
      {error && <div className="error-box">{error}</div>}

      {/* PANEL PRZYCISKÓW WARSTW */}
      <div className="layer-panel">
        <label>
          <input
            type="checkbox"
            checked={useLocalData}
            onChange={(e) => setUseLocalData(e.target.checked)}
          />
          Lokalnie
        </label>
        {MILITARY_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => {
              setShowAll(false);
              setMilitaryType(type);
            }}
            className={`layer-button ${type === militaryType && !showAll ? "active" : ""
              }`}
          >
            {MILITARY_LABELS[type]}
          </button>
        ))}

        <button
          onClick={() => setShowAll(true)}
          className={`layer-button show-all ${showAll ? "active" : ""}`}
        >
          Pokaż wszystkie warstwy
        </button>
      </div>

      {data && (
        <>
          <GeoJSON
            key={showAll ? "all" : militaryType}
            data={data}
            ref={layerRef}
            style={() => ({
              color: styleOptions.color,
              weight: styleOptions.weight,
              opacity: styleOptions.opacity,
              fillColor: styleOptions.color,
              fillOpacity: styleOptions.opacity,
            })}
          />

          <Legend
            label={
              showAll
                ? "Wszystkie typy"
                : MILITARY_LABELS[militaryType]
            }
            count={featureCount}
          />

          <StylePanel
            color={styleOptions.color}
            weight={styleOptions.weight}
            opacity={styleOptions.opacity}
            onChange={setStyleOptions}
            map={map} 
          />
        </>
      )}
    </>
  );
}
