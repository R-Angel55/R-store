import dotenv from "dotenv";

dotenv.config();
import express, { Request, Response } from "express";
import path from "path";

import { Pool } from "pg";


const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});


const app = express();
const PORT: number = 3000;

interface Producto {
    id: number;
    nombre: string;
    precio: number;
}

/*const productos: Producto[] = [
    {
        id: 1,
        nombre: "Laptop Gamer",
        precio: 18999
    },
    {
        id: 2,
        nombre: "Mouse RGB",
        precio: 599
    },
    {
        id: 3,
        nombre: "Teclado Mecánico",
        precio: 1299
    },
    {
        id: 4,
        nombre: "Monitor 24 pulgadas",
        precio: 3299
    }
];*/

//const rootPath = path.resolve(__dirname, "..");
const rootPath = process.env.STATIC_PATH || path.resolve(__dirname, "..");


app.use(express.static(rootPath));
app.use(express.json());

/*app.get("/", (req: Request, res: Response): void => {
    res.send("Hola desde tienda");
});*/
    app.get("/", (req: Request, res: Response): void => {
        res.sendFile(path.join(rootPath, "index.html"));
    });

/*app.get("/productos", (req: Request, res: Response): void => {
    res.json(productos);
});*/

app.get("/productos", async (req, res) => {

    try {

        const resultado = await pool.query(
            "SELECT * FROM productos ORDER BY id_producto"
        );

        res.json(resultado.rows);

    } catch (error) {
        console.error("Error en GET /productos:", error);
        res.status(500).json({
            mensaje: "Error al obtener productos."
        });

    }

});

app.post("/productos", async (req, res) => {

    const { nombre, precio, stock } = req.body;

    try {

        await pool.query(
            "INSERT INTO productos(nombre, precio, stock) VALUES($1,$2,$3)",
            [nombre, precio, stock]
        );

        res.status(201).json({
            mensaje: "Producto agregado correctamente."
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: "No fue posible insertar el producto."
        });

    }

});

app.listen(PORT, (): void => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});

//const rootPath = path.resolve(__dirname, "..");

pool.connect()
    .then(() => {
        console.log("Conectado a PostgreSQL");
    })
    .catch((error) => {
        console.error("Error de conexión:", error.message);
    });