# ponomar.js
[![Actions Status](https://github.com/pgmmpk/ponomar.js/workflows/Node%20CI/badge.svg)](https://github.com/pgmmpk/ponomar.js/actions)

JS libraries to compute liturgical readings.

Includes useful tools:

- sunrise/sunset computation
- Julian/Gregorian date conversion
- Ponomar api to load day's commemorations and liturgical readings

## Building

Plain ES modules with no build step: they run as-is in Node 22+, Bun and modern browsers.
The only dependency, `@xmldom/xmldom`, is loaded in Node; browsers use their built-in `DOMParser`.

Tests need the Ponomar data sub-module. If you cloned without `--recursive`:
```bash
git submodule update --init --depth 1
```

Then:
```bash
npm install
npm test
```

### Comparing with the Perl API

`stress/compare.js` checks this library against the Perl
[perl-ponomar-api](https://github.com/typiconman/perl-ponomar-api) day by day and language by language:

1. Dump the Perl output with `Dump.pm` (needs Perl with `XML::Parser`, `YAML::Tiny`, `File::ShareDir`).
   It writes one JSON file per day:
    ```bash
    PERL5LIB=../perl-ponomar-api/lib perl Dump.pm 1/1/2025 1/1/2026 dump/2025
    ```
   (dates are Julian, `M/D/YYYY`; the Perl API finds the data through `File::ShareDir` or its `DATAPATH`).
2. Run the comparison on the same data:
    ```bash
    PONOMAR_DB=ponomar/Ponomar/languages node stress/compare.js dump/2025
    ```
   It prints how many days are identical and the first example of each kind of difference,
   and exits with 1 if anything differs. On the 2025–2027 data (7665 day/language pairs) all are identical.

## Using

### Julian date to Gregorian date
```js
import { JDate } from 'ponomar';

const jdate = new JDate({year: 2019, month: 11, day: 14});
const gdate = jdate.toGregorian();  // convert to Gregorian calendar
// { year: 2019, month: 11, day: 1 }
```

### Gregorian date to Julian date
```js
const jdate = JDate.fromGregorian({year: 2019, month: 11, day: 1});
// { year: 2019, month: 11, day: 14 }
```

### Sunrise and Sunset at a given location

Input required:
* Julian date (year, month, day)
* longitude
* latitude
* local time offset from UTC (in hours)

For example, to compute sunrize and sunset time in NYC on November 14 2019 (Gregorian),
we need the following:
* `JDate.fromGregorian({year: 2019, month: 11, day: 14})` - the date
* `-74.02` - the longitude
* `40.72` - the latitude
* `-5.0` - offset between local time and Greenwich time

Putting all this together:
```js
const jdate = JDate.fromGregorian({year: 2019, month: 11, day: 14});
const [sunrise, sunset] = jdate.getSunriseSunset(-74.02, 40.72, {tzoffset: -5.0})
// 06:41 16:39
```

### Computing Pascha

```js
import { paschalion } from 'ponomar';

const year = 2016;
const info = paschalion(year);
console.log(info.pascha);          // Julian date of Pascha
console.log(info.indiction);       // Indiction of this year
console.log(info.solarCycle);      // Solar cycle
console.log(info.lunarCycle);      // Lunar cycle
console.log(info.concurrent);      // concurrent
console.log(info.foundation);      // foundation
console.log(info.epacta);          // epacta
console.log(info.keyOfBoundaries)  // slavonic key of this year
```

### Ponomar API

To use `Ponomar` API one needs:
1. Date (a JDate object)
2. Language (suported languages: `cu`, `cu/ru`, `en`, `fr`, `el`, `zh/Hans`, `zh/Hant`)
3. Database object, representing Ponomar data files (see more below)

```js
import { Ponomar, JDate } from 'ponomar';
import { DatabaseFs } from 'ponomar/fs';

const db = new DatabaseFs('ponomar/Ponomar/languages').lang('en');
const now = new Date();
const today = JDate.fromGregorian({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
const ponomar = new Ponomar(db, today);

console.log(ponomar.tone);
// 8
for (const saint of ponomar.saints) {
    console.log(saint.name?.Nominative);
    for (const service of saint.services ?? []) {
        for (const reading of service.readings ?? []) {
            console.log('\t', service.type, reading.reading, reading.pericope);
        }
    }
}
```

#### Ponomar Database objects

`Database` object represents liturgical data (Triodion, Pentecostarion, Menaion, etc.).
It is an abstract class, that uses data access `Engine` to actually access data. There are
several implementations of `Database` class.

1. `DatabaseFs` - reads data from disk (can only be used with `node` programs as file
   access is not available in browsers)
   ```js
   import { DatabaseFs } from 'ponomar/fs';
   const db = new DatabaseFs('ponomar/Ponomar/languages');
   ```

2. `DatabaseHttp` - reads data from a URL serving one JSON object that maps file paths
   (as under `ponomar/Ponomar/languages`, e.g. `en/xml/01/01.xml`) to their text
   ```js
   const db = await DatabaseHttp.load('https://ponomar.net/db.json');
   ```
   Note that we load asynchronously.
