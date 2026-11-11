const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
    location: { type: String, required: true },
    alertType: { type: String, required: true },
    description: { type: String },
    date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('TravelAlert', alertSchema);
