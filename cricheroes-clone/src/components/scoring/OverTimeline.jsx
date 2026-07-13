export default function OverTimeline({ balls = [] }) {
  const dotClass = (b) => {
    if (b === 'W') return 'ball-dot ball-wicket';
    if (b === '4' || b === '6') return 'ball-dot ball-boundary';
    if (b === '0') return 'ball-dot ball-dot';
    return 'ball-dot';
  };
  return (
    <div className="over-timeline">
      {balls.map((b, i) => (
        <span key={i} className={dotClass(b)}>{b}</span>
      ))}
    </div>
  );
}
