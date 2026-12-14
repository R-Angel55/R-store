const form = document.querySelector("#orderForm");
const productSelect = document.querySelector("#productId");
const quantityInput = document.querySelector("#quantity");
const message = document.querySelector("#message");
const productsContainer = document.querySelector("#productsContainer");
const productsError = document.querySelector("#productsError");

async function loadProducts() {
    productsContainer.replaceChildren();
    productsError.textContent = "";
    productSelect.replaceChildren(new Option("Cargando catálogo...", ""));
    productSelect.disabled = true;
    form.querySelector('button[type="submit"]').disabled = true;

    try {
        const response = await fetch("/productos");
        const products = await response.json();
        if (!response.ok || !Array.isArray(products)) {
            throw new Error(products.error || "No fue posible obtener los productos.");
        }

        productsContainer.replaceChildren();
        productSelect.replaceChildren(new Option("Selecciona un producto", ""));

        if (products.length === 0) {
            productsContainer.append(Object.assign(document.createElement("p"), {
                className: "empty",
                textContent: "No hay productos disponibles.",
            }));
            return;
        }

        for (const product of products) {
            const card = document.createElement("article");
            card.className = "product-card";
            const name = document.createElement("h3");
            name.textContent = product.nombre;
            const price = document.createElement("p");
            price.className = "price";
            price.textContent = `$${Number(product.precio).toFixed(2)}`;
            const stock = document.createElement("p");
            stock.className = Number(product.stock) > 0 ? "stock" : "out-of-stock";
            stock.textContent = Number(product.stock) > 0
                ? `${product.stock} disponibles`
                : "Agotado";
            card.append(name, price, stock);
            productsContainer.append(card);

            const option = new Option(
                `${product.nombre} — $${Number(product.precio).toFixed(2)}${product.stock > 0 ? "" : " (Agotado)"}`,
                String(product.id_producto),
            );
            option.disabled = Number(product.stock) <= 0;
            productSelect.append(option);
        }

        const hasAvailableProducts = products.some((product) => Number(product.stock) > 0);
        productSelect.disabled = !hasAvailableProducts;
        form.querySelector('button[type="submit"]').disabled = !hasAvailableProducts;
    } catch (error) {
        productsError.textContent = error instanceof Error
            ? error.message
            : "No fue posible cargar los productos.";
        productSelect.replaceChildren(new Option("Catálogo no disponible", ""));
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.textContent = "";
    message.className = "";

    if (!form.reportValidity()) {
        return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Procesando...';

    try {
        const response = await fetch("/pedido", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                productId: Number(productSelect.value),
                email: document.querySelector("#email").value.trim(),
                quantity: Number(quantityInput.value),
            }),
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || "No fue posible realizar el pedido.");
        }

        message.textContent = result.message;
        message.className = "success";
        form.reset();
        quantityInput.value = "1";
        await loadProducts();
    } catch (error) {
        message.textContent = error instanceof Error
            ? error.message
            : "No fue posible realizar el pedido.";
        message.className = "error";
    } finally {
        submitButton.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i> Realizar pedido';
        submitButton.disabled = productSelect.disabled;
    }
});

loadProducts();
