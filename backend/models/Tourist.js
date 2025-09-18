const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const TouristSchema = new mongoose.Schema({
    // Digital ID Information
    touristId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    digitalIdHash: {
        type: String,
        required: true,
        unique: true
    },
    blockchainTxHash: {
        type: String,
        required: true
    },
    
    // Personal Information
    firstName: {
        type: String,
        required: true,
        trim: true
    },
    lastName: {
        type: String,
        required: true,
        trim: true
    },
    dateOfBirth: {
        type: Date,
        required: true
    },
    nationality: {
        type: String,
        required: true
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other']
    },
    
    // KYC Documents
    passportNumber: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    aadhaarNumber: {
        type: String,
        sparse: true,
        index: true
    },
    documentUrls: [{
        type: {
            type: String,
            enum: ['passport', 'aadhaar', 'visa', 'other']
        },
        url: String,
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // Trip Information
    tripInfo: {
        arrivalDate: {
            type: Date,
            required: true
        },
        departureDate: {
            type: Date,
            required: true
        },
        entryPoint: {
            type: String,
            required: true
        },
        exitPoint: String,
        itinerary: String,
        visitPurpose: {
            type: String,
            enum: ['Tourism', 'Business', 'Medical', 'Education', 'Other']
        },
        accommodationDetails: [{
            hotelName: String,
            address: String,
            checkIn: Date,
            checkOut: Date,
            bookingReference: String
        }]
    },
    
    // Emergency Contacts
    emergencyContacts: [{
        name: {
            type: String,
            required: true
        },
        phone: {
            type: String,
            required: true
        },
        email: String,
        relationship: String,
        isPrimary: {
            type: Boolean,
            default: false
        }
    }],
    
    // Account Information
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        index: true
    },
    phoneNumber: {
        type: String,
        required: true,
        index: true
    },
    password: {
        type: String,
        required: true
    },
    
    // Verification Status
    verificationStatus: {
        kycVerified: {
            type: Boolean,
            default: false
        },
        emailVerified: {
            type: Boolean,
            default: false
        },
        phoneVerified: {
            type: Boolean,
            default: false
        },
        documentVerified: {
            type: Boolean,
            default: false
        },
        verificationDate: Date,
        verifiedBy: String
    },
    
    // ID Validity
    validFrom: {
        type: Date,
        required: true
    },
    validUntil: {
        type: Date,
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    
    // Access Control
    accessHistory: [{
        location: String,
        checkpointId: String,
        accessTime: Date,
        accessType: {
            type: String,
            enum: ['Entry', 'Exit', 'Verification']
        },
        verifiedBy: String,
        coordinates: {
            latitude: Number,
            longitude: Number
        }
    }],
    
    // Security
    twoFactorEnabled: {
        type: Boolean,
        default: false
    },
    twoFactorSecret: String,
    loginAttempts: {
        type: Number,
        default: 0
    },
    lockUntil: Date,
    lastLogin: Date,
    refreshToken: String,
    
    // Blockchain Integration
    smartContractAddress: String,
    blockchainNetwork: {
        type: String,
        default: 'ethereum'
    },
    nftTokenId: String,
    
    // Metadata
    createdBy: {
        type: String,
        enum: ['Self', 'Airport', 'Hotel', 'CheckPost', 'Admin'],
        default: 'Self'
    },
    registrationLocation: String,
    ipAddress: String,
    userAgent: String,
    
    // Additional Information
    notes: String,
    flags: [{
        type: {
            type: String,
            enum: ['Security', 'Medical', 'VIP', 'Other']
        },
        description: String,
        flaggedAt: Date,
        flaggedBy: String
    }]
}, {
    timestamps: true
});

// Indexes for performance
TouristSchema.index({ 'tripInfo.arrivalDate': 1 });
TouristSchema.index({ 'tripInfo.departureDate': 1 });
TouristSchema.index({ validUntil: 1 });
TouristSchema.index({ createdAt: -1 });

// Virtual for full name
TouristSchema.virtual('fullName').get(function() {
    return `${this.firstName} ${this.lastName}`;
});

// Virtual for trip duration
TouristSchema.virtual('tripDuration').get(function() {
    if (this.tripInfo.arrivalDate && this.tripInfo.departureDate) {
        const duration = this.tripInfo.departureDate - this.tripInfo.arrivalDate;
        return Math.ceil(duration / (1000 * 60 * 60 * 24));
    }
    return 0;
});

// Virtual for account locked status
TouristSchema.virtual('isLocked').get(function() {
    return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Pre-save middleware to hash password
TouristSchema.pre('save', async function(next) {
    if (!this.isModified('password')) {
        return next();
    }
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Method to compare password
TouristSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Method to handle failed login attempts
TouristSchema.methods.incLoginAttempts = function() {
    // If we have a previous lock that has expired, restart at 1
    if (this.lockUntil && this.lockUntil < Date.now()) {
        return this.updateOne({
            $set: { loginAttempts: 1 },
            $unset: { lockUntil: 1 }
        });
    }
    
    const updates = { $inc: { loginAttempts: 1 } };
    
    // Lock the account after 5 attempts for 2 hours
    const maxAttempts = 5;
    const lockTime = 2 * 60 * 60 * 1000; // 2 hours
    
    if (this.loginAttempts + 1 >= maxAttempts && !this.isLocked) {
        updates.$set = { lockUntil: Date.now() + lockTime };
    }
    
    return this.updateOne(updates);
};

// Method to reset login attempts
TouristSchema.methods.resetLoginAttempts = function() {
    return this.updateOne({
        $set: { loginAttempts: 0 },
        $unset: { lockUntil: 1 }
    });
};

// Method to check if ID is valid
TouristSchema.methods.isValid = function() {
    const now = new Date();
    return this.isActive && 
           this.validFrom <= now && 
           this.validUntil >= now &&
           this.verificationStatus.kycVerified;
};

// Method to generate tourist ID
TouristSchema.statics.generateTouristId = function() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `TID-${timestamp}-${random}`;
};

// Method to log access
TouristSchema.methods.logAccess = function(accessData) {
    this.accessHistory.push({
        ...accessData,
        accessTime: new Date()
    });
    
    return this.save();
};

// Method to update verification status
TouristSchema.methods.updateVerification = function(verificationType, status, verifiedBy) {
    const updates = {};
    
    if (verificationType === 'kyc') {
        updates['verificationStatus.kycVerified'] = status;
    } else if (verificationType === 'email') {
        updates['verificationStatus.emailVerified'] = status;
    } else if (verificationType === 'phone') {
        updates['verificationStatus.phoneVerified'] = status;
    } else if (verificationType === 'document') {
        updates['verificationStatus.documentVerified'] = status;
    }
    
    if (status) {
        updates['verificationStatus.verificationDate'] = new Date();
        updates['verificationStatus.verifiedBy'] = verifiedBy;
    }
    
    return this.updateOne({ $set: updates });
};

// Static method to find expired IDs
TouristSchema.statics.findExpiredIds = function() {
    return this.find({
        validUntil: { $lt: new Date() },
        isActive: true
    });
};

// Static method to deactivate expired IDs
TouristSchema.statics.deactivateExpiredIds = async function() {
    const result = await this.updateMany(
        {
            validUntil: { $lt: new Date() },
            isActive: true
        },
        {
            $set: { isActive: false }
        }
    );
    
    return result;
};

const Tourist = mongoose.model('Tourist', TouristSchema);

module.exports = Tourist;
