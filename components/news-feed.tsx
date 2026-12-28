
'use client';

import { useMemo, useState } from 'react';

import {
  ArrowUpRight,
  Clock3,
  Search,
  BookOpen,
  FileText,
} from 'lucide-react';

import {
  CATEGORIES,
  formatTime,
  type Story,
} from '@/lib/news-shared';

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

  return stories
    .filter((story) => {
      return (
        !q ||
        `${story.title} ${story.summary} ${story.source}`
          .toLowerCase()
          .includes(q)
      );
    })
    .sort((a, b) => {
      // AI summaries always appear first.
      const aiA = a.summaryType === 'summary' ? 1 : 0;
      const aiB = b.summaryType === 'summary' ? 1 : 0;

      if (aiA !== aiB) {
        return aiB - aiA;
      }

      // Within each group, newest stories come first.
      return (
        Date.parse(b.publishedAt) -
        Date.parse(a.publishedAt)
      );
    });
}, [stories, query]);


  const heading = category
    ? `${
        CATEGORIES.find((c) => c.slug === category)?.name ||
        'Latest'
      } news`
    : 'Top stories';

  return (
    <>
      {/* Search and page heading */}

      <div className="feed-toolbar">
        <div>
          <span className="eyebrow">
            FRESH FROM INDIA
          </span>

          <h2 className="feed-title">
            {heading}
          </h2>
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

      {/* Categories */}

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
            className={
              category === item.slug ? 'active' : ''
            }
          >
            {item.name}
          </a>
        ))}
      </div>

      {/* News cards */}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No stories found</h3>

          <p>
            Try searching with another keyword.
          </p>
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
              {/* News image */}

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

                {/* Card header */}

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

                {/* Headline */}

                <h3>{story.title}</h3>

                {/* News summary */}

                {story.summary ? (
                  <div
                    className={`story-summary-box ${
                      story.summaryType
                    }`}
                  >
                    <div className="story-summary-heading">

                      {story.summaryType === 'summary' ? (
                        <BookOpen size={15} />
                      ) : (
                        <FileText size={15} />
                      )}

                      <span>
                        {story.summaryType === 'summary'
                          ? 'AI Quick Summary'
                          : 'Story Preview'}
                      </span>

                    </div>

                    <p>{story.summary}</p>

                    {story.summaryType === 'preview' && (
                      <span className="preview-note">
                      
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="story-no-summary">
                    Open the original publisher report
                    for more information.
                  </p>
                )}

                {/* Publisher and publication date */}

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

      {/* Disclaimer */}

      <p className="feed-disclaimer">
        AI Quick Summaries are generated from available publisher
        article content. Story Previews use the available RSS excerpts.
        Summaries are intended to help you understand the main points.
        Read the original publisher report for complete coverage.
      </p>
    </>
  );
}

