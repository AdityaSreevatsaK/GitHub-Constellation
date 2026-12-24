/**
 * Official GitHub GraphQL contribution-calendar collector.
 * Unlike contract v1, contributionCount is not a fabricated commit event.
 * The values represent only what this authenticated API request exposes.
 */
const DAY = 86_400_000;
const levels = new Set(['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const loginPattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

export function dateMillis(date) {
  if (typeof date !== 'string' || !datePattern.test(date)) throw Error('Expected an ISO calendar date');
  const stamp = Date.parse(date + 'T00:00:00Z');
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== date) throw Error('Invalid calendar date');
  return stamp;
}
const iso = timestamp => new Date(timestamp).toISOString().slice(0, 10);
const addDays = (date, delta) => iso(dateMillis(date) + delta * DAY);

export function calendarWindow(asOf) {
  const end = dateMillis(asOf);
  const start = end - (52 * 7 + new Date(end).getUTCDay()) * DAY;
  return {start: iso(start), end: asOf, expectedDays: Math.round((end - start) / DAY) + 1};
}

const LEADING_DAYS = 14;
// 52 whole weeks: under GitHub's one-year maximum and shorter than the 365-371 day window.
const LONG_RANGE_DAYS = 52 * 7;

/**
 * Two GraphQL windows, each under one year, that together cover all 365-371 visible days.
 * from/to is the requested range; acceptFrom/acceptTo is the slice whose days are kept.
 * Published data suggests GitHub grades contributionLevel relative to the requested range,
 * so the leading days are requested within a long range, not graded on a 14-day scale.
 */
export function queryWindows(asOf) {
  const {start, end} = calendarWindow(asOf);
  const longEnd = addDays(start, LONG_RANGE_DAYS - 1);
  const leadingEnd = addDays(start, LEADING_DAYS - 1);
  const remainderStart = addDays(start, LEADING_DAYS);
  if (dateMillis(longEnd) > dateMillis(end)) throw Error('Invalid contribution window');
  return [
    {from: start, to: longEnd, acceptFrom: start, acceptTo: leadingEnd},
    {from: remainderStart, to: end, acceptFrom: remainderStart, acceptTo: end},
  ];
}

const QUERY = [
  'query ConstellationCalendar($login: String!, $from: DateTime!, $to: DateTime!) {',
  '  user(login: $login) {',
  '    login',
  '    contributionsCollection(from: $from, to: $to) {',
  '      contributionCalendar {',
  '        totalContributions',
  '        weeks { firstDay contributionDays { date weekday contributionCount contributionLevel } }',
  '      }',
  '    }',
  '  }',
  '}',
].join('\n');

function validateLogin(login) {
  if (typeof login !== 'string' || !loginPattern.test(login) || login.includes('--')) throw Error('Invalid GitHub username');
  return login;
}
const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);

/** Validate complete authorised GraphQL results; do not fill absent dates with zero. */
export function normaliseContributionResponses(responses, {login, asOf, fetchedAt}) {
  validateLogin(login);
  dateMillis(asOf);
  if (!Array.isArray(responses) || responses.length !== 2) throw Error('Expected two official calendar windows');
  const windows = queryWindows(asOf);
  const collected = new Map();
  for (let index = 0; index < responses.length; index++) {
    const response = responses[index];
    if (!isObject(response) || (Array.isArray(response.errors) && response.errors.length)) throw Error('GitHub GraphQL reported an error');
    const user = response.data?.user;
    if (!isObject(user) || typeof user.login !== 'string' || user.login.toLowerCase() !== login.toLowerCase()) throw Error('GitHub returned a different or missing user');
    const collection = user.contributionsCollection?.contributionCalendar;
    if (!isObject(collection) || !Array.isArray(collection.weeks)) throw Error('Missing official GitHub calendar weeks');
    const {acceptFrom, acceptTo} = windows[index];
    for (const week of collection.weeks) {
      if (!isObject(week) || !Array.isArray(week.contributionDays)) throw Error('Invalid GitHub calendar week');
      for (const day of week.contributionDays) {
        if (!isObject(day)) throw Error('Invalid GitHub calendar day');
        const stamp = dateMillis(day.date);
        // Week padding and the long range's extra days are not source coverage.
        if (day.date < acceptFrom || day.date > acceptTo) continue;
        if (!Number.isSafeInteger(day.contributionCount) || day.contributionCount < 0 || day.contributionCount > 1_000_000) throw Error('Invalid official contribution count');
        if (!levels.has(day.contributionLevel)) throw Error('Unrecognised GitHub contribution level');
        if (day.weekday !== new Date(stamp).getUTCDay()) throw Error('GitHub weekday/date mismatch');
        if ((day.contributionCount === 0) !== (day.contributionLevel === 'NONE')) throw Error('Contradictory GitHub contribution count and level');
        if (collected.has(day.date)) throw Error('Duplicate GitHub calendar day');
        collected.set(day.date, {date: day.date, contribution_count: day.contributionCount, contribution_level: day.contributionLevel});
      }
    }
  }
  const {start, expectedDays} = calendarWindow(asOf);
  const days = [];
  for (let i = 0; i < expectedDays; i++) {
    const date = addDays(start, i);
    const day = collected.get(date);
    if (!day) throw Error('Incomplete GitHub contribution calendar: missing ' + date);
    days.push(day);
  }
  if (collected.size !== days.length) throw Error('Unexpected calendar coverage');
  const fetched = fetchedAt ?? new Date().toISOString();
  if (typeof fetched !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(fetched) || !Number.isFinite(Date.parse(fetched))) throw Error('Invalid fetched timestamp');
  return {
    schema_version: '2-official-calendar',
    source: 'github_contribution_calendar',
    user: {login, url: 'https://github.com/' + login},
    as_of: asOf,
    fetched_at: fetched,
    visibility: 'api_visible',
    window: {from: start, to: asOf},
    calendar_days: days,
    displayed_contributions: days.reduce((sum, day) => sum + day.contribution_count, 0),
  };
}

