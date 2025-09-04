const logMessage = require('../services/logService'); // Lo crearemos después
const { processMessage } = require('../services/messageProcessor'); // Lo crearemos después

// Para verificar el webhook
const verifyWebhook = (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode && token) {
        if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
            console.log('WEBHOOK_VERIFIED');
            res.status(200).send(challenge);
        } else {
            res.sendStatus(403);
        }
    }
};

// Para recibir los mensajes
const receiveMessage = async (req, res) => {
    console.log(`recibi mensaje`);
    const body = req.body;
    console.log(`body al recibir mensaje${body}`);

    // Imprimir el mensaje entrante para depuración
    console.log(JSON.stringify(body, null, 2));

    try {
        // Guardar el log en MongoDB
        await logMessage(body);

        // Procesar el mensaje
        if (body.object) {
            if (
                body.entry &&
                body.entry[0].changes &&
                body.entry[0].changes[0] &&
                body.entry[0].changes[0].value.messages &&
                body.entry[0].changes[0].value.messages[0]
            ) {
                let from = body.entry[0].changes[0].value.messages[0].from; // número del usuario
                let msg_body = body.entry[0].changes[0].value.messages[0].text.body; // texto del mensaje
                
                // Aquí va la lógica para procesar el mensaje y responder
                await processMessage(from, msg_body);
            }
            res.sendStatus(200);
        } else {
            res.sendStatus(404);
        }
    } catch (error) {
        console.error('Error al procesar el mensaje:', error);
        res.sendStatus(500);
    }
};

module.exports = {
    verifyWebhook,
    receiveMessage
};