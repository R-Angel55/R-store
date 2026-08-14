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
        const response = await fetch("http://localhost:3000/pedido", {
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