import { useEffect, useState, useRef } from "react";
import { GeoJSON, useMap } from "react-leaflet";
import axios from "axios";
import osmtogeojson from "osmtogeojson";
import L from "leaflet";

type MilitaryType =
  | "barracks"
  | "naval_base"
  | "airfield"
  | "training_area"
  | "range"
  | "danger_area"
  | "bunker"
  | "primary"
  | "office"
  | "shelter";

type GeoJSONData = GeoJSON.FeatureCollection;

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
  office: "biura armijne",
  shelter: "schron"

};

export default function MilitaryOSMLayer() {
  const [militaryType, setMilitaryType] =
    useState<MilitaryType>("naval_base");
  const [data, setData] = useState<GeoJSONData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const layerRef = useRef<L.GeoJSON | null>(null);
  const map = useMap();

  const fetchData = async (type: MilitaryType) => {
    setLoading(true);
    setError(null);
    setData(null);

    const query = `
      [out:json][timeout:60];
      area["ISO3166-1"="PL"]->.a;
      (
        way["military"="${type}"](area.a);
        relation["military"="${type}"](area.a);
      );
      out geom;
    `;

    const requestUrl =
      "https://overpass.kumi.systems/api/interpreter?data=" +
      encodeURIComponent(query);

    try {
      const res = await axios.get(requestUrl);
      const geojson = osmtogeojson(res.data) as GeoJSONData;
      setData(geojson);
    } catch (e) {
      setError("Nie udało się pobrać danych");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(militaryType);
  }, [militaryType]);

  useEffect(() => {
    if (!data || !layerRef.current) return;
    const bounds = layerRef.current.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { animate: true });
    }
  }, [data, map]);

  return (
    <>
      {loading && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontSize: "24px",
            fontWeight: "bold",
          }}
        >
          Ładowanie: {MILITARY_LABELS[militaryType]}
        </div>
      )}

      {error && (
        <div
          style={{
            position: "absolute",
            top: "20px",
            right: "20px",
            zIndex: 10000,
            background: "#c62828",
            color: "white",
            padding: "10px",
            borderRadius: "6px",
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          position: "absolute",
          top: "20px",
          left: "20px",
          zIndex: 9999,
          background: "rgba(255,255,255,0.9)",
          padding: "10px",
          borderRadius: "8px",
          boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
          width: "80vw",
        }}
      >
        {MILITARY_TYPES.map((type) => (
          <button
            key={type}
            onClick={() => setMilitaryType(type)}
            style={{
              margin: "4px",
              padding: "6px 10px",
              borderRadius: "6px",
              border: "1px solid #555",
              background: type === militaryType ? "#c62828" : "#eee",
              color: type === militaryType ? "#fff" : "#000",
              cursor: "pointer",
            }}
          >
            {MILITARY_LABELS[type]}
          </button>
        ))}
      </div>

      {data && (
        <GeoJSON
          key={militaryType}
          data={data}
          ref={layerRef}
          style={() => ({
            color: "#ff0000",
            weight: 4,
            opacity: 1,
            fillColor: "#ff0000",
            fillOpacity: 0.45,
          })}
        />
      )}
    </>
  );
}
