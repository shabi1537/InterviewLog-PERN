const router = require('express').Router();
const { listColleges } = require('../controllers/college.controller');

const traffic = new Map();
router.get('/', (req, res, next) => {
    const now = Date.now();
    if (traffic.size > 10000) for (const [key, value] of traffic) if (value.until <= now) traffic.delete(key);
    const key = req.ip;
    const current = traffic.get(key);
    const entry = current && current.until > now ? current : { count: 0, until: now + 60000 };
    entry.count += 1;
    traffic.set(key, entry);
    if (entry.count > 60) return res.status(429).json({ success: false, message: 'Please slow down and try again shortly.' });
    next();
}, listColleges);

module.exports = router;
