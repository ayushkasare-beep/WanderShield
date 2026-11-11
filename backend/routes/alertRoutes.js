const express = require('express');
const router = express.Router();

// Import the TravelAlert model
const TravelAlert = require('../models/TravelAlert');

// @route   GET /api/alerts
// @desc    Get all travel alerts
router.get('/', async (req, res) => {
    try {
        const alerts = await TravelAlert.find().sort({ date: -1 }); // newest first
        res.json(alerts);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// @route   POST /api/alerts
// @desc    Create a new travel alert
router.post('/', async (req, res) => {
    try {
        const { location, alertType, description } = req.body;

        const alert = new TravelAlert({
            location,
            alertType,
            description
        });

        await alert.save();
        res.status(201).json({ message: "Alert created successfully", alert });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

module.exports = router;
