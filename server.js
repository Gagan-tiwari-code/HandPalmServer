const express = require("express");
const dotenv = require("dotenv");

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3000;

app.use(express.json());

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const palmRoutes = require("./routes/palm.routes");
const path = require("path");

app.use("/api/user", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/palm", palmRoutes);

// Statically host uploads directory
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) => {
    res.json({
        message: "Server is running"
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});