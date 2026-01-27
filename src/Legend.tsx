import "./Legend.css";

type Props = {
  label: string;
  count: number;
};

export default function Legend({ label, count }: Props) {
  return (
    <div className="legend">
      <h4>Legenda</h4>
      <div className="legend-row">
        <span>Aktualny typ:</span>
        <strong>{label}</strong>
      </div>
      <div className="legend-row">
        <span>Liczba obiektów:</span>
        <strong>{count}</strong>
      </div>
    </div>
  );
}
