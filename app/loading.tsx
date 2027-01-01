export default function Loading() {
  return (
    <section className="section">
      <div className="container">
        <div className="card-grid" aria-busy="true" aria-label="Loading">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      </div>
    </section>
  );
}
