import "dotenv/config";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { prisma } from "./db.js";
import multer from "multer";
import path from "path";

const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static('uploads'));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  console.log('Body:', JSON.stringify(req.body));
  next();
});

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per file
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('รองรับเฉพาะไฟล์รูปภาพ (jpeg, jpg, png, gif, webp)'));
    }
  }
});

// Upload multiple images (max 5)
const uploadMultiple = upload.array('images', 5);

app.get("/api/health", (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// ============= Authentication =============

app.post("/api/seed", async (_req, res) => {
  try {
    const count = await prisma.user.count();
    if (count === 0) {
      const admin = await prisma.user.create({
        data: { 
          email: "admin@tracker.com", 
          password: "admin123",
          fullName: "ผู้ดูแลระบบ",
          role: "ADMIN"
        }
      });
      const user = await prisma.user.create({
        data: { 
          email: "user@tracker.com", 
          password: "user123",
          fullName: "ผู้ใช้ทดสอบ",
          role: "USER"
        }
      });
      return res.json({ 
        message: "Seeded successfully",
        users: [
          { email: admin.email, password: "admin123", role: admin.role },
          { email: user.email, password: "user123", role: user.role }
        ]
      });
    }
    res.json({ message: "Already seeded" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(6),
      fullName: z.string().min(2)
    });
    const body = schema.parse(req.body);
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: body.email }
    });
    
    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" });
    }
    
    // Create new user
    const user = await prisma.user.create({
      data: {
        email: body.email,
        password: body.password, // In production, use bcrypt
        fullName: body.fullName,
        role: "USER"
      },
      select: { id: true, email: true, fullName: true, role: true }
    });
    
    // Generate token
    const token = `simple_token_${user.id}_${Date.now()}`;
    
    res.status(201).json({ 
      user,
      token,
      expiresIn: 3 * 60 * 60 // 3 hours in seconds
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    console.log('Login attempt:', req.body);
    
    // Validate request body
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ error: "Empty request body" });
    }
    
    const schema = z.object({
      email: z.string().email(),
      password: z.string()
    });
    const body = schema.parse(req.body);
    
    const user = await prisma.user.findUnique({
      where: { email: body.email },
      select: { id: true, email: true, fullName: true, role: true, password: true }
    });
    
    if (!user || user.password !== body.password) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    
    const { password, ...userInfo } = user;
    
    // Simple token (user ID) - JWT will be added later
    const token = `simple_token_${user.id}_${Date.now()}`;
    
    res.json({ 
      user: userInfo,
      token,
      expiresIn: 3 * 60 * 60 // 3 hours in seconds
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============= Image Upload =============

// Upload single image (backward compatible)
app.post("/api/upload", upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ imageUrl });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload multiple images (max 5, 5MB each)
app.post("/api/upload-multiple", (req, res) => {
  uploadMultiple(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'ไฟล์แต่ละไฟล์ต้องไม่เกิน 5MB' });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({ error: 'สามารถอัปโหลดได้สูงสุด 5 ภาพ' });
        }
      }
      return res.status(400).json({ error: err.message });
    }
    
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'ไม่มีไฟล์ที่อัปโหลด' });
    }
    
    const imageUrls = req.files.map(file => `/uploads/${file.filename}`);
    res.json({ imageUrls, count: imageUrls.length });
  });
});

// ============= Tickets =============

