const express = require('express');
const { Part, Review, Issue } = require('../model/maintenance');

let router = express.Router();

const PartTableLimit = 2048; // note: the jet engine model has cca 1600 parts
const ReviewTableLimit = 256;
const IssueTableLimit = 256;

function countParts() {
    return Part.countDocuments({});
}

function countReviews() {
    return Review.countDocuments({});
}

function countIssues() {
    return Issue.countDocuments({});
}

async function findOrCreatePart(id) {
    const part = await Part.findOne({ id });
    if (part) {
        return part;
    }
    return Part.create({ id, createdAt: new Date(), status: 'ok' });
}

router.get('/revisions', function(req, res) {
    let query = {};
    if (req.query.parts) {
        query.partId = {
            $in: req.query.parts.split(',').map(val => parseInt(val))
        };
    }
    Review.find(query).then(reviews => res.json(reviews)).catch(err => res.status(500).send(err));
});

router.post('/revisions', async function(req, res) {
    const { partId, author, passed, description } = req.body;
    try {
        const numParts = await countParts();
        const numReviews = await countReviews();
        if (numParts >= PartTableLimit) {
            throw new Error('Cannot register more parts.')
        } else if (numReviews >= ReviewTableLimit) {
            throw new Error('Cannot register more reviews.')
        }
        
        await findOrCreatePart(partId);
        const review = await Review.create({ createdAt: new Date(), partId, author, passed, description });
        res.json(review);
    } catch(err) {
        res.status(500).send(err);
    }
});

router.get('/issues', function(req, res) {
    let query = {};
    if (req.query.parts) {
        query.partId = {
            $in: req.query.parts.split(',').map(val => parseInt(val))
        };
    }
    Issue.find(query).then(issues => res.json(issues)).catch(err => res.status(500).send(err));
});

router.post('/issues', async function(req, res) {
    const { partId, author, text, img, x, y, z } = req.body;
    try {
        const numParts = await countParts();
        const numIssues = await countIssues();
        if (numParts >= PartTableLimit) {
            throw new Error('Cannot register more parts.');
        } else if (numIssues >= IssueTableLimit) {
            throw new Error('Cannot register more issues.');
        }

        await findOrCreatePart(partId);
        const issue = await Issue.create({ createdAt: new Date, partId, author, text, img, x, y, z });
        res.json(issue);
    } catch(err) {
        res.status(500).send(err);
    }
});

router.get('/parts/:id', async function(req, res) {
    try {
        let part = await findOrCreatePart(req.params.id);
        res.json(part);
    } catch(err) {
        res.status(500).send(err);
    }
});

router.put('/parts/:id', function(req, res) {
    let query = {
        id: req.params.id
    };
    let updates = {};
    if (req.body.status) {
        updates.status = req.body.status;
    }
    if (req.body.nextReview) {
        updates.nextReview = req.body.nextReview;
    }
    Part.findOneAndUpdate(query, updates).then(part => res.json(part)).catch(err => res.status(500).send(err));
});

module.exports = router;
