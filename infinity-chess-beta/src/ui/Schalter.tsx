// Beschrifteter Schalter, meist in einem div.block
export const Schalter = ({
  id,
  text,
  klein,
  an,
  setze,
}: {
  id: string;
  text: string;
  klein?: string;
  an: boolean;
  setze(an: boolean): void;
}) => (
  <label className="schalter">
    <span>
      {text}
      {klein && <small>{klein}</small>}
    </span>
    <input type="checkbox" id={id} checked={an} onChange={(e) => setze(e.target.checked)} />
  </label>
);
