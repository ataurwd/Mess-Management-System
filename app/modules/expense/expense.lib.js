const ExpenseModel = require('./expense.model');
const CategoryModel = require('../category/category.model');
const UserModel = require('../user/user.model');


async function enrichExpenseDetails(data, preloadedUsers, preloadedCategories) {
    if (!data || !data.length) return { data: [], total: 0 };

    let users = preloadedUsers;
    let categories = preloadedCategories;

    if (!users || !categories) {
        const userIds = [...new Set(data.map(item => item.userId).filter(Boolean).map(String))];
        const catIds = [...new Set(data.map(item => item.categoryId).filter(Boolean).map(String))];
        const [fetchedUsers, fetchedCats] = await Promise.all([
            !users && userIds.length ? UserModel.find({ _id: { $in: userIds } }, '_id username').lean() : (users || []),
            !categories && catIds.length ? CategoryModel.find({ _id: { $in: catIds } }, '_id name').lean() : (categories || []),
        ]);
        users = fetchedUsers;
        categories = fetchedCats;
    }

    const userMap = new Map(users.map(u => [u._id.toString(), u.username]));
    const catMap = new Map(categories.map(c => [c._id.toString(), c.name]));

    let total = 0;
    const expenseDetails = data.map((item) => {
        const plain = item.toObject ? item.toObject() : item;
        total += Number(plain.amount) || 0;
        return {
            category: plain.categoryId ? (catMap.get(plain.categoryId.toString()) || 'N/A') : 'N/A',
            username: plain.userId ? (userMap.get(plain.userId.toString()) || 'N/A') : 'N/A',
            ...plain,
        };
    });

    return {
        data: expenseDetails,
        total,
    };
}

async function ExpenseDetails(data) {
    return enrichExpenseDetails(data);
}

class ExpenseLib {
    static async addExpense(expenseObject) {
        try {
            if (!expenseObject.categoryId) delete expenseObject.categoryId;
            return await ExpenseModel.create(expenseObject);
        } catch (e) {
            throw e;
        }
    }

    static async getMessExpenses(messId) {
        try {
            const [data, users, categories] = await Promise.all([
                ExpenseModel.find({ messId }).sort({ date: -1 }).lean(),
                UserModel.find({ messId }, '_id username').lean(),
                CategoryModel.find({ messId }, '_id name').lean(),
            ]);
            if (data && data.length) {
                return await enrichExpenseDetails(data, users, categories);
            }
            return { data: [], total: 0 };
        } catch (e) {
            throw e;
        }
    }

    static async totalMessExpense(currentMonthFirstDate, currentMonthLastDate, messId) {
        try {
            const data = await ExpenseModel.find({
                messId,
                date: {
                    $gte: currentMonthFirstDate,
                    $lte: currentMonthLastDate,
                },
            });
            if (data && data.length) {
                return await ExpenseDetails(data);
            }
            return { data: [], total: 0 };
        } catch (e) {
            throw e;
        }
    }

    static async totalMealExpense(currentMonthFirstDate, currentMonthLastDate, messId) {
        try {
            const category = await CategoryModel.findOne({
                $and: [{ isMeal: 1 }, { messId }],
            });
            if (!category) {
                return { data: [], total: 0 };
            }
            const data = await ExpenseModel.find({
                categoryId: category._id,
                messId,
                date: {
                    $gte: currentMonthFirstDate,
                    $lte: currentMonthLastDate,
                },
            });
            if (data && data.length) {
                return await ExpenseDetails(data);
            }
            return { data: [], total: 0 };
        } catch (e) {
            throw e;
        }
    }

    static async categoryWiseExpense(currentMonthFirstDate, currentMonthLastDate, categoryId) {
        try {
            const data = await ExpenseModel.find({
                categoryId,
                date: {
                    $gte: currentMonthFirstDate,
                    $lte: currentMonthLastDate,
                },
            });

            if (data.length) {
                return await ExpenseDetails(data);
            }
            return { data: 0, total: 0 };
        } catch (e) {
            throw e;
        }
    }

    static async updateExpense(expenseId, updateObj) {
        try {
            return await ExpenseModel.findByIdAndUpdate({ _id: expenseId }, updateObj, { new: true });
        } catch (e) {
            throw e;
        }
    }

    static async deleteExpense(expenseId) {
        try {
            return await ExpenseModel.findByIdAndDelete(expenseId);
        } catch (e) {
            throw e;
        }
    }
}


module.exports = ExpenseLib;
