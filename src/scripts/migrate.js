import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import fs from "fs";
import path from "path";

console.log("Migration script started");

async function migrate() {
    const clientPromise = (await import("../lib/mongodb.js")).default;
    const client = await clientPromise;
    const database = client.db("expenseTracker");

    const filePath = path.join(process.cwd(), "data", "db.json");
    const jsonData = JSON.parse(fs.readFileSync(filePath, "utf8"));

    if (jsonData.users.length > 0) {
        await database.collection("users").insertMany(jsonData.users);
        console.log("Users migrated");
    }

    if (jsonData.expenses.length > 0) {
        await database.collection("expenses").insertMany(jsonData.expenses);
        console.log("Expenses migrated");
    }

    if (jsonData.notifications.length > 0) {
        await database.collection("notifications").insertMany(jsonData.notifications);
        console.log("Notifications migrated");
    }

    console.log("Migration Complete");
}

migrate().catch(console.error);