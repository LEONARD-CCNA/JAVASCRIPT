// The chatbot's rules. No Express here, so every rule can be tested on its own.
//
// reply(message, context, today) returns { reply, context, suggestions }. The context is what the bot is waiting for
// ("booking-date"), so that a bare "24 December" is understood as the answer to its question. The page sends it back
// with the next message, which means the server has nothing to remember.
const { findDate, formatDate, todayInNairobi, DAY } = require('./dates');

const MAX_DAYS_AHEAD = 365;
const MENU = ['Book an appointment', 'Services', 'Pricing', 'Refunds', 'Contact support'];

// True if the message contains any of the words as a whole word,
// so "hi" matches "hi there" but not "this" or "shipping"
function hasWord(message, words) {
    return words.some((word) => new RegExp(`\\b${word}\\b`).test(message));
}

const say = (reply, suggestions = [], context = null) => ({ reply, suggestions, context });

const BOOKINGS = { 'booking-date': 'booking', 'consultation-date': 'free consultation' };

function askForDate(context) {
    return say(`What date would you like for your ${BOOKINGS[context]}? You can write 24 December, 24/12/2026 or tomorrow.`,
        ['Tomorrow', 'Next Monday', 'Never mind'], context);
}

function takeDate(message, context, today) {
    const { found, date } = findDate(message, today);
    if (!found) return null;
    const retry = (reason) => say(`${reason} What other date would suit you?`, ['Tomorrow', 'Next Monday', 'Never mind'], context);
    if (!date) return retry("That date isn't in the calendar.");
    if (date < today) return retry(`${formatDate(date)} has already passed.`);
    if (date - today > MAX_DAYS_AHEAD * DAY) return retry('We only take bookings up to a year ahead.');
    return say(`Thank you. I've noted your ${BOOKINGS[context]} for ${formatDate(date)}. We'll confirm it shortly.`,
        ['Book another', 'Pricing', 'Contact support']);
}

// Checked in order: the more specific question first, so "refund for my booking" is about the refund
const RULES = [
    { words: ['cancel', 'reschedule'], answer: () => say('To change or cancel a booking, email support@example.com with your name and the date you booked.', ['Contact support', 'Refunds']) },
    { words: ['refund', 'refunds', 'money back'], answer: () => say('Our refund policy is at www.example.com/refund-policy. If something went wrong with an order, our support team can help.', ['Contact support']) },
    { words: ['consultation', 'consultations'], date: 'consultation-date' },
    { words: ['book', 'booking', 'bookings', 'appointment', 'reserve'], date: 'booking-date' },
    { words: ['price', 'prices', 'pricing', 'cost', 'costs', 'how much'], answer: () => say('Our prices are at www.example.com/pricing. Consultations are free.', ['Book a consultation', 'Services']) },
    { words: ['service', 'services'], answer: () => say('We offer bookings, free consultations and product advice. Which would you like?', ['Book an appointment', 'Book a consultation', 'Products']) },
    { words: ['product', 'products'], answer: () => say('We sell electronics, clothing and food. For prices, see www.example.com/pricing.', ['Pricing', 'Contact support']) },
    { words: ['support', 'contact', 'agent', 'human', 'phone', 'email'], answer: () => say('You can reach our support team at support@example.com or on +123-456-7890.', ['Book an appointment', 'Refunds']) },
    { words: ['help', 'menu'], answer: () => say('I can help with bookings, consultations, services, prices, products and refunds. What do you need?', MENU) },
    { words: ['thanks', 'thank you', 'asante'], answer: () => say("You're welcome. Is there anything else?", MENU) },
    { words: ['bye', 'goodbye', 'kwaheri'], answer: () => say('Goodbye, and thank you for getting in touch.') },
    { words: ['hello', 'hi', 'hey', 'habari', 'jambo'], answer: () => say('Hello! How can I help you today?', MENU) },
];

function reply(rawMessage, context = null, today = todayInNairobi()) {
    const message = typeof rawMessage === 'string' ? rawMessage.toLowerCase().trim() : '';
    const waitingFor = Object.hasOwn(BOOKINGS, String(context)) ? context : null;

    if (!message) {
        return say('Please type a message.', waitingFor ? [] : MENU, waitingFor);
    }
    if (waitingFor) {
        if (hasWord(message, ['never mind', 'nevermind', 'no', 'stop', 'cancel'])) {
            return say('No problem. What else can I help with?', MENU);
        }
        const booked = takeDate(message, waitingFor, today);
        if (booked) return booked;
    }

    const rule = RULES.find((r) => hasWord(message, r.words));
    if (rule?.date) {
        return takeDate(message, rule.date, today) ?? askForDate(rule.date);
    }
    if (rule) {
        return rule.answer();
    }
    if (waitingFor) {
        return say("I couldn't find a date in that. Try 24 December, 24/12/2026 or tomorrow.", ['Tomorrow', 'Next Monday', 'Never mind'], waitingFor);
    }
    return say("Sorry, I didn't understand that. Here's what I can help with:", MENU);
}

module.exports = { reply, MENU };