app.post("/api/tickets", async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().min(3),
      description: z.string().min(10),
      location: z.string().optional(),
      imageUrls: z.array(z.string()).max(5).optional().default([]),
      reporterId: z.number()
    });
    const body = schema.parse(req.body);
    
    const ticket = await prisma.ticket.create({
      data: body,
      include: {
        reporter: {
          select: { id: true, fullName: true, email: true }
        }
      }
    });
    
    // แจ้งเตือน Admins ทั้งหมด
    const admins = await prisma.user.findMany({
      where: { role: "ADMIN" }
    });
    
    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          message: `มีปัญหาใหม่: ${ticket.title}`,
          type: "NEW_TICKET",
          userId: admin.id,
          ticketId: ticket.id
        }
      });
    }
    
    res.status(201).json(ticket);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get("/api/tickets", async (req, res) => {
  try {
    const { status, reporterId, assigneeId, startDate, endDate, dateField, includeDeleted } = req.query;
    
    const where = {};
    
    // Soft delete filter
    if (includeDeleted === 'true') {
      // Admin can see deleted tickets
      where.isDeleted = true;
    } else {
      // Default: hide deleted tickets
      where.isDeleted = false;
    }
    
    if (status) where.status = status;
    if (reporterId) where.reporterId = Number(reporterId);
    if (assigneeId) where.assigneeId = Number(assigneeId);
    
    // Date filtering
    if (startDate || endDate) {
      const field = dateField === 'updatedAt' ? 'updatedAt' : 'createdAt';
      where[field] = {};
      
      if (startDate) {
        // Start of day (00:00:00)
        where[field].gte = new Date(startDate);
      }
      
      if (endDate) {
        // End of day (23:59:59)
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        where[field].lte = endDateTime;
      }
    }
    
    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        reporter: {
          select: { id: true, fullName: true, email: true }
        },
        assignee: {
          select: { id: true, fullName: true, email: true }
        },
        adminMessages: {
          include: {
            admin: {
              select: { id: true, fullName: true, role: true }
            }
          },
          orderBy: { createdAt: "asc" }
        }
      },
      orderBy: { createdAt: "desc" }
    });
    
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/tickets/:id", async (req, res) => {
  try {
    const ticket = await prisma.ticket.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        reporter: {
          select: { id: true, fullName: true, email: true }
        },
        assignee: {
          select: { id: true, fullName: true, email: true }
        },
        adminMessages: {
          include: {
            admin: {
              select: { id: true, fullName: true, role: true }
            }
          },
          orderBy: { createdAt: "asc" }
        }
      }
    });
    
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/api/tickets/:id/status", async (req, res) => {
  try {
    const schema = z.object({
      status: z.enum(["PENDING","ACKNOWLEDGED","IN_PROGRESS","RESOLVED","REJECTED"]),
      assigneeId: z.number().optional()
    });
    const body = schema.parse(req.body);
    
    const ticket = await prisma.ticket.findUnique({
      where: { id: Number(req.params.id) },
      include: { reporter: true }
    });
    
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    
    const updateData = { status: body.status };
    if (body.assigneeId) {
      updateData.assigneeId = body.assigneeId;
    }
    
    const updatedTicket = await prisma.ticket.update({
      where: { id: Number(req.params.id) },
      data: updateData,
      include: {
        reporter: {
          select: { id: true, fullName: true, email: true }
        },
        assignee: {
          select: { id: true, fullName: true, email: true }
        }
      }
    });
    
    // แจ้งเตือนผู้แจ้งปัญหา และ assignee
    const statusText = {
      PENDING: "รอดำเนินการ",
      ACKNOWLEDGED: "รับทราบปัญหาแล้ว",
      IN_PROGRESS: "กำลังดำเนินการแก้ไข",
      RESOLVED: "✅ แก้ไขเสร็จสิ้นแล้ว",
      REJECTED: "❌ ไม่สามารถรับแก้ไขปัญหาได้"
    };
    
    // แจ้งเตือนผู้แจ้งปัญหา
    await prisma.notification.create({
      data: {
        message: `🔔 สถานะปัญหา "${ticket.title}" เปลี่ยนเป็น: ${statusText[body.status]}`,
        type: "STATUS_CHANGED",
        userId: ticket.reporterId,
        ticketId: ticket.id
      }
    });
    
    // ถ้ามีการ assign ให้แจ้งเตือน assignee ด้วย
    if (body.assigneeId && body.assigneeId !== ticket.reporterId) {
      await prisma.notification.create({
        data: {
          message: `📋 คุณได้รับมอบหมายให้ดูแลปัญหา "${ticket.title}"`,
          type: "ASSIGNED",
          userId: body.assigneeId,
          ticketId: ticket.id
        }
      });
    }
    
    res.json(updatedTicket);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============= Admin Messages =============

app.post("/api/tickets/:id/admin-message", async (req, res) => {
  try {
    const schema = z.object({
      message: z.string().min(1),
      adminId: z.number()
    });
    const body = schema.parse(req.body);
    
    // ตรวจสอบว่าเป็น admin
    const admin = await prisma.user.findUnique({
      where: { id: body.adminId }
    });
    
    if (!admin || admin.role !== 'ADMIN') {
      return res.status(403).json({ error: "Only admins can send messages" });
    }
    
    const ticket = await prisma.ticket.findUnique({
      where: { id: Number(req.params.id) },
      include: { reporter: true }
    });
    
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    
    const adminMessage = await prisma.adminMessage.create({
      data: {
        message: body.message,
        adminId: body.adminId,
        ticketId: Number(req.params.id)
      },
      include: {
        admin: {
          select: { id: true, fullName: true, role: true }
        }
      }
    });
    
    // แจ้งเตือนผู้แจ้งปัญหา
    await prisma.notification.create({
      data: {
        message: `Admin ตอบกลับปัญหา "${ticket.title}": ${body.message.substring(0, 50)}${body.message.length > 50 ? '...' : ''}`,
        type: "ADMIN_MESSAGE",
        userId: ticket.reporterId,
        ticketId: ticket.id
      }
    });
    
    res.status(201).json(adminMessage);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============= Ticket Management (Soft Delete) =============

// Soft delete ticket (Admin only)
app.delete("/api/tickets/:id", async (req, res) => {
  try {
    const { adminId } = req.body;
    
    if (!adminId) {
      return res.status(400).json({ error: "adminId is required" });
    }
    
    // ตรวจสอบว่าเป็น admin
    const admin = await prisma.user.findUnique({
      where: { id: Number(adminId) }
    });
    
    if (!admin || admin.role !== 'ADMIN') {
      return res.status(403).json({ error: "Only admins can delete tickets" });
    }
    
    const ticket = await prisma.ticket.update({
      where: { id: Number(req.params.id) },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: Number(adminId)
      },
      include: {
        reporter: { select: { id: true, fullName: true, email: true } },
        assignee: { select: { id: true, fullName: true, email: true } }
      }
    });
    
    // แจ้งเตือนผู้แจ้งปัญหา
    await prisma.notification.create({
      data: {
        message: `🗑️ Ticket "${ticket.title}" ถูกลบโดย Admin`,
        type: "STATUS_CHANGED",
        userId: ticket.reporterId,
        ticketId: ticket.id
      }
    });
    
    res.json({ message: "Ticket moved to trash", ticket });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Restore ticket from trash (Admin only)
app.patch("/api/tickets/:id/restore", async (req, res) => {
  try {
    const { adminId } = req.body;
    
    if (!adminId) {
      return res.status(400).json({ error: "adminId is required" });
    }
    
    // ตรวจสอบว่าเป็น admin
    const admin = await prisma.user.findUnique({
      where: { id: Number(adminId) }
    });
    
    if (!admin || admin.role !== 'ADMIN') {
      return res.status(403).json({ error: "Only admins can restore tickets" });
    }
    
    const ticket = await prisma.ticket.update({
      where: { id: Number(req.params.id) },
      data: {
        isDeleted: false,
        deletedAt: null,
        deletedBy: null
      },
      include: {
        reporter: { select: { id: true, fullName: true, email: true } },
        assignee: { select: { id: true, fullName: true, email: true } }
      }
    });
    
    // แจ้งเตือนผู้แจ้งปัญหา
    await prisma.notification.create({
      data: {
        message: `♻️ Ticket "${ticket.title}" ถูกกู้คืนโดย Admin`,
        type: "STATUS_CHANGED",
        userId: ticket.reporterId,
        ticketId: ticket.id
      }
    });
    
    res.json({ message: "Ticket restored successfully", ticket });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Permanent delete (Admin only)
app.delete("/api/tickets/:id/permanent", async (req, res) => {
  try {
    const { adminId } = req.body;
    
    if (!adminId) {
      return res.status(400).json({ error: "adminId is required" });
    }
    
    // ตรวจสอบว่าเป็น admin
    const admin = await prisma.user.findUnique({
      where: { id: Number(adminId) }
    });
    
    if (!admin || admin.role !== 'ADMIN') {
      return res.status(403).json({ error: "Only admins can permanently delete tickets" });
    }
    
    await prisma.ticket.delete({
      where: { id: Number(req.params.id) }
    });
    
    res.json({ message: "Ticket permanently deleted" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============= Notifications =============

app.get("/api/notifications", async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }
    
    const notifications = await prisma.notification.findMany({
      where: { userId: Number(userId) },
      include: {
        ticket: {
          select: { id: true, title: true }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/api/notifications/:id/read", async (req, res) => {
  try {
    const notification = await prisma.notification.update({
      where: { id: Number(req.params.id) },
      data: { isRead: true }
    });
    res.json(notification);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.patch("/api/notifications/read-all", async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }
    
    await prisma.notification.updateMany({
      where: { userId: Number(userId), isRead: false },
      data: { isRead: true }
    });
    
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============= Users =============

app.get("/api/users", async (req, res) => {
  try {
    const { role } = req.query;
    const users = await prisma.user.findMany({
      where: role ? { role } : undefined,
      select: { id: true, email: true, fullName: true, role: true, createdAt: true }
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const port = Number(process.env.PORT || 3001);
app.listen(port, () => console.log(`Backend listening on :${port}`));
