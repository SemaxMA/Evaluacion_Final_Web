const bcrypt = require('bcrypt');

function auditarRegistro(username, email) {
    const timestamp = new Date().toLocaleString('es-CL', { timeZone: 'America/Santiago' });
    console.log(`\n================================================================`);
    console.log(`📝 [Módulo Auditoría] - ${timestamp}`);
    console.log(`👤 Intento de Registro -> Usuario: @${username} | Email: ${email}`);
    console.log(`================================================================\n`);
    return { valido: true, fechaLog: timestamp };
}

function verificarLogin(db, username, password, callback) {
    const query = 'SELECT * FROM usuarios WHERE username = ?';
    
    db.query(query, [username], async (err, results) => {
        if (err) return callback(err, null);
        if (results.length === 0) {
            return callback(null, { success: false, message: 'Usuario no encontrado.' });
        }

        const usuario = results[0];
        const coinciden = await bcrypt.compare(password, usuario.password);
        
        if (coinciden) {
            callback(null, { 
                success: true, 
                user: { id: usuario.id, username: usuario.username, email: usuario.email } 
            });
        } else {
            callback(null, { success: false, message: 'Contraseña incorrecta.' });
        }
    });
}

module.exports = { auditarRegistro, verificarLogin };