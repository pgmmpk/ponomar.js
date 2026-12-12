// Compares this library with the Perl Ponomar API on dumps made by Dump.pm (see README).
//
//   PONOMAR_DB=ponomar/Ponomar/languages node stress/compare.js dump/2025 dump/2026
//
// Prints a summary of differences by kind, with the first example of each; exits 1 if any differ.
import fs from 'node:fs';
import { Ponomar, JDate } from '../src/index.js';
import { DatabaseFs } from '../src/DatabaseFs.js';

const dirs = process.argv.slice(2);
if (dirs.length === 0) {
    console.error('usage: node stress/compare.js DUMP_DIR...');
    process.exit(2);
}
const db = new DatabaseFs(process.env.PONOMAR_DB ?? 'ponomar/Ponomar/languages');

// services without readings are not compared
const normalize = p => {
    for (const s of p.saints) {
        s.services = s.services?.filter(x => x.readings?.length > 0);
        if (!s.services?.length) delete s.services;
    }
    return p;
};
const toObj = p => normalize(structuredClone({ tone: p.tone, fastings: p.fastingCode, saints: p.saints }));
// Perl hashes have no key order
const canon = x => Array.isArray(x) ? x.map(canon)
    : (x && typeof x === 'object') ? Object.fromEntries(Object.keys(x).sort().map(k => [k, canon(x[k])]))
    : x;
const eq = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const column = (p, key) => p.saints.map(s => s[key]);

const stats = {};
const examples = {};
const count = (kind, example) => {
    stats[kind] = (stats[kind] ?? 0) + 1;
    examples[kind] ??= example;
};

for (const dir of dirs) {
    for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
        const { date, langs } = JSON.parse(fs.readFileSync(`${dir}/${file}`, 'utf8'));
        const [year, month, day] = date.split('/').map(Number);
        for (const [lang, perl] of Object.entries(langs)) {
            const where = `${date} ${lang}`;
            count('total');
            if (perl.error) {
                count('perl error', `${where}: ${perl.error}`);
                continue;
            }
            let before, after;
            try {
                const p = new Ponomar(db.lang(lang), new JDate({ year, month, day }));
                before = toObj(p);
                p.execCommand(Math.max(...p.saints.map(s => s.type)));
                after = toObj(p);
            } catch (e) {
                count('js error', `${where}: ${e.message}`);
                continue;
            }
            const expected = normalize(perl.ponomar);
            const expectedAfter = normalize(perl.ponomarReordered);
            if (eq(expected, before) && eq(expectedAfter, after)) {
                count('identical');
                continue;
            }
            count('different', where);
            if (expected.tone !== before.tone) count('tone', `${where}: perl ${expected.tone}, js ${before.tone}`);
            if (expected.fastings !== before.fastings) count('fasting', `${where}: perl ${expected.fastings}, js ${before.fastings}`);
            if (!eq(column(expected, 'cid'), column(before, 'cid'))) {
                count('saint list', where);
                continue;
            }
            for (const key of ['name', 'info', 'life', 'ref', 'type', 'menologion', 'services']) {
                if (!eq(column(expected, key), column(before, key))) count(`saint ${key}`, where);
            }
            if (eq(expected, before)) count('readings after transfers', where);
        }
    }
}

console.log(JSON.stringify({ stats, examples }, null, 2));
process.exitCode = stats.different || stats['js error'] ? 1 : 0;
