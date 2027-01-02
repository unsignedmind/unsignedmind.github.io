// Ein Wert aus wenigen, nebeneinander als Knöpfe
export const Umschalter = <T extends string | number>({
  id,
  text,
  werte,
  wert,
  waehle,
}: {
  id: string;
  text: string; // für Screenreader
  werte: readonly (readonly [T, string])[];
  wert: T;
  waehle: (wert: T) => void;
}) => (
  <div className="seg umschalter" id={id} role="group" aria-label={text}>
    {werte.map(([w, name]) => (
      <button
        key={w}
        type="button"
        data-wert={w}
        aria-pressed={w === wert}
        onClick={() => waehle(w)}
      >
        {name}
      </button>
    ))}
  </div>
);
