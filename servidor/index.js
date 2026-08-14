"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const app = (0, express_1.default)();
const PORT = 3000;
const rootPath = path_1.default.resolve(__dirname, "..");
const productos = [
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
];
app.use(express_1.default.json());
app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }
    next();
});
app.use(express_1.default.static(rootPath));
app.get("/", (req, res) => {
    res.sendFile(path_1.default.join(rootPath, "index.html"));
});
app.get("/productos", (req, res) => {
    res.json(productos);
});
app.post("/pedido", (req, res) => {
    const { productName, email, quantity } = req.body || {};
    if (!productName || !email || !quantity) {
        return res.status(400).json({ message: "Faltan datos del pedido." });
    }
    res.json({
        ok: true,
        message: `Pedido recibido para ${productName}.`,
        data: {
            productName,
            email,
            quantity
        }
    });
});
app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
//# sourceMappingURL=index.js.map