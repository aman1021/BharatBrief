
'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight, Clock3, Search } from 'lucide-react';
import { CATEGORIES, formatTime, type Story } from '@/lib/news';

export default function NewsFeed({
  stories,
  category,
}: {
  stories: Story[];
  category?: string;
}) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return stories.filter((story) => {
      const matchesSearch =
        !q ||
        `${story.title} ${story.summary} ${story.source}`
          .toLowerCase()
          .includes(q);

      return matchesSearch;
    });
  }, [stories, query]);

  const heading = category
    ? `${CATEGORIES.find((c) => c.slug === category)?.name || 'Latest'} news`
    : 'Top stories';

  return (
    <>
      {/* Search and page heading */}
      <div className="feed-toolbar">
        <div>
          <span className="eyebrow">FRESH FROM INDIA</span>
          <h2 className="feed-title">{heading}</h2>
        </div>

        <label className="search-box">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stories..."
            aria-label="Search news"
          />
        </label>
      </div>

      {/* Categories section */}
      <div className="section-heading compact-heading">
        <h2>Top stories</h2>

        <span className="story-count">
          {filtered.length} STORIES
        </span>
      </div>

      <div className="category-filters">
        <a
          href="/"
          className={!category ? 'active' : ''}
        >
          All
        </a>

        {CATEGORIES.map((item) => (
          <a
            key={item.slug}
            href={`/category/${item.slug}`}
            className={category === item.slug ? 'active' : ''}
          >
            {item.name}
          </a>
        ))}
      </div>

      {/* News cards */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No stories found</h3>
          <p>Try searching with another keyword.</p>
        </div>
      ) : (
        <div className="story-grid">
          {filtered.map((story, index) => (
            <a
              className="story-card"
              key={story.id}
              href={story.link}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Read full article: ${story.title}`}
            >
              {story.image && (
                <div className="story-image-wrap">
                  <img
                    className="story-image"
                    src={story.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              <div className="story-card-body">
                <div className="card-top">
                  <span className="category-tag">
                    {CATEGORIES.find(
                      (c) => c.slug === story.category
                    )?.name || 'News'}
                  </span>

                  <span className="card-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>

                <h3>{story.title}</h3>

                <p>
                  {story.summary ||
                    'Read the original publisher report for more details.'}
                </p>

                <div className="card-bottom">
                  <span className="card-source">
                    <span>{story.source}</span>

                    <span>
                      <Clock3 size={12} />
                      {formatTime(story.publishedAt)} IST
                    </span>
                  </span>

                  <span className="card-read">
                    Read story
                    <ArrowUpRight size={15} />
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>
      )}

      <p className="feed-disclaimer">
        News headlines and excerpts are sourced from publishers.
        Read the original reports for complete coverage.
      </p>
    </>
  );
}
