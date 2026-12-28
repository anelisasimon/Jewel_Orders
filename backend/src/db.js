import mysql from "mysql2/promise";

// Pool-ul refolosește conexiuni, în loc să deschidă una la fiecare cerere
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "jewelorders",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "jewelorders",
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: 10,
  // DECIMAL vine ca număr (nu ca text), iar DATE ca "aaaa-ll-zz" (fără fus orar), cum așteaptă frontendul
  decimalNumbers: true,
  dateStrings: ["DATE"],
});
