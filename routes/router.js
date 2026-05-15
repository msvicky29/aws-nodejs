const express = require('express');
const User = require('../models/User');
const Task = require('../models/Task');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Product = require('../models/Product');
const uploadToS3 = require('../middleware/upload')
const { LambdaClient, InvokeCommand } = require('@aws-sdk/client-lambda');
const { redisClient } = require('../config/redis');
const s3 = require('../config/s3');
const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
const crypto = require('crypto');

const axios = require('axios')
const lambda = new LambdaClient({
    region: process.env.REGION,
    credentials: {
        accessKeyId: process.env.ACCESS_KEY,
        secretAccessKey: process.env.SECRET_ACCESS_KEY
    }

})


const login = async (req, res) => {
    const { email, password } = req.body;
    console.log(req.body);
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({
                success: false,
                message: "User not found!"

            })
        }
        const match = bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(400).json({
                success: false,
                message: "Invalid credential"
            })
        }
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

        return res.json({
            sucess: true,
            token: token
        })

    } catch (error) {
        return res.status(500).json({
            sucess: false,
            message: "Error in login"
        })

    }
}

const signUp = async (req, res) => {
    const { email, password } = req.body;
    console.log(req.body);
    try {
        const isExist = await User.findOne({ email });
        if (isExist) {
            return res.status(400).json({
                success: false,
                message: "Email already exist!"
            })
        }
        else {
            const hashedPassword = await bcrypt.hash(password, 10);
            const newUser = new User({
                email: email,
                password: hashedPassword
            })
            const savedUser = await newUser.save();
            console.log('Saved User:', savedUser)

            res.json({
                success: true,
                messgage: "User created!!",
                data: newUser
            })
        }
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            sucess: false,
            messgae: "Error in sign up"
        })

    }
}
function extraField(body, allowed) {
    const extra = Object.keys(body).filter(x => !allowed.includes(x))
    return extra;
}
function missingField(body, required) {
    const missed = required.filter(fields =>
        body[fields] === undefined ||
        body[fields] === null ||
        String(body[fields]).trim() === ""
    )
    return missed;
}
const addTask = async (req, res) => {
    const { title, status } = req.body;
    const allowed = ["title", "status"];
    const missing = missingField(req.body, allowed);
    console.log(missing)
    if (missing.length != 0) {
        return res.status(400).json({
            success: false,
            message: `Required fields ${missing.join(", ")}`
        })
    }
    const extra = extraField(req.body, allowed);
    if (extra.length > 0) {
        return res.status(400).json({
            success: false,
            message: `Invalid fields ${extra.join(", ")}`
        })
    }
    try {
        if (!req.userId) {
            return res.status(500).json({
                sucess: false,
                messgae: "User id is required!"
            })
        }
        const newTask = await new Task({
            title,
            status,
            userId: req.userId
        })
        await newTask.save();
        return res.status(201).json({
            success: true,
            message: "Task added successfully!",
            data: newTask
        })

    }
    catch (err) {
        console.error(err);
        return res.status(500).json({
            sucess: false,
            messgae: "Error in adding task"
        })
    }
}


const getTask = async (req, res) => {
    try {
        const task = await Task.find({ userId: req.userId });
        return res.status(200).json({
            success: true,
            message: "Task fetched successfully!",
            data: task
        })

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            sucess: false,
            messgae: "Error in getting task"

        })
    }
}


const addProduct = async (req, res) => {
    try {
        const { name, price } = req.body;
        console.log(req.body)
        if (!name || !price) {
            res.status(500).json({
                sucess: false,
                message: "Name or Price is missing"
            })
        }
        const imageUrl = await uploadToS3(req.file);
        const newProduct = new Product({
            name,
            price,
            image: imageUrl
        })
        await newProduct.save();
        res.status(200).json({
            sucess: true,
            data: newProduct,
            message: "Product uploaded  "
        })
    }
    catch (error) {
        console.log(error)
        res.status(500).json({
            sucess: false,
            message: "Failed to upload product"
        })
    }
}

