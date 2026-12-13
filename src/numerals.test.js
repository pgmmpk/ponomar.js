import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatNumber, parseNumber } from './numerals.js';

// From the tests of the Python package cslavonic (cslavonic/test_numerals.py); groups are shown
// separated by a space here, the formatter puts a no-break space.
const STANDARD = [
    [0, '0҃'],
    [1, 'а҃'],
    [2, 'в҃'],
    [3, 'г҃'],
    [4, 'д҃'],
    [5, 'є҃'],
    [6, 'ѕ҃'],
    [7, 'з҃'],
    [8, 'и҃'],
    [9, 'ѳ҃'],
    [10, 'і҃'],
    [11, 'а҃і'],
    [12, 'в҃і'],
    [13, 'г҃і'],
    [14, 'д҃і'],
    [15, 'є҃і'],
    [16, 'ѕ҃і'],
    [17, 'з҃і'],
    [18, 'и҃і'],
    [19, 'ѳ҃і'],
    [20, 'к҃'],
    [30, 'л҃'],
    [40, 'м҃'],
    [50, 'н҃'],
    [60, 'ѯ҃'],
    [70, 'ѻ҃'],
    [80, 'п҃'],
    [90, 'ч҃'],
    [100, 'р҃'],
    [200, 'с҃'],
    [300, 'т҃'],
    [400, 'у҃'],
    [500, 'ф҃'],
    [600, 'х҃'],
    [700, 'ѱ҃'],
    [800, 'ѿ҃'],
    [900, 'ц҃'],
    [1000, '҂а҃'],
    [1001, '҂а҃а'],
    [1010, '҂а҃і'],
    [1100, '҂а҃р'],
    [1110, '҂ар҃і'],
    [1800, '҂а҃ѿ'],
    [10000, '҂і҃'],
    [10002, '҂і҃в'],
    [10010, '҂і҃і'],
    [10100, '҂і҃р'],
    [11000, '҂а҃҂і'],
    [11100, '҂а҃і р҃'],
    [10800, '҂і҃ѿ'],
    [123, 'рк҃г'],
    [1234, '҂асл҃д'],
    [12345, '҂в҃і тм҃є'],
    [123456, '҂рк҃г ун҃ѕ'],
    [1234567, '҂҂а҃ ҂сл҃д фѯ҃з'],
    [12345678, '҂҂в҃і ҂тм҃є хѻ҃и'],
    [123456789, '҂҂рк҃г ҂ун҃ѕ ѱп҃ѳ'],
    [1234567890, '҂҂҂а҃ ҂҂сл҃д ҂фѯ҃з ѿч҃'],
    [111, 'ра҃і'],
    [121, 'рк҃а'],
    [800, 'ѿ҃'],
    [820, 'ѿк҃'],
    [1860, '҂аѿѯ҃'],
    [1010, '҂а҃і'],
    [11000, '҂а҃҂і'],
    [1981, '҂ацп҃а'],
    [1234567890123, '҂҂҂҂а҃ ҂҂҂сл҃д ҂҂фѯ҃з ҂ѿч҃ рк҃г'],
    [3423000, '҂҂г҃ ҂у҂к҃҂г'],
    [2464811, '҂҂в҃ ҂уѯ҃д ѿа҃і'],
    [8447775, '҂҂и҃ ҂ум҃з ѱѻ҃є'],
    [3800000, '҂҂г҃ ҂ѿ҃'],
    [3803000, '҂҂г҃ ҂ѿ҂г҃'],
];
const OLD = [
    [0, '0҃'],
    [1, 'а҃'],
    [2, 'в҃'],
    [3, 'г҃'],
    [4, 'д҃'],
    [5, 'є҃'],
    [6, 'ѕ҃'],
    [7, 'з҃'],
    [8, 'и҃'],
    [9, 'ѳ҃'],
    [10, 'і҃'],
    [11, 'а҃і'],
    [12, 'в҃і'],
    [13, 'г҃і'],
    [14, 'д҃і'],
    [15, 'є҃і'],
    [16, 'ѕ҃і'],
    [17, 'з҃і'],
    [18, 'и҃і'],
    [19, 'ѳ҃і'],
    [1000, '҂а҃'],
    [1001, '҂а҃а'],
    [1010, '҂а҃і'],
    [1100, '҂а҃р'],
    [1110, '҂ар҃і'],
    [1800, '҂а҃ѿ'],
    [10000, '҂і҃'],
    [10002, '҂і҃в'],
    [10010, '҂і҃і'],
    [10100, '҂і҃р'],
    [11000, '҂а҃҂і'],
    [11100, '҂а҂і҃р'],
    [10800, '҂і҃ѿ'],
    [123, 'рк҃г'],
    [1234, '҂асл҃д'],
    [12345, '҂в҂ітм҃є'],
    [123456, '҂р҂к҂гун҃ѕ'],
    [1234567, '҂҂а҃ ҂с҂л҂дфѯ҃з'],
    [12345678, '҂҂в҃і ҂т҂м҂єхѻ҃и'],
    [123456789, '҂҂рк҃г ҂у҂н҂ѕѱп҃ѳ'],
    [1234567890, '҂҂҂а҃ ҂҂сл҃д ҂ф҂ѯ҂зѿч҃'],
    [111, 'ра҃і'],
    [121, 'рк҃а'],
    [800, 'ѿ҃'],
    [820, 'ѿк҃'],
    [1860, '҂аѿѯ҃'],
    [1010, '҂а҃і'],
    [11000, '҂а҃҂і'],
    [1234567890123, '҂҂҂҂а҃ ҂҂҂сл҃д ҂҂фѯ҃з ҂ѿ҂чрк҃г'],
    [3423000, '҂҂г҃ ҂у҂к҃҂г'],
    [2464811, '҂҂в҃ ҂у҂ѯ҂дѿа҃і'],
    [8447775, '҂҂и҃ ҂у҂м҂зѱѻ҃є'],
];
const nbsp = s => s.replaceAll(' ', '\u00a0');

test('formatNumber and parseNumber, standard dialect', () => {
    for (const [n, s] of STANDARD) {
        assert.equal(formatNumber(n), nbsp(s), String(n));
        assert.equal(parseNumber(s), n, s);
    }
});

test('formatNumber and parseNumber, old dialect', () => {
    for (const [n, s] of OLD) {
        assert.equal(formatNumber(n, { dialect: 'old' }), nbsp(s), String(n));
        assert.equal(parseNumber(s), n, s);
    }
});

test('numerals: no titlo, negative', () => {
    assert.equal(formatNumber(11100, { titlo: false }), nbsp('҂аі р'));
    assert.equal(formatNumber(-1010), '-҂а҃і');
    assert.equal(formatNumber(-1010, { dialect: 'old' }), '-҂а҃і');
});

test('numerals: round trip 0..9999 and random', () => {
    const values = [...Array(10000).keys(), ...Array.from({ length: 2000 }, () => 10000 + Math.floor(Math.random() * 9990000))];
    for (const n of values) {
        for (const options of [{}, { titlo: false }, { dialect: 'old' }, { dialect: 'old', titlo: false }]) {
            assert.equal(parseNumber(formatNumber(n, options)), n);
        }
    }
});

test('parseNumber rejects what is not a number', () => {
    // as in cslavonic: repeated digits, a non-digit, the same group twice ("а҂в" is read as 3, as there)
    for (const s of ['', '҃', 'аа', 'аб', '҂а ҂в']) assert.throws(() => parseNumber(s), /invalid number/, s);
});
