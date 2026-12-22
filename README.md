# Support Chatbot (Node.js + Express)

A rule-based customer support chatbot with its own chat page. It answers questions about bookings, services, pricing, products, consultations and refunds, and it can hold a short conversation: ask to book, and it asks you for a date.

```
You:      I want to book an appointment
Support:  What date would you like for your booking?
You:      31/02/2027
Support:  That date isn't in the calendar. What other date would suit you?
You:      24 January
Support:  Thank you. I've noted your booking for Sunday 24 January 2027.
```

It's a demo of the conversation. Bookings aren't saved anywhere, and the contact details in the replies are placeholders to change in `bot.js`.

## Features

- Understands dates the way people write them: `24 December`, `24/12/2026`, `2026-12-24`, `tomorrow`, `next Friday`. Impossible dates, past dates and dates more than a year away are explained instead of accepted
- "Today" is worked out in Nairobi time, wherever the server runs
- Suggested replies to tap, and a page that works on a phone, with a keyboard and in dark mode
- Whole-word matching, so "hi" doesn't fire on words like "this", and the more specific question wins ("a refund for my booking" is about the refund)
- Messages are shown as plain text, so typed HTML can't run on the page, and a content security policy backs that up
- A size limit, a limit of 60 messages a minute per address, and short JSON errors with no stack traces

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm start
```

Then open http://localhost:3000. Set `PORT` to use another port, or use `npm run dev` to restart automatically while you edit.

```bash
npm test        # 15 tests
```

## API

`POST /message` with JSON:

```json
{ "message": "24 December", "context": "booking-date" }
```

The answer:

```json
{ "reply": "Thank you. I've noted your booking for ...", "context": null, "suggestions": ["Book another", "Pricing"] }
```

`context` is what the bot is waiting for. Send it back with the next message. The server keeps nothing between messages, so it can be restarted, or run as several copies, without losing anyone's place.

## Structure

```
index.js          # Express server: security headers, limits, errors
bot.js            # The rules and the conversation
dates.js          # Reading and checking dates
public/           # Chat page
test/             # Tests for the rules, the dates and the server
```
