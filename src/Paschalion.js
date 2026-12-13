import JDate from './JDate.js';

/**
 * Returns indiction for the given year.
 */
export function getIndiction(year) {
    if (year < 313) {
        throw new Error('year is before 312AD!');
    }

    return (year - 312 + 14) % 15 + 1;
}

/**
 * Returns solar cycle for the given year.
 */
export function getSolarCycle(year) {
    return (year + 20 + 27) % 28 + 1;
}

/**
 * Returns lunar (Metonic) cycle for the given year.
 */
export function getLunarCycle(year) {
    return (year - 2 + 18) % 19 + 1;
}

/**
 * Given a year AD, returns the concurrent (a number from 1 to 7).
 *
 * The concurrent numbers are associated with the Slavonic вруцелѣто letters so 
 * that 1 => А, 2 => В, etc.
 */
export function getConcurrent(year) {
    const krugSolntsu = (year + 20) % 28;
    return (krugSolntsu + Math.floor(krugSolntsu / 4) + 6) % 7 + 1;  // вруцелѣто
}

/**
 * Given a year AD, returns the foundation (the "age of the moon" on March 1 of that year)
 */
export function getFoundation(year) {
    const osnovanie = (((year + 1) % 19) * 11) % 30;
    return osnovanie === 0 ? 29 : osnovanie;
}

/**
 * Given
 *
 * a year AD, returns the Epacta. Note that this is not the Roman Epacta (the age of the moon on January 1). 
 * Rather, this is the number that needs to be added to make the Foundation C<21> (or C<51>).
 */
export function getEpacta(year) {
    return (51 - getFoundation(year)) % 30;
}

/**
 * Returns Julian date of the Pascha for the given year.
 */
export function getPascha(year) {
    // Use the Gaussian formulae to calculate the Alexandria Paschallion
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31);  // Month of pascha e.g. march=3
    const day  = ((d + e + 114) % 31) + 1; // Day of pascha in the month

    return new JDate({ year, month, day });
}

const letters  = ["А", "Б", "В", "Г", "Д", "Е", "Ж", "Ѕ", "З", "И", "І", "К", "Л", "М", "Н", "О", "П", "Р", "С", "Т", "Ꙋ", "Ф", "Х", "Ѿ", "Ц", "Ч", "Ш", "Щ", "Ъ", "Ы", "Ь", "Ѣ", "Ю", "Ѫ", "Ѧ"];

/**
 * Given a year AD, returns the Key of Boundaries, a letter indicating the structure of the year.
 */
export function getKeyOfBoundaries(year) {
    const pascha = getPascha(year);
    const boundary = new JDate({ year, month: 3, day: 22 });

    return letters[pascha.jday - boundary.jday];
}

/**
 * Convenience function that returns all Pascha-related information in one object.
 */
export default function paschalion(year) {
    return {
        pascha: getPascha(year),
        indiction: getIndiction(year),
        solarCycle: getSolarCycle(year),
        lunarCycle: getLunarCycle(year),
        concurrent: getConcurrent(year),
        foundation: getFoundation(year),
        epacta: getEpacta(year),
        keyOfBoundaries: getKeyOfBoundaries(year),
    };
}
/**
 * The Coptic month of the epacta (see getEpacta): Ⲫⲁⲣⲙⲟⲩⲑⲓ for 1..23, Ⲡⲁⲣⲉⲙϩⲁⲧ for 24..29.
 */
export function getCopticMonth(epacta) {
    if (epacta < 1 || epacta > 29) throw new Error(`getCopticMonth(${epacta}): epacta must be between 1 and 29`);
    return epacta <= 23 ? 'Ⲫⲁⲣⲙⲟⲩⲑⲓ' : 'Ⲡⲁⲣⲉⲙϩⲁⲧ';
}

/**
 * The (Julian) date of the epacta in the given year: the paschal full moon of the Typikon.
 */
export function getJulianEpacta(year) {
    const epacta = getEpacta(year);
    if (epacta <= 5) return new JDate({ year, month: 3, day: epacta + 26 }); // first days of Ⲫⲁⲣⲙⲟⲩⲑⲓ, end of March
    if (epacta < 24) return new JDate({ year, month: 4, day: epacta - 5 });  // Ⲫⲁⲣⲙⲟⲩⲑⲓ, April
    return new JDate({ year, month: 3, day: epacta - 4 });                    // Ⲡⲁⲣⲉⲙϩⲁⲧ, March
}

/**
 * The Gregorian (Western) Easter of a year after 1582, as a (Julian) JDate.
 * Meeus, Astronomical Algorithms, ch. 8.
 */
