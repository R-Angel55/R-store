const button = document.querySelector("#themeButton");
const title = document.querySelector(".tittles-text");
const body = document.querySelector("body");

let darkMode = false;

button.addEventListener("click", function () {

    darkMode = !darkMode;

    if (darkMode) {
        body.style.backgroundColor = "#1b1b1b";
        body.style.color = "white";
        title.textContent = "Dark Mode Enabled";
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

form.addEventListener("submit", function(event){

    event.preventDefault();

    const name = document.querySelector("#customerName").value.trim();
    const email = document.querySelector("#email").value.trim();
    const quantity = document.querySelector("#quantity").value.trim();

    message.style.color = "red";
    message.textContent = "";

    // Empty fields
    if(name === "" || email === "" || quantity === ""){
        message.textContent = "Por favor complete todos los campos.";
        return;
    }

    // Email validation
    if(!email.includes("@") || !email.includes(".")){
        message.textContent = "Ingrese un correo válido";
        return;
    }

    // Quantity validation
    if(isNaN(quantity) || Number(quantity) <= 0){
        message.textContent = "La cantidad debe ser mayor a 0";
        return;
    }

    // Success
    message.style.color = "green";
    message.textContent = "Orden exitosa!";

    form.reset();
});

//fetch
const response = await fetch("/productos");
const productsContainer = document.querySelector("#productsContainer");
const productsError = document.querySelector("#productsError");

async function loadProducts() {

    try {

        const response = await fetch("http://localhost:3000/productos");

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

loadProducts();