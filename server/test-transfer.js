
require("dotenv").config();

const {
  createTransferRecommendation,
} = require("./src/services/transferService");

const { pool } = require("./src/config/db");

async function main() {
  try {
    const result = await createTransferRecommendation({
      productId: 1,
    });

    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error({
      code: error.code,
      message: error.message,
      statusCode: error.statusCode,
    });

    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
