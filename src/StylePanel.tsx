<h1>TEST</h1>
import "./StylePanel.css";
import L from "leaflet";
type Props = {
  color: string;
  weight: number;
  opacity: number;
  onChange: (style: { color: string; weight: number; opacity: number }) => void;
  map: L.Map;
};

export default function StylePanel({ color, weight, opacity, onChange, map }: Props) {
  return (
    <div
  className="style-panel"
  onMouseDown={(e) => {
    e.stopPropagation();       // zatrzymuje zdarzenie dla Leaflet
    map.dragging.disable();    // wyłącza przesuwanie mapy
  }}
  onMouseUp={(e) => {
    e.stopPropagation();
    map.dragging.enable();     // przy puszczeniu przywraca mapę
  }}
  onClick={(e) => e.stopPropagation()} // zapobiega przypadkowym kliknięciom
>
      
      <h4>Styl warstwy</h4>

      <div className="control-group">
        <span className="label">Kolor:</span>
        <input
          type="color"
          value={color}
          onChange={(e) => onChange({ color: e.target.value, weight, opacity })}
        />
      </div>

      <div className="control-group">
        <span className="label">Grubość linii: {weight}</span>
        <input
          type="range"
          min={1}
          max={10}
          value={weight}
          onChange={(e) =>
            onChange({ color, weight: Number(e.target.value), opacity })
          }
        />
      </div>

      <div className="control-group">
        <span className="label">Przezroczystość: {opacity}</span>
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.1}
          value={opacity}
          onChange={(e) =>
            onChange({ color, weight, opacity: Number(e.target.value) })
          }
        />
      </div>
    </div>
  );
}
