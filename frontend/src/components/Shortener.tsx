import { FormEvent, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'https://snaplink-iskj.onrender.com';

const Shortener = () => {
  const [longUrl, setLongUrl] = useState('');
  const [shortUrl, setShortUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setShortUrl('');
    setCopied(false);
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/shorten`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ originalUrl: longUrl }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) setShortUrl(data.shortUrl);
      else if (response.status === 429) setError('Too many links at once. Wait a minute and try again.');
      else setError(data.error ?? 'Something went wrong. Try again.');
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
    } catch {
      setError("Couldn't copy. Select the link and copy it yourself.");
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit}>
        <label htmlFor="long-url" className="block text-sm font-medium mb-2">
          Long link
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="long-url"
            type="text"
            inputMode="url"
            autoComplete="off"
            required
            value={longUrl}
            onChange={(e) => setLongUrl(e.target.value)}
            placeholder="https://example.com/a/very/long/path"
            aria-describedby="message"
            className="flex-1 min-w-0 rounded-md border border-stone-300 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
          <button
            disabled={loading}
            className="rounded-md bg-emerald-800 px-6 py-3 font-medium text-white hover:bg-emerald-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2 disabled:opacity-60"
          >
            {loading ? 'Shortening…' : 'Shorten'}
          </button>
        </div>
      </form>

      <div id="message" aria-live="polite" className="mt-6 min-h-[4.5rem]">
        {error && <p className="text-red-700">{error}</p>}
        {shortUrl && (
          <div className="flex items-center gap-3 rounded-md border border-stone-300 bg-white p-4">
            <a href={shortUrl} target="_blank" rel="noreferrer" className="flex-1 min-w-0 break-all font-mono text-sm text-emerald-800">
              {shortUrl}
            </a>
            <button onClick={copy} className="shrink-0 rounded-md border border-stone-300 px-3 py-2 text-sm font-medium hover:bg-stone-100">
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default Shortener;
