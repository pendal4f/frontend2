const swaggerJSDoc = require("swagger-jsdoc");

function createSwaggerSpec() {
  return swaggerJSDoc({
    definition: {
      openapi: "3.0.0",
      info: {
        title: "Shop API",
        version: "1.0.0",
        description: "API для практических занятий: auth, товары, пользователи",
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
    apis: ["./src/routes/*.js"],
  });
}

module.exports = { createSwaggerSpec };

