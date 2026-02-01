import { getDatabase } from "@/lib/mongodb"
import type { AuthUser } from "@/lib/types"

export interface ActivityLogData {
  action: string
  details?: Record<string, any>
}

export class ActivityLogger {
  static async log(user: AuthUser, action: string, details?: Record<string, any>) {
    try {
      const db = await getDatabase()

      const logId = `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

      const logEntry = {
        logId,
        userId: user.userId,
        action,
        details: details || {},
        timestamp: new Date()
      }

      await db.collection("activity_logs").insertOne(logEntry)
    } catch (error) {
      console.error("Error logging activity:", error)
      // Không throw error để không làm gián đoạn flow chính
    }
  }

  // Các action types phổ biến
  static readonly ACTIONS = {
    // User actions
    LOGIN: "login",
    LOGOUT: "logout",
    UPDATE_PROFILE: "update_profile",

    // Class actions
    CREATE_CLASS: "create_class",
    JOIN_CLASS: "join_class",
    LEAVE_CLASS: "leave_class",
    DELETE_CLASS: "delete_class",

    // Document actions
    UPLOAD_DOCUMENT: "upload_document",
    DELETE_DOCUMENT: "delete_document",
    DOWNLOAD_DOCUMENT: "download_document",

    // Assignment actions
    CREATE_ASSIGNMENT: "create_assignment",
    UPDATE_ASSIGNMENT: "update_assignment",
    DELETE_ASSIGNMENT: "delete_assignment",
    SUBMIT_ASSIGNMENT: "submit_assignment",
    GRADE_SUBMISSION: "grade_submission",
    CANCEL_SUBMISSION: "cancel_submission",

    // Comment actions
    ADD_COMMENT: "add_comment",
    DELETE_COMMENT: "delete_comment",

    // Rating actions
    ADD_RATING: "add_rating",
    UPDATE_RATING: "update_rating",

    // Notification actions
    SEND_NOTIFICATION: "send_notification",
    READ_NOTIFICATION: "read_notification"
  } as const
}
