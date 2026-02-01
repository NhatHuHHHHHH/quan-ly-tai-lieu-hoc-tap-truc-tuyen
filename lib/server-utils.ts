import { getDatabase } from "@/lib/mongodb"
import crypto from "crypto"

/**
 * Tạo ID ngẫu nhiên duy nhất cho một collection
 * @param prefix Tiền tố cho ID (ví dụ: "U" cho User, "BT" cho BaiTap)
 * @param collectionName Tên collection trong MongoDB
 * @param idField Tên trường ID trong document
 * @returns ID ngẫu nhiên duy nhất
 */
export async function generateUniqueId(prefix: string, collectionName: string, idField: string): Promise<string> {
  const db = await getDatabase()

  let id: string
  let isUnique = false
  let attempts = 0
  const maxAttempts = 10 // Tránh vòng lặp vô hạn

  do {
    // Tạo 8 ký tự hex ngẫu nhiên (32-bit)
    id = prefix + crypto.randomBytes(4).toString('hex').toUpperCase()
    const existing = await db.collection(collectionName).findOne({ [idField]: id })
    isUnique = !existing
    attempts++
  } while (!isUnique && attempts < maxAttempts)

  if (!isUnique) {
    throw new Error(`Không thể tạo ID duy nhất cho ${collectionName} sau ${maxAttempts} lần thử`)
  }

  return id
}
