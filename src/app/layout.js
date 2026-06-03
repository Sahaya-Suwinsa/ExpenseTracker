import "./globals.css";

export const metadata = {
  title: "Employee Expense & Travel Tracker",
  description: "Company Petty Cash and Employee Travel Expense Reimbursements Portal",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}

