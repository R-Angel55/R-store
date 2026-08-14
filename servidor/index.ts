import express, { Request, Response } from "express";

const app = express();
const PORT: number = 3000;

app.get("/", (req: Request, res: Response): void => {
    res.send("Hola desde tienda");
});

app.listen(PORT, (): void => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});