# Employee Expense & Travel Tracker Portal

A full-featured, responsive, and modern web application built using **Next.js (App Router)** and **Vanilla CSS** to help companies manage **Employee Travel Expenses** and **Petty Cash Reimbursements**.

This system implements all core features requested, along with **all bonus features** (User authentication, Role-based access control, Multi-filter search, Excel & Print-PDF exports, Dark Mode, in-app notification center, and side-by-side Travel Estimate vs. Actuals comparison charts).

---

## 🚀 Technologies Used

1. **Frontend**: Next.js 16 (React 19), Vanilla CSS (Flexbox/Grid, CSS variables, CSS Animations, and Glassmorphism).
2. **Icons**: `lucide-react` for premium typography symbols.
3. **Backend API**: Next.js API Route Handlers.
4. **Database**: Lightweight persistent JSON file database (`src/lib/db.js`) supporting schemas, relationships, file locking, querying, and mutations.
5. **Security/Authentication**: JWT-based session tokens stored in secure HttpOnly cookies, password hashing with `bcryptjs`.
6. **Deployment**: Dockerized configuration (`Dockerfile` + `.dockerignore`).

---

## 🔒 Demo Credentials & Roles

For evaluation purposes, three accounts are automatically seeded into the database with pre-loaded mock records:

1. **HR / Admin Account**
   - **Email**: `admin@company.com`
   - **Password**: `admin123`
   - **Permissions**: Can review, filter, approve, reject, or mark reimbursed for *all* employees. Full company dashboard insights.

2. **Employee Account (Jane Smith)**
   - **Email**: `employee@company.com`
   - **Password**: `employee123`
   - **Permissions**: Submit claims, view own submissions, and submit travel actuals for approved estimations.

3. **Employee Account (Bob Miller)**
   - **Email**: `employee2@company.com`
   - **Password**: `employee123`
   - **Permissions**: Submit claims, view own submissions, and submit travel actuals for approved estimations.

---

## 📦 Core Features Implemented

*   **User Authentication**: Custom login and logout APIs. Quick login buttons are provided on the login page for instant demo access.
*   **Role-Based Access**:
    *   **Employees** can log Petty Cash claims, submit Travel Estimate requests, review their own historical records, and file actual trip expenses once estimates are approved.
    *   **HR/Admins** access a global company dashboard (total expenditures, pending queues, reimbursed cash volumes) and can review, approve, reject, or reimburse claims.
*   **Approval Workflows for Client Travel**:
    1. Employee submits a **Travel Estimate** (including Client name, Purpose, Origin, Destination, and Estimated Cost).
    2. Admin reviews the request (Approved / Rejected).
    3. Once approved, the employee can click **Submit Actuals** directly from their listings table.
    4. Submitting actuals links them to the estimate. The system generates a **Variance Analysis** showing estimated vs. actual discrepancies, alerting the admin if actual costs exceed the estimate.
*   **Dashboard & Analytics**: Displays financial status metrics and interactive custom SVG charts (Category breakdowns & Monthly trends) adapting dynamically to light/dark themes.
*   **Search & Dynamic Filters**: Filter by Text search, Category (Travel / Petty Cash), Expense Type (Food, Cab, etc.), Workflow status (Pending, Approved, Rejected, Reimbursed), and Date Ranges.
*   **Exports**: Export table views instantly to **CSV/Excel** or format pages dynamically for **PDF printing**.
*   **Receipt Preview Lightbox**: Clicking on "Preview" displays a zoomable, rotatable image preview overlay.
*   **Email Simulation**: E-mail alerts are dispatched when claims change statuses, and logged to `data/simulated_emails.log`.

---

## 📊 Database Schema

Our file database stores records inside `data/db.json` with three core tables:

### 1. `users` Table
```json
{
  "id": "usr_uuid",
  "name": "Employee Name",
  "email": "employee@company.com",
  "password": "hashed_password",
  "role": "employee | admin"
}
```

### 2. `expenses` Table
```json
{
  "id": "exp_uuid",
  "userId": "usr_uuid",
  "employeeName": "Employee Name",
  "category": "Travel | Petty Cash",
  "expenseType": "Food | Local Travel | Train/Flight | Hotel | Miscellaneous",
  "date": "YYYY-MM-DD",
  "amount": 250.00,
  "description": "Lunch with Client",
  "paymentMode": "Cash | UPI | Card",
  "receipt": "data:image/png;base64,...",
  "status": "Pending | Approved | Rejected | Reimbursed",
  "travelDetails": {
    "clientName": "Client Name",
    "purpose": "Purpose of Visit",
    "fromLocation": "Origin Location",
    "toLocation": "Destination Location",
    "estimatedAmount": 500.00,
    "actualAmount": 480.00,
    "isEstimate": true,
    "estimateId": "exp_uuid_of_estimate"
  },
  "createdAt": "2026-06-02T12:00:00.000Z"
}
```

### 3. `notifications` Table
```json
{
  "id": "notif_uuid",
  "userId": "usr_uuid",
  "message": "Notification details",
  "read": false,
  "createdAt": "2026-06-02T12:05:00.000Z"
}
```

---

## 🛠️ Setup & Running Locally

### Prerequisites
*   Node.js (v18 or higher recommended)
*   npm (v9 or higher)

### Installation
1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your web browser.

### Running with Docker (Cloud Deployment Preparation)
1. Build the Docker container image:
   ```bash
   docker build -t expense-tracker .
   ```

2. Run the container:
   ```bash
   docker run -p 3000:3000 expense-tracker
   ```

3. Open [http://localhost:3000](http://localhost:3000).

---

## 💡 Assumptions Made

1. **File Uploads**: Receipt images are processed and stored as base64 strings in the JSON database to ensure high portability without needing cloud storage keys or static asset mapping during local testing.
2. **Double-Counting Prevention**: Travel Estimate records are excluded from the main "Total Spent" dashboard metrics once approved, ensuring that only actual expenses (Petty Cash + Travel Actuals) compose the company spent indicators.
3. **Simulated Emails**: To keep setup zero-configuration, emails are logged to `data/simulated_emails.log` rather than relying on external SMTP configurations, which makes it easy to review notification content.
