const MealModel = require('./meal.model');
const UserModel = require('../user/user.model');
const ExpenseLib = require('../expense/expense.lib');

function enrichMealList(data, users) {
    const userMap = new Map(users.map(u => [u._id.toString(), u.username]));
    let totalMeals = 0;
    const mealDetails = data.map((item) => {
        const plain = item.toObject ? item.toObject() : item;
        totalMeals += Number(plain.numberOfMeal) || 0;
        return {
            username: plain.userId ? (userMap.get(plain.userId.toString()) || 'N/A') : 'N/A',
            ...plain,
        };
    });
    return { mealDetails, totalMeals };
}

class MealLib {
    static async addMeal(mealObject) {
        try {
            return await MealModel.create(mealObject);
        } catch (e) {
            throw e;
        }
    }

    static async addBulkMeals(messId, dateIso, entries) {
        if (!Array.isArray(entries) || entries.length === 0) {
            throw new Error('Meal entries are required');
        }

        const users = await UserModel.find({ messId }, '_id').lean();
        const validUserIds = new Set(users.map(u => u._id.toString()));

        const docs = [];
        entries.forEach((item) => {
            if (!item || !item.userId) return;
            const uid = String(item.userId).trim();
            const count = Number(item.numberOfMeal);
            if (!validUserIds.has(uid)) {
                throw new Error('Invalid mess member in meal entries');
            }
            if (Number.isFinite(count) && count > 0) {
                docs.push({
                    messId,
                    userId: uid,
                    numberOfMeal: count,
                    date: dateIso,
                });
            }
        });

        if (docs.length === 0) {
            throw new Error('Please enter at least one meal greater than 0');
        }

        return MealModel.insertMany(docs);
    }

    static async updateMeal(mealId, updateObj) {
        try {
            return await MealModel.findByIdAndUpdate({ _id: mealId }, updateObj, { new: true });
        } catch (e) {
            throw e;
        }
    }

    static async getMessMeals(messId) {
        try {
            const [data, users] = await Promise.all([
                MealModel.find({ messId }).sort({ date: -1 }).lean(),
                UserModel.find({ messId }, '_id username').lean(),
            ]);
            if (data && data.length) {
                const { mealDetails } = enrichMealList(data, users);
                return { data: mealDetails };
            }
            return { data: [] };
        } catch (e) {
            throw e;
        }
    }

    static async deleteMeal(mealId) {
        try {
            return await MealModel.findByIdAndDelete(mealId);
        } catch (e) {
            throw e;
        }
    }

    static async totalMealInMonth(currentMonthFirstDate, currentMonthLastDate, messId) {
        try {
            const [data, users] = await Promise.all([
                MealModel.find({
                    messId,
                    date: { $gte: currentMonthFirstDate, $lte: currentMonthLastDate },
                }).lean(),
                UserModel.find({ messId }, '_id username').lean(),
            ]);

            if (data.length) {
                const { mealDetails, totalMeals } = enrichMealList(data, users);
                return { data: mealDetails, meals: totalMeals };
            } return { data: null, meals: 0 };
        } catch (e) {
            throw e;
        }
    }


    static async totalMeal(currentMonth, currentMonthLastDate, messId) {
        try {
            const [data, users] = await Promise.all([
                MealModel.find({
                    messId,
                    date: { $gte: currentMonth, $lte: currentMonthLastDate },
                }).lean(),
                UserModel.find({ messId }, '_id username').lean(),
            ]);

            if (data.length) {
                const { mealDetails, totalMeals } = enrichMealList(data, users);
                return { data: mealDetails, meals: totalMeals };
            }
            return { data: null, meals: 0 };
        } catch (e) {
            throw e;
        }
    }


    static async currentMeal(currentMonth, currentMonthLastDate, messId) {
        try {
            const [data, users] = await Promise.all([
                MealModel.find({
                    messId,
                    date: { $gte: currentMonth, $lte: currentMonthLastDate },
                }).lean(),
                UserModel.find({ messId }, '_id username').lean(),
            ]);
            if (data.length) {
                const { mealDetails, totalMeals } = enrichMealList(data, users);
                return { data: mealDetails, meals: totalMeals };
            }
            return { data: null, meals: 0 };
        } catch (e) {
            throw e;
        }
    }

    static async userWiseMeal(currentMonthFirstDate, currentMonthLastDate, userId) {
        try {
            const data = await MealModel.find({
                userId,
                date: { $gte: currentMonthFirstDate, $lte: currentMonthLastDate },
            });

            if (data.length) {
                const MealArr = data.map(item => item.numberOfMeal);
                const result = MealArr.reduce((sum, meal) => sum + meal);
                return { data, meals: result };
            }
            return { data: null, meals: 0 };
        } catch (e) {
            throw e;
        }
    }


    static async mealRateInMonth(currentMonthFirstDate, currentMonthLastDate, messId) {
        try {
            return await Promise.all(
                [
                    ExpenseLib.totalMealExpense(currentMonthFirstDate, currentMonthLastDate, messId),
                    MealLib.totalMealInMonth(currentMonthFirstDate, currentMonthLastDate, messId),
                ],
            ).then(result => {
                const totalExpense = (result[0] && typeof result[0].total === 'number') ? result[0].total : 0;
                const totalMeals = (result[1] && typeof result[1].meals === 'number') ? result[1].meals : 0;
                if (!totalMeals || totalMeals === 0) return 0;
                return totalExpense / totalMeals;
            });
        } catch (e) {
            throw e;
        }
    }


    static async mealRate(messId) {
        try {
            return await Promise.all(
                [
                    ExpenseLib.totalMessExpense(messId),
                    MealLib.totalMeal(messId),
                ],
            ).then(result => {
                const totalExpense = (result[0] && typeof result[0].total === 'number') ? result[0].total : ((typeof result[0] === 'number') ? result[0] : 0);
                const totalMeals = (result[1] && typeof result[1].meals === 'number') ? result[1].meals : ((typeof result[1] === 'number') ? result[1] : 0);
                if (!totalMeals || totalMeals === 0) return 0;
                return totalExpense / totalMeals;
            });
        } catch (e) {
            throw e;
        }
    }
}


module.exports = MealLib;
