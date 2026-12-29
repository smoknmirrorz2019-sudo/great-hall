import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CloudFog, ExternalLink, RefreshCw, Eye, Sparkles } from 'lucide-react';

// "Palor Tricks n Smoke Screens"(TM): the Dirttt Nap News desk for stories one side of the
// political spectrum covers far more than the other. Stories live in a separate static file
// (palor-tricks.json, next to this page) so the daily update is one file push, no rebuild.
const DATA_URL = './palor-tricks.json';

const LEAN_STYLE = {
  left: { bar: 'bg-blue-600', chip: 'bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-50', word: 'Left' },
  center: { bar: 'bg-gray-300 dark:bg-gray-500', chip: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100', word: 'Center' },
  right: { bar: 'bg-orange-500', chip: 'bg-orange-100 text-orange-800 dark:bg-orange-800 dark:text-orange-50', word: 'Right' }
};

const leanKey = (lean = '') => {
  const l = lean.toLowerCase();
  if (l.includes('left')) return 'left';
  if (l.includes('right')) return 'right';
  if (l.includes('center') || l.includes('centre')) return 'center';
  return 'other';
};

const fmtUpdated = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const s = d.toLocaleString('en-US', {
    timeZone: 'America/Chicago', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true
  });
  return `${s} CT`;
};

const fmtDate = (ymd) => {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
};

const CoverageBar = ({ counts, gap }) => {
  const c = { left: +counts?.left || 0, center: +counts?.center || 0, right: +counts?.right || 0 };
  const total = c.left + c.center + c.right;
  const under = gap === 'left' ? 'right' : 'left';
  return (
    <div className="mt-4">
      <div className="flex w-full h-5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-700" role="img"
        aria-label={`Coverage sample: ${c.left} left, ${c.center} center, ${c.right} right`}>
        {['left', 'center', 'right'].map((k) => (c[k] > 0 && total > 0) ? (
          <div key={k} className={LEAN_STYLE[k].bar} style={{ width: `${(c[k] / total) * 100}%` }} />
        ) : null)}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-base font-semibold">
        <span className="text-blue-700 dark:text-blue-200">Left {c.left}</span>
        <span className="text-gray-600 dark:text-gray-300">Center {c.center}</span>
        <span className="text-orange-700 dark:text-orange-300">Right {c.right}</span>
      </div>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
        Sample of {total} rated outlets. {LEAN_STYLE[under].word}-leaning outlets: {c[under]} of {total}.
      </p>
    </div>
  );
};

const StoryCard = ({ story }) => {
  const isLeft = story.lean_gap === 'left';
  return (
    <article className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-md p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${isLeft ? LEAN_STYLE.left.chip : LEAN_STYLE.right.chip}`}>
          {isLeft ? 'Mostly covered by the Left' : 'Mostly covered by the Right'}
        </span>
        <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{fmtDate(story.date)}</span>
      </div>
      <h3 className="mt-3 text-2xl sm:text-3xl font-extrabold leading-tight text-gray-900 dark:text-white">{story.headline}</h3>
      <CoverageBar counts={story.counts} gap={story.lean_gap} />
      <p className="mt-5 text-lg leading-relaxed text-gray-800 dark:text-gray-100">{story.summary}</p>

      {story.smoke_screen ? (
        <section className="mt-5 rounded-xl bg-yellow-50 dark:bg-gray-700 border-l-8 border-yellow-500 p-4 sm:p-5">
          <h4 className="flex items-center gap-2 text-xl font-extrabold text-gray-900 dark:text-yellow-200">
            <CloudFog size={24} className="text-yellow-600 dark:text-yellow-300 shrink-0" /> The Smoke Screen
          </h4>
          <p className="text-xs font-bold tracking-widest uppercase text-yellow-800 dark:text-yellow-300 mt-1">Analysis: the angle under-covered</p>
          <p className="mt-2 text-lg leading-relaxed text-gray-800 dark:text-gray-100">{story.smoke_screen}</p>
        </section>
      ) : null}

      {story.spirit ? (
        <section className="mt-4 rounded-xl bg-sky-50 dark:bg-gray-700 border-l-8 border-sky-500 p-4 sm:p-5">
          <h4 className="flex items-center gap-2 text-xl font-extrabold text-gray-900 dark:text-sky-200">
            <Sparkles size={24} className="text-sky-700 dark:text-sky-300 shrink-0" /> The Spirit Behind It
          </h4>
          <p className="text-xs font-bold tracking-widest uppercase text-sky-800 dark:text-sky-300 mt-1">Spiritual &amp; Metaphysical Implications · Dirttt Nap News commentary</p>
          <p className="mt-2 text-lg leading-relaxed text-gray-800 dark:text-gray-100 italic">{story.spirit}</p>
        </section>
      ) : null}

      {Array.isArray(story.sources) && story.sources.length ? (
        <section className="mt-5">
          <h4 className="text-lg font-extrabold text-gray-900 dark:text-white">Sources</h4>
          <ul className="mt-2 space-y-3">
            {story.sources.map((s, i) => {
              const k = leanKey(s.lean);
              const chip = LEAN_STYLE[k]?.chip || 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-50';
              return (
                <li key={i}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer"
                    className="block rounded-xl border border-gray-200 dark:border-gray-600 p-3 hover:bg-blue-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-blue-700 dark:text-blue-200 text-base">{s.outlet}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${chip}`}>{s.lean}</span>
                      <ExternalLink size={16} className="text-gray-500 dark:text-gray-300" aria-hidden="true" />
                    </span>
                    <span className="block mt-1 text-base text-gray-800 dark:text-gray-100">{s.title}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </article>
  );
};

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'left', label: 'Covered mostly by Left' },
  { key: 'right', label: 'Covered mostly by Right' }
];

