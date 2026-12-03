type SnowCapProps = {
  small?: boolean;
};

// Snow resting on the top edge of a panel. The layer is clipped to the exact
// width of the card, so its ends are straight and flush with the card edges.
export default function SnowCap({ small = false }: SnowCapProps) {
  return (
    <div className={`snow-cap${small ? ' snow-cap-sm' : ''}`} aria-hidden="true">
      <span className="snow-bump snow-bump-a" />
      <span className="snow-bump snow-bump-b" />
      <span className="snow-bump snow-bump-c" />
      {!small && <span className="snow-bump snow-bump-d" />}
    </div>
  );
}
