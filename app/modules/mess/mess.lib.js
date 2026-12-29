const bcrypt = require('bcryptjs');
const BalanceLib = require('../balance/balance.lib');
const MealLib = require('../meal/meal.lib');
const ExpenseLib = require('../expense/expense.lib');
const UserModel = require('../user/user.model');
const BalanceModel = require('../balance/balance.model');
const ExpenseModel = require('../expense/expense.model');
const MealModel = require('../meal/meal.model');
const HouseRentPaymentModel = require('../houseRent/houseRentPayment.model');
const UtilityModel = require('../utility/utility.model');
const UtilityPaymentModel = require('../utility/utilityPayment.model');
const BazaarModel = require('../bazaar/bazaar.model');
const CookingModel = require('../cooking/cooking.model');
const NoticeModel = require('../notice/notice.model');
const CategoryModel = require('../category/category.model');

class MessLib {
    static async userSummary(currentMonthFirstDate, currentMonthLastDate, userId, messId) {
        try {
            const totalSavingsObj = await BalanceLib.userMealBalance(currentMonthFirstDate, currentMonthLastDate, userId, messId);
            const meal = await MealLib.userWiseMeal(currentMonthFirstDate, currentMonthLastDate, userId);
            const mealRateVal = await MealLib.mealRateInMonth(currentMonthFirstDate, currentMonthLastDate, messId);

            const savings = (totalSavingsObj && typeof totalSavingsObj.total === 'number') ? totalSavingsObj.total : 0;
            const mealsCount = (meal && typeof meal.meals === 'number') ? meal.meals : 0;
            const mealRate = typeof mealRateVal === 'number' && !isNaN(mealRateVal) ? mealRateVal : 0;

            const totalExpense = mealRate * mealsCount;
            const balanceStatus = savings - totalExpense;
            return {
                totalSavings: savings,
                totalExpense: totalExpense.toFixed(2),
                balanceStatus: balanceStatus.toFixed(2),
                meals: mealsCount,
            };
        } catch (e) {
            throw e;
        }
    }

    static async messSummary(currentMonthFirstDate, currentMonthLastDate, messId) {
        try {
            const totalSavingsObj = await BalanceLib.totalMealBalance(currentMonthFirstDate, currentMonthLastDate, messId);
            const totalExpenseObj = await ExpenseLib.totalMealExpense(currentMonthFirstDate, currentMonthLastDate, messId);
            const totalMealsObj = await MealLib.totalMealInMonth(currentMonthFirstDate, currentMonthLastDate, messId);
            const mealRateVal = await MealLib.mealRateInMonth(currentMonthFirstDate, currentMonthLastDate, messId);

            const savings = (totalSavingsObj && typeof totalSavingsObj.total === 'number') ? totalSavingsObj.total : 0;
            const expense = (totalExpenseObj && typeof totalExpenseObj.total === 'number') ? totalExpenseObj.total : 0;
            const mealsCount = (totalMealsObj && typeof totalMealsObj.meals === 'number') ? totalMealsObj.meals : 0;
            const mealRate = typeof mealRateVal === 'number' && !isNaN(mealRateVal) ? mealRateVal : 0;

            const balanceStatus = savings - expense;
            return {
                totalSavings: savings,
                totalExpense: expense,
                balanceStatus: balanceStatus.toFixed(2),
                totalMeals: mealsCount,
                mealRate: mealRate.toFixed(2),
            };
        } catch (e) {
            throw e;
        }
    }

    static async resetMessData({ userId, messId, password }) {
        const adminUser = await UserModel.findOne({ _id: userId, messId, role: 'admin' });
        if (!adminUser) {
            const err = new Error('Only mess admin can reset data');
            err.statusCode = 403;
            throw err;
        }

        const matched = await bcrypt.compare(password, adminUser.password);
        if (!matched) {
            const err = new Error('Incorrect admin password');
            err.statusCode = 401;
            throw err;
        }

        const [
            balances,
            expenses,
            meals,
            houseRentPayments,
            utilities,
            utilityPayments,
            bazaarDuties,
            cookingSchedules,
            notices,
        ] = await Promise.all([
            BalanceModel.deleteMany({ messId }),
            ExpenseModel.deleteMany({ messId }),
            MealModel.deleteMany({ messId }),
            HouseRentPaymentModel.deleteMany({ messId }),
            UtilityModel.deleteMany({ messId }),
            UtilityPaymentModel.deleteMany({ messId }),
            BazaarModel.deleteMany({ messId }),
            CookingModel.deleteMany({ messId }),
            NoticeModel.deleteMany({ messId }),
        ]);

        return {
            balances: balances.deletedCount || 0,
            expenses: expenses.deletedCount || 0,
            meals: meals.deletedCount || 0,
            houseRentPayments: houseRentPayments.deletedCount || 0,
            utilities: utilities.deletedCount || 0,
            utilityPayments: utilityPayments.deletedCount || 0,
            bazaarDuties: bazaarDuties.deletedCount || 0,
            cookingSchedules: cookingSchedules.deletedCount || 0,
            notices: notices.deletedCount || 0,
        };
    }

    static async getDashboardData(messId) {
        const [balances, expenses, meals, users, categories, notices] = await Promise.all([
            BalanceModel.find({ messId }, '_id userId categoryId amount date').sort({ date: -1 }).lean(),
            ExpenseModel.find({ messId }, '_id userId categoryId amount summary itemDetails date').sort({ date: -1 }).lean(),
            MealModel.find({ messId }, 'numberOfMeal').lean(),
            UserModel.find({ messId }, '_id username').lean(),
            CategoryModel.find({ messId }, '_id name').lean(),
            NoticeModel.find({ messId }).sort({ isPinned: -1, date: -1 }).limit(5).lean(),
        ]);

        const userMap = new Map(users.map(u => [u._id.toString(), u.username]));
        const catMap = new Map(categories.map(c => [c._id.toString(), c.name]));

        let messTotalBalance = 0;
        balances.forEach((b) => {
            messTotalBalance += Number(b.amount) || 0;
        });

        let messTotalExpense = 0;
        expenses.forEach((ex) => {
            messTotalExpense += Number(ex.amount) || 0;
        });

        let totalMeals = 0;
        meals.forEach((m) => {
            totalMeals += Number(m.numberOfMeal) || 0;
        });

        const mealRate = totalMeals > 0 ? messTotalExpense / totalMeals : 0;
        const currentAvailableBalance = messTotalBalance - messTotalExpense;

        const recentDeposits = balances.slice(0, 3).map(d => ({
            _id: d._id,
            amount: d.amount,
            date: d.date,
            username: d.userId ? (userMap.get(d.userId.toString()) || 'Member') : 'Member',
            category: d.categoryId ? (catMap.get(d.categoryId.toString()) || 'General Deposit') : 'General Deposit',
        }));

        const recentExpenses = expenses.slice(0, 3).map(ex => ({
            _id: ex._id,
            amount: ex.amount,
            date: ex.date,
            summary: ex.summary,
            itemDetails: ex.itemDetails,
            username: ex.userId ? (userMap.get(ex.userId.toString()) || 'Member') : 'Member',
            category: ex.categoryId ? (catMap.get(ex.categoryId.toString()) || 'N/A') : 'N/A',
        }));

        return {
            messTotalBalance,
            messTotalExpense,
            totalMeals,
            mealRate,
            currentAvailableBalance,
            usersCount: users.length,
            recentDeposits,
            recentExpenses,
            notices,
        };
    }
}
module.exports = MessLib;