export function getGregorianEaster(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = (h + l - 7 * m + 114) % 31 + 1;
    return JDate.fromGregorian({ year, month, day });
}

/**
 * The Jewish Passover (15 Nisan) of the given year, as a (Julian) JDate.
 * Meeus, Astronomical Algorithms, ch. 9 (the modern Pesach, not the Old Testament Passover).
 */
export function getPassover(year) {
    const a = (12 * year + 12) % 19;
    const b = year % 4;
    const Q = -1.904412361576 + 1.554241796621 * a + 0.25 * b - 0.003177794022 * year;
    const j = (Math.floor(Q) + 3 * year + 5 * b + 2) % 7;
    const r = Q - Math.floor(Q);
    let d = Math.floor(Q) + 22;
    if (j === 2 || j === 4 || j === 6) d += 1;
    else if (j === 1 && a > 6 && r >= 0.632870370) d += 2;
    else if (j === 0 && a > 11 && r >= 0.897723765) d += 1;
    return d > 31 ? new JDate({ year, month: 4, day: d - 31 }) : new JDate({ year, month: 3, day: d });
}

// Astronomy. A moment is a Julian Day number with a fraction (days since noon, Jan 1, 4713 BC);
// moment.day(jd) is its calendar date and moment.hours(jd) its time of day.
const rad = deg => deg * Math.PI / 180;
export const moment = {
    day: jd => JDate.fromJulianDay(Math.floor(jd + 0.5)),
    hours: jd => (jd + 0.5 - Math.floor(jd + 0.5)) * 24,
};

/**
 * The March equinox of a year between 1000 and 3000, in Dynamical Time (a moment).
 * Meeus, Astronomical Algorithms, ch. 27.
 */
export function getVernalEquinox(year) {
    const y = (year - 2000) / 1000;
    const JDE0 = 2451623.80984 + 365242.37404 * y + 0.05169 * y ** 2 - 0.00411 * y ** 3 - 0.00057 * y ** 4;
    const T = (JDE0 - 2451545.0) / 36525;
    const W = rad(35999.373 * T - 2.47);
    const lambda = 1 + 0.0334 * Math.cos(W) + 0.0007 * Math.cos(2 * W);
    const S = [
        [485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112],
        [156, 73.14, 45036.886], [136, 171.52, 22518.443], [77, 222.54, 65928.934], [74, 296.72, 3034.906],
        [70, 243.58, 9037.513], [58, 119.81, 33718.147], [52, 297.17, 150.678], [50, 21.02, 2281.226],
        [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417], [18, 155.12, 67555.328],
        [17, 288.79, 4562.452], [16, 198.04, 62894.029], [14, 199.76, 31436.921], [12, 95.39, 14577.848],
        [12, 287.11, 31931.756], [12, 320.81, 34777.259], [9, 227.73, 1222.114], [8, 15.45, 16859.074],
    ].reduce((sum, [A, B, C]) => sum + A * Math.cos(rad(B + C * T)), 0);
    return JDE0 + 0.00001 * S / lambda;
}

/**
 * The first full moon after (about) the moment `jd`, in Dynamical Time (a moment).
 * Meeus, Astronomical Algorithms, ch. 49.
 */
