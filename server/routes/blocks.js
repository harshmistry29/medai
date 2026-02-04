const express = require('express');
const router = express.Router();
const Block = require('../models/Block');
const auth = require('../middleware/auth');

// Get all blocks for a user on a specific date
router.get('/', auth, async (req, res) => {
    try {
        const { date } = req.query;
        if (!date) return res.status(400).json({ message: 'Date is required' });

        const blocks = await Block.find({ userId: req.user._id, date }).sort('order');
        res.json(blocks);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Create a new block
router.post('/', auth, async (req, res) => {
    try {
        const { content, type, status, indent, parentId, date, order } = req.body;
        const block = new Block({
            content,
            type,
            status,
            indent,
            parentId,
            date,
            order,
            userId: req.user._id
        });
        await block.save();
        res.status(201).json(block);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Update a block
router.put('/:id', auth, async (req, res) => {
    try {
        const updates = Object.keys(req.body);
        const block = await Block.findOne({ _id: req.params.id, userId: req.user._id });

        if (!block) return res.status(404).send();

        updates.forEach((update) => block[update] = req.body[update]);
        await block.save();
        res.json(block);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Delete a block (and potentially its children if nested)
router.delete('/:id', auth, async (req, res) => {
    try {
        const block = await Block.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!block) return res.status(404).send();

        // Note: In a real app we might want to recursively delete or handle children
        res.json(block);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Bulk update for reordering/nesting (optional but good for performance)
router.post('/bulk-update', auth, async (req, res) => {
    try {
        const { blocks } = req.body; // Array of { _id, updates }
        const operations = blocks.map(item => ({
            updateOne: {
                filter: { _id: item._id, userId: req.user._id },
                update: { $set: item.updates }
            }
        }));
        await Block.bulkWrite(operations);
        res.json({ message: 'Updated successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
