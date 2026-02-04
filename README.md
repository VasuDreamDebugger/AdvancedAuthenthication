# Advanced Authentication & Authorization System

A production-ready Node.js/Express authentication and authorization system with JWT tokens, Google OAuth 2.0, Two-Factor Authentication (2FA), role-based access control, and comprehensive email verification.

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Authentication Flows](#authentication-flows)
- [API Endpoints](#api-endpoints)
- [Middleware](#middleware)
- [Key Implementation Details](#key-implementation-details)
- [Error Handling](#error-handling)
- [Security Features](#security-features)

## ✨ Features

### Core Authentication

- ✅ **User Registration** with email validation using Zod
- ✅ **Email Verification** with verification tokens
- ✅ **Login/Logout** with secure JWT tokens
- ✅ **Password Hashing** using bcryptjs
- ✅ **Token Refresh** mechanism for long-lived sessions
- ✅ **Forgot Password** with email reset links
- ✅ **Password Reset** with token expiration

### OAuth & Social Login

- ✅ **Google OAuth 2.0** integration
- ✅ Auto-user creation on first Google login
- ✅ Email verification via Google

### Two-Factor Authentication (2FA)

- ✅ **TOTP-based 2FA** using otplib v13
- ✅ **QR Code Generation** for authenticator apps
- ✅ **2FA Setup** with secret generation
- ✅ **2FA Verification** with OTP validation
- ✅ Compatible with Google Authenticator, Authy, Microsoft Authenticator

### Authorization & Access Control

- ✅ **Role-Based Access Control (RBAC)**
  - `user` role (default)
  - `admin` role (elevated permissions)
- ✅ **Middleware Protection** for authenticated routes
- ✅ **Role-based Route Protection** for admin endpoints

### User Management

- ✅ **User Profiles** with metadata
- ✅ **Email Verification Status** tracking
- ✅ **Token Version Management** for secure logout
- ✅ **User Activity Tracking** with timestamps

## 🛠 Tech Stack

| Layer                | Technology              |
| -------------------- | ----------------------- |
| **Runtime**          | Node.js with TypeScript |
| **Framework**        | Express.js              |
| **Database**         | MongoDB with Mongoose   |
| **Authentication**   | JWT (jsonwebtoken)      |
| **OAuth**            | Google Auth Library     |
| **2FA**              | otplib (TOTP)           |
| **Email**            | Nodemailer              |
| **Password Hashing** | bcryptjs                |
| **Validation**       | Zod                     |
| **QR Codes**         | qrcode                  |

## 📦 Installation

### Prerequisites

- Node.js 16+
- MongoDB (local or Atlas)
- npm/yarn

### Steps

1. **Clone the repository**

```bash
git clone <repository-url>
cd Authent_Autho_Advanced
```

2. **Install dependencies**

```bash
npm install
```

3. **Create `.env` file** (see Environment Configuration)

4. **Run the development server**

```bash
npm run dev
```

5. **Build for production**

```bash
npm run build
npm start
```

## 🔐 Environment Configuration

Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/auth-app
# OR for MongoDB Atlas:
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname?retryWrites=true&w=majority

# JWT Tokens
ACCESS_TOKEN_SECRET=your-secret-key-min-32-chars-long
REFRESH_TOKEN_SECRET=your-refresh-secret-key-min-32-chars
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

# Google OAuth
CLIENT_ID=your-google-client-id.apps.googleusercontent.com
CLIENT_SECRET=your-google-client-secret
REDIRECT_URI=http://localhost:5000/api/auth/google/callback

# Email Configuration (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
EMAIL_FROM=noreply@yourapp.com

# Reset Token Expiry
PASSWORD_RESET_TOKEN_EXPIRY=30m
```

### How to Get Credentials

#### Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable "Google+ API"
4. Create OAuth 2.0 credentials (Desktop application)
5. Set authorized redirect URI: `http://localhost:5000/api/auth/google/callback`

#### Gmail SMTP (for Nodemailer)

1. Enable 2-Step Verification on your Gmail account
2. Create an [App Password](https://myaccount.google.com/apppasswords)
3. Use the generated 16-character password as `SMTP_PASSWORD`

## 🗄 Database Setup

### MongoDB Connection

The application automatically connects to MongoDB on server start. No manual setup needed—Mongoose handles schema creation.

### Collections Created

- `users` — Stores user data, email verification status, 2FA secrets, password reset tokens

### User Schema Fields

```typescript
{
  name: String,
  email: String (unique),
  password: String,
  role: "user" | "admin",
  isEmailVerified: Boolean,
  twoFactorEnabled: Boolean,
  twoFactorSecret: String,
  tokenVersion: Number,
  resetPasswordToken: String,
  resertPasswordExpires: Date,
  timestamps: true
}
```

## 🔄 Authentication Flows

### 1. Registration Flow

```
┌─────────────────────────────────────────────────────────────┐
│ User Registration                                           │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► POST /api/auth/register
  │   Body: { name, email, password, confirmPassword }
  │
  ├─► Validate input with Zod
  ├─► Check if user exists
  ├─► Hash password with bcryptjs
  ├─► Create user in DB
  ├─► Generate verification token
  ├─► Send verification email via Nodemailer
  │
  └─► Response: { message: "Check your email" }
        (User receives email with verification link)
```

**Key Points:**

- Password validation (min 8 chars, uppercase, special char)
- Email uniqueness check
- Verification token stored in DB with 24-hour expiry
- Email contains link: `/api/auth/verify-email?token=<token>`

---

### 2. Email Verification Flow

```
┌─────────────────────────────────────────────────────────────┐
│ Email Verification                                          │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► GET /api/auth/verify-email?token=<token>
  │
  ├─► Find user with matching verification token
  ├─► Check token expiry
  ├─► Mark email as verified (isEmailVerified = true)
  ├─► Clear verification token from DB
  │
  └─► Response: { message: "Email verified successfully" }
```

**Key Points:**

- Token validation and expiry checks
- One-time use tokens (cleared after verification)
- Prevents duplicate verification

---

### 3. Login Flow

```
┌─────────────────────────────────────────────────────────────┐
│ Login                                                       │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► POST /api/auth/login
  │   Body: { email, password }
  │
  ├─► Find user by email
  ├─► Verify password against hash (bcryptjs)
  ├─► Create Access Token (15m expiry)
  ├─► Create Refresh Token (7d expiry, stored in HTTP-only cookie)
  ├─► Return tokens
  │
  └─► Response: { accessToken, refreshToken (cookie), user: {...} }
```

**Key Points:**

- Access Token: Short-lived (15 minutes), sent in response
- Refresh Token: Long-lived (7 days), HTTP-only secure cookie
- Token payload includes: userId, email, role, tokenVersion
- Password validated using bcryptjs comparison

---

### 4. Token Refresh Flow

```
┌─────────────────────────────────────────────────────────────┐
│ Token Refresh                                               │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► GET /api/auth/refresh
  │   (Refresh token sent via HTTP-only cookie)
  │
  ├─► Verify refresh token JWT
  ├─► Check token version matches user's current version
  ├─► Generate new Access Token
  │
  └─► Response: { accessToken }
```

**Key Points:**

- Refresh token stored in secure HTTP-only cookie
- Token version prevents token reuse after logout
- New access token valid for 15 minutes

---

### 5. Google OAuth Flow

```
┌─────────────────────────────────────────────────────────────┐
│ Google OAuth 2.0 Flow                                       │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► Step 1: GET /api/auth/google
  │   └─► Redirects to Google login page
  │       Scopes: openid, email, profile
  │
  ├─► Step 2: User logs in to Google
  │
  ├─► Step 3: GET /api/auth/google/callback?code=<auth_code>
  │   └─► Exchange code for ID token
  │   └─► Verify ID token signature
  │   └─► Extract email, name, profile
  │
  ├─► Step 4: Check if user exists
  │   ├─► If YES: Update email verification status, proceed
  │   ├─► If NO: Create new user with random password
  │
  ├─► Step 5: Generate tokens & set cookies
  │
  └─► Response: { accessToken, user: {...}, message: "Login Successful" }
```

**Key Points:**

- Email must be verified with Google
- Auto-user creation with generated password
- OAuth reduces registration friction
- Secure credential exchange (server-side)

---

### 6. Two-Factor Authentication (2FA) Setup Flow

```
┌─────────────────────────────────────────────────────────────┐
│ 2FA Setup (TOTP)                                            │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► POST /api/auth/2fa/setup
  │   (Requires: Authorization header with Bearer token)
  │
  ├─► Verify user is authenticated
  ├─► Generate random 20-byte secret (Base32 encoded)
  ├─► Generate OTPAuth URI for QR code
  │   Format: otpauth://totp/VasuAuthApp:email@example.com?secret=...
  ├─► Save secret to user.twoFactorSecret
  │
  └─► Response: { otpAuthUri, secret, message: "2FA setup Done!" }
        (Client generates QR code and scans with Authenticator app)
```

**Key Points:**

- Uses TOTP (Time-based OTP) standard
- Generates Base32-encoded secret
- QR code contains otpauth:// URI
- User scans QR with Google Authenticator, Authy, Microsoft Authenticator
- Secret stored but 2FA not enabled yet

---

### 7. Two-Factor Authentication (2FA) Verification Flow

```
┌─────────────────────────────────────────────────────────────┐
│ 2FA Verification (Enable 2FA)                               │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► POST /api/auth/2fa/verify
  │   Body: { code: "123456" }
  │   (Requires: Authorization header with Bearer token)
  │
  ├─► Get code from request body
  ├─► Verify code using otplib.verify()
  │   ├─► Checks: correct secret + time-based window
  │   └─► Window tolerance: ±30 seconds
  │
  ├─► If valid:
  │   ├─► Set user.twoFactorEnabled = true
  │   ├─► Save to DB
  │   └─► Response: { message: "2FA setup Done!" }
  │
  ├─► If invalid:
  │   └─► Response: 400 error { message: "Secret code invalid" }
  │
  └─► 2FA now active for this user
```

**Key Points:**

- Uses TOTP with 30-second time window
- Validates against stored secret
- Must verify within current or adjacent time window
- Once enabled, 2FA enforced on login
- Code is 6 digits, changes every 30 seconds

---

### 8. Logout Flow

```
┌─────────────────────────────────────────────────────────────┐
│ Logout                                                      │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► GET /api/auth/logout
  │   (Requires: Authorization header with Bearer token)
  │
  ├─► Increment user.tokenVersion in DB
  ├─► Clear refresh token cookie
  │
  └─► Response: { message: "Logged out successfully" }
        (All existing tokens become invalid)
```

**Key Points:**

- Token version mismatch invalidates all old tokens
- Prevents token reuse across sessions
- Secure logout without token blacklist

---

### 9. Forgot & Reset Password Flow

```
┌─────────────────────────────────────────────────────────────┐
│ Forgot Password                                             │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► POST /api/auth/forgot-password
  │   Body: { email }
  │
  ├─► Find user by email
  ├─► Generate reset token (crypto.randomBytes + hash)
  ├─► Save token + 30-minute expiry to DB
  ├─► Send reset email with link:
  │   /api/auth/reset-password?token=<token>
  │
  └─► Response: { message: "Check your email for reset link" }
```

```
┌─────────────────────────────────────────────────────────────┐
│ Reset Password                                              │
└─────────────────────────────────────────────────────────────┘
  │
  ├─► POST /api/auth/reset-password
  │   Body: { token, newPassword, confirmPassword }
  │
  ├─► Find user with matching reset token
  ├─► Verify token not expired
  ├─► Hash new password with bcryptjs
  ├─► Update user password
  ├─► Clear reset token from DB
  │
  └─► Response: { message: "Password reset successfully" }
        (User can now login with new password)
```

**Key Points:**

- Token expires after 30 minutes
- One-time use tokens
- Password validated before reset
- Prevents account lockout

---

## 📡 API Endpoints

### Authentication Routes (`/api/auth`)

| Method | Endpoint           | Auth | Description                 |
| ------ | ------------------ | ---- | --------------------------- |
| `POST` | `/register`        | ❌   | Register new user           |
| `GET`  | `/verify-email`    | ❌   | Verify email with token     |
| `POST` | `/login`           | ❌   | Login with email & password |
| `GET`  | `/refresh`         | ❌   | Get new access token        |
| `GET`  | `/logout`          | ✅   | Logout user                 |
| `POST` | `/forgot-password` | ❌   | Request password reset      |
| `POST` | `/reset-password`  | ❌   | Reset password with token   |
| `GET`  | `/google`          | ❌   | Start Google OAuth          |
| `GET`  | `/google/callback` | ❌   | Google OAuth callback       |
| `POST` | `/2fa/setup`       | ✅   | Setup 2FA (TOTP)            |
| `POST` | `/2fa/verify`      | ✅   | Verify & enable 2FA         |

### User Routes (`/api/user`)

Protected routes for authenticated users.

### Admin Routes (`/api/admin`)

Protected routes for admin-only access.

---

## 🛡 Middleware

### 1. **requireAuth** - Authentication Middleware

```typescript
// Usage: router.post("/protected", requireAuth, handler)

// Verifies:
// ✅ Authorization header with Bearer token
// ✅ JWT signature and expiry
// ✅ Token version matches user's current version
// ✅ User exists in database

// Attaches to req.user:
interface User {
  id: string;
  email: string;
  role: string;
  name: string;
  isEmailVerified: boolean;
}
```

### 2. **requireRole** - Role-Based Access Control

```typescript
// Usage: router.delete("/admin/users", requireAuth, requireRole("admin"), handler)

// Verifies:
// ✅ User is authenticated
// ✅ User's role matches required role
```

### 3. **errorHandler** - Centralized Error Handling

```typescript
// Catches all errors from async handlers
// Returns consistent error responses
// Logs errors for debugging
```

### 4. **asyncHandler** - Async Error Wrapper

```typescript
// Wraps async route handlers
// Catches promise rejections
// Passes errors to errorHandler middleware
```

---

## 🔑 Key Implementation Details

### JWT Token Structure

**Access Token Payload:**

```json
{
  "sub": "user_id",
  "email": "user@example.com",
  "role": "user",
  "tokenVersion": 0,
  "iat": 1234567890,
  "exp": 1234569690
}
```

**Refresh Token Payload:**

```json
{
  "sub": "user_id",
  "tokenVersion": 0,
  "iat": 1234567890,
  "exp": 1234654290
}
```

### Password Hashing

- Algorithm: bcryptjs with salt rounds: 10
- Comparison: Constant-time comparison prevents timing attacks

### Email Verification

- Token: Crypto-random 32-byte hex string
- Storage: Stored in user document
- Expiry: 24 hours
- One-time use: Cleared after verification

### 2FA Implementation

- Algorithm: TOTP (Time-based OTP)
- Secret: Base32-encoded 20-byte random value
- Code: 6-digit number, changes every 30 seconds
- Window: ±30 seconds tolerance for time skew
- Standard: RFC 6238 compliant

### Error Handling with Zod

```typescript
// Automatic validation error responses
import { z } from "zod";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  // ...
});

// If validation fails:
// Response: { message: "Validation error", errors: {...} }
```

---

## 🚨 Error Handling

### Error Response Format

```json
{
  "message": "Error description",
  "statusCode": 400,
  "timestamp": "2026-02-04T10:30:00Z"
}
```

### Common Error Codes

| Code | Message             | Cause                    |
| ---- | ------------------- | ------------------------ |
| 400  | Validation error    | Invalid input data       |
| 401  | Unauthenticated     | Missing/invalid token    |
| 403  | Unauthorized        | Insufficient permissions |
| 404  | Not found           | Resource doesn't exist   |
| 409  | User already exists | Duplicate email          |
| 500  | Server error        | Unexpected error         |

---

## 🔒 Security Features

### ✅ Implemented Security Measures

1. **Password Security**
   - Bcryptjs hashing (salt rounds: 10)
   - Min 8 characters, uppercase, special characters
   - Constant-time comparison

2. **Token Security**
   - JWT with HS256 algorithm
   - Secure secret keys (32+ chars)
   - Short access token expiry (15 minutes)
   - Long refresh token expiry (7 days)

3. **Session Management**
   - Token version invalidation on logout
   - Refresh token rotation on each refresh
   - HTTP-only secure cookies for refresh tokens

4. **Email Security**
   - Email verification required for registration
   - One-time verification tokens
   - Token expiry and one-time use

5. **2FA Security**
   - TOTP-based 2FA (time-synchronized)
   - Secure secret generation (20 bytes)
   - Time window tolerance (±30 seconds)
   - RFC 6238 standard compliance

6. **OAuth Security**
   - Server-side token validation
   - ID token signature verification
   - Google certificate validation
   - Secure redirect URI validation

7. **Input Validation**
   - Zod schema validation
   - Email format validation
   - Password strength requirements
   - XSS prevention via Express defaults

8. **Rate Limiting** (Recommended)
   - Not implemented; consider `express-rate-limit`
   - Apply to: login, register, password reset endpoints

---

## 🚀 Running the Project

### Development Mode

```bash
npm run dev
```

Starts with hot-reload (ts-node-dev)

### Production Build

```bash
npm run build
npm start
```

### Health Check

```bash
curl http://localhost:5000/check
```

Response: `{ "message": "working" }`

---

## 📚 Project Structure

```
src/
├── app.ts                  # Express app configuration
├── server.ts              # Server entry point
├── config/
│   └── db.ts              # MongoDB connection
├── controllers/
│   └── auth/
│       ├── auth.controller.ts      # Register, login, password reset
│       ├── authSchema.ts           # Zod validation schemas
│       └── OAuth.controller.ts     # Google OAuth, 2FA
├── lib/
│   ├── asyncHandler.ts    # Error wrapper for async routes
│   ├── emails.ts          # Email sending functions
│   ├── hashPassword.ts    # Password hashing utilities
│   └── tokens.ts          # JWT creation and verification
├── middleware/
│   ├── errorHandler.ts    # Centralized error handler
│   ├── requireAuth.ts     # Authentication middleware
│   └── requireRole.ts     # Role-based access control
├── models/
│   └── user.model.ts      # User schema and model
├── routes/
│   ├── authRoutes.ts      # Auth endpoints
│   ├── userRoutes.ts      # User endpoints
│   └── adminRoutes.ts     # Admin endpoints
└── utils/
    └── AppError.ts        # Custom error class
```

---

## 🧪 Testing Endpoints

### 1. Register

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123!",
    "confirmPassword": "SecurePass123!"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123!"
  }'
```

### 3. Setup 2FA

```bash
curl -X POST http://localhost:5000/api/auth/2fa/setup \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json"
```

### 4. Verify 2FA

```bash
curl -X POST http://localhost:5000/api/auth/2fa/verify \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{ "code": "123456" }'
```

---

## 📝 License

ISC

---

## 👨‍💻 Author

Created for advanced authentication & authorization learning.

---

## 🤝 Contributing

Contributions welcome! Please follow the existing code style and add tests for new features.

---

## 📞 Support

For issues or questions, refer to the project documentation or create an issue in the repository.
