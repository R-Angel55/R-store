"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const app = (0, express_1.default)();
const PORT = 3000;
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
const rootPath = path_1.default.resolve(__dirname, "..");
app.use(express_1.default.static(rootPath));
/*app.get("/", (req: Request, res: Response): void => {
    res.send("Hola desde tienda");
});*/
app.get("/", (req, res) => {
    res.sendFile(path_1.default.join(rootPath, "index.html"));
});
app.get("/productos", (req, res) => {
    res.json(productos);
});

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
//const rootPath = path.resolve(__dirname, "..");
app.use(express_1.default.static(rootPath));
app.get("/", (req, res) => {
    res.sendFile(path_1.default.join(rootPath, "index.html"));
});
//# sourceMappingURL=index.js.map
