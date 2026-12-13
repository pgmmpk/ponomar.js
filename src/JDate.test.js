import { test } from 'node:test';
import assert from 'node:assert/strict';
import JDate from './JDate.js';


test('smoke', () => {
    const jdate = new JDate({day: 1, month: 2, year: 1948});

    assert.equal(jdate.jday, 2432596);
    assert.equal(jdate.day, 1);
    assert.equal(jdate.month, 2);
    assert.equal(jdate.year, 1948);
});

test('smoke2', () => {
    const jdate = JDate.fromGregorian({year: 2016, month: 3, day: 30});

    assert.equal(jdate.jday, 2457478);

    const jdate2 = JDate.fromJulianDay(2457478);
    assert.equal(jdate2.year, 2016);
    assert.equal(jdate2.month, 3);
    assert.equal(jdate2.day, 17);
});

test('toGregorian', () => {
    const jdate = JDate.fromGregorian({ year: 2016, month: 3, day: 30 });
    const gdate = jdate.toGregorian();

    assert.deepEqual(gdate, { year: 2016, month: 3, day: 30 });
});

test('dayOfWeek', () => {
    const jdate = JDate.fromGregorian({ year: 2019, month: 11, day: 16 });

    assert.equal(jdate.dayOfWeek, 6);
});

test('dayOfYear', () => {
    let jdate = JDate.fromGregorian({ year: 2019, month: 11, day: 16 });
    assert.equal(jdate.dayOfYear, 306);

    jdate = new JDate({ year: 2020, month: 2, day: 29 });
    assert.equal(jdate.dayOfYear, 366);

    jdate = new JDate({ year: 2019, month: 2, day: 28 });
    assert.equal(jdate.dayOfYear, 58);

    jdate = new JDate({ year: 2019, month: 3, day: 1 });
    assert.equal(jdate.dayOfYear, 59);

    jdate = new JDate({ year: 2019, month: 1, day: 1 });
    assert.equal(jdate.dayOfYear, 0);  // Jan 1st is 0!
});
