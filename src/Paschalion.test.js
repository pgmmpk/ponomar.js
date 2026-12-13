import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import JDate from './JDate.js';
import {
    getIndiction,
    getSolarCycle,
    getLunarCycle,
    getConcurrent,
    getFoundation,
    getEpacta,
    getPascha,
    getKeyOfBoundaries,
    getJulianEpacta,
    getCopticMonth,
    getGregorianEaster,
    getPassover,
    getDeltaT,
    getAstronomicalEaster,
    moment,
    default as paschalion,
} from './Paschalion.js';

function readTsv(fname) {
    const lines = fs.readFileSync(fname, 'utf-8').split('\n').slice(1); // strip first line off
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    function parse(year, dateStr) {
        const [monthStr, dayStr] = dateStr.split(' ');
        const month = months.indexOf(monthStr);
        if (month < 0) {
            throw new Error(monthStr);
        }

        return new JDate({year: +year, month: month+1, day: +dayStr});
    }
    // 1941    7449    9    1    1    1    14    7    April 7    П
    // skip the header
    return lines.filter(l=>l.trim().length >= 10).map(line=>line.split('\t')).map(data=>({
        year:       +data[0],
        annoMundi:  +data[1],
        indiction:  +data[2],
        solarCycle: +data[3],
        concurrent: +data[4],
        lunarCycle: +data[5],
        foundation: +data[6],
        epacta:     +data[7],
        pascha:      parse(data[0], data[8]),
        vkey:        data[9],  // вруцелето
    }));
}

test('getIndiction', () => assert.equal(getIndiction(1948), 1));
test('getSolarCycle', () => assert.equal(getSolarCycle(1948), 8));
test('getLunarCycle', () => assert.equal(getLunarCycle(1948), 8));
test('getConcurrent', () => assert.equal(getConcurrent(1948), 3));
test('getFoundation', () => assert.equal(getFoundation(1948), 1));
test('getEpacta', () => assert.equal(getEpacta(1948), 20));

test('paschalion', () => {
    for (const x of readTsv(new URL('paschalion_baseline.tsv', import.meta.url))) {
        const mess = '' + x.year;

        // PERFORM SOME SANITY CHECKS. THESE ENSURE THAT OUR COMPUTUS IS CORRECT
        assert.ok(x.epacta + x.foundation === 21 || x.epacta + x.foundation === 51);

        assert.equal(getIndiction(x.year), x.indiction, mess);
        assert.equal(getSolarCycle(x.year), x.solarCycle, mess);
        assert.equal(getLunarCycle(x.year), x.lunarCycle, mess);
        assert.equal(getConcurrent(x.year), x.concurrent, mess);
        assert.equal(getFoundation(x.year), x.foundation, mess);
        assert.equal(getEpacta(x.year), x.epacta, mess);
        assert.deepEqual(getPascha(x.year), x.pascha);
        assert.equal(getPascha(x.year).dayOfWeek, 0); // sanity
        assert.equal(getKeyOfBoundaries(x.year), x.vkey);

        // THE CODE BELOW COMPUTES PASCHA FROM THE CONCURRENT AND FOUNDATION
        // SEE HERE FOR EXPLANATION: http://www.magister.msk.ru/library/bible/comment/nkss/nkss22.htm
        const firstSundayOfMarch = (new JDate({year: x.year, month: 3, day: 1})).add( (10 - x.concurrent) % 7 );
        let paschalBoundary = (new JDate({month: 3, day: 1, year: x.year})).add(44 - x.foundation);
        // add the Nicene correction for Indiction 14 (3 days)
        paschalBoundary = paschalBoundary.add(3);
        // check that the full moon is after March 21; if it is not, add another 30 days.
        if (paschalBoundary.jday < (new JDate({month: 3, day: 21, year: x.year})).jday) {
            paschalBoundary = paschalBoundary.add(30);
        }

        let computedPascha = firstSundayOfMarch;
        while (computedPascha.jday < paschalBoundary.jday) {
            computedPascha = computedPascha.add(7);
        }

        assert.deepEqual(computedPascha, x.pascha);

        assert.deepEqual(paschalion(x.year).pascha, x.pascha);
    }
});
const greg = d => { const { year, month, day } = d.toGregorian(); return `${year}-${month}-${day}`; };
const hm = jd => { const m = Math.floor(moment.hours(jd) * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

test('getJulianEpacta, getCopticMonth', () => {
    // as in the Typikon-style paschalion of the old site, 2025 and 2026
    assert.equal(greg(getJulianEpacta(2025)), '2025-4-17'); // April 4 (Julian)
    assert.equal(getJulianEpacta(2025).month, 4);
    assert.equal(getJulianEpacta(2025).day, 4);
    assert.equal(getCopticMonth(getEpacta(2025)), 'Ⲫⲁⲣⲙⲟⲩⲑⲓ');
    assert.equal(getJulianEpacta(2026).day, 24);
    assert.equal(getCopticMonth(getEpacta(2026)), 'Ⲡⲁⲣⲉⲙϩⲁⲧ');
});

test('getGregorianEaster', () => {
    assert.equal(greg(getGregorianEaster(2025)), '2025-4-20');
    assert.equal(greg(getGregorianEaster(2026)), '2026-4-5');
    assert.equal(greg(getGregorianEaster(2285)), '2285-3-22'); // earliest possible
});

test('getPassover', () => {
    // 15 Nisan; Perl's getPassover truncates negative values (int) where Meeus floors, and was
    // 1 or 2 days late in 264 of the years 1583..3000, 2026 among them (April 4)
    assert.equal(greg(getPassover(2025)), '2025-4-13');
    assert.equal(greg(getPassover(2026)), '2026-4-2');
    assert.equal(greg(getPassover(2027)), '2027-4-22');
});

test('getDeltaT', () => {
    // March 2025: the 2005-2050 polynomial (an extrapolation) gives 74.6 s; the measured value is about 69 s
    assert.ok(Math.abs(getDeltaT(2460755.5) - 74.6) < 0.1);
    // after 2150: -20 + 32 u^2 (Perl had a precedence error here and gave about -19 s)
    assert.ok(getDeltaT(2507400.5) > 300); // year 2152
});

test('getAstronomicalEaster', () => {
    // the comparison table of the old site, Jerusalem time
    const e = getAstronomicalEaster(2025);
    assert.equal(greg(e.easter), '2025-4-20');
    assert.equal(greg(moment.day(e.equinox)) + ' ' + hm(e.equinox), '2025-3-20 11:22');
    assert.equal(greg(moment.day(e.fullMoon)) + ' ' + hm(e.fullMoon), '2025-4-13 2:43');
    assert.equal(greg(getAstronomicalEaster(2027).easter), '2027-3-28');
});
