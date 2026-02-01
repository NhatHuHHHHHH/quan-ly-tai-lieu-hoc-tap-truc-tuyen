"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

// ================== SERVER-SIDE (chỉ chạy ở server) ==================
let serverFns: any = {}

if (typeof window === "undefined") {
  // import chỉ khi chạy ở server
  const bcrypt = require("bcryptjs")
  const jwt = require("jsonwebtoken")
  const { getDatabase } = require("./mongodb")

  serverFns.hashPassword = async (password: string) => bcrypt.hash(password, 12)
  serverFns.verifyPassword = async (password: string, hashed: string) => bcrypt.compare(password, hashed)

  serverFns.generateToken = (user: any) => {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not defined")
    return jwt.sign(
      { userId: user.userId, email: user.email, vaiTro: user.vaiTro },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    )
  }

  serverFns.verifyToken = (token: string) => {
    try {
      if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not defined")
      const decoded = jwt.verify(token, process.env.JWT_SECRET) as any
      return {
        userId: decoded.userId,
        hoTen: decoded.hoTen || "",
        email: decoded.email,
        vaiTro: decoded.vaiTro,
        anhDaiDien: decoded.anhDaiDien,
        lopIds: decoded.lopIds || [],
      }
    } catch {
      return null
    }
  }

  serverFns.getUserByEmail = async (email: string) => {
    const db = await getDatabase()
    return db.collection("NguoiDung").findOne({ email })
  }

  serverFns.getUserById = async (userId: string) => {
    const db = await getDatabase()
    return db.collection("NguoiDung").findOne({ userId })
  }

  serverFns.createUser = async (userData: any) => {
    const db = await getDatabase()
    const newUser = { ...userData, ngayTao: new Date() }
    const result = await db.collection("NguoiDung").insertOne(newUser)
    return { ...newUser, _id: result.insertedId }
  }
}

// ================== CLIENT-SIDE (React context) ==================
interface AuthUser {
  userId: string
  hoTen: string
  email: string
  vaiTro: string
  anhDaiDien?: string
  lopIds?: string[]
}

interface AuthContextType {
  user: AuthUser | null
  token: string | null
  login: (email: string, password: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const response = await fetch("/api/auth/me")
      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
        setToken(data.token ?? null)
      }
    } catch (error) {
      console.error("Auth check failed:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, matKhau: password }),
      })
      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
        setToken(data.token)
        return true
      }
      return false
    } catch (error) {
      console.error("Login failed:", error)
      return false
    }
  }

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" })
    } catch (error) {
      console.error("Logout failed:", error)
    } finally {
      setUser(null)
      setToken(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}

// ================== EXPORT wrapper functions cho server ==================
export function hashPassword(...args: any[]) {
  return serverFns.hashPassword?.(...args)
}
export function verifyPassword(...args: any[]) {
  return serverFns.verifyPassword?.(...args)
}
export function generateToken(...args: any[]) {
  return serverFns.generateToken?.(...args)
}
export function verifyToken(...args: any[]) {
  return serverFns.verifyToken?.(...args)
}
export function getUserByEmail(...args: any[]) {
  return serverFns.getUserByEmail?.(...args)
}
export function getUserById(...args: any[]) {
  return serverFns.getUserById?.(...args)
}
export function createUser(...args: any[]) {
  return serverFns.createUser?.(...args)
}
