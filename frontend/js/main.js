// Main JavaScript for Digital Tourist ID Platform

// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';
const BLOCKCHAIN_NETWORK = 'ethereum'; // Can be changed to other networks

// Utility Functions
const showLoading = () => {
    document.getElementById('loadingOverlay').classList.add('active');
};

const hideLoading = () => {
    document.getElementById('loadingOverlay').classList.remove('active');
};

const showModal = (modalId, message) => {
    const modal = document.getElementById(modalId);
    if (modalId === 'successModal') {
        document.getElementById('successMessage').textContent = message;
    } else if (modalId === 'errorModal') {
        document.getElementById('errorMessage').textContent = message;
    }
    modal.classList.add('active');
};

const closeModal = (modalId) => {
    document.getElementById(modalId).classList.remove('active');
};

// Tab Switching
function switchTab(tab) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Update forms
    document.querySelectorAll('.auth-form').forEach(form => {
        form.classList.remove('active');
    });
    
    if (tab === 'login') {
        document.querySelector('.tab-btn:first-child').classList.add('active');
        document.getElementById('loginForm').classList.add('active');
    } else {
        document.querySelector('.tab-btn:last-child').classList.add('active');
        document.getElementById('registerForm').classList.add('active');
    }
}

// Password Strength Checker
document.getElementById('password')?.addEventListener('input', function(e) {
    const password = e.target.value;
    const strengthIndicator = document.getElementById('passwordStrength');
    
    let strength = 0;
    
    // Check password strength
    if (password.length >= 8) strength++;
    if (password.match(/[a-z]/) && password.match(/[A-Z]/)) strength++;
    if (password.match(/[0-9]/)) strength++;
    if (password.match(/[^a-zA-Z0-9]/)) strength++;
    
    // Update indicator
    strengthIndicator.className = 'password-strength';
    if (password.length > 0) {
        if (strength <= 1) {
            strengthIndicator.classList.add('weak');
        } else if (strength === 2 || strength === 3) {
            strengthIndicator.classList.add('medium');
        } else {
            strengthIndicator.classList.add('strong');
        }
    }
});

// File Upload Handler
document.getElementById('documentUpload')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    const label = this.nextElementSibling.querySelector('span');
    
    if (file) {
        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            showModal('errorModal', 'File size must be less than 5MB');
            this.value = '';
            return;
        }
        
        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
        if (!allowedTypes.includes(file.type)) {
            showModal('errorModal', 'Please upload a valid image (JPEG, PNG) or PDF file');
            this.value = '';
            return;
        }
        
        label.textContent = file.name;
    } else {
        label.textContent = 'Choose file or drag here';
    }
});

// OTP Functions
let otpTimer = null;
let otpCountdown = 60;

function sendOTP(type) {
    const button = event.target;
    const phoneInput = type === 'login' ? 
        document.getElementById('loginId').value : 
        document.getElementById('phoneNumber').value;
    
    if (!phoneInput) {
        showModal('errorModal', 'Please enter a phone number or ID first');
        return;
    }
    
    // Disable button and start countdown
    button.disabled = true;
    otpCountdown = 60;
    
    // Simulate OTP sending
    showLoading();
    
    setTimeout(() => {
        hideLoading();
        showModal('successModal', 'OTP sent successfully! Please check your phone.');
        
        // Start countdown
        otpTimer = setInterval(() => {
            otpCountdown--;
            button.textContent = `Resend (${otpCountdown}s)`;
            
            if (otpCountdown <= 0) {
                clearInterval(otpTimer);
                button.disabled = false;
                button.textContent = 'Send OTP';
            }
        }, 1000);
    }, 1500);
}

// Aadhaar Login
function aadhaarLogin() {
    showLoading();
    
    // Simulate Aadhaar authentication
    setTimeout(() => {
        hideLoading();
        showModal('successModal', 'Redirecting to Aadhaar authentication...');
        
        // In production, this would redirect to actual Aadhaar auth
        setTimeout(() => {
            window.location.href = '#aadhaar-auth';
        }, 2000);
    }, 1000);
}

