const responseCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

export const fetchJson = async (url) => {
  const now = Date.now();
  const cached = responseCache.get(url);

  if (cached?.data && now - cached.time < CACHE_TTL) {
    return cached.data;
  }

  if (cached?.promise) {
    return cached.promise;
  }

  const promise = fetch(url)
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }
      const data = await response.json();
      responseCache.set(url, { data, time: Date.now() });
      return data;
    })
    .catch((error) => {
      responseCache.delete(url);
      throw error;
    });

  responseCache.set(url, { ...(cached || {}), promise });
  return promise;
};
