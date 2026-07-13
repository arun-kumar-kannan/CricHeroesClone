const RUNS = [0, 1, 2, 3, 4, 5, 6];
const EXTRAS = ['Wide', 'No ball', 'Bye', 'Leg bye'];

export default function ScoringPad({ onRun, onExtra, onWicket, onUndo }) {
  return (
    <div className="scoring-pad">
      <div className="scoring-pad-row">
        {RUNS.map((r) => (
          <button key={r} className={`pad-btn pad-run ${r === 4 || r === 6 ? 'pad-run-boundary' : ''}`} onClick={() => onRun(r)}>
            {r}
          </button>
        ))}
      </div>
      <div className="scoring-pad-row">
        {EXTRAS.map((ex) => (
          <button key={ex} className="pad-btn pad-extra" onClick={() => onExtra(ex)}>
            {ex}
          </button>
        ))}
      </div>
      <div className="scoring-pad-row">
        <button className="pad-btn pad-wicket" onClick={onWicket}>Wicket</button>
        <button className="pad-btn pad-undo" onClick={onUndo}>Undo last ball</button>
      </div>
    </div>
  );
}
