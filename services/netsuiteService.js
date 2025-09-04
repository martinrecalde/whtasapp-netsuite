// services/netsuiteService.js

const axios = require('axios');
const OAuth = require('oauth-1.0a');
const crypto = require('crypto');
const { URL } = require('url');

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

const createOpportunity = async (opportunityData) => {
    try {
        console.log('=== CREATING OPPORTUNITY IN NETSUITE ===');
        // 1. Construir la URL completa
        const fullUrl = new URL(process.env.NETSUITE_RESTLET_URL_OPPORTUNITY);
        
        // 2. Preparar los datos de la petición para OAuth
        const request_data = {
            url: fullUrl.toString(),
            method: 'POST',
        };

        // 3. Generar la autorización OAuth (sin manipulación manual)
        const oauthData = oauth.authorize(request_data, token);
        
        // 4. Crear el header de autorización correcto
        const authHeader = oauth.toHeader(oauthData);
        
        // 5. Agregar el realm al final del header de autorización
        authHeader.Authorization += `,realm="${process.env.NETSUITE_ACCOUNT_ID}"`;

        // Debug logs
        console.log('=== DEBUG INFO ===');
        console.log('URL:', fullUrl.toString());
        console.log('OAuth Data:', oauthData);
        console.log('Authorization Header:', authHeader.Authorization);
        console.log('Timestamp:', new Date(oauthData.oauth_timestamp * 1000).toISOString());
        console.log('==================');

        // 6. Realizar la petición
        const response = await axios({
            method: 'POST',
            url: fullUrl.toString(),
            data: opportunityData,
            headers: {
                ...authHeader,
                'Content-Type': 'application/json',
                'User-Agent': 'Node.js NetSuite Integration'
            },
            timeout: 30000 // 30 segundos de timeout
        });

        // 7. Retornar la respuesta (sin JSON.parse ya que response.data ya es un objeto)
        return response.data;

    } catch (error) {
        console.error('=== ERROR DETAILS ===');
        console.error('Error message:', error.message);
        
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Status Text:', error.response.statusText);
            console.error('Headers:', error.response.headers);
            console.error('Data:', error.response.data);
        }
        
        if (error.request) {
            console.error('Request:', error.request);
        }
        
        console.error('=====================');
        
        throw new Error(`Fallo la creación de la oportunidad en NetSuite: ${error.message}`);
    }
}

const createProspect = async (prospectData) => {
    try {
        // 1. Construir la URL completa
        const fullUrl = new URL(process.env.NETSUITE_RESTLET_URL_PROSPECT);
        
        // 2. Preparar los datos de la petición para OAuth
        const request_data = {
            url: fullUrl.toString(),
            method: 'POST',
        };

        // 3. Generar la autorización OAuth (sin manipulación manual)
        const oauthData = oauth.authorize(request_data, token);
        
        // 4. Crear el header de autorización correcto
        const authHeader = oauth.toHeader(oauthData);
        
        // 5. Agregar el realm al final del header de autorización
        authHeader.Authorization += `,realm="${process.env.NETSUITE_ACCOUNT_ID}"`;

        // Debug logs
        console.log('=== DEBUG INFO ===');
        console.log('URL:', fullUrl.toString());
        console.log('OAuth Data:', oauthData);
        console.log('Authorization Header:', authHeader.Authorization);
        console.log('Timestamp:', new Date(oauthData.oauth_timestamp * 1000).toISOString());
        console.log('==================');

        // 6. Realizar la petición
        const response = await axios({
            method: 'POST',
            url: fullUrl.toString(),
            data: prospectData,
            headers: {
                ...authHeader,
                'Content-Type': 'application/json',
                'User-Agent': 'Node.js NetSuite Integration'
            },
            timeout: 30000 // 30 segundos de timeout
        });

        // 7. Retornar la respuesta (sin JSON.parse ya que response.data ya es un objeto)
        return response.data;

    } catch (error) {
        console.error('=== ERROR DETAILS ===');
        console.error('Error message:', error.message);
        
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Status Text:', error.response.statusText);
            console.error('Headers:', error.response.headers);
            console.error('Data:', error.response.data);
        }
        
        if (error.request) {
            console.error('Request:', error.request);
        }
        
        console.error('=====================');
        
        throw new Error(`Fallo la creación del prospecto en NetSuite: ${error.message}`);
    }
};

// Función auxiliar para verificar la configuración
const verifyConfig = () => {
    const requiredEnvVars = [
        'NETSUITE_CONSUMER_KEY',
        'NETSUITE_CONSUMER_SECRET',
        'NETSUITE_TOKEN_ID',
        'NETSUITE_TOKEN_SECRET',
        'NETSUITE_ACCOUNT_ID',
        'NETSUITE_RESTLET_URL_PROSPECT'
    ];

    const missing = requiredEnvVars.filter(envVar => !process.env[envVar]);
    
    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    console.log('✅ All required environment variables are present');
};

module.exports = { 
    createProspect,
    verifyConfig,
    createOpportunity
};