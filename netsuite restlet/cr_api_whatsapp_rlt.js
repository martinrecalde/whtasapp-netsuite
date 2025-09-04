/**
 * @NApiVersion 2.1
 * @NScriptType Restlet
 * @Author Martin Recalde & Gemini
 * @Description RESTlet para crear prospectos (Leads) desde WhatsApp.
 */
define(['N/record', 'N/log'], function (record, log) {

    const post = (request) => {
        // 1. Estructura de respuesta estándar
        let response = {
            error: false,
            message: "",
            id: null
        };

        log.debug('Request Body', request);

        try {
            // 2. Crear un nuevo registro de tipo Prospecto (Lead)
            const prospectRecord = record.create({
                type: record.Type.LEAD, // 'lead' es el ID interno para Prospecto
                isDynamic: true
            });

            const partesDelNombre = request.nombre.split(' ');
            const nombreSplit = partesDelNombre[0];
            const apellido = partesDelNombre[1];

            // 3. Asignar valores desde el request a los campos del registro
            // Asumimos que el request enviará estos campos.
            // 'companyname' es obligatorio en NetSuite.
            prospectRecord.setValue({
                fieldId: 'isperson',
                value: 'T' // Usamos el nombre si no viene la compañía
            });
            prospectRecord.setValue({
                fieldId: 'companyname',
                value: request.nombre // Usamos el nombre si no viene la compañía
            });

            prospectRecord.setValue({
                fieldId: 'firstname',
                value: nombreSplit || ''
            });

            prospectRecord.setValue({
                fieldId: 'lastname',
                value: apellido || '.' // Apellido es a veces requerido, un punto es un buen default
            });

            prospectRecord.setValue({
                fieldId: 'phone',
                value: request.telefono || ''
            });

            prospectRecord.setValue({
                fieldId: 'subsidiary',
                value: 2 // Cambiar según tu configuración de subsidiaria
            });

            prospectRecord.setValue({
                fieldId: 'comments',
                value: request.intencion // Cambiar según tu configuración de subsidiaria
            });

            // Puedes agregar más campos que necesites aquí, por ejemplo:
            // prospectRecord.setValue({ fieldId: 'email', value: request.email });
            // prospectRecord.setValue({ fieldId: 'comments', value: 'Prospecto creado desde WhatsApp' });


            // 4. Guardar el registro en NetSuite
            const newProspectId = prospectRecord.save({
                ignoreMandatoryFields: true // Es útil para empezar a probar
            });

            log.audit('Prospecto Creado', `ID: ${newProspectId}`);

            // 5. Preparar la respuesta de éxito
            response.message = 'OK';
            response.id = newProspectId;

        } catch (e) {
            log.error('Error al crear el prospecto', e);

            // 6. Preparar la respuesta de error
            response.error = true;
            response.message = `Error: ${e.message}`;
        }

        // 7. Devolver la respuesta como un string JSON
        return JSON.stringify(response);
    };

    return {
        post: post
    };
});