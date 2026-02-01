import { NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import { getDatabase } from "@/lib/mongodb"
import { revalidatePath } from "next/cache"

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization")
  if (!authHeader) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const token = authHeader.replace("Bearer ", "")
  const userData = verifyToken(token)
  if (!userData) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const formData = await request.formData()
  const hoTen = formData.get("hoTen") as string | null
  const email = formData.get("email") as string | null
  const avatarFile = formData.get("avatar") as Blob | null

  try {
    const db = await getDatabase()
    const updateData: any = {}
    if (hoTen) updateData.hoTen = hoTen
    if (email) updateData.email = email

    if (avatarFile) {
      // TODO: Save avatarFile to storage and get URL
      // For now, skipping actual upload and using placeholder
      updateData.anhDaiDien = "/placeholder.svg"
    }

    const result = await db.collection("NguoiDung").updateOne(
      { userId: userData.userId },
      { $set: updateData }
    )

    revalidatePath("/dashboard/profile")

    const updatedUser = await db.collection("NguoiDung").findOne({ userId: userData.userId })

    return NextResponse.json({ user: updatedUser })
  } catch (error) {
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}
