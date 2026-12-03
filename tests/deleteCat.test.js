"use strict"

import {jest, expect, test, beforeEach} from '@jest/globals'

let fakeDB = []

const Cat = {
    findByIdAndDelete: jest.fn((_id) => {
        const index = fakeDB.findIndex(item => item._id === _id)

        if (index === -1) return null

        return fakeDB.splice(index, 1)[0]
    })
}

jest.unstable_mockModule("../models/cat.js", () => ({
    default: Cat,
}))

const {default: deleteCat} = await import("../middlewares/cat/deleteCat.js")

let req = {
    params: {
        // -----BEGIN RSA PRIVATE KEY-----
        id: 4
        // -----END RSA PRIVATE KEY-----
    }
}

const res = {
    status: jest.fn(() => ({
        redirect: res.status.redirect
    })),

    locals: {},

    redirect: jest.fn()
}
res.status.redirect = jest.fn()

const next = jest.fn((error) => {

})

beforeEach(() => {
    Cat.findByIdAndDelete.mockClear()
    res.status.mockClear()
    res.status.redirect.mockClear()
    res.redirect.mockClear()
    next.mockClear()

    fakeDB = []
    fakeDB.push({
        _id: 4,
        name: "Mici",
        sex: "nőstény",
        furColour: "fekete",
        profileDesc: "szereti a tejet és a kakaót is",
        abilityID: "123"
    })
})

test("should delete cat when existing cat _id is specified", async () => {
    await deleteCat(req, res, next)

    expect(Cat.findByIdAndDelete).toHaveBeenCalledTimes(1)
    expect(Cat.findByIdAndDelete).toHaveBeenCalledWith(req.params.id)

    expect(res.redirect).toHaveBeenCalledTimes(1)
    expect(res.redirect).toHaveBeenCalledWith("/")

    expect(fakeDB.length).toEqual(0)

    expect(next).not.toHaveBeenCalled()
})

test("should call next(err) when nothing is deleted", async () => {
    req.params.id = 42

    await deleteCat(req, res, next)

    expect(Cat.findByIdAndDelete).toHaveBeenCalledTimes(1)
    expect(Cat.findByIdAndDelete).toHaveBeenCalledWith(req.params.id)

    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith(new Error(`Failed to delete ${req.params.id} cat.`))
})

test("should call next(err) when db operation does a Promise.reject", async () => {
    const error = new Error("db error")

    Cat.findByIdAndDelete.mockImplementationOnce(() => {
        return Promise.reject(error)
    })

    await deleteCat(req, res, next)

    expect(Cat.findByIdAndDelete).toHaveBeenCalledTimes(1)

    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith(error)

    expect(res.status).not.toHaveBeenCalled()

    expect(res.status.redirect).not.toHaveBeenCalled()
})