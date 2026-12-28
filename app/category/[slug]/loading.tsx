export default function CategoryLoading() {
  return (
    <section
      className="wrap static-page category-page category-loading"
      aria-busy="true"
      aria-label="Loading category news"
    >
      {/* Category heading */}
      <div className="shimmer-block shimmer-eyebrow" />

      <div className="shimmer-title">
        <div className="shimmer-block shimmer-title-one" />
        <div className="shimmer-block shimmer-title-two" />
      </div>

      <div className="shimmer-block shimmer-lede" />

      {/* Feed toolbar */}
      <div className="feed-toolbar skeleton-toolbar">
        <div>
          <div className="shimmer-block shimmer-label" />
          <div className="shimmer-block shimmer-heading" />
        </div>

        <div className="shimmer-block shimmer-search" />
      </div>

      {/* Section heading */}
      <div className="section-heading compact-heading skeleton-heading">
        <div className="shimmer-block shimmer-section-title" />
        <div className="shimmer-block shimmer-count" />
      </div>

      {/* Category navigation */}
      <div className="category-filters skeleton-filters">
        {Array.from({ length: 7 }).map((_, index) => (
          <div
            key={index}
            className="shimmer-block shimmer-pill"
          />
        ))}
      </div>

      {/* Story card skeletons */}
      <div className="story-grid skeleton-grid">
        {Array.from({ length: 6 }).map((_, index) => (
          <article className="skeleton-card" key={index}>
            <div className="shimmer-block skeleton-image" />

            <div className="skeleton-card-body">
              <div className="skeleton-card-top">
                <div className="shimmer-block skeleton-category" />
                <div className="shimmer-block skeleton-number" />
              </div>

              <div className="skeleton-title-lines">
                <div className="shimmer-block" />
                <div className="shimmer-block" />
                <div className="shimmer-block short-line" />
              </div>

              <div className="skeleton-summary">
                <div className="shimmer-block summary-line" />
                <div className="shimmer-block summary-line" />
                <div className="shimmer-block summary-line short-line" />
              </div>

              <div className="skeleton-card-footer">
                <div className="shimmer-block footer-line" />
                <div className="shimmer-block footer-line footer-short" />
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}