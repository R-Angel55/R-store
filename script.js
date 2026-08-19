/*
const button = document.querySelector("#themeButton");
const title = document.querySelector(".tittles-text");
const body = document.querySelector("body");

let darkMode = false;

button.addEventListener("click", function () {

    darkMode = !darkMode;

    if (darkMode) {
        body.style.backgroundColor = "#1b1b1b";
        body.style.color = "white";
        title.textContent = "Welcome to RStore";
        button.textContent = "Light Mode";
    } else {
        body.style.backgroundColor = "#507ab4";
        body.style.color = "black";
        title.textContent = "Welcome to RStore";
        button.textContent = "Dark Mode";
    }

});

const form = document.querySelector("#orderForm");
const message = document.querySelector("#message");
const productsContainer = document.querySelector("#productsContainer");
const productsError = document.querySelector("#productsError");

form.addEventListener("submit", async function(event){

    event.preventDefault();

    const productName = document.querySelector("#customerName").value.trim();
    const email = document.querySelector("#email").value.trim();
    const quantity = document.querySelector("#quantity").value.trim();

    message.style.color = "red";
    message.textContent = "";

    if(productName === "" || email === "" || quantity === ""){
        message.textContent = "Por favor complete todos los campos.";
        return;
    }

    if(!email.includes("@") || !email.includes(".")){
        message.textContent = "Ingrese un correo válido";
        return;
    }

    if(isNaN(quantity) || Number(quantity) <= 0){
        message.textContent = "La cantidad debe ser mayor a 0";
        return;
    }

    try {
        const response = await fetch("/pedido", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                productName,
                email,
                quantity: Number(quantity)
            })
        });

        if (!response.ok) {
            throw new Error("No se pudo enviar el pedido");
        }

        const result = await response.json();
        message.style.color = "green";
        message.textContent = result.message || "Orden exitosa!";
        form.reset();

    } catch (error) {
        message.style.color = "red";
        message.textContent = "No se pudo enviar la orden. Verifica que el servidor esté encendido.";
    }
});

async function loadProducts() {

    try {

        const response = await fetch("/productos");

        if (!response.ok) {
            throw new Error("Error al obtener productos");
        }

        const products = await response.json();

        productsContainer.innerHTML = "";

        products.forEach(product => {

            const card = document.createElement("div");

            card.classList.add("product-card");

            card.innerHTML = `
                <h4>${product.nombre}</h4>
                <p><strong>Precio:</strong> $${product.precio}</p>
            `;

            productsContainer.appendChild(card);

        });

    } catch (error) {

        productsError.textContent =
            "No fue posible cargar los productos. Verifica que el servidor esté encendido.";

    }

}

loadProducts(); */

// ============================================
// ELEMENTOS DOM
// ============================================

const button = document.querySelector("#themeButton");
const title = document.querySelector(".tittles-text");
const body = document.querySelector("body");
const form = document.querySelector("#orderForm");
const message = document.querySelector("#message");
const productsContainer = document.querySelector("#productsContainer");
const productsError = document.querySelector("#productsError");

let darkMode = false;

// ============================================
// TEMA OSCURO (MEJORADO)
// ============================================

button.addEventListener("click", function () {
    darkMode = !darkMode;

    if (darkMode) {
        body.style.backgroundColor = "#1a1a2e";
        body.style.color = "#18274e";
        title.textContent = "RStore";
        button.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
        
        // Cambiar todos los artículos
        document.querySelectorAll('article').forEach(article => {
            article.style.background = "rgba(255,255,255,0.05)";
            article.style.color = "#091638";
        });
        
        // Cambiar tarjetas de productos
        document.querySelectorAll('.product-card').forEach(card => {
            card.style.background = "linear-gradient(135deg, #2a2a4e, #3a3a5e)";
            card.style.color = "#ebedfc";
        });
        
        // Cambiar formulario
        const formElement = document.querySelector('form');
        if (formElement) {
            formElement.style.background = "rgba(255,255,255,0.05)";
        }
        
        // Cambiar inputs
        document.querySelectorAll('form input').forEach(input => {
            input.style.background = "#2a2a4e";
            input.style.color = "#000000";
            input.style.borderColor = "#4a8af4";
        });
        
        // Cambiar etiquetas del formulario
        document.querySelectorAll('form label').forEach(label => {
            label.style.color = "#f0f4ff";
        });
        
    } else {
        body.style.backgroundColor = "";
        body.style.color = "";
        title.textContent = "Bienvenido a RStore";
        button.innerHTML = '<i class="fas fa-moon"></i> Cambiar tema';
        
        // Restaurar artículos
        document.querySelectorAll('article').forEach(article => {
            article.style.background = "";
            article.style.color = "";
        });
        
        // Restaurar tarjetas
        document.querySelectorAll('.product-card').forEach(card => {
            card.style.background = "";
            card.style.color = "";
        });
        
        // Restaurar formulario
        const formElement = document.querySelector('form');
        if (formElement) {
            formElement.style.background = "";
        }
        
        // Restaurar inputs
        document.querySelectorAll('form input').forEach(input => {
            input.style.background = "";
            input.style.color = "";
            input.style.borderColor = "";
        });
        
        // Restaurar etiquetas
        document.querySelectorAll('form label').forEach(label => {
            label.style.color = "";
        });
    }
});

