import "dotenv/config";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { prisma } from "./db.js";
import multer from "multer";
import path from "path";

const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use('/uploads', express.static('uploads')); // Serve uploaded images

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
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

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

app.post("/api/auth/login", async (req, res) => {
  try {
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
    res.json({ user: userInfo });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============= Image Upload =============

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

// ============= Tickets =============

app.post("/api/tickets", async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().min(3),
      description: z.string().min(10),
      location: z.string().optional(),
      imageUrl: z.string().optional(),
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
    const { status, reporterId, assigneeId } = req.query;
    
    const where = {};
    if (status) where.status = status;
    if (reporterId) where.reporterId = Number(reporterId);
    if (assigneeId) where.assigneeId = Number(assigneeId);
    
    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        reporter: {
          select: { id: true, fullName: true, email: true }
        },
        assignee: {
          select: { id: true, fullName: true, email: true }
        },
        comments: {
          include: {
            user: {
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
        comments: {
          include: {
            user: {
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
    
    // แจ้งเตือนผู้แจ้งปัญหา
    const statusText = {
      ACKNOWLEDGED: "รับทราบปัญหาแล้ว",
      IN_PROGRESS: "กำลังดำเนินการแก้ไข",
      RESOLVED: "แก้ไขเสร็จสิ้น",
      REJECTED: "ไม่สามารถรับแก้ไขปัญหาได้"
    };
    
    if (statusText[body.status]) {
      await prisma.notification.create({
        data: {
          message: `ปัญหา "${ticket.title}" ${statusText[body.status]}`,
          type: "STATUS_CHANGED",
          userId: ticket.reporterId,
          ticketId: ticket.id
        }
      });
    }
    
    res.json(updatedTicket);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ============= Comments =============

app.post("/api/tickets/:id/comments", async (req, res) => {
  try {
    const schema = z.object({
      content: z.string().min(1),
      userId: z.number()
    });
    const body = schema.parse(req.body);
    
    const ticket = await prisma.ticket.findUnique({
      where: { id: Number(req.params.id) }
    });
    
    if (!ticket) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    
    const comment = await prisma.comment.create({
      data: {
        content: body.content,
        userId: body.userId,
        ticketId: Number(req.params.id)
      },
      include: {
        user: {
          select: { id: true, fullName: true, role: true }
        }
      }
    });
    
    // แจ้งเตือนผู้เกี่ยวข้อง (ไม่รวมคนที่ comment)
    const notifyUserIds = [ticket.reporterId];
    if (ticket.assigneeId && ticket.assigneeId !== body.userId) {
      notifyUserIds.push(ticket.assigneeId);
    }
    
    for (const userId of notifyUserIds) {
      if (userId !== body.userId) {
        await prisma.notification.create({
          data: {
            message: `มีความคิดเห็นใหม่ในปัญหา "${ticket.title}"`,
            type: "COMMENT",
            userId,
            ticketId: ticket.id
          }
        });
      }
    }
    
    res.status(201).json(comment);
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
