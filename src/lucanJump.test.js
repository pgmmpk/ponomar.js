// Port of ponomar's Ponomar/scripts/Perl/test_lj.pl: the Lucan jump against the tables kahuna.pl
// generated the Cmd rules from (Ponomar/scripts/Perl/data/1.tsv … 65.tsv, one year per file).
// For each day from the 13th Monday after Pascha to the Sunday of the Publican and the Pharisee,
// the effective weeks of the Liturgy apostol and gospel (commands not applied, as in the Perl test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ponomar from './Ponomar.js';
import { getPascha, getKeyOfBoundaries } from './Paschalion.js';
import { DatabaseFs } from './DatabaseFs.js';

const PONOMAR_DB = process.env.PONOMAR_DB ?? new URL('../ponomar/Ponomar/languages', import.meta.url).pathname;
const DATA = new URL('../scripts/Perl/data/', `file://${PONOMAR_DB}/`).pathname;
const db = new DatabaseFs(PONOMAR_DB).lang('en');

// the same years, in the same order, as test_lj.pl: file n.tsv is for YEARS[n - 1]
const YEARS = [2010, 2037, 2143, 2075, 2018, 2034, 2162, 2061, 2094, 2083, 2099, 2064, 2031, 2338, 2058, 2085, 2096,
    2028, 2118, 2023, 2123, 2039, 2055, 2088, 2077, 2104, 2071, 2020, 2267, 2036, 2025, 2047, 2041, 2074, 2063, 2090,
    2079, 2033, 2022, 2060, 2038, 2155, 2065, 2098, 2087, 2030, 2103, 2057, 2035, 2084, 2062, 2179, 2089, 2027, 2021,
    2054, 2043, 2070, 2059, 2024, 2097, 2040, 2287, 2051, 2078];

function generate(year) {
    const pascha = getPascha(year);
    const paschaNext = getPascha(year + 1);
    const lines = [`;; The key of boundaries is ${getKeyOfBoundaries(year)} (next year will be ${getKeyOfBoundaries(year + 1)})`];
    for (let day = pascha.add(134); day.jday < paschaNext.add(-70).jday; day = day.add(1)) {
        const row = [day.month, day.day, day.dayOfYear, day.daysSince(pascha), paschaNext.daysSince(day)];
        let weeks = '';
        for (const saint of new Ponomar(db, day).saints) {
            if (saint.src !== 'pentecostarion' || !(+saint.cid >= 9000 && +saint.cid <= 9315)) continue;
            for (const service of saint.services ?? []) {
                if (service.type !== 'liturgy' || !service.readings?.length) continue;
                // as test_lj.pl prints: the first apostol's week and a tab, then the first gospel's week
                const apostol = service.readings.find(r => r.type === 'apostol');
                const gospel = service.readings.find(r => r.type === 'gospel');
                if (apostol) weeks += `${apostol.effWeek ?? ''}\t`;
                if (gospel) weeks += gospel.effWeek ?? '';
            }
        }
        lines.push(`${row.join('\t')}\t${weeks}`);
    }
    return lines;
}

YEARS.forEach((year, i) => {
    test(`Lucan jump ${year} (${i + 1}.tsv)`, () => {
        const baseline = fs.readFileSync(`${DATA}${i + 1}.tsv`, 'utf8').split('\n')
            .filter(l => l.includes('key of boundaries') || /^\d/.test(l));
        assert.deepEqual(generate(year), baseline);
    });
});