// Passport Scan
function passportScan() {
    showLoading();
    
    // Simulate passport scanning
    setTimeout(() => {
        hideLoading();
        showModal('successModal', 'Please position your passport in front of the camera');
        
        // In production, this would open camera for passport scanning
        // For demo, we'll just show a success message
    }, 1000);
}

// Form Validation
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    const re = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
    return re.test(phone);
}

function validatePassport(passport) {
    // Basic passport validation (alphanumeric, 6-9 characters)
    const re = /^[A-Z0-9]{6,9}$/;
    return re.test(passport.toUpperCase());
}

function validateAadhaar(aadhaar) {
    // Aadhaar validation (12 digits)
    const re = /^[0-9]{12}$/;
    return re.test(aadhaar);
}

// Login Form Submission
document.getElementById('loginFormSubmit')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const data = Object.fromEntries(formData);
    
    // Validate inputs
    if (!data.loginId || !data.loginPassword) {
        showModal('errorModal', 'Please fill in all required fields');
        return;
    }
    
    showLoading();
    
    try {
        // Simulate API call
        const response = await simulateAPICall('/auth/login', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        
        hideLoading();
        
        if (response.success) {
            showModal('successModal', 'Login successful! Redirecting to dashboard...');
            
            // Store token
            localStorage.setItem('authToken', response.token);
            localStorage.setItem('touristId', response.touristId);
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = '/dashboard';
            }, 2000);
        } else {
            showModal('errorModal', response.message || 'Login failed. Please try again.');
        }
    } catch (error) {
        hideLoading();
        showModal('errorModal', 'An error occurred. Please try again.');
        console.error('Login error:', error);
    }
});

// Registration Form Submission
document.getElementById('registerFormSubmit')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const data = Object.fromEntries(formData);
    
    // Validate required fields
    if (!data.firstName || !data.lastName || !data.email || !data.password) {
        showModal('errorModal', 'Please fill in all required fields');
        return;
    }
    
    // Validate email
    if (!validateEmail(data.email)) {
        showModal('errorModal', 'Please enter a valid email address');
        return;
    }
    
    // Validate phone
    if (!validatePhone(data.phoneNumber)) {
        showModal('errorModal', 'Please enter a valid phone number');
        return;
    }
    
    // Validate passport
    if (!validatePassport(data.passportNumber)) {
        showModal('errorModal', 'Please enter a valid passport number');
        return;
    }
    
    // Validate Aadhaar if provided
    if (data.aadhaarNumber && !validateAadhaar(data.aadhaarNumber)) {
        showModal('errorModal', 'Please enter a valid Aadhaar number (12 digits)');
        return;
    }
    
    // Check password match
    if (data.password !== data.confirmPassword) {
        showModal('errorModal', 'Passwords do not match');
        return;
    }
    
    // Check terms acceptance
    if (!data.terms) {
        showModal('errorModal', 'Please accept the terms and conditions');
        return;
    }
    
    // Calculate trip duration
    const arrivalDate = new Date(data.arrivalDate);
    const departureDate = new Date(data.departureDate);
    const today = new Date();
    
    if (arrivalDate < today) {
        showModal('errorModal', 'Arrival date cannot be in the past');
        return;
    }
    
    if (departureDate <= arrivalDate) {
        showModal('errorModal', 'Departure date must be after arrival date');
        return;
    }
    
    const tripDuration = Math.ceil((departureDate - arrivalDate) / (1000 * 60 * 60 * 24));
    
    showLoading();
    
    try {
        // Prepare data for blockchain
        const blockchainData = {
            touristInfo: {
                firstName: data.firstName,
                lastName: data.lastName,
                nationality: data.nationality,
                passportNumber: data.passportNumber,
                aadhaarNumber: data.aadhaarNumber || null
            },
            tripInfo: {
                arrivalDate: data.arrivalDate,
                departureDate: data.departureDate,
                entryPoint: data.entryPoint,
                itinerary: data.itinerary,
                duration: tripDuration
            },
            emergencyContact: {
                name: data.emergencyName,
                phone: data.emergencyPhone,
                relation: data.emergencyRelation
            },
            timestamp: Date.now(),
            validUntil: departureDate.getTime()
        };
        
        // Simulate blockchain transaction
        const blockchainResponse = await simulateBlockchainTransaction(blockchainData);
        
        // Simulate API call for registration
        const response = await simulateAPICall('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                ...data,
                blockchainTxHash: blockchainResponse.transactionHash,
                digitalIdHash: blockchainResponse.digitalIdHash
            })
        });
        
        hideLoading();
        
        if (response.success) {
            const successMessage = `
                Digital Tourist ID generated successfully!
                
                Your ID: ${response.touristId}
                Valid from: ${arrivalDate.toLocaleDateString()}
                Valid until: ${departureDate.toLocaleDateString()}
                
                Blockchain Transaction: ${blockchainResponse.transactionHash.substring(0, 20)}...
                
                Please save this information for your records.
            `;
            
            showModal('successModal', successMessage);
            
            // Store data
            localStorage.setItem('touristId', response.touristId);
            localStorage.setItem('registrationData', JSON.stringify(data));
            
            // Reset form after successful registration
            setTimeout(() => {
                this.reset();
                switchTab('login');
            }, 5000);
        } else {
            showModal('errorModal', response.message || 'Registration failed. Please try again.');
        }
    } catch (error) {
        hideLoading();
        showModal('errorModal', 'An error occurred during registration. Please try again.');
        console.error('Registration error:', error);
    }
});

