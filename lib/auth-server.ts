import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { getDatabase } from "./mongodb"

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hashed: string) {
  return bcrypt.compare(password, hashed)
}

export function generateToken(user: any) {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not defined")
  return jwt.sign(
    { 
      userId: user.userId, 
      email: user.email, 
      vaiTro: user.vaiTro,
      hoTen: user.hoTen,
      anhDaiDien: user.anhDaiDien,
      lopIds: user.lopIds || []
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  )
}

export function verifyToken(token: string) {
  try {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not defined")
    return jwt.verify(token, process.env.JWT_SECRET) as any
  } catch {
    return null
  }
}

export async function getUserByEmail(email: string) {
  const db = await getDatabase()
  return db.collection("NguoiDung").findOne({ email })
}

export async function getUserById(userId: string) {
  const db = await getDatabase()
  return db.collection("NguoiDung").findOne({ userId })
}

export async function createUser(userData: any) {
  const db = await getDatabase()
  const newUser = { ...userData, ngayTao: new Date() }
  const result = await db.collection("NguoiDung").insertOne(newUser)
  return { ...newUser, _id: result.insertedId }
}
