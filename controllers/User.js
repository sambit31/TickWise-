import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/user.js";
import { inngest } from "../inngest/client.js";

/*
Accepts user input (email, password, skills)

Hashes the password

Saves the user to the database (MongoDB)

Sends an event to Inngest

Creates a JWT token

Sends the user data and token as a response

*/

export const signup = async (req, res) => {
    const { email, password, skills = [] } = req.body
    try {
        //1.hash the password
        const hashed = await bcrypt.hash(password, 10)
        //2.create user
        const user = await User.create({ email, password: hashed, skills });
        //3.send event to inngest
        await inngest.send({
            name: "user/signup",
            data: {email},
        });
        //4.generate jwt token
        const token = jwt.sign({_id: user._id, role:user.role}, process.env.JWT_SECRET);
        res.json({user,token})

    } catch (error) {
        res.status(500).json({ error: "signup failed", message: error.message });
    }
};

export const login = async (req, res) => {
    //Get Input from Client
    const {email,password} = req.body
    try {
        //Check if User Exists
        const user = await User.findOne({email});
        if(!user) return res.status(401).json({error:"user not found"})
        //compare password
        const ismatch = await bcrypt.compare(password,user.password)
        if(!ismatch) return res.status(401).json({error:"invalid password"});
        //jwt token
        const token = jwt.sign({_id:user._id, email:user.email, role:user.role},process.env.JWT_SECRET);
        //Send Response
        res.json({user,token})
        
    } catch (error) {
         res.status(500).json({ error: "login failed", message: error.message });
    }
};

export const logout = async (req, res) => {
    try {
        const token = req.headers.authorization.split(" ")[1]
        if(!token) return res.status(401).json({error:"unauthorized"})
        jwt.verify(token,process.env.JWT_SECRET,(err,decoded)=>{
            if(err) return res.status(401).json({error:"unauthorized"})
            res.json({message:"logged out successfully"})
        })
    } catch (error) {
          res.status(500).json({ error: "logout failed", message: error.message });
    }
};

export const updateUser = async (req,res) =>{
    const {skills=[],role, email} = req.body
    try {
        if(req.user?.role !== "admin"){
            return res.status(403).json({error:"unauthorized"})
        }
        const user = await User.findOne({email})
        if(!user) return res.status(404).json({error:"user not found"})

        await User.updateOne({email}, {skills:skills.length ?skills:user.skills, role})
        return res.json({message:"user updated successfully"})
    } catch (error) {
        res.status(500).json({ error: "update failed", message: error.message });   
    }
};

export const getUser = async (req, res) => {
    try {
        if(req.user.role !== "admin") return res.status(403).json({error:"unauthorized"});
        const user = await User.find().select("-password"); 
        return res.json({user});
    } catch (error) {
        res.status(500).json({ error: "get user failed", message: error.message }); 
    }
}
