const axios = require('axios');

const sendTextMessage = async (to, text) => {
        let recipientNumber = to;
    if (recipientNumber.startsWith('549')) {
        recipientNumber = '54' + recipientNumber.substring(3);
    }
    const url = `https://graph.facebook.com/v22.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
    const data = {
        messaging_product: 'whatsapp',
        to: recipientNumber,
        type: 'text',
        text: {
            body: text
        }
    };
    const headers = {
        'Authorization': `Bearer ${process.env.WHATSAPP_TOKEN}`, //Bearer ${process.env.WHATSAPP_TOKEN}
        'Content-Type': 'application/json'
    };

    try {
        await axios.post(url, data, { headers });
        console.log(`Mensaje enviado a ${to}`);
    } catch (error) {
        console.error('Error al enviar mensaje de WhatsApp:', error.response.data);
    }
};

module.exports = { sendTextMessage };