import paschalion from './Paschalion.js';
import evaluate from './evaluate.js';
import assert from './assert.js';
import { parseCommands, parseFastingRules, parseSaints, parseLife } from './parsing.js';

/**
 * Variables that the expressions in the data files ("Cmd", "Tone", "Value") refer to.
 * Days are counted from the Paschas around `year` (the date's own year unless given).
 */
function dayContext(date, dRank, year = date.year) {
    return {
        dRank,
        dow: date.dayOfWeek,
        doy: date.dayOfYear,
        nday: date.daysSince(paschalion(year).pascha),
        ndayP: date.daysSince(paschalion(year - 1).pascha),
        ndayF: date.daysSince(paschalion(year + 1).pascha),
        Year: year,
        GS: 1,
    };
}

// a rank that is not a number counts as 0, as in Perl (el/xml/lives/08160600.xml has Type="Ἅγιος Ἀπόστολος")
const maxRank = saints => saints.reduce((max, s) => s.type === null ? max : Math.max(max, Number(s.type) || 0), -1);

/** Merges the saint's lives files (every level of the language path, general to specific) into `saint`. */
function readLives(db, saint, ctx) {
    Object.assign(saint, { info: null, life: null, name: null, ref: null, hymns: null });

    for (const text of db.lives(saint.cid)) {
        const [s, svc] = parseLife(text, { ...ctx, dRank: +saint.type });
        for (const [key, value] of Object.entries(s)) {
            if (key === 'name' || key === 'info') {
                if (value !== null) {
                    saint[key] = { ...saint[key], ...value };
                }
            } else if (key === 'hymns') {
                if (value !== null) saint.hymns = value; // the most specific language that has hymns (cu/ru has none: cu's stay)
            } else {
                saint[key] = value;
            }
        }
        if (svc.length > 0) {
            saint.services = [...(saint.services ?? []), ...svc];
        }
    }
    return saint;
}

/**
 * One saint (commemoration `cid`) as of `date`: name, life, info and services, read the same way
 * as for the saints of a day. The date matters because some names depend on it ("Cmd").
 */
export function readSaint(db, date, cid) {
    return readLives(db, { cid: String(cid), type: null }, dayContext(date));
}

export default class Ponomar {
    constructor(db, date) {
        this.db = db;
        this.date = date;

        const ctx = dayContext(date);
        const { nday, ndayP } = ctx;

        // the Triodion covers the 70 days before Pascha; the Pentecostarion (counted from the last Pascha) the rest
        const text = (nday >= -70 && nday < 0) ? db.triodion(-nday)
            : db.pentecostarion((nday < -70 ? ndayP : nday) + 1);

        // pentecostarion
        this.saints = [...parseSaints(text, 'pentecostarion', ctx)];
        assert(this.saints.length > 0);

        this.tone = this.saints.reduce((tone, s) => s.type !== null ? +s.type : tone, 0) || 8;

        // menaion
        this.saints.push(...parseSaints(db.menaion(date.month, date.day), 'menaion', ctx));

        // read lives into saint object
        for (const saint of this.saints) {
            readLives(db, saint, ctx);
        }

        this.dayRank = maxRank(this.saints);
        ctx.dRank = this.dayRank;

        for (const code of parseFastingRules(db.fasting(), ctx)) {
            this.fastingCode = code;  // last one wins...
        }

        const haveLiturgy = this.saints.some(s => s.services?.some(svc => svc.type === 'liturgy'));

        this.commands = haveLiturgy ? [...parseCommands(db.divineLiturgy(), ctx)] : [];
    }

    execCommand(rank) {
        for (const saint of this.saints) {
            const cid = +saint.cid;
            if (saint.src === 'pentecostarion' && (
                (cid >= 9000 && cid <= 9315) ||
                (cid >= 9849 && cid <= 9900)
            )) {
                for (const service of saint.services) {
                    this._execCommand(service, rank);
                }
            }
        }
    }

    /** Rank of the day from the Menaion alone. */
    get dRank() {
        return maxRank(this.saints.filter(s => s.src === 'menaion'));
    }

    _any(name, ctx) {
        return this.commands.some(cmd => cmd.name === name && evaluate(cmd.value, ctx));
    }

    _execCommand(service, rank) {
        if (service.type !== 'liturgy') {
            return;
        }

        const { Year, GS, ...todayCtx } = dayContext(this.date, rank);

        // step 0. first check if transfer is implemented
        // transfer is not implemented during the Pentecostarion / Lenten Triodion periods
        // (this information is coded in DivineLiturgy.xml)
        // or the user may override transfer by calling addCommands('Transfer', 0)
        if (this.commands.some(cmd => cmd.name === 'Transfer' && !evaluate(cmd.value, todayCtx))) {
            return;
        }

        // step 1. Check if readings today are suppressed or transferred
        if (this.commands.some(cmd => evaluate(cmd.value, todayCtx) &&
                (cmd.name === 'Suppress' || cmd.name === 'Class3Transfers'))) {
            // TODO: we have to figure out if today has Menaion readings.
            // if (grep { $_ -> hasReadings() } map { $_ -> getServices('liturgy') } $self -> { parent } -> { ponomar } -> getSaints('menaion')) {
            delete service.readings;
            return;
        }

        // step 2. take readings transferred from tomorrow, then from yesterday
        if (this._any('TransferRulesB', todayCtx)) {
            this._takeTransferredReadings(service, 1);
        }
        if (this._any('TransferRulesF', todayCtx)) {
            this._takeTransferredReadings(service, -1);
        }
    }

    _takeTransferredReadings(service, offset) {
        const date = this.date.add(offset);
        const other = new Ponomar(this.db, date);
        // counted from today's Paschas even when the neighbour day is in another year (as Perl does)
        const { Year, ...ctx } = dayContext(date, other.dRank, this.date.year);

        if (!this._any('Class3Transfers', ctx)) {
            return;
        }
        for (const s of other.saints) {
            if (s.src !== 'pentecostarion' || s.services === undefined) continue;
            for (const svc of s.services) {
                if (svc.type === 'liturgy' && svc.readings) {
                    service.readings = [...(service.readings ?? []), ...svc.readings.map(r => ({ ...r, cid: s.cid }))]; // the day they come from, as Perl's getSaint()
                }
            }
        }
    }
}
