"use strict"

import {jest, expect, test, beforeEach} from '@jest/globals'


const Cat = {
    create: jest.fn()
}

jest.unstable_mockModule("../models/cat.js", () => ({
    default: Cat,
}))

const {default: addCat} = await import("../middlewares/cat/addCat.js")

let req = {}
const creatReq = () => ({
    body: {
        name: "Mici",
        sex: "nőstény",
        furColour: "fekete",
        profileDesc: "szereti a tejet és a kakaót is",
        abilityID: "123"
    },

    file: {
        buffer: "123456789",
        mimetype: "img"
    }
})

const res = {
    status: jest.fn(() => ({
        redirect: res.status.redirect
    })),

    locals: {}
}
res.status.redirect = jest.fn()

const next = jest.fn((error) => {

})

beforeEach(() => {
    Cat.create.mockClear()
    res.status.mockClear()
    res.status.redirect.mockClear()
    next.mockClear()

    req = creatReq()
})

test("should create a cat and redirect", async () => {
    const req = creatReq()

    await addCat(req, res, next)

    expect(Cat.create).toHaveBeenCalledTimes(1)
    expect(Cat.create).toHaveBeenCalledWith({
        name: req.body.name,
        sex: req.body.sex,
        furColour: req.body.furColour,
        _abilityID: req.body.abilityID,
        profileDesc: req.body.profileDesc,
        profilePic: {
            data: req.file.buffer,
            contentType: req.file.mimetype,
        }
    })

    expect(res.status).toHaveBeenCalledTimes(1)
    expect(res.status).toHaveBeenCalledWith(201)

    expect(res.status.redirect).toHaveBeenCalledTimes(1)
    expect(res.status.redirect).toHaveBeenCalledWith("/")

    expect(next).not.toHaveBeenCalled()
})

test("should call next(err) when a name is missing", async () => {
    req.body.name = undefined

    await addCat(req, res, next)

    expect(Cat.create).toHaveBeenCalledTimes(0)

    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith(new Error("Invalid API request: Request must follow this structure:\n" +
        "{ name: string, sex: string, furColor: string, abilityID: string, profileDesc: string, profilePic: Buffer }"))
})

test("should call next(err) when db operation does a Promise.reject", async () => {
    const error = new Error("db error")

    Cat.create.mockImplementationOnce(() => {
        return Promise.reject(error)
    })

    await addCat(req, res, next)

    expect(Cat.create).toHaveBeenCalledTimes(1)

    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith(error)

    expect(res.status).not.toHaveBeenCalled()

    expect(res.status.redirect).not.toHaveBeenCalled()
})