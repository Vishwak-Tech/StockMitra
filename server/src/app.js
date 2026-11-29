
require("dotenv").config();

const express = require("express");
const apiRoutes = require("./routes/api");

const app = express();

app.use(express.json());

app.use("/api", apiRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    code: "ROUTE_NOT_FOUND",
    message: "Requested API route does not exist",
  });
});

module.exports = app;
