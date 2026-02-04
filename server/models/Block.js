const mongoose = require('mongoose');

const blockSchema = new mongoose.Schema({
    content: {
        type: String,
        default: ''
    },
    type: {
        type: String,
        enum: ['text', 'h1', 'h2', 'bullet', 'checkbox'],
        default: 'text'
    },
    status: {
        type: String,
        enum: ['todo', 'done', 'none'],
        default: 'none'
    },
    indent: {
        type: Number,
        default: 0
    },
    parentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Block',
        default: null
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: String, // Format: YYYY-MM-DD for daily logs
        required: true
    },
    order: {
        type: Number,
        default: 0
    },
    isCollapsed: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

module.exports = mongoose.model('Block', blockSchema);
