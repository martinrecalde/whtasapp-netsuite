// 1. Importar las librerías necesarias
require('dotenv').config(); // Carga las variables de entorno del archivo .env
const express = require('express');
const connectDB = require('./config/db');

// 2. Conectar a la base de datos
connectDB();

// 3. Inicializar la aplicación Express
const app = express();

// 4. Middlewares
// Permite que Express entienda JSON en el cuerpo de las peticiones
app.use(express.json()); 

// 5. Definir las rutas
app.use('/webhook', require('./routes/whatsappRoutes'));

// Ruta de prueba para saber que el servidor funciona
app.get('/', (req, res) => {
    res.send('¡El servidor de integración está funcionando!');
});

// 6. Iniciar el servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});