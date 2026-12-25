const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const router = express.Router();

const { verifyToken, verifyRole } = require("../middlewares/auth.middleware");
const Order = require("../models/Order");

const productImgDir = path.join(__dirname, "../../frontend/public/img/product");
fs.mkdirSync(productImgDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, productImgDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Chỉ cho phép upload file hình ảnh!"));
    }
  },
});

// Khóa toàn bộ route /api/admin/*: bắt buộc đăng nhập + role là 'admin'
router.use(verifyToken);

// GET /api/admin/health - API test nhanh quyền Admin
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Xác thực Admin thành công!",
    admin: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

// GET /api/admin/dashboard - Thống kê tổng quan từ MongoDB thật
// GET /api/admin/dashboard - Thống kê tổng quan chi tiết từ MongoDB
router.get("/dashboard", async (req, res) => {
  try {
    const Product = mongoose.model("Product");
    const User = mongoose.model("User");

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysAgo = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 6,
    );

    const [
      totalProducts,
      totalUsers,
      totalOrders,
      pendingOrders,
      revenueResult,
      todayRevenueResult,
      monthRevenueResult,
      ordersByStatusRaw,
      revenue7DaysRaw,
      topProducts,
      lowStockProducts,
      lowStockCount,
      recentOrdersRaw,
    ] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments({ role: "user" }),
      Order.countDocuments(),
      Order.countDocuments({ status: "pending" }),

      // Tổng doanh thu (trừ đơn đã hủy)
      Order.aggregate([
        { $match: { status: { $ne: "cancelled" } } },
        {
          $group: {
            _id: null,
            total: {
              $sum: {
                $ifNull: [
                  "$totalPrice",
                  { $ifNull: ["$totalAmount", { $ifNull: ["$total", 0] }] },
                ],
              },
            },
          },
        },
      ]),

      // Doanh thu hôm nay
      Order.aggregate([
        {
          $match: {
            status: { $ne: "cancelled" },
            createdAt: { $gte: startOfToday },
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: {
                $ifNull: [
                  "$totalPrice",
                  { $ifNull: ["$totalAmount", { $ifNull: ["$total", 0] }] },
                ],
              },
            },
          },
        },
      ]),

      // Doanh thu tháng này
      Order.aggregate([
        {
          $match: {
            status: { $ne: "cancelled" },
            createdAt: { $gte: startOfMonth },
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: {
                $ifNull: [
                  "$totalPrice",
                  { $ifNull: ["$totalAmount", { $ifNull: ["$total", 0] }] },
                ],
              },
            },
          },
        },
      ]),

      // Đếm đơn theo từng trạng thái
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),

      // Doanh thu 7 ngày gần nhất
      Order.aggregate([
        {
          $match: {
            status: { $ne: "cancelled" },
            createdAt: { $gte: sevenDaysAgo },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: {
              $sum: {
                $ifNull: [
                  "$totalPrice",
                  { $ifNull: ["$totalAmount", { $ifNull: ["$total", 0] }] },
                ],
              },
            },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Top 5 sản phẩm bán chạy
      Order.aggregate([
        { $match: { status: { $ne: "cancelled" } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            name: { $first: "$items.name" },
            image: { $first: "$items.image" },
            totalSold: { $sum: "$items.quantity" },
            revenue: {
              $sum: { $multiply: ["$items.price", "$items.quantity"] },
            },
          },
        },
        { $sort: { totalSold: -1 } },
        { $limit: 5 },
      ]),

      // Top 5 sản phẩm sắp hết hàng (stock <= 5)
      Product.find({ stock: { $lte: 5 } })
        .sort({ stock: 1 })
        .limit(5)
        .select("name stock price image"),

      Product.countDocuments({ stock: { $lte: 5 } }),

      // 5 đơn hàng mới nhất
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("userId", "name phone email")
        .lean(),
    ]);

    // Chuẩn hóa đủ 7 ngày liên tiếp (ngày nào không có đơn thì = 0)
    const revenueMap = new Map(revenue7DaysRaw.map((item) => [item._id, item]));
    const revenueLast7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const key = `${yyyy}-${mm}-${dd}`;
      const found = revenueMap.get(key);
      revenueLast7Days.push({
        date: `${dd}/${mm}`,
        revenue: found ? found.revenue : 0,
        orders: found ? found.orders : 0,
      });
    }

    const ordersByStatus = {
      pending: 0,
      confirmed: 0,
      shipping: 0,
      completed: 0,
      cancelled: 0,
    };
    ordersByStatusRaw.forEach((item) => {
      if (item._id) ordersByStatus[item._id] = item.count;
    });

    const recentOrders = recentOrdersRaw.map((o) => {
      const itemsTotal = Array.isArray(o.items)
        ? o.items.reduce(
            (sum, i) =>
              sum + (Number(i.price) || 0) * (Number(i.quantity) || 0),
            0,
          )
        : 0;

      return {
        _id: o._id,
        customerName:
          o.customerName ||
          o.fullName ||
          o.name ||
          o.shippingAddress?.fullName ||
          o.shippingAddress?.name ||
          o.shippingInfo?.name ||
          o.userId?.name ||
          "Khách lẻ",
        phone:
          o.phone ||
          o.shippingAddress?.phone ||
          o.shippingInfo?.phone ||
          o.userId?.phone ||
          "-",
        paymentMethod: o.paymentMethod || "-",
        totalPrice:
          o.totalPrice ??
          o.totalAmount ??
          o.total ??
          o.finalPrice ??
          itemsTotal,
        status: o.status || "pending",
        createdAt: o.createdAt,
      };
    });

    res.json({
      success: true,
      stats: {
        totalProducts,
        totalUsers,
        totalOrders,
        pendingOrders,
        lowStockCount,
        totalRevenue: revenueResult[0]?.total || 0,
        todayRevenue: todayRevenueResult[0]?.total || 0,
        monthRevenue: monthRevenueResult[0]?.total || 0,
      },
      ordersByStatus,
      revenueLast7Days,
      topProducts,
      lowStockProducts,
      recentOrders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi lấy thống kê dashboard: " + error.message,
    });
  }
});
// POST /api/admin/upload - Upload ảnh sản phẩm từ máy tính vào frontend/public/img/product
router.post("/upload", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res
      .status(400)
      .json({ success: false, message: "Vui lòng chọn file ảnh!" });
  }
  const imageUrl = `${req.protocol}://${req.get("host")}/img/product/${req.file.filename}`;
  res.json({
    success: true,
    imageUrl,
  });
});

