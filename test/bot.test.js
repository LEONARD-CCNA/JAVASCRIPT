const { test } = require('node:test');
const assert = require('node:assert/strict');
const { reply } = require('../bot');
const { findDate, formatDate, todayInNairobi } = require('../dates');

const TODAY = new Date(Date.UTC(2026, 11, 22)); // Tuesday 22 December 2026
const ask = (message, context) => reply(message, context, TODAY);
const iso = (text) => findDate(text, TODAY).date?.toISOString().slice(0, 10) ?? null;

test('a booking takes two messages: the question, then just the date', () => {
    const first = ask('I want to book an appointment');
    assert.equal(first.context, 'booking-date');
    assert.match(first.reply, /What date/);
    const second = ask('2026-12-24', first.context);
    assert.match(second.reply, /booking for Thursday 24 December 2026/);
    assert.equal(second.context, null);
});

test('a booking with the date in it takes one', () => {
    assert.match(ask('Book me in for 24/12/2026 please').reply, /Thursday 24 December 2026/);
});

test('dates that cannot be booked are explained, and the bot keeps waiting', () => {
    for (const [message, why] of [['2026-02-31', /isn't in the calendar/], ['2026-13-40', /isn't in the calendar/],
        ['2025-12-24', /already passed/], ['2029-01-01', /up to a year/]]) {
        const r = ask(message, 'booking-date');
        assert.match(r.reply, why, message);
        assert.equal(r.context, 'booking-date');
    }
});

test('you can change your mind, or ask something else halfway', () => {
    assert.equal(ask('never mind', 'booking-date').context, null);
    assert.match(ask('how much is it?', 'booking-date').reply, /prices/);
    assert.equal(ask('erm', 'booking-date').context, 'booking-date');
});

test('dates are read the way people write them', () => {
    assert.equal(iso('24 December'), '2026-12-24');
    assert.equal(iso('Dec 24th, 2026'), '2026-12-24');
    assert.equal(iso('the 3rd of January'), '2027-01-03'); // already gone this year
    assert.equal(iso('tomorrow'), '2026-12-23');
    assert.equal(iso('day after tomorrow'), '2026-12-24');
    assert.equal(iso('next Friday'), '2026-12-25');
    assert.equal(iso('Tuesday'), '2026-12-29'); // said on a Tuesday
    assert.equal(iso('29 February 2027'), null);
    assert.equal(findDate('hello', TODAY).found, false);
    assert.equal(formatDate(TODAY), 'Tuesday 22 December 2026');
});

test('today is the day in Nairobi, not in UTC', () => {
    assert.equal(todayInNairobi(new Date('2026-12-22T22:30:00Z')).toISOString().slice(0, 10), '2026-12-23');
});

test('the more specific question wins', () => {
    assert.match(ask('I want a refund for my booking').reply, /refund policy/);
    assert.match(ask('cancel my appointment').reply, /change or cancel/);
    assert.equal(ask('Book a consultation').context, 'consultation-date');
});

test('words are matched whole', () => {
    assert.match(ask('hi').reply, /^Hello/);
    assert.match(ask('this shipping').reply, /didn't understand/);
});

test('every suggestion leads somewhere', () => {
    const seen = new Set();
    const visit = (message, context) => {
        const key = `${message}|${context}`;
        if (seen.has(key)) return;
        seen.add(key);
        const r = ask(message, context);
        assert.doesNotMatch(r.reply, /didn't understand|couldn't find/, `"${message}"`);
        r.suggestions.forEach((s) => visit(s, r.context));
    };
    visit('help', null);
    assert.ok(seen.size > 10);
});

test('odd input is handled calmly', () => {
    for (const odd of [undefined, null, 42, {}, [], '', '   ']) assert.match(ask(odd).reply, /type a message/);
    assert.equal(ask('hello', '__proto__').context, null);
    assert.equal(ask('hello', 'constructor').context, null);
});
