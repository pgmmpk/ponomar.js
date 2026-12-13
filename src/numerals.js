/**
 * Church Slavonic (Cyrillic) numerals, see Unicode Technical Note 41: https://www.unicode.org/notes/tn41/
 * Ported from the Python package cslavonic (cslavonic/numerals.py).
 */
export const CU_THOUSAND = '҂';
export const CU_TITLO = '҃';
const CU_800 = 'ѿ';
const CU_NBSP = ' ';

const CU_NUMBER = {
    'ц': 900, 'ѿ': 800, 'ѱ': 700, 'х': 600, 'ф': 500, 'у': 400, 'т': 300,
    'с': 200, 'р': 100, 'ч': 90, 'п': 80, 'ѻ': 70, 'ѯ': 60, 'н': 50,
    'м': 40, 'л': 30, 'к': 20, 'і': 10, 'ѳ': 9, 'и': 8, 'з': 7,
    'ѕ': 6, 'є': 5, 'д': 4, 'г': 3, 'в': 2, 'а': 1,
};
const CU_DIGIT = Object.fromEntries(Object.entries(CU_NUMBER).map(([d, n]) => [n, d]));

/**
 * Formats an integer as a Church Slavonic number, e.g. 1981 → "҂ацп҃а".
 *
 * @param {number} value an integer
 * @param {object} [options]
 *      - titlo: add the titlo (default true)
 *      - dialect: "standard" (default) or "old", how large numbers are written
 */
export function formatNumber(value, { titlo = true, dialect = 'standard' } = {}) {
    if (dialect !== 'old' && dialect !== 'standard') {
        throw new Error(`unknown dialect "${dialect}", expected one of: ["old", "standard"]`);
    }
    if (!Number.isInteger(value)) throw new Error(`not an integer: ${value}`);
    if (value < 0) return '-' + formatNumber(-value, { titlo, dialect });
    if (value === 0) return titlo ? '0' + CU_TITLO : '0';

    let groups = thousandGroups(value);
    if (groups.length > 1) {
        const n = groups.length;
        if ([...groups[n - 2]].length === 1) {
            // a single digit in the thousands: merge it with the units
            groups[n - 2] += groups[n - 1];
            groups[n - 1] = '';
        } else if ([...groups[n - 2]].length > 1 && (groups[n - 1].length === 0 || dialect === 'old')) {
            // thousand sign before every digit of the thousands
            groups[n - 2] = [...groups[n - 2]].join(CU_THOUSAND);
            if (dialect === 'old') {
                groups[n - 2] += groups[n - 1];
                groups[n - 1] = '';
            }
        }
    }
    if (titlo) groups = groups.map(placeTitlo);

    // leading thousand signs: the last group gets none, the one before one, and so on
    return groups.map((g, i) => g && CU_THOUSAND.repeat(groups.length - 1 - i) + g).filter(Boolean).join(CU_NBSP);
}

/** 0..999 */
function smallNumber(value) {
    const hundreds = Math.floor(value / 100) * 100;
    const tens = Math.floor((value - hundreds) / 10) * 10;
    const units = value - hundreds - tens;
    let out = hundreds ? CU_DIGIT[hundreds] : '';
    if (tens === 10) {
        // 11..19: units first, as they are pronounced
        out += (units ? CU_DIGIT[units] : '') + CU_DIGIT[10];
    } else {
        out += (tens ? CU_DIGIT[tens] : '') + (units ? CU_DIGIT[units] : '');
    }
    return out;
}

/** 123456789 → [123, 456, 789] as Church Slavonic digit strings */
function thousandGroups(value) {
    const groups = [];
    for (; value > 0; value = Math.floor(value / 1000)) groups.unshift(smallNumber(value % 1000));
    return groups;
}

/**
 * The titlo goes over the next to last digit (thousand signs do not count); over the last one
 * when the next to last is 800 (ѿ) or when there is a single digit.
 */
function placeTitlo(s) {
    if (!s) return s;
    if (s.length > 1) {
        if (s.at(-2) !== CU_THOUSAND) {
            if (s.at(-2) !== CU_800) return s.slice(0, -1) + CU_TITLO + s.slice(-1);
        } else if (s.length > 2 && s.at(-3) !== CU_THOUSAND && s.at(-3) !== CU_800) {
            return s.slice(0, -2) + CU_TITLO + s.slice(-2);
        }
    }
    return s + CU_TITLO;
}

/**
 * Parses a Church Slavonic number in either dialect, e.g. "҂ацп҃а" → 1981. Throws on invalid input.
 */
export function parseNumber(string) {
    if (string.startsWith('-')) return -parseNumber(string.slice(1));
    const s = string.replaceAll(CU_TITLO, '');
    const invalid = () => new Error('invalid number: ' + string);
    if (!s) throw invalid();
    if (s === '0') return 0;

    const groups = s.split(/\s+/).filter(Boolean).map(g => [g, multiplier(g)]);
    const ms = groups.map(([, m]) => m);
    // all multipliers different, largest first
    if (new Set(ms).size !== ms.length || ms.some((m, i) => i && m > ms[i - 1])) throw invalid();

    const byMultiplier = new Map(groups.map(([g, m]) => [m, g]));
    // the thousands may have no separator from the units (numbers below 10000)
    if (byMultiplier.has(1000)) {
        const [g1, g0] = splitThousand(byMultiplier.get(1000));
        if (byMultiplier.has(1)) {
            if (g1.length !== 1) throw invalid();
        } else if (g0) {
            byMultiplier.set(1000, g1);
            byMultiplier.set(1, g0);
        }
    }
    let value = 0;
    for (const [m, g] of byMultiplier) value += m * smallValue(g.replaceAll(CU_THOUSAND, ''), invalid);
    return value;
}

function multiplier(group) {
    let m = 1;
    for (const c of group) {
        if (c !== CU_THOUSAND) break;
        m *= 1000;
    }
    return m;
}

/** "҂а҂ісм" → ["аі", "см"]: the digits that have a thousand sign, and the rest */
function splitThousand(group) {
    const num = [...group].filter(c => c === CU_THOUSAND).length;
    const digits = group.replaceAll(CU_THOUSAND, '');
    return [digits.slice(0, num), digits.slice(num)];
}

function smallValue(digits, invalid) {
    if (new Set(digits).size !== digits.length) throw invalid();
    let value = 0;
    for (const c of digits) {
        if (!(c in CU_NUMBER)) throw invalid();
        value += CU_NUMBER[c];
    }
    return value;
}
