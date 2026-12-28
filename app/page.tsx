import { getNews } from '@/lib/news';
import NewsFeed from '@/components/news-feed';

export const revalidate = 7200;

export default async function Home() {
  const stories = await getNews();

  const now = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());

  return (
    <>
      <section className="brief-intro">
        <div className="wrap brief-intro-inner">
          <div>
            <span className="eyebrow">
              THE BHARATBRIEF DAILY
            </span>

            <h1>
              Stay informed.
              <br />
              <em>Stay ahead.</em>
            </h1>

            <p>
              Important stories from India and around the world,
              without the unnecessary noise.
            </p>
          </div>

          <div className="edition-note">
            <span className="edition-dot" />
            UPDATED EVERY 2 HOURS
            <small>{now}</small>
          </div>
        </div>
      </section>

      <main className="wrap latest-section" id="latest">
        <NewsFeed stories={stories} />
      </main>
    </>
  );
}