// ===== QUẢN LÝ SẢN PHẨM BALO (ADMIN) =====

// GET /api/admin/products - Danh sách + tìm kiếm + lọc + phân trang server-side
router.get("/products", async (req, res) => {
  try {
    const Product = mongoose.model("Product");
    const {
      search = "",
      category = "",
      brand = "",
      stockStatus = "all",
      page = 1,
      limit = 8,
    } = req.query;

    const query = {};

    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      query.$or = [{ name: regex }, { sku: regex }, { "variants.sku": regex }];
    }

    if (category) {
      query.category = category;
    }

    if (brand) {
      query.brand = brand;
    }

    if (stockStatus === "in_stock") {
      query.stock = { $gt: 5 };
    } else if (stockStatus === "low_stock") {
      query.stock = { $gt: 0, $lte: 5 };
    } else if (stockStatus === "out_of_stock") {
      query.stock = { $lte: 0 };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 8));
    const skip = (pageNum - 1) * limitNum;

    const [products, total, productCategories, categoryDocs, brands] =
      await Promise.all([
        Product.find(query).sort({ _id: -1 }).skip(skip).limit(limitNum),
        Product.countDocuments(query),
        Product.distinct("category"),
        mongoose.connection.db
          .collection("categories")
          .find({ isActive: { $ne: false } })
          .toArray(),
        Product.distinct("brand"),
      ]);

    const categorySet = new Set(
      [
        ...categoryDocs.map((c) => c.name).filter(Boolean),
        ...productCategories
          .map((c) => (typeof c === "object" ? c?.name : c))
          .filter(Boolean),
      ].map((c) => String(c).trim()),
    );

    res.json({
      success: true,
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      filters: {
        categories: Array.from(categorySet),
        brands: brands.filter(Boolean),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi lấy danh sách sản phẩm: " + error.message,
    });
  }
});

// POST /api/admin/products - Thêm sản phẩm balo mới
router.post("/products", async (req, res) => {
  try {
    const Product = mongoose.model("Product");
    const product = await Product.create(req.body);
    res.status(201).json({
      success: true,
      message: "Thêm sản phẩm thành công!",
      product,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi thêm sản phẩm: " + error.message,
    });
  }
});

