import express, { Request, Response } from "express";
import path from "path";



const app = express();
const PORT: number = 3000;

interface Producto {
    id: number;
    nombre: string;
    precio: number;
}

const productos: Producto[] = [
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

const rootPath = path.resolve(__dirname, "..");

app.use(express.static(rootPath));

/*app.get("/", (req: Request, res: Response): void => {
    res.send("Hola desde tienda");
});*/
app.get("/", (req: Request, res: Response): void => {
    res.sendFile(path.join(rootPath, "index.html"));
});

app.get("/productos", (req: Request, res: Response): void => {
    res.json(productos);
});

app.listen(PORT, (): void => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});

//const rootPath = path.resolve(__dirname, "..");

app.use(express.static(rootPath));

app.get("/", (req: Request, res: Response) => {
    res.sendFile(path.join(rootPath, "index.html"));
});