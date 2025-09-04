const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB conectado exitosamente.');
    } catch (error) {
        console.error('Error al conectar con MongoDB:', error.message);
        // Salir del proceso con fallo
        process.exit(1);
    }
};

module.exports = connectDB;