// services/netsuiteService.js

const axios = require('axios');
const OAuth = require('oauth-1.0a');
const crypto = require('crypto');
const { URL } = require('url'); // Importamos el módulo URL nativo de Node.js


const oauth = OAuth({
    consumer: {
        key: process.env.NETSUITE_CONSUMER_KEY,
        secret: process.env.NETSUITE_CONSUMER_SECRET
    },
    signature_method: 'HMAC-SHA256',
    hash_function(base_string, key) {
        return crypto
            .createHmac('sha256', key)
            .update(base_string)
            .digest('base64');
    }
});

const token = {
    key: process.env.NETSUITE_TOKEN_ID,
    secret: process.env.NETSUITE_TOKEN_SECRET
};



const createProspect = async (prospectData) => {

    // --- INICIO DE LA CORRECCIÓN DEFINITIVA ---

    // 1. Parseamos la URL completa del .env para separar sus componentes
    const fullUrl = new URL(process.env.NETSUITE_RESTLET_URL_PROSPECT);

    // 2. Obtenemos la URL base (sin parámetros de consulta)
    const baseUrl = fullUrl.origin + fullUrl.pathname;

    // 3. Extraemos los parámetros de la URL (?script=...&deploy=...) a un objeto
    const queryParams = Object.fromEntries(fullUrl.searchParams.entries());

    // 4. Preparamos los datos para la firma.
    //    Le damos a la librería la URL base y los parámetros por separado.
    const request_data = {
        url: fullUrl.toString(),
        method: 'POST',
    };
    const oauthData = oauth.authorize(request_data, token);
    let header = oauth.toHeader(oauthData);
    // El resto del código para generar la cabecera es el mismo que ya corregimos
    const encodedSig = oauth.percentEncode(oauthData.oauth_signature);
    header.Authorization = header.Authorization.replace(encodedSig, oauthData.oauth_signature);

    // Agregar realm
    header.Authorization += `,realm="${process.env.NETSUITE_ACCOUNT_ID}"`;

    // --- FIN DE LA CORRECCIÓN DEFINITIVA ---

    console.log('Final Authorization Header:', header.Authorization);
    console.log('URL de la Petición:', fullUrl.href);

    try {
        const response = await axios({
            method: 'POST',
            url: fullUrl.toString(),
            data: prospectData,
            headers: {
                ...header,
                'Content-Type': 'application/json'
            }
        });

        return JSON.parse(response.data);

    } catch (error) {
        console.error('Error al llamar al RESTlet de NetSuite:', error.response ? error.response.data : error.message);
        throw new Error('Fallo la creación del prospecto en NetSuite.');
    }
};

module.exports = { createProspect };