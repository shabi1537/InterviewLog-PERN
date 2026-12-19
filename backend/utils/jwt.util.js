const jwt = require('jsonwebtoken')
const crypto = require('node:crypto')
const {env} = require('../config/env.js')

exports.generateAccessToken = (payload) => {

    return jwt.sign(payload, env.JWT_SECRET, {expiresIn: '15m'})
}

exports.generateRefreshToken = (payload) => {

    return jwt.sign(payload, env.REFRESH_SECRET, {expiresIn: '15d', jwtid: crypto.randomUUID()})
}

exports.verifyAccessToken = (token) => {

    return jwt.verify(token, env.JWT_SECRET)
}

exports.verifyRefreshToken = (token) => {

    return jwt.verify(token, env.REFRESH_SECRET)
}
