const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');

const { auditarRegistro, verificarLogin } = require('./componenteWeb');

const app = express();
const port = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..'))); 

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'registro_usuarios'
});

db.connect(err => {
    if (err) throw err;
    console.log('Conectado a la base de datos MySQL');
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Html', 'Formulario.html'));
});

app.get('/tienda', (req, res) => {
    res.sendFile(path.join(__dirname, 'Html', 'Pagina.html'));
});

app.post('/check-availability', (req, res) => {
    const { type, value } = req.body;
    let query = type === 'username' ? 'SELECT * FROM usuarios WHERE username = ?' : 'SELECT * FROM usuarios WHERE email = ?';
    db.query(query, [value], (err, results) => {
        if (err) throw err;
        res.json({ available: results.length === 0 });
    });
});

app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    auditarRegistro(username, email);

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const query = 'INSERT INTO usuarios (username, email, password) VALUES (?, ?, ?)';
        db.query(query, [username, email, hashedPassword], (err, results) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({ success: false, message: 'Usuario o correo electrónico ya existente.' });
                }
                return res.status(500).json({ success: false, message: 'Error en la base de datos.' });
            }
            res.json({ success: true, user: { username, email } });
        });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Error interno en el servidor.' });
    }
});
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    verificarLogin(db, username, password, (err, resultado) => {
        if (err) return res.status(500).json({ success: false, message: 'Error en el servidor.' });
        res.json(resultado);
    });
});
app.post('/comprar', (req, res) => {
    const { carrito } = req.body;
    
    if (!carrito || carrito.length === 0) {
        return res.status(400).json({ success: false, message: 'El carrito de compras está vacío.' });
    }

    const conteoPedido = {};
    carrito.forEach(item => {
        conteoPedido[item.name] = (conteoPedido[item.name] || 0) + 1;
    });

    db.beginTransaction(err => {
        if (err) return res.status(500).json({ success: false, message: 'Error al iniciar la transacción.' });

        const promesasActualizacion = Object.keys(conteoPedido).map(nombrePastel => {
            return new Promise((resolve, reject) => {
                const cantidadPedida = conteoPedido[nombrePastel];
                db.query('SELECT stock FROM pasteles WHERE nombre = ?', [nombrePastel], (err, rows) => {
                    if (err || rows.length === 0) return reject(`El producto "${nombrePastel}" no está registrado.`);
                    
                    if (rows[0].stock < cantidadPedida) {
                        return reject(`Stock insuficiente para "${nombrePastel}". Quedan ${rows[0].stock} unidades.`);
                    }
                    db.query('UPDATE pasteles SET stock = stock - ? WHERE nombre = ?', [cantidadPedida, nombrePastel], (err, result) => {
                        if (err) return reject(err);
                        resolve();
                    });
                });
            });
        });
        Promise.all(promesasActualizacion)
            .then(() => {
                db.commit(err => {
                    if (err) {
                        db.rollback(() => res.status(500).json({ success: false, message: 'Error al confirmar la transacción.' }));
                    } else {
                        res.json({ success: true, message: '¡Pedido procesado y stock actualizado en la base de datos!' });
                    }
                });
            })
            .catch(errorMensaje => {
                db.rollback(() => {
                    res.status(400).json({ success: false, message: typeof errorMensaje === 'string' ? errorMensaje : 'Error al verificar stock.' });
                });
            });
    });
});

app.listen(port, () => {
    console.log(`Servidor corriendo en http://localhost:${port}`);
});