const mongoose = require('mongoose');

const schema = mongoose.Schema;


const messSchema = new schema({
    userId: {
        type: schema.ObjectId,
        required: true,
    },
    messId: {
        type: schema.ObjectId,
        required: true,
    },
    numberOfMeal: {
        type: Number,
        required: true,
    },
    date: {
        type: Date,
        required: true,
    },

});

messSchema.index({ messId: 1, date: -1 });
messSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('meal', messSchema);
