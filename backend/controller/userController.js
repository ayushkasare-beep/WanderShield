const User = require('../models/userModel'); // get the user model
const bcrypt = require('bcryptjs'); // for hiding password

const registerUser = async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hide password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save user
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword,
            phone,
        });

        res.status(201).json({ 
            message: 'User registered successfully', 
            user: { id: newUser._id, name: newUser.name, email: newUser.email } 
        });

    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { registerUser };
