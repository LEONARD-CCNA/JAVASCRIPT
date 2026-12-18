const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Express has a built-in JSON parser, so body-parser is no longer needed
app.use(express.json());

// Serve the chat page from the "public" folder
app.use(express.static(path.join(__dirname, 'public')));

// True if the message contains any of the words as a whole word,
// so "hi" matches "hi there" but not "this" or "shipping"
function hasWord(message, words) {
    return words.some((word) => new RegExp(`\\b${word}\\b`).test(message));
}

function getReply(rawMessage) {
    const message = String(rawMessage || '').toLowerCase().trim();

    if (!message) {
        return 'Please type a message.';
    }
    if (message.includes('contact support') || hasWord(message, ['support', 'contact'])) {
        return 'You can contact our support team at support@example.com or call us at +123-456-7890. How else can I assist you?';
    }
    if (hasWord(message, ['book', 'booking', 'bookings'])) {
        const bookingDate = message.match(/\d{4}-\d{2}-\d{2}/); // e.g. 2026-12-24
        if (bookingDate) {
            return `Great! I have noted your booking for ${bookingDate[0]}. We will confirm it shortly.`;
        }
        return 'Sure! What date would you like to book? Please provide it in the format YYYY-MM-DD.';
    }
    if (hasWord(message, ['refund', 'refunds'])) {
        return 'Our refund policy can be found at www.example.com/refund-policy. Feel free to ask if you have any questions.';
    }
    if (hasWord(message, ['price', 'prices', 'pricing', 'cost'])) {
        return 'Our pricing information is available at www.example.com/pricing. Is there a specific product or service you need pricing for?';
    }
    if (hasWord(message, ['consultation', 'consultations'])) {
        return 'We offer free consultations. Would you like to schedule one? If so, please provide a preferred date.';
    }
    if (hasWord(message, ['service', 'services'])) {
        return 'We offer a variety of services including bookings, consultations, and product information. What would you like to know more about?';
    }
    if (hasWord(message, ['product', 'products'])) {
        return 'We offer products in categories such as electronics, clothing, and food. Would you like more details about a specific category?';
    }
    if (hasWord(message, ['help'])) {
        return 'I am here to assist you. You can ask about bookings, services, pricing, consultations, or products.';
    }
    if (hasWord(message, ['hello', 'hi', 'hey'])) {
        return 'Hello! How can I assist you today?';
    }
    return 'Sorry, I didn’t understand that. Could you please clarify or ask for help?';
}

app.post('/message', (req, res) => {
    const message = req.body ? req.body.message : '';
    res.json({ reply: getReply(message) });
});

// Start the server only when run directly (not when imported by tests)
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

module.exports = { app, getReply };
