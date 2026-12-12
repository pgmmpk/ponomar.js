import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseFs } from './DatabaseFs.js';

const PONOMAR_DB = process.env.PONOMAR_DB ?? new URL('../ponomar/Ponomar/languages', import.meta.url).pathname;
const db = new DatabaseFs(PONOMAR_DB);

test('triodion', () => {
    const result = db.lang('en').triodion(20);
    assert.equal(result, `<DAY>\r
<SAINT SId="0" CId="9820" Tone="((ndayP - dow) / 7) % 8"/>\r
</DAY>`);
});

test('lives', () => {
    for ( const text of db.lang('cu').lives(923)) {
        assert.equal(text, `<SAINT>\r
<NAME Nominative="Прпⷣбнагѡ ѳѡмы̀ ю҆ро́дивагѡ (ок. 546-560)"/>\r
<NAME Short="Прпⷣбнагѡ ѳѡмы̀"/>\r
</SAINT>\r
`);
    }
});