const MAX_ATTEMPTS = 3;
const MAX_DELAY = 30_000;
const defaultSleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function retryDelay(headers, now) {
  const retry = headers?.get?.('retry-after');
  const reset = headers?.get?.('x-ratelimit-remaining') === '0'
    ? headers?.get?.('x-ratelimit-reset') : null;
  const delays = [0];
  if (retry != null && retry !== '') {
    const ms = /^\d+(?:\.\d+)?$/.test(retry)
      ? Number(retry) * 1000 : Date.parse(retry) - now;
    if (!Number.isFinite(ms)) return Infinity;
    delays.push(ms);
  }
  if (reset != null && reset !== '') {
    if (!/^\d+$/.test(reset)) return Infinity;
    delays.push(Number(reset) * 1000 - now);
  }
  return Math.max(...delays);
}

function isRateError(error) {
  return error?.type === 'RATE_LIMITED' ||
    error?.extensions?.type === 'RATE_LIMITED' ||
    (typeof error?.message === 'string' && /rate limit|secondary rate|abuse detection/i.test(error.message));
}

async function fetchWindow({login, from, to, token, fetchImpl, sleep, now, random}) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    let failure, retryable = false, wait = 0;
    try {
      let response;
      try {
        response = await fetchImpl('https://api.github.com/graphql', {
          method: 'POST', redirect: 'error',
          headers: {'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json',
            'Content-Type': 'application/json', 'User-Agent': 'GitHub-Constellation'},
          body: JSON.stringify({query: QUERY, variables: {
            login, from: from + 'T00:00:00Z', to: to + 'T23:59:59Z',
          }}),
          signal: controller.signal,
        });
      } catch (error) {
        failure = error?.name === 'AbortError' ? 'GitHub GraphQL request timed out' : 'Unable to fetch GitHub contribution calendar';
        retryable = true;
      }
      if (response) {
        const status = Number(response.status);
        if (!response.ok) {
          failure = 'GitHub GraphQL request failed (HTTP ' + status + ')';
          const limited = response.headers?.get?.('x-ratelimit-remaining') === '0' ||
            response.headers?.get?.('retry-after') != null;
          retryable = status === 429 || (status === 403 && limited) || (status >= 500 && status <= 599);
          wait = retryDelay(response.headers, now());
        } else {
          let data;
          try { data = await response.json(); }
          catch (error) {
            failure = error?.name === 'AbortError' ? 'GitHub GraphQL request timed out' : 'GitHub returned an invalid JSON response';
            retryable = error?.name === 'AbortError';
          }
          if (!failure) {
            if (!isObject(data)) failure = 'GitHub returned an invalid JSON response';
            else if (Array.isArray(data.errors) && data.errors.length) {
              failure = 'GitHub GraphQL reported an error';
              retryable = data.errors.every(isRateError);
              wait = retryDelay(response.headers, now());
            } else return data;
          }
        }
      }
    } finally {
      clearTimeout(timeout);
    }
    if (!retryable || attempt === MAX_ATTEMPTS) throw Error(failure);
    const backoff = 1000 * 2 ** (attempt - 1) + Math.floor(random() * 500);
    const delay = Math.max(backoff, wait);
    if (delay > MAX_DELAY) throw Error('GitHub rate-limit wait exceeds retry budget; retry later');
    await sleep(delay);
  }
  throw Error('GitHub GraphQL retry budget exhausted');
}

export async function fetchOfficialCalendar({login, asOf = new Date().toISOString().slice(0, 10), token, fetchImpl = fetch, sleep = defaultSleep, now = Date.now, random = Math.random}) {
  validateLogin(login);
  const currentUTC = new Date().toISOString().slice(0, 10);
  dateMillis(asOf);
  if (asOf > currentUTC) throw Error('Cannot collect contributions from a future date');
  if (typeof token !== 'string' || !token.trim()) throw Error('GITHUB_TOKEN or GH_TOKEN is required for official collection');
  const responses = [];
  for (const {from, to} of queryWindows(asOf)) {
    responses.push(await fetchWindow({login, from, to, token, fetchImpl, sleep, now, random}));
  }
  return normaliseContributionResponses(responses, {login, asOf, fetchedAt: new Date().toISOString()});
}
