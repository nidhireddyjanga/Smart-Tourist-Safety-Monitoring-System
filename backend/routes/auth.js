const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const Tourist = require('../models/Tourist');
const { validateRegistration, validateLogin } = require('../middleware/validation');
const { sendOTP, verifyOTP } = require('../utils/otp');
const { generateDigitalIdHash } = require('../utils/blockchain');

// Register new tourist
router.post('/register', validateRegistration, async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            dateOfBirth,
            nationality,
            passportNumber,
            aadhaarNumber,
            email,
            phoneNumber,
            password,
            arrivalDate,
            departureDate,
            entryPoint,
            itinerary,
            emergencyName,
            emergencyPhone,
            emergencyRelation,
            blockchainTxHash,
            digitalIdHash
        } = req.body;

        // Check if user already exists
        const existingUser = await Tourist.findOne({
            $or: [
                { email },
                { passportNumber },
                { aadhaarNumber: { $ne: null, $eq: aadhaarNumber } }
            ]
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User already exists with this email, passport, or Aadhaar number'
            });
        }

        // Generate unique tourist ID
        const touristId = Tourist.generateTouristId();

        // Create digital ID hash if not provided
        const idHash = digitalIdHash || generateDigitalIdHash({
            touristId,
            passportNumber,
            timestamp: Date.now()
        });

        // Create new tourist
        const newTourist = new Tourist({
            touristId,
            digitalIdHash: idHash,
            blockchainTxHash: blockchainTxHash || 'pending',
            firstName,
            lastName,
            dateOfBirth,
            nationality,
            passportNumber,
            aadhaarNumber,
            email,
            phoneNumber,
            password,
            tripInfo: {
                arrivalDate,
                departureDate,
                entryPoint,
                itinerary
            },
            emergencyContacts: [{
                name: emergencyName,
                phone: emergencyPhone,
                relationship: emergencyRelation,
                isPrimary: true
            }],
            validFrom: new Date(arrivalDate),
            validUntil: new Date(departureDate),
            registrationLocation: req.body.registrationLocation || 'Online',
            ipAddress: req.ip,
            createdBy: 'Self'
        });

        // Save tourist to database
        await newTourist.save();

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: newTourist._id, 
                touristId: newTourist.touristId,
                email: newTourist.email 
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '7d' }
        );

        // Send OTP for verification
        await sendOTP(phoneNumber, 'registration');

        res.status(201).json({
            success: true,
            message: 'Registration successful. Please verify your phone number.',
            touristId: newTourist.touristId,
            token,
            user: {
                id: newTourist._id,
                touristId: newTourist.touristId,
                firstName: newTourist.firstName,
                lastName: newTourist.lastName,
                email: newTourist.email,
                validFrom: newTourist.validFrom,
                validUntil: newTourist.validUntil
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Login
router.post('/login', validateLogin, async (req, res) => {
    try {
        const { loginId, loginPassword, loginOtp } = req.body;

        // Find user by email, touristId, or passport number
        const tourist = await Tourist.findOne({
            $or: [
                { email: loginId },
                { touristId: loginId },
                { passportNumber: loginId }
            ]
        });

        if (!tourist) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if account is locked
        if (tourist.lockUntil && tourist.lockUntil > Date.now()) {
            return res.status(423).json({
                success: false,
                message: 'Account is locked. Please try again later.'
            });
        }

        // Verify password
        const isPasswordValid = await tourist.comparePassword(loginPassword);

        if (!isPasswordValid) {
            await tourist.incLoginAttempts();
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if ID is still valid
        if (!tourist.isValid()) {
            return res.status(403).json({
                success: false,
                message: 'Your digital ID has expired or is not verified'
            });
        }

        // Verify OTP if provided
        if (loginOtp) {
            const otpValid = await verifyOTP(tourist.phoneNumber, loginOtp);
            if (!otpValid) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid OTP'
                });
            }
        }

        // Reset login attempts
        await tourist.resetLoginAttempts();

        // Update last login
        tourist.lastLogin = new Date();
        await tourist.save();

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: tourist._id, 
                touristId: tourist.touristId,
                email: tourist.email 
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            message: 'Login successful',
            token,
            touristId: tourist.touristId,
            user: {
                id: tourist._id,
                touristId: tourist.touristId,
                firstName: tourist.firstName,
                lastName: tourist.lastName,
                email: tourist.email,
                validFrom: tourist.validFrom,
                validUntil: tourist.validUntil,
                verificationStatus: tourist.verificationStatus
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Login failed',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Send OTP
router.post('/send-otp', async (req, res) => {
    try {
        const { phoneNumber, purpose } = req.body;

        if (!phoneNumber) {
            return res.status(400).json({
                success: false,
                message: 'Phone number is required'
            });
        }

        const result = await sendOTP(phoneNumber, purpose || 'verification');

        res.json({
            success: true,
            message: 'OTP sent successfully',
            expiresIn: '10 minutes'
        });

    } catch (error) {
        console.error('Send OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send OTP',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
    try {
        const { phoneNumber, otp } = req.body;

        if (!phoneNumber || !otp) {
            return res.status(400).json({
                success: false,
                message: 'Phone number and OTP are required'
            });
        }

        const isValid = await verifyOTP(phoneNumber, otp);

        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired OTP'
            });
        }

        // Update phone verification status
        await Tourist.findOneAndUpdate(
            { phoneNumber },
            { 'verificationStatus.phoneVerified': true }
        );

        res.json({
            success: true,
            message: 'Phone number verified successfully'
        });

    } catch (error) {
        console.error('Verify OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'OTP verification failed',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Forgot Password
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;

        const tourist = await Tourist.findOne({ email });

        if (!tourist) {
            // Don't reveal if email exists or not
            return res.json({
                success: true,
                message: 'If the email exists, a password reset link has been sent'
            });
        }

        // Generate reset token
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenHash = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Save reset token (in production, save to database with expiry)
        // tourist.resetPasswordToken = resetTokenHash;
        // tourist.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
        // await tourist.save();

        // In production, send email with reset link
        // For demo, just return success
        res.json({
            success: true,
            message: 'Password reset link sent to email',
            resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
        });

    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process password reset request',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Logout (invalidate token on client side)
router.post('/logout', async (req, res) => {
    // In a production environment, you might want to blacklist the token
    res.json({
        success: true,
        message: 'Logged out successfully'
    });
});

module.exports = router;
