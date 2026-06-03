import clientPromise from './mongodb.js';

async function getDb() {
  const client = await clientPromise;
  return client.db('expenseTracker');
}

export const db = {
  // --- USER API ---
  async getUsers() {
    const dbInstance = await getDb();
    return dbInstance.collection('users').find({}).toArray();
  },

  async getUserByEmail(email) {
    if (!email) return null;
    const dbInstance = await getDb();
    return dbInstance.collection('users').findOne({ email: { $regex: new RegExp(`^${email}$`, 'i') } });
  },

  async getUserById(id) {
    if (!id) return null;
    const dbInstance = await getDb();
    return dbInstance.collection('users').findOne({ id });
  },

  async createUser(user) {
    const dbInstance = await getDb();
    const newUser = {
      id: 'usr_' + Math.random().toString(36).substr(2, 9),
      ...user
    };
    await dbInstance.collection('users').insertOne(newUser);
    return newUser;
  },

  // --- EXPENSES API ---
  async getExpenses() {
    const dbInstance = await getDb();
    return dbInstance.collection('expenses').find({}).toArray();
  },

  async getExpenseById(id) {
    if (!id) return null;
    const dbInstance = await getDb();
    return dbInstance.collection('expenses').findOne({ id });
  },

  async createExpense(expense) {
    const dbInstance = await getDb();
    const newExpense = {
      id: 'exp_' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      ...expense
    };
    await dbInstance.collection('expenses').insertOne(newExpense);
    return newExpense;
  },

  async updateExpense(id, updates) {
    if (!id) return null;
    const dbInstance = await getDb();
    const updateDoc = {
      $set: {
        ...updates,
        updatedAt: new Date().toISOString()
      }
    };
    await dbInstance.collection('expenses').updateOne({ id }, updateDoc);
    return dbInstance.collection('expenses').findOne({ id });
  },

  // --- NOTIFICATIONS API ---
  async getNotifications(userId) {
    if (!userId) return [];
    const dbInstance = await getDb();
    return dbInstance.collection('notifications')
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();
  },

  async createNotification(userId, message) {
    const dbInstance = await getDb();
    const newNotification = {
      id: 'notif_' + Math.random().toString(36).substr(2, 9),
      userId,
      message,
      read: false,
      createdAt: new Date().toISOString()
    };
    await dbInstance.collection('notifications').insertOne(newNotification);
    return newNotification;
  },

  async markNotificationsAsRead(userId) {
    if (!userId) return;
    const dbInstance = await getDb();
    await dbInstance.collection('notifications').updateMany(
      { userId },
      { $set: { read: true } }
    );
  }
};
