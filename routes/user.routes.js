const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/auth.middleware");

router.get("/profile", authMiddleware, (req, res) => {

    res.json({
        success: true,
        message: "You can access this protected route",
        user: req.user
    });

});

module.exports = router;