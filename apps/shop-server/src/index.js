const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");

const { PORT } = require("./config");
const { createSwaggerSpec } = require("./swagger");
const { authRouter } = require("./routes/auth");
const { productsRouter } = require("./routes/products");
const { usersRouter } = require("./routes/users");
const { externalRouter } = require("./routes/external");

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: ["http://localhost:5174"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Refresh-Token"],
  })
);
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRouter);
app.use("/api/products", productsRouter);
app.use("/api/users", usersRouter);
app.use("/api/external", externalRouter);

const swaggerSpec = createSwaggerSpec();
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

app.listen(PORT, () => {
  console.log(`Shop API запущен на http://localhost:${PORT}`);
  console.log(`Swagger UI: http://localhost:${PORT}/api-docs`);
});
