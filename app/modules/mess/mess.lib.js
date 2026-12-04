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
}
module.exports = MessLib;