export function getNextFullMoon(jd) {
    const { year } = moment.day(jd);
    const rem = jd - (new JDate({ year, month: 1, day: 1 }).jday - 0.5);
    const k = Math.floor((year + rem / 365.25 - 2000) * 12.3685) + 0.5;
    const T = k / 1236.85;
    let JDE = 2451550.09765 + 29.530588853 * k + 0.0001337 * T ** 2 - 0.000000150 * T ** 3 + 0.00000000073 * T ** 4;
    const E = 1 - 0.002516 * T - 0.0000074 * T ** 2;
    const M = rad(2.5534 + 29.10535669 * k - 0.0000218 * T ** 2 - 0.00000011 * T ** 3);
    const Mp = rad(201.5643 + 385.81693528 * k + 0.0107438 * T ** 2 + 0.00001239 * T ** 3 - 0.000000058 * T ** 4);
    const F = rad(160.7108 + 390.67050274 * k - 0.0016341 * T ** 2 - 0.00000227 * T ** 3 + 0.000000011 * T ** 4);
    const O = rad(124.7746 - 1.56375580 * k + 0.0020691 * T ** 2 + 0.00000215 * T ** 3);
    const sin = Math.sin;
    JDE += -0.40614 * sin(Mp) + 0.17302 * E * sin(M) + 0.01614 * sin(2 * Mp) + 0.01043 * sin(2 * F)
        + 0.00734 * E * sin(Mp - M) - 0.00515 * E * sin(Mp + M) + 0.00209 * E ** 2 * sin(2 * M)
        - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M)
        - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F)
        - 0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(O) - 0.00007 * sin(Mp + 2 * M)
        + 0.00004 * sin(2 * Mp - 2 * F) + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F)
        + 0.00003 * sin(2 * Mp + 2 * F) - 0.00003 * sin(Mp + M + 2 * F) + 0.00003 * sin(Mp - M + 2 * F)
        - 0.00002 * sin(Mp - M - 2 * F) - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp);
    JDE += [
        [0.000325, 299.77, 0.107408, -0.009173], [0.000165, 251.88, 0.016321], [0.000164, 251.83, 26.651886],
        [0.000126, 349.42, 36.412478], [0.000110, 84.66, 18.206239], [0.000062, 141.74, 53.303771],
        [0.000060, 207.14, 2.453732], [0.000056, 154.84, 7.306860], [0.000047, 34.52, 27.261239],
        [0.000042, 207.19, 0.121824], [0.000040, 291.34, 1.844379], [0.000037, 161.72, 24.198154],
        [0.000035, 239.56, 25.513099], [0.000023, 331.55, 3.592518],
    ].reduce((sum, [A, B, C, D = 0]) => sum + A * sin(rad(B + C * k + D * T ** 2)), 0);
    return JDE;
}

/**
 * ΔT = Dynamical Time − Universal Time, in seconds, at the moment `jd` (years −1999..3000).
 * Polynomials by Espenak and Meeus, https://eclipse.gsfc.nasa.gov/SEcat5/deltatpoly.html
 */
export function getDeltaT(jd) {
    const { year, month } = moment.day(jd).toGregorian();
    const y = year + (month - 0.5) / 12;
    const p = (t, ...c) => c.reduce((sum, a, i) => sum + a * t ** i, 0);
    if (year < -500) return -20 + 32 * ((y - 1820) / 100) ** 2;
    if (year < 500) return p(y / 100, 10583.6, -1014.41, 33.78311, -5.952053, -0.1798452, 0.022174192, 0.0090316521);
    if (year < 1600) return p((y - 1000) / 100, 1574.2, -556.01, 71.23472, 0.319781, -0.8503463, -0.005050998, 0.0083572073);
    if (year < 1700) return p(y - 1600, 120, -0.9808, -0.01532, 1 / 7129);
    if (year < 1800) return p(y - 1700, 8.83, 0.1603, -0.0059285, 0.00013336, -1 / 1174000);
    if (year < 1860) return p(y - 1800, 13.72, -0.332447, 0.0068612, 0.0041116, -0.00037436, 0.0000121272, -0.0000001699, 0.000000000875);
    if (year < 1900) return p(y - 1860, 7.62, 0.5737, -0.251754, 0.01680668, -0.0004473624, 1 / 233174);
    if (year < 1920) return p(y - 1900, -2.79, 1.494119, -0.0598939, 0.0061966, -0.000197);
    if (year < 1941) return p(y - 1920, 21.20, 0.84493, -0.076100, 0.0020936);
    if (year < 1961) return p(y - 1950, 29.07, 0.407, -1 / 233, 1 / 2547);
    if (year < 1986) return p(y - 1975, 45.45, 1.067, -1 / 260, -1 / 718);
    if (year < 2005) return p(y - 2000, 63.86, 0.3345, -0.060374, 0.0017275, 0.000651814, 0.00002373599);
    if (year < 2050) return p(y - 2000, 62.92, 0.32217, 0.005589);
    if (year < 2150) return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
    return -20 + 32 * ((y - 1820) / 100) ** 2;
}

const JERUSALEM = 35.2298; // longitude of the Church of the Holy Sepulchre, degrees East

/** A Dynamical Time moment as local mean solar time at Jerusalem. */
export const atJerusalem = jd => jd - getDeltaT(jd) / 86400 + JERUSALEM / 360;

/**
 * The astronomical Easter: the Sunday after the day (at Jerusalem) of the first full moon
 * after the March equinox. Returns that Sunday, and the equinox and full moon as Jerusalem moments.
 */
export function getAstronomicalEaster(year) {
    const equinox = getVernalEquinox(year);
    let moon = getNextFullMoon(equinox);
    for (let start = equinox; moon < equinox; ) moon = getNextFullMoon(start += 1);
    const day = moment.day(atJerusalem(moon));
    return { easter: day.add(7 - day.dayOfWeek), equinox: atJerusalem(equinox), fullMoon: atJerusalem(moon) };
}