// Simulate API Call (for demo purposes)
async function simulateAPICall(endpoint, options) {
    return new Promise((resolve) => {
        setTimeout(() => {
            // Simulate successful response
            if (endpoint.includes('login')) {
                resolve({
                    success: true,
                    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                    touristId: 'TID-' + Math.random().toString(36).substring(2, 11).toUpperCase(),
                    message: 'Login successful'
                });
            } else if (endpoint.includes('register')) {
                resolve({
                    success: true,
                    touristId: 'TID-' + Math.random().toString(36).substring(2, 11).toUpperCase(),
                    message: 'Registration successful'
                });
            } else {
                resolve({
                    success: false,
                    message: 'Unknown endpoint'
                });
            }
        }, 2000);
    });
}

// Simulate Blockchain Transaction (for demo purposes)
async function simulateBlockchainTransaction(data) {
    return new Promise((resolve) => {
        setTimeout(() => {
            // Generate mock blockchain data
            const transactionHash = '0x' + Array.from({length: 64}, () => 
                Math.floor(Math.random() * 16).toString(16)).join('');
            
            const digitalIdHash = '0x' + Array.from({length: 64}, () => 
                Math.floor(Math.random() * 16).toString(16)).join('');
            
            resolve({
                success: true,
                transactionHash: transactionHash,
                digitalIdHash: digitalIdHash,
                blockNumber: Math.floor(Math.random() * 1000000),
                gasUsed: Math.floor(Math.random() * 100000),
                timestamp: Date.now()
            });
        }, 3000);
    });
}

// Auto-hide messages
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is already logged in
    const authToken = localStorage.getItem('authToken');
    if (authToken && window.location.pathname === '/') {
        // Redirect to dashboard if already logged in
        // window.location.href = '/dashboard';
    }
    
    // Set min date for date inputs
    const today = new Date().toISOString().split('T')[0];
    const arrivalDateInput = document.getElementById('arrivalDate');
    const departureDateInput = document.getElementById('departureDate');
    
    if (arrivalDateInput) {
        arrivalDateInput.min = today;
        arrivalDateInput.addEventListener('change', function() {
            if (departureDateInput) {
                const nextDay = new Date(this.value);
                nextDay.setDate(nextDay.getDate() + 1);
                departureDateInput.min = nextDay.toISOString().split('T')[0];
            }
        });
    }
    
    // Add smooth scrolling
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Export functions for global use
window.switchTab = switchTab;
window.sendOTP = sendOTP;
window.aadhaarLogin = aadhaarLogin;
window.passportScan = passportScan;
window.closeModal = closeModal;
