const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();
const palmController = require("../controllers/palm.controller");
const authMiddleware = require("../middleware/auth.middleware");

// Ensure the uploads directory exists
const uploadsDir = path.resolve(path.join(__dirname, "../uploads"));
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure storage configuration for multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Endpoint: POST /api/palm/scan
router.post("/scan", authMiddleware, upload.single("photo"), palmController.scan);

// Endpoint: GET /api/palm/latest
router.get("/latest", authMiddleware, palmController.getLatestScan);

module.exports = router;
