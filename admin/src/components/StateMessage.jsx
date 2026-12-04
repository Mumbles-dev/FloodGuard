// Consistent loading / error / empty feedback for data-driven sections.
export default function StateMessage({ loading, error, empty, emptyText, onRetry }) {
  if (loading) return <div className="state-message">Loading…</div>;
  if (error) {
    return (
      <div className="state-message state-message-error" role="alert">
        <span>{error}</span>
        {onRetry && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onRetry()}>
            Try again
          </button>
        )}
      </div>
    );
  }
  if (empty) return <div className="state-message">{emptyText}</div>;
  return null;
}