// ============================================
// FORMULARIO (MEJORADO VISUALMENTE)
// ============================================

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const productName = document.querySelector("#customerName").value.trim();
    const email = document.querySelector("#email").value.trim();
    const quantity = document.querySelector("#quantity").value.trim();

    // Resetear mensaje
    message.textContent = "";
    message.className = "";

    // Validaciones
    if (productName === "" || email === "" || quantity === "") {
        message.textContent = "Por favor complete todos los campos.";
        message.className = "error";
        return;
    }

    if (!email.includes("@") || !email.includes(".")) {
        message.textContent = "Ingrese un correo electrónico válido";
        message.className = "error";
        return;
    }

    if (isNaN(quantity) || Number(quantity) <= 0) {
        message.textContent = "La cantidad debe ser mayor a 0";
        message.className = "error";
        return;
    }

    // Deshabilitar botón
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Procesando...';

    try {
        const response = await fetch("/pedido", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                productName,
                email,
                quantity: Number(quantity)
            })
        });

        if (!response.ok) {
            throw new Error("No se pudo enviar el pedido");
        }

        const result = await response.json();
        message.textContent = `${result.message || "¡Pedido realizado con éxito!"}`;
        message.className = "success";
        form.reset();

        // Recargar productos
        await loadProducts();

    } catch (error) {
        console.error("Error:", error);
        message.textContent = "No se pudo enviar la orden. Verifica que el servidor esté encendido.";
        message.className = "error";
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = '<i class="fas fa-check"></i> Realizar pedido';
    }
});

async function loadProducts() {
    productsContainer.innerHTML = '<p class="loading">⏳ Cargando productos...</p>';
    productsError.textContent = "";

    try {
        const response = await fetch("/productos");

        if (!response.ok) {
            throw new Error(`Error ${response.status}`);
        }

        const products = await response.json();

        // ✅ Limpiar contenedor
        productsContainer.innerHTML = "";

        // ✅ Verificar que es un array
        if (!Array.isArray(products)) {
            throw new Error("Formato de datos inválido");
        }

        if (products.length === 0) {
            productsContainer.innerHTML = '<p class="empty">No hay productos disponibles</p>';
            return;
        }

        // ✅ Renderizar productos (igual que tu función original pero con mejor estilo)
        products.forEach((product, index) => {
            const card = document.createElement("div");
            card.classList.add("product-card");
            
            // Animación escalonada
            card.style.animationDelay = `${index * 0.1}s`;
            
            // Usar los mismos campos que tu función original
            const nombre = product.nombre || "Producto";
            const precio = product.precio || 0;
            const stock = product.stock !== undefined ? product.stock : 0;
            
            card.innerHTML = `
                <h4>${nombre}</h4>
                <p class="price">💰 $${Number(precio).toFixed(2)}</p>
                ${stock !== undefined ? `<p>📦 Stock: ${stock}</p>` : ''}
                ${stock <= 0 ? '<p class="out-of-stock">Agotado</p>' : ''}
            `;

            productsContainer.appendChild(card);
        });

    } catch (error) {
        console.error("Error al cargar productos:", error);
        productsError.textContent = "No fue posible cargar los productos. Verifica que el servidor esté encendido.";
        productsContainer.innerHTML = "";
    }
}

loadProducts();
