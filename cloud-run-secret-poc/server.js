const express = require("express");

const app = express();
const port = process.env.PORT || 8080;

app.get("/", (_req, res) => {
  const secretLoaded = Boolean(process.env.TEST_API_KEY);

  res.status(200).json({
    application: "Cloud Run Secret Manager POC",
    status: "running",
    secretLoaded,
    message: secretLoaded
      ? "The secret was injected successfully. Its value is not displayed."
      : "TEST_API_KEY is not configured."
  });
});

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "healthy" });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Server listening on port ${port}`);
});
