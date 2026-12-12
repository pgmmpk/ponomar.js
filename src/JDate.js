import { getSunriseSunset } from './Sunrise.js';
// http://www.magister.msk.ru/library/bible/comment/nkss/nkss22.htm

const GREGORIAN_INCEPTION_AS_GREGORIAN_DATE = [1582, 10, 15];
const GREGORIAN_INCEPTION_AS_JULIAN_DATE = [1582, 10, 5];

// [year, month, day] arrays compare as strings with < and >, so compare them as numbers
const ymdKey = ([year, month, day]) => year * 10000 + month * 100 + day;
const isBefore = (a, b) => ymdKey(a) < ymdKey(b);

function getJulianDay(ymd, { fromJulianDate = true } = {}) {
    let [year, month, day] = ymd;

    if (month < 1 || month > 12) {
        throw new Error('bad month value: ' + month);
    }

    if (day < 1 || day > 31) {
        throw new Error('bad day value: ' + day);
    }

    // before Gregorian reform calendars are assumed to be identical
    if (!fromJulianDate && isBefore(ymd, GREGORIAN_INCEPTION_AS_GREGORIAN_DATE)) {
        if (isBefore(GREGORIAN_INCEPTION_AS_JULIAN_DATE, ymd)) {
            [year, month, day] = GREGORIAN_INCEPTION_AS_JULIAN_DATE;
        }
        fromJulianDate = true;
    }

    const a = Math.floor((14 - month) / 12);
    const y = year + 4800 - a;
    const m = month + 12 * a - 3;

    const jday = day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;

    return fromJulianDate ? jday : jday - Math.floor(y / 100) + Math.floor(y / 400) + 38;
}

function getYmd(jday, { julian = true } = {}) {
    const f = jday + 1401 + (julian ? 0 : Math.floor((Math.floor((4 * jday + 274277) / 146097) * 3) / 4) - 38);

    const e = f * 4 + 3;
    const g = Math.floor((e % 1461) / 4);
    const h = 5 * g + 2;

    const day = Math.floor((h % 153) / 5) + 1;
    const month = ( Math.floor(h / 153) + 2 ) % 12 + 1;
    const year = Math.floor(e / 1461) - 4716 + Math.floor((14 - month) / 12);

    return [year, month, day];
}

function gregorianToJulian(ymd) {
    if (isBefore(ymd, GREGORIAN_INCEPTION_AS_GREGORIAN_DATE)) {
        if (isBefore(GREGORIAN_INCEPTION_AS_JULIAN_DATE, ymd)) {
            return GREGORIAN_INCEPTION_AS_JULIAN_DATE;
        }
        return ymd;
    }
    const jday = getJulianDay(ymd, {fromJulianDate: false});
    return getYmd(jday, {julian: true});
}

/**
  Julian date
 */
export default class JDate {
    constructor({year, month, day}) {
        if (year === undefined) {
            throw new Error('bad year value: ' + year);
        }
        if (month === undefined || month < 1 || month > 12) {
            throw new Error('bad month value: ' + month);
        }
        if (day === undefined || day < 1 || day > 31) {
            throw new Error('bad day value: ' + day);
        }
        this.jday = getJulianDay([year, month, day]);
        [this.year, this.month, this.day] = [year, month, day];
    }

    static fromJulianDay(jday) {
        const [year, month, day] = getYmd(jday);
        return new this({ year, month, day });
    }

    static fromGregorian({ year, month, day }) {
        [year, month, day] = gregorianToJulian([year, month, day]);
        return new this({ year, month, day });
    }

    get dayOfWeek() {
        return (this.jday + 1) % 7;
    }

    get dayOfYear() {
        const jbar = this.jday + 32083;
        const da = (jbar + 1460) % 1461 + 1;
        if (da === 1461) {
            return 366; // Feb 29!
        }

        return (da + 59 + 364) % 365; // Jan 1 is doy 0
    }

    add(days) {
        return JDate.fromJulianDay(this.jday + days);
    }

    daysSince(other) {
        return this.jday - other.jday;
    }

    toGregorian() {
        const [year, month, day] = getYmd(this.jday, {julian: false});
        return { year, month, day };
    }

    /**
     * Returns a tuple of two strings: sunrise and sunset times formatted as HH:MM
     *
     * @param {*} longtitude
     * @param {*} lattitude
     * @param {*} options
     *      - tzoffset offset (in hours) to UTC.
     *      - observation one of "default", "civil", "nautical", "amature", "astronomical",
     *            or an object specifying the observation altitude and whether refraction
     *            correction is needed. For example: { altit: 12.0, upperLimb: false }.
     * ```
     * const tzoffset = new Date().getTimezoneOffset() / -60.0;
     * ```
     */
    getSunriseSunset(longtitude, lattitude, options) {
        return getSunriseSunset(this.jday, longtitude, lattitude, options);
    }
}