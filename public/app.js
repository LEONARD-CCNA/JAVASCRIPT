const chatBox = document.getElementById('chat-box');
const suggestions = document.getElementById('suggestions');
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const sendButton = document.getElementById('send-btn');

let context = null; // what the bot is waiting for, sent back with the next message

// textContent (not innerHTML) so typed HTML is shown as text, not run
function addMessage(sender, text) {
    const p = document.createElement('p');
    p.className = sender === 'You' ? 'mine' : 'theirs';
    const name = document.createElement('span');
    name.className = 'hidden';
    name.textContent = `${sender}: `;
    p.append(name, text);
    chatBox.appendChild(p);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function showSuggestions(list = []) {
    suggestions.replaceChildren(...list.map((text) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text;
        button.addEventListener('click', () => send(text));
        return button;
    }));
    chatBox.scrollTop = chatBox.scrollHeight;
}

async function send(message) {
    addMessage('You', message);
    showSuggestions();
    sendButton.disabled = true;
    try {
        const response = await fetch('message', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, context })
        });
        const data = await response.json();
        if (!response.ok) {
            addMessage('Support', data.error || 'Something went wrong. Please try again.');
            return;
        }
        context = data.context;
        addMessage('Support', data.reply);
        showSuggestions(data.suggestions);
    } catch (error) {
        addMessage('Support', 'I could not reach the server. Check your connection and try again.');
        showSuggestions([message]);
    } finally {
        sendButton.disabled = false;
        input.focus();
    }
}

form.addEventListener('submit', (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || sendButton.disabled) return;
    input.value = '';
    send(message);
});

addMessage('Support', 'Hello! How can I help you today?');
showSuggestions(['Book an appointment', 'Services', 'Pricing', 'Refunds', 'Contact support']);
