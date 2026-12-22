// Reads the ways people write a date: 2026-12-24, 24/12/2026, 24 December, tomorrow, next Friday.
// Dates are plain calendar days ({ y, m, d } in UTC), so the server's own time zone can't shift them.

const DAY = 86_400_000;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Midnight UTC on that day, or null if there's no such day (31 June, month 13)
function day(year, month, date) {
    const t = new Date(Date.UTC(year, month - 1, date));
    const real = t.getUTCFullYear() === year && t.getUTCMonth() === month - 1 && t.getUTCDate() === date;
    return real ? t : null;
}

// Today in Nairobi, as midnight UTC
function todayInNairobi(now = new Date()) {
    const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(now).split('-').map(Number);
    return day(y, m, d);
}

// Returns { found: false } when the text has no date in it, otherwise { found: true, date } where date is null if
// the text looks like a date but isn't one
function findDate(text, today) {
    const s = text.toLowerCase();
    let m;

    if ((m = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/))) {
        return { found: true, date: day(+m[1], +m[2], +m[3]) };
    }
    if ((m = s.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/))) { // day first, as in Kenya
        return { found: true, date: day(+m[3], +m[2], +m[1]) };
    }

    const names = MONTHS.map((name) => `${name}|${name.slice(0, 3)}`).join('|');
    const dayFirst = s.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${names})\\b(?:,?\\s+(\\d{4}))?`));
    const monthFirst = s.match(new RegExp(`\\b(${names})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`));
    if (dayFirst || monthFirst) {
        const [date, monthName, year] = dayFirst ? [dayFirst[1], dayFirst[2], dayFirst[3]] : [monthFirst[2], monthFirst[1], monthFirst[3]];
        const month = MONTHS.findIndex((name) => name.startsWith(monthName.slice(0, 3))) + 1;
        if (year) {
            return { found: true, date: day(+year, month, +date) };
        }
        // No year given: the next time that day comes round
        const thisYear = day(today.getUTCFullYear(), month, +date);
        const next = thisYear && thisYear < today ? day(today.getUTCFullYear() + 1, month, +date) : thisYear;
        return { found: true, date: next };
    }

    if (/\bday after tomorrow\b/.test(s)) return { found: true, date: new Date(+today + 2 * DAY) };
    if (/\btomorrow\b/.test(s)) return { found: true, date: new Date(+today + DAY) };
    if (/\btoday\b/.test(s)) return { found: true, date: today };
    if ((m = s.match(new RegExp(`\\b(${WEEKDAYS.join('|')})\\b`)))) {
        const ahead = (WEEKDAYS.indexOf(m[1]) - today.getUTCDay() + 7) % 7 || 7; // "Friday" said on a Friday is next week's
        return { found: true, date: new Date(+today + ahead * DAY) };
    }
    return { found: false, date: null };
}

function formatDate(date) {
    return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
        .format(date).replace(',', '');
}

module.exports = { findDate, formatDate, todayInNairobi, DAY };