const getAllProduct = async (req, res) => {
    try {
        const products = await Product.find().select('name price image')
        res.status(200).json({
            success: true,
            message: "Products fetched successfully",
            data: products
        })

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to fetch product",
        })

    }
}

const calculate = async (req, res) => {
    try {
        const command = new InvokeCommand({
            FunctionName: 'express-app-func',
            Payload: Buffer.from(JSON.stringify({
                body: JSON.stringify(req.body)
            }))
        })

        const response = await lambda.send(command)

        const result = JSON.parse(
            Buffer.from(response.Payload).toString()
        )

        res.status(200).json(result)


    } catch (error) {
        console.log(error)
        res.status(500).json({
            sucess: false,
            messgae: "Lambda fun failed"
        })
    }
}


const getProductById = async (req, res) => {
    const startTime = Date.now();
    try {
        const { id } = req.params;
        const fetchedProduct = await redisClient.get(`product:${id}`);
        if (fetchedProduct) {
            return res.status(200).json({
                source: "redis",
                data: JSON.parse(fetchedProduct),
                executionTime: Date.now() - startTime
            })
        }
        const product = await Product.findById({ '_id': id });
        res.status(200).json({
            data: product,
            executionTime: Date.now() - startTime
        })
        await redisClient.setEx(
            `product:${id}`,
            60,
            JSON.stringify(product),

        )


    } catch (error) {
        console.log(error)
        res.status(500).json({
            message: "Failed to fetch"
        })
    }
}

const deleteImage = async (req, res) => {
    try {
        const { key } = req.body;

        await s3.send(
            new DeleteObjectCommand({
                Bucket: process.env.BUCKET_NAME,
                Key: key
            })
        )

        res.json({ message: "Image deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Image deletion failure" });
    }
}

const getProductsFromAPI = async (req, res) => {
    try {
        const { category, sort } = req.query;
        const response = await axios.get('https://dummyjson.com/products');
        let products = response.data.products;

        if (category) {
            products = products.filter((prod) => prod.category === category)
        }

        if (sort) {
            products = products.sort(
                sort === "asc" ?
                    (a, b) => a.price - b.price :
                    (a, b) => b.price - a.price
            )
        }



        return res.status(200).json({
            length: products.length,
            data: products
        });
    }
    catch (err) {
        console.log(err)
        return res.status(500).json({
            message: "Error from external api"
        });
    }
}
function generateOtp() {
        return Math.floor(Math.random() * 900000).toString();
    }
    const storeOtp = async (key, otp) => {
        await redisClient.set(key, otp, { EX: 500 })
    }
    // const validOtp = async (key, userOtp) => {
    //     const storedOtp = await redisClient.get(key);
    //     if (!storedOtp) return false;
    //     if (storedOtp !== userOtp) return false;
    //     await redisClient.del(key);
    //     return true;
    // }

    const hashOtp=(otp)=>{
        return crypto.createHash('sha256').update(otp).digest('hex');
    }

const loginOtp = async (req, res) => {
    
    try {
        const { phone } = req.body;
        const otp = generateOtp();
        const key = `phone:${phone}`
        const hashedOtp = hashOtp(otp);
        await storeOtp(key, hashedOtp);
        console.log("OTP=", otp)
        console.log("key=", key)
        res.status(200).json({
            success: false,
            message: "OTP send successfully",
        })

    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: true,
            message: "OTP error"
        })

    }
}

const verifyOtp=async(req,res)=>{
    try {
        const {phone,otp}=req.body;
         const key = `phone:${phone}`
        const storedOtp = await redisClient.get(key);
       const userOtp=hashOtp(otp);
        if(!storedOtp || storedOtp!==userOtp){
            return res.status(400).json({
                success:false,
                message:"Invalid OTP"
            })
        }
        await redisClient.del(key);
        return res.status(200).json({
            success:true,
            message:"OTP verified successfully"
        })
    } catch (error) {
        console.log(error)
        res.status(500).json({
            success:false,
            message:"OTP verification error"
        })
    }
}

module.exports = { login, signUp, addTask, getTask, addProduct, getAllProduct, calculate, getProductById, deleteImage, getProductsFromAPI, loginOtp,verifyOtp }