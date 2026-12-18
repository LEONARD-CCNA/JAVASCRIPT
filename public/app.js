const chatBox = document.getElementById('chat-box');
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');

// textContent (not innerHTML) so typed HTML is shown as text, not run
function addMessage(sender, text) {
    const p = document.createElement('p');
    const name = document.createElement('strong');
    name.textContent = `${sender}: `;
    p.appendChild(name);
    p.appendChild(document.createTextNode(text));
    chatBox.appendChild(p);
    chatBox.scrollTop = chatBox.scrollHeight;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message) return;

    addMessage('You', message);
    input.value = '';

    try {
        const response = await fetch('/message', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });
        const data = await response.json();
        addMessage('Bot', data.reply);
    } catch (error) {
        addMessage('Bot', 'Sorry, I could not reach the server. Please try again.');
    }
});

addMessage('Bot', 'Hello! Ask me about bookings, services, pricing, products, refunds or consultations.');
