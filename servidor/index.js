"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const pg_1 = require("pg");
const pool = new pg_1.Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});
const app = (0, express_1.default)();
const PORT = 3000;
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
const rootPath = path_1.default.resolve(__dirname, "..");
app.use(express_1.default.static(rootPath));
app.use(express_1.default.json());
/*app.get("/", (req: Request, res: Response): void => {
    res.send("Hola desde tienda");
});*/
app.get("/", (req, res) => {
    res.sendFile(path_1.default.join(rootPath, "index.html"));
});
/*app.get("/productos", (req: Request, res: Response): void => {
    res.json(productos);
});*/
app.get("/productos", async (req, res) => {
    try {
        const resultado = await pool.query("SELECT * FROM productos ORDER BY id_producto");
        res.json(resultado.rows);
    }
    catch (error) {
        console.error("Error en GET /productos:", error);
        res.status(500).json({
            mensaje: "Error al obtener productos."
        });
    }
});
app.post("/productos", async (req, res) => {
    const { nombre, precio, stock } = req.body;
    try {
        await pool.query("INSERT INTO productos(nombre, precio, stock) VALUES($1,$2,$3)", [nombre, precio, stock]);
        res.status(201).json({
            mensaje: "Producto agregado correctamente."
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            mensaje: "No fue posible insertar el producto."
        });
    }
});
app.listen(PORT, () => {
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
//# sourceMappingURL=index.js.map