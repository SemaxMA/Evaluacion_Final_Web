document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.btn-toggle-password').forEach(button => {
        button.addEventListener('click', function() {
            const targetId = this.getAttribute('data-target');
            const inputContrasena = document.getElementById(targetId);
            
            if (inputContrasena.type === 'password') {
                inputContrasena.type = 'text';
                this.textContent = '🍰';
            } else {
                inputContrasena.type = 'password';
                this.textContent = '🍒'; 
            }
        });
    });

    const btnTabLogin = document.getElementById('btnTabLogin');
    const btnTabRegistro = document.getElementById('btnTabRegistro');
    const seccionLogin = document.getElementById('seccionLogin');
    const seccionRegistro = document.getElementById('seccionRegistro');
    const successMessage = document.getElementById('successMessage');

    if (btnTabLogin && btnTabRegistro) {
        btnTabLogin.addEventListener('click', () => {
            seccionLogin.style.display = 'block';
            seccionRegistro.style.display = 'none';
            successMessage.style.display = 'none';
            btnTabLogin.classList.add('activo');
            btnTabRegistro.classList.remove('activo');
        });
        btnTabRegistro.addEventListener('click', () => {
            seccionRegistro.style.display = 'block';
            seccionLogin.style.display = 'none';
            successMessage.style.display = 'none';
            btnTabRegistro.classList.add('activo');
            btnTabLogin.classList.remove('activo');
        });
    }

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const user = document.getElementById('loginUser').value.trim();
            const pass = document.getElementById('loginPassword').value;

            fetch('http://localhost:3000/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: user, password: pass })
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    sessionStorage.setItem('usuarioLogueado', JSON.stringify(data.user));
                    window.location.href = '/tienda'; 
                } else {
                    alert(data.message);
                }
            })
            .catch(err => console.error('Error en login:', err));
        });
    }

    const form = document.getElementById('registrationForm');
    const username = document.getElementById('username');
    const email = document.getElementById('email');
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirmPassword');
    const submitButton = document.getElementById('submitButton');
    
    const usernameError = document.getElementById('usernameError');
    const emailError = document.getElementById('emailError');
    const passwordError = document.getElementById('passwordError');
    const confirmPasswordError = document.getElementById('confirmPasswordError');

    const validationRules = {
        username: /^[a-zA-Z0-9]{6,}$/,
        email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}$/,
    };

    function validateUsername() {
        if (validationRules.username.test(username.value)) {
            usernameError.textContent = '';
            checkAvailability(username.value, 'username');
        } else {
            usernameError.textContent = 'Mínimo 6 caracteres sin especiales.';
        }
        checkFormValidity();
    }

    function validateEmail() {
        if (validationRules.email.test(email.value)) {
            emailError.textContent = '';
            checkAvailability(email.value, 'email');
        } else {
            emailError.textContent = 'Correo inválido.';
        }
        checkFormValidity();
    }

    function validatePassword() {
        if (validationRules.password.test(password.value)) {
            passwordError.textContent = '';
        } else {
            passwordError.textContent = 'Mínimo 8 caracteres (1 Mayúscula, 1 Minúscula, 1 Número).';
        }
        validateConfirmPassword();
        checkFormValidity();
    }

    function validateConfirmPassword() {
        if (confirmPassword.value === password.value && confirmPassword.value !== "") {
            confirmPasswordError.textContent = '';
        } else {
            confirmPasswordError.textContent = 'Las contraseñas no coinciden.';
        }
        checkFormValidity();
    }

    function checkAvailability(value, type) {
        fetch('http://localhost:3000/check-availability', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type, value })
        })
        .then(res => res.json())
        .then(data => {
            if (!data.available) {
                if (type === 'username') usernameError.textContent = 'Usuario ya ocupado.';
                if (type === 'email') emailError.textContent = 'Correo ya ocupado.';
                submitButton.disabled = true;
            }
        }).catch(err => console.error(err));
    }

    function checkFormValidity() {
        const isFormValid = validationRules.username.test(username.value) &&
                            validationRules.email.test(email.value) &&
                            validationRules.password.test(password.value) &&
                            confirmPassword.value === password.value;
        submitButton.disabled = !isFormValid;
    }

    if (form) {
        username.addEventListener('input', validateUsername);
        email.addEventListener('input', validateEmail);
        password.addEventListener('input', validatePassword);
        confirmPassword.addEventListener('input', validateConfirmPassword);

        form.addEventListener('submit', function(event) {
            event.preventDefault();
            if (!submitButton.disabled) {
                const btnTexto = submitButton.textContent;
                submitButton.disabled = true;
                submitButton.textContent = 'Procesando...';

                fetch('http://localhost:3000/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: username.value, email: email.value, password: password.value })
                })
                .then(res => res.json())
                .then(data => {
                    submitButton.textContent = btnTexto;
                    submitButton.disabled = false;
                    if (data.success) {
                        sessionStorage.setItem('usuarioLogueado', JSON.stringify(data.user));
                        successMessage.textContent = '¡Registro exitoso! Entrando...';
                        successMessage.style.color = 'green';
                        successMessage.style.display = 'block';
                        setTimeout(() => window.location.href = '/tienda', 1500);
                    } else {
                        successMessage.textContent = data.message;
                        successMessage.style.color = 'red';
                        successMessage.style.display = 'block';
                    }
                })
                .catch(() => {
                    submitButton.textContent = btnTexto;
                    submitButton.disabled = false;
                });
            }
        });
    }
});