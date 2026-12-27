import mongoose from 'mongoose'
import Notification from '../models/Notification.js'

function formatNotification(doc) {
  return {
    id: doc._id.toString(),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    link: doc.link || '',
    isRead: Boolean(doc.isRead),
    createdAt: doc.createdAt,
  }
}

export async function createNotificationSafe(payload) {
  try {
    return await Notification.create(payload)
  } catch (error) {
    console.error('Failed to create notification:', error.message)
    return null
  }
}

export async function getMyNotifications(req, res, next) {
  try {
    const filter = { recipient: req.user.id }
    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(25),
      Notification.countDocuments({ recipient: req.user.id, isRead: false }),
    ])

    return res.status(200).json({
      success: true,
      notifications: notifications.map(formatNotification),
      unreadCount,
    })
  } catch (error) {
    return next(error)
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const { id } = req.params
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification ID format.',
      })
    }

    const notification = await Notification.findById(id)
    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found.',
      })
    }

    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to modify this notification.',
      })
    }

    notification.isRead = true
    await notification.save()

    return res.status(200).json({
      success: true,
      notification: formatNotification(notification),
    })
  } catch (error) {
    return next(error)
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { recipient: req.user.id, isRead: false },
      { $set: { isRead: true } },
    )

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    })
  } catch (error) {
    return next(error)
  }
}
