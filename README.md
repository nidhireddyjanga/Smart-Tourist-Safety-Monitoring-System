# Digital Tourist ID Generation Platform

A secure blockchain-based system for issuing and managing digital IDs for tourists, featuring KYC verification, trip itinerary management, and time-limited validity.

## 🌟 Features

### Core Functionality
- **Secure Digital ID Generation**: Blockchain-based tourist identification system
- **KYC Verification**: Integration with Aadhaar/Passport verification
- **Time-Limited Validity**: IDs valid only for trip duration
- **Emergency Contacts**: Store and manage emergency contact information
- **Multi-Factor Authentication**: OTP and password-based security
- **Smart Contract Integration**: Immutable storage on Ethereum blockchain

### Security Features
- Encrypted data storage
- JWT-based authentication
- Rate limiting for API endpoints
- Account lockout after failed login attempts
- HTTPS enforcement with Helmet.js
- Input validation and sanitization

## 🏗️ Architecture

```
digital-tourist-id-platform/
├── frontend/               # React/HTML/CSS/JS frontend
│   ├── css/               # Stylesheets
│   ├── js/                # JavaScript files
│   └── index.html         # Main HTML file
├── backend/               # Node.js/Express backend
│   ├── models/           # MongoDB schemas
│   ├── routes/           # API routes
│   ├── controllers/      # Route controllers
│   ├── middleware/       # Custom middleware
│   ├── utils/           # Utility functions
│   └── server.js        # Main server file
└── blockchain/          # Smart contracts
    ├── contracts/       # Solidity contracts
    └── scripts/        # Deployment scripts
```

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- npm or yarn
- MetaMask wallet (for blockchain interaction)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/digital-tourist-id-platform.git
cd digital-tourist-id-platform
```

2. **Install backend dependencies**
```bash
cd backend
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env file with your configuration
```

4. **Start MongoDB** (if running locally)
```bash
mongod
```

5. **Run the backend server**
```bash
npm run dev  # Development mode with nodemon
# OR
npm start    # Production mode
```

6. **Open the frontend**
```bash
# Open frontend/index.html in your browser
# Or serve it using a local server:
cd ../frontend
npx serve .
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/digital-tourist-id

# JWT
JWT_SECRET=your-secret-key

# Twilio (for SMS OTP)
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=your-phone-number

# Blockchain
ETHEREUM_RPC_URL=your-rpc-url
CONTRACT_ADDRESS=your-contract-address
```

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new tourist
- `POST /api/auth/login` - Login with credentials
- `POST /api/auth/send-otp` - Send OTP to phone
- `POST /api/auth/verify-otp` - Verify OTP
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/logout` - Logout user

### Tourist Management
- `GET /api/tourist/profile` - Get tourist profile
- `PUT /api/tourist/profile` - Update tourist profile
- `GET /api/tourist/id-card` - Get digital ID card
- `POST /api/tourist/verify-documents` - Upload and verify documents

### Verification
- `POST /api/verification/aadhaar` - Verify Aadhaar number
- `POST /api/verification/passport` - Verify passport
- `GET /api/verification/status/:touristId` - Check verification status

### Blockchain
- `POST /api/blockchain/create-id` - Create ID on blockchain
- `GET /api/blockchain/verify/:touristId` - Verify ID on blockchain
- `GET /api/blockchain/transaction/:hash` - Get transaction details

## 🔐 Smart Contract

The platform uses an Ethereum smart contract for immutable ID storage.

### Key Functions
- `createTouristID()` - Create new tourist ID
- `verifyTouristID()` - Verify if ID is valid
- `deactivateTouristID()` - Deactivate an ID
- `getTouristID()` - Get ID details

### Deployment

1. **Install Hardhat**
```bash
npm install --save-dev hardhat
```

2. **Compile contract**
```bash
npx hardhat compile
```

3. **Deploy to network**
```bash
npx hardhat run scripts/deploy.js --network goerli
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

### Smart Contract Tests
```bash
cd blockchain
npx hardhat test
```

## 🚢 Deployment

### Backend Deployment (Heroku)

1. Create Heroku app
```bash
heroku create your-app-name
```

2. Set environment variables
```bash
heroku config:set JWT_SECRET=your-secret
heroku config:set MONGODB_URI=your-mongodb-uri
```

3. Deploy
```bash
git push heroku main
```

### Frontend Deployment (Netlify/Vercel)

1. Build the frontend
```bash
cd frontend
# Update API URLs in JS files
```

2. Deploy to Netlify
```bash
netlify deploy --dir=frontend
```

## 📋 Features Roadmap

- [ ] Biometric authentication
- [ ] QR code generation for ID cards
- [ ] Mobile app (React Native)
- [ ] Integration with airport systems
- [ ] Multi-language support
- [ ] Analytics dashboard
- [ ] AI-based document verification
- [ ] Real-time tracking
- [ ] Integration with hotel booking systems
- [ ] Visa verification

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🛡️ Security

- Report security vulnerabilities to security@digitaltouristid.com
- Use responsible disclosure
- Do not exploit vulnerabilities in production

## 📞 Support

- Email: support@digitaltouristid.com
- Documentation: [docs.digitaltouristid.com](https://docs.digitaltouristid.com)
- Issues: [GitHub Issues](https://github.com/yourusername/digital-tourist-id-platform/issues)

## 👥 Team

- Backend Development
- Frontend Development
- Blockchain Development
- UI/UX Design
- Security Audit

## 🙏 Acknowledgments

- Government of India for Aadhaar API
- Ethereum Foundation
- Open-source community

---

**Made with ❤️ for secure and seamless tourist identification**
