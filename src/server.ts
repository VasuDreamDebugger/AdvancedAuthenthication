import http from "http";
import "dotenv/config";
import app from "./app";
import connectDB from "./config/db";

const startServer = async () => {
  await connectDB();
  const server = http.createServer(app);
  server.listen(process.env.PORT, () => {
    console.log("Started");
  });
};

startServer().catch((err) => {
  console.log("error while starting server");
});
