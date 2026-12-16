import evaluate from './evaluate.js';
import assert from './assert.js';

// Browsers have DOMParser built in; Node does not.
const { DOMParser } = globalThis.DOMParser ? globalThis : await import('@xmldom/xmldom');

export const ENTER = 'enter';
export const EXIT = 'exit';
export const TEXT = 'text';

const ELEMENT_NODE = 1;
const TEXT_NODE = 3;
const CDATA_SECTION_NODE = 4;

/**
 * Walks the XML tree, yielding {type: ENTER, tag, attrib}, {type: TEXT, text} and {type: EXIT, tag} events.
 * Elements whose "Cmd" attribute evaluates to false in `context` are skipped together with their content.
 * Without a context every element is kept.
 */
export function* scanFilter(text, context) {
    const doc = new DOMParser({ onError }).parseFromString(text.replace(/^﻿/, ''), 'text/xml');
    yield* walk(doc.documentElement, context);
}

// xmldom only (browsers ignore it): fail on malformed XML, as Perl's XML::Parser does; keep warnings quiet
function onError(level, message) {
    if (level !== 'warning') {
        throw new Error(`XML ${level}: ${message}`);
    }
}

function* walk(node, context) {
    const attrib = Object.fromEntries(Array.from(node.attributes, a => [a.name, a.value]));
    if (attrib.Cmd !== undefined && context !== undefined && !evaluate(attrib.Cmd, context)) {
        return;
    }
    yield { type: ENTER, tag: node.tagName, attrib };
    for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === ELEMENT_NODE) {
            yield* walk(child, context);
        } else if (child.nodeType === TEXT_NODE || child.nodeType === CDATA_SECTION_NODE) {
            yield { type: TEXT, text: child.data };
        }
    }
    yield { type: EXIT, tag: node.tagName };
}

export function* parseSaints(text, source, context) {
    for (const e of scanFilter(text, context)) {
        if (e.type !== ENTER) continue;
        assert(e.tag === 'SAINT' || e.tag === 'DAY', e);
        if (e.tag === 'SAINT') {
            assert(e.attrib.CId !== undefined, e);
            const { Tone } = e.attrib;
            yield {
                cid: e.attrib.CId,
                src: source,
                menologion: e.attrib.Src || '',
                type: Tone === undefined ? null : (context === undefined ? Tone : evaluate(Tone, context)),
            };
        }
    }
}

export function* parseFastingRules(text, context) {
    for (const e of scanFilter(text, context)) {
        if (e.type !== ENTER) continue;
        assert(e.tag === 'FASTING' || e.tag === 'PERIOD' || e.tag === 'RULE', e);
        assert(e.attrib.Tone === undefined, e);
        if (e.tag === 'RULE') {
            yield e.attrib.Case;
        }
    }
}

export function* parseCommands(text, context) {
    for (const e of scanFilter(text, context)) {
        if (e.type !== ENTER) continue;
        assert(e.tag === 'COMMAND' || e.tag === 'DATA', e);
        if (e.tag === 'COMMAND') {
            yield {
                name: e.attrib.Name,
                value: e.attrib.Value,
                comment: e.attrib.Comment,
            };
        }
    }
}

// XML element name => service type ('PRIMES' becomes 'prime', to follow Perl)
const SERVICES = new Map([
    ['VESPERS', 'vespers'], ['MATINS', 'matins'], ['LITURGY', 'liturgy'],
    ['SEXTE', 'sexte'], ['PRIMES', 'prime'], ['TERCE', 'terce'], ['NONE', 'none'],
]);

const HYMNS = new Map([['TROPARION', 'troparion'], ['KONTAKION', 'kontakion']]);

export function parseLife(text, context) {
    const services = [];
    const saint = {
        info: null,
        life: null,
        name: null,
        ref: null,
        hymns: null,
    };

    let readingLife = false, hymn = null;
    let serviceType;
    for (const e of scanFilter(text, context)) {
        if (e.type === ENTER) {
            const { tag, attrib } = e;
            if (tag === 'NAME') {
                const { Cmd, ...name } = attrib;
                saint.name = { ...saint.name, ...name };
            } else if (tag === 'INFO') {
                saint.info = { ...saint.info, ...attrib };
            } else if (tag === 'REF') {
                if (attrib.Type === undefined) {
                    saint.ref = attrib.CId;
                }
            } else if (tag === 'SERVICE' && attrib.Type !== undefined) {
                // Perl lets every <SERVICE> reset the rank, so a later one without Type wiped it
                // (e.g. the Nativity in cu: <SERVICE Type="8"/> then <SERVICE> blocks for hymns)
                saint.type = attrib.Type || null;  // aka rank
                if (context !== undefined) context.dRank = +saint.type;
            } else if (tag === 'SCRIPTURE') {
                if (serviceType !== undefined) {
                    const reading = {
                        effWeek: attrib.EffWeek || null,
                        pericope: attrib.Pericope || null,
                        reading: attrib.Reading,
                        type: attrib.Type || null,
                    };
                    for (const s of services) {
                        if (s.type === serviceType) {
                            s.readings.push(reading);
                        }
                    }
                }
            } else if (tag === 'LIFE') {
                const { Cmd, ...life } = attrib;
                saint.life = { ...life, Text: '' };
                readingLife = true;
            } else if (HYMNS.has(tag)) {
                const { Cmd, ...about } = attrib;
                hymn = { kind: HYMNS.get(tag), ...about, Text: '' };
                (saint.hymns ??= []).push(hymn);
            } else if (SERVICES.has(tag)) {
                serviceType = SERVICES.get(tag);
                services.push({ type: serviceType, readings: [] });
            }
        } else if (e.type === EXIT) {
            if (e.tag === 'LIFE') {
                readingLife = false;
            } else if (HYMNS.has(e.tag)) {
                hymn = null;
            } else if (SERVICES.has(e.tag)) {
                serviceType = undefined;
            }
        } else if (readingLife) {
            saint.life.Text += e.text.replace(/\r/g, '');
        } else if (hymn) {
            hymn.Text += e.text.replace(/\r/g, '');
        }
    }

    for (const s of services) {
        if (s.readings.length === 0) {
            delete s.readings;
        }
    }

    return [saint, services];
}
