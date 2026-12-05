const express = require("express");

const {
    requireMember
} = require("../middleware/authMiddleware");

const {
    getMemberNetwork
} = require("../controllers/networkController");

const router = express.Router();

router.use((req, res, next) => {

    res.set("Cache-Control", "no-store");

    next();

});

router.use(requireMember);

router.get("/", getMemberNetwork);

module.exports = router;