
INSERT INTO productos (nombre, precio, stock, categoria, descripcion, imagen_url)
SELECT seed.nombre, seed.precio, seed.stock, seed.categoria, seed.descripcion, seed.imagen_url
FROM (VALUES
    ('Laptop HP Pavilion', 899.99, 15, 'Computadoras', 'Laptop versátil para trabajar, estudiar y disfrutar de contenido.', 'https://placehold.co/600x400?text=Laptop+HP+Pavilion'),
    ('Mouse Logitech MX', 45.50, 50, 'Accesorios', 'Mouse inalámbrico ergonómico para un control preciso durante todo el día.', 'https://placehold.co/600x400?text=Mouse+Logitech+MX'),
    ('Teclado Mecánico RGB', 89.90, 30, 'Periféricos', 'Teclado mecánico retroiluminado para escribir y jugar con comodidad.', 'https://placehold.co/600x400?text=Teclado+Mecanico+RGB'),
    ('Monitor Samsung 24"', 199.99, 10, 'Monitores', 'Monitor de 24 pulgadas con imagen nítida para el trabajo y el entretenimiento.', 'https://placehold.co/600x400?text=Monitor+Samsung+24'),
    ('Disco SSD 1TB', 120.00, 25, 'Almacenamiento', 'Unidad SSD de 1 TB para ampliar el almacenamiento y acelerar el equipo.', 'https://placehold.co/600x400?text=Disco+SSD+1TB')
) AS seed(nombre, precio, stock, categoria, descripcion, imagen_url)
WHERE NOT EXISTS (
    SELECT 1 FROM productos WHERE productos.nombre = seed.nombre
);