const PalorTricks = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${DATA_URL}?v=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (!json || !Array.isArray(json.stories)) throw new Error('bad data');
      setData(json);
    } catch (e) {
      setError("Today's desk didn't load. Check your connection and tap Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const stories = useMemo(() => (data?.stories || []).filter((s) => filter === 'all' || s.lean_gap === filter), [data, filter]);
  const countFor = (k) => (data?.stories || []).filter((s) => k === 'all' || s.lean_gap === k).length;

  return (
    <div className="p-4 sm:p-6 lg:p-8" id="palor-tricks">
      <header className="rounded-2xl bg-gradient-to-br from-blue-700 to-blue-900 text-white p-5 sm:p-8 shadow-lg">
        <p className="text-xs sm:text-sm font-bold tracking-widest text-yellow-300">DIRTTT NAP NEWS · WDNR 66.6 FM · DIRTTT NAP RADIO</p>
        <h2 className="mt-2 text-3xl sm:text-5xl font-extrabold leading-tight">
          Palor Tricks n <span className="whitespace-nowrap">Smoke Screens<sup className="text-lg sm:text-2xl align-super">™</sup></span>
        </h2>
        <p className="mt-3 text-lg sm:text-2xl font-semibold text-orange-200">
          We don't just scratch the surface, we shine light on the dark implications of this Day and Age.
        </p>
        <p className="mt-3 text-base sm:text-lg text-blue-50 leading-relaxed">
          Stories one side of the political spectrum covers far more than the other. Each one shows the coverage split,
          The Smoke Screen (the angle under-covered), and The Spirit Behind It: Dirttt Nap News commentary on the spiritual
          and metaphysical implications.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-base font-semibold">
            <Eye size={18} className="text-yellow-300" />
            {data?.updated_at ? `Updated ${fmtUpdated(data.updated_at)}` : (loading ? 'Loading…' : 'Update time unavailable')}
          </span>
          <button onClick={load} className="inline-flex items-center gap-2 rounded-full bg-yellow-400 text-blue-900 px-4 py-2 text-base font-bold hover:bg-yellow-300 focus:outline-none focus:ring-2 focus:ring-white" aria-label="Refresh stories">
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
        <p className="mt-3 text-xs text-blue-100">A SmoknMirrorz A.C.T. outlet.</p>
      </header>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter stories">
        {FILTERS.map((f) => (
          <button key={f.key} role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}
            className={`px-4 py-3 rounded-full text-base sm:text-lg font-bold border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500
              ${filter === f.key
                ? (f.key === 'right' ? 'bg-orange-500 border-orange-500 text-white' : 'bg-blue-600 border-blue-600 text-white')
                : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-blue-50 dark:hover:bg-gray-700'}`}>
            {f.label}{data ? ` (${countFor(f.key)})` : ''}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-6">
        {loading && !data ? (
          <p className="text-lg text-gray-700 dark:text-gray-200">Loading today's desk…</p>
        ) : null}
        {error ? (
          <div className="rounded-xl bg-orange-50 dark:bg-gray-700 border border-orange-300 p-4">
            <p className="text-lg text-gray-900 dark:text-gray-100">{error}</p>
            <button onClick={load} className="mt-3 px-4 py-2 rounded-full bg-blue-600 text-white font-bold">Try again</button>
          </div>
        ) : null}
        {data && !stories.length ? (
          <p className="text-lg text-gray-700 dark:text-gray-200">No stories in this filter today.</p>
        ) : null}
        {stories.map((s) => <StoryCard key={s.id} story={s} />)}
      </div>

      <footer className="mt-8 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-5 text-base leading-relaxed text-gray-700 dark:text-gray-300">
        <h4 className="text-lg font-extrabold text-gray-900 dark:text-white">How this desk works</h4>
        <p className="mt-2">
          <strong>Lean labels</strong> follow the AllSides Media Bias Ratings (allsides.com/media-bias/ratings) for outlets AllSides rates.
          For outlets it does not rate, mostly international, local and faith-based outlets, we use the rating shown by the news aggregator
          where we found the story. "Primary source" marks an official document, not a news outlet.
        </p>
        <p className="mt-2">
          <strong>Coverage counts</strong> are a sample of rated outlets we found carrying each story, compiled from news-aggregator
          source listings and our own searches. They are not exhaustive and do not count every outlet that ran the story.
        </p>
        <p className="mt-2">
          <strong>Headlines and summaries</strong> are written by Dirttt Nap News in neutral language. <strong>The Smoke Screen</strong> is
          labelled analysis based on the linked reporting. <strong>The Spirit Behind It</strong> is Dirttt Nap News commentary and
          makes no factual claims beyond the sourced facts.
        </p>
        {data?.method ? <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{data.method}</p> : null}
      </footer>
    </div>
  );
};

export default PalorTricks;