// PUT /api/admin/products/:id - Cập nhật sản phẩm
router.put("/products/:id", async (req, res) => {
  try {
    const Product = mongoose.model("Product");
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true },
    );
    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy sản phẩm!" });
    }
    res.json({
      success: true,
      message: "Cập nhật sản phẩm thành công!",
      product: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi cập nhật sản phẩm: " + error.message,
    });
  }
});

// DELETE /api/admin/products/:id - Xóa sản phẩm
router.delete("/products/:id", verifyRole(["admin"]), async (req, res) => {
  try {
    const Product = mongoose.model("Product");
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy sản phẩm!" });
    }
    res.json({
      success: true,
      message: "Đã xóa sản phẩm!",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi xóa sản phẩm: " + error.message,
    });
  }
});
router.get("/users", verifyRole(["admin"]), async (req, res) => {
  try {
    const User = mongoose.model("User");
    const { search = "", role = "" } = req.query;

    const filter = {};
    if (role && ["user", "staff", "admin"].includes(role)) {
      filter.role = role;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const users = await User.find(filter)
      .select("-password -resetToken -resetTokenExpires")
      .sort({ createdAt: -1 });

    res.json({ success: true, users });
  } catch (error) {
    res
      .status(500)
      .json({
        success: false,
        message: "Lỗi lấy danh sách tài khoản: " + error.message,
      });
  }
});

// POST /api/admin/users - Admin thêm nhân viên / tài khoản mới
router.post("/users", verifyRole(["admin"]), async (req, res) => {
  try {
    const User = mongoose.model("User");
    const {
      name,
      email,
      password,
      phone = "",
      address = "",
      role = "staff",
    } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Vui lòng nhập đầy đủ họ tên, email và mật khẩu!",
        });
    }
    if (!["user", "staff", "admin"].includes(role)) {
      return res
        .status(400)
        .json({ success: false, message: "Vai trò không hợp lệ!" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Email này đã tồn tại trong hệ thống!",
        });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const created = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone.trim(),
      address: address.trim(),
      role,
      isActive: true,
    });

    const userObj = created.toObject();
    delete userObj.password;
    delete userObj.resetToken;
    delete userObj.resetTokenExpires;

    res
      .status(201)
      .json({
        success: true,
        message: "Tạo tài khoản thành công!",
        user: userObj,
      });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi tạo tài khoản: " + error.message });
  }
});

// PATCH /api/admin/users/:id/role - Cập nhật phân quyền (user / staff / admin)
router.patch("/users/:id/role", verifyRole(["admin"]), async (req, res) => {
  try {
    const User = mongoose.model("User");
    const { role } = req.body;

    if (!["user", "staff", "admin"].includes(role)) {
      return res
        .status(400)
        .json({ success: false, message: "Vai trò không hợp lệ!" });
    }
    if (req.user.id === req.params.id && role !== "admin") {
      return res
        .status(400)
        .json({
          success: false,
          message: "Không thể tự hạ quyền của chính mình!",
        });
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true },
    ).select("-password -resetToken -resetTokenExpires");

    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tài khoản!" });
    }

    res.json({
      success: true,
      message: "Cập nhật quyền thành công!",
      user: updated,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        success: false,
        message: "Lỗi cập nhật quyền: " + error.message,
      });
  }
});

// PATCH /api/admin/users/:id/status - Khóa / Mở khóa tài khoản
router.patch("/users/:id/status", verifyRole(["admin"]), async (req, res) => {
  try {
    const User = mongoose.model("User");
    const { isActive } = req.body;

    if (req.user.id === req.params.id && isActive === false) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Không thể tự khóa tài khoản của chính mình!",
        });
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: Boolean(isActive) },
      { new: true },
    ).select("-password -resetToken -resetTokenExpires");

    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tài khoản!" });
    }

    res.json({
      success: true,
      message: updated.isActive
        ? "Đã mở khóa tài khoản!"
        : "Đã khóa tài khoản!",
      user: updated,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        success: false,
        message: "Lỗi cập nhật trạng thái: " + error.message,
      });
  }
});

// DELETE /api/admin/users/:id - Xóa tài khoản
router.delete("/users/:id", verifyRole(["admin"]), async (req, res) => {
  try {
    const User = mongoose.model("User");
    if (req.user.id === req.params.id) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Không thể tự xóa tài khoản đang đăng nhập!",
        });
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy tài khoản!" });
    }

    res.json({ success: true, message: "Đã xóa tài khoản!" });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi xóa tài khoản: " + error.message });
  }
});

module.exports = router;
