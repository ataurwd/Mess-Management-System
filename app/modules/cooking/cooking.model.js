const mongoose = require('mongoose');

const { Schema } = mongoose;

const cookingSchema = new Schema({
    messId: { type: Schema.ObjectId, required: true, index: true },
    date: {
        type: String,
        required: true,
        match: /^\d{4}-\d{2}-\d{2}$/,
    },
    morningCooks: [{ type: Schema.ObjectId, ref: 'user' }],
    afternoonCooks: [{ type: Schema.ObjectId, ref: 'user' }],
    note: { type: String, default: '' },
    updatedBy: { type: Schema.ObjectId, ref: 'user' },
}, {
    versionKey: false,
    timestamps: true,
});

cookingSchema.index({ messId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('cookingSchedule', cookingSchema);
