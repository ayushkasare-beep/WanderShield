const express = require('express');
const router = express.Router();

// Paste this part inside alertRoutes.js
const { getAlerts, createAlert } = require('../controllers/alertController');

router.get('/', getAlerts);
router.post('/', createAlert);

module.exports = router;
