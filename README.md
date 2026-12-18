# Support Chatbot (Node.js + Express)

A rule-based customer support chatbot with a simple web chat page. It recognises keywords in the user's message and answers questions about bookings, services, pricing, products, consultations, refunds and support contacts.

## Features

- Chat page served by Express from `public/`
- Whole-word keyword matching, so "hi" doesn't fire on words like "this"
- Booking flow that picks up a date written as `YYYY-MM-DD`
- Messages are shown as plain text, so typed HTML can't run on the page

## Run it

```bash
npm install
npm start
```

Then open http://localhost:3000. Use `npm run dev` to restart automatically while you edit.

## API

`POST /message` with JSON `{ "message": "I want to book on 2026-12-24" }`

The server answers `{ "reply": "Great! I have noted your booking for 2026-12-24. ..." }`

## Structure

```
index.js          # Express server and chatbot rules
public/
├── index.html    # Chat page
├── app.js        # Sends messages, shows replies
└── style.css
```
