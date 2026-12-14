
INSERT INTO productos (nombre, precio, stock)
SELECT seed.nombre, seed.precio, seed.stock
FROM (VALUES
    ('Laptop HP Pavilion', 899.99, 15),
    ('Mouse Logitech MX', 45.50, 50),
    ('Teclado Mecánico RGB', 89.90, 30),
    ('Monitor Samsung 24"', 199.99, 10),
    ('Disco SSD 1TB', 120.00, 25)
) AS seed(nombre, precio, stock)
WHERE NOT EXISTS (
    SELECT 1 FROM productos WHERE productos.nombre = seed.nombre
);