const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const { verifyToken, verifyRole } = require("./middlewares/auth.middleware");
const adminRoutes = require("./routes/admin.routes");
const app = express();
const PORT = 3000;
const JWT_SECRET = "khoa_bi_mat_du_an_balo_2005";
const path = require("path");
// Middleware
app.use(cors());
app.use(express.json());
app.use("/img", express.static(path.join(__dirname, "../frontend/public/img")));

// Kết nối MongoDB (Kiểm tra lại tên database trong MongoDB của bạn nếu khác 'balo_shop')
mongoose
  .connect("mongodb://127.0.0.1:27017/balo_shop")
  .then(() => console.log("Đã kết nối MongoDB thành công!"))
  .catch((err) => console.error("Lỗi kết nối MongoDB:", err));

// ===== PRODUCT SCHEMA & API =====
const productSchema = new mongoose.Schema(
  {
    name: String,
    price: Number,
    salePrice: Number,
    image: String,
    category: mongoose.Schema.Types.Mixed,
    brand: mongoose.Schema.Types.Mixed,
    description: String,
    stock: Number,
  },
  { strict: false, collection: "products" },
);

const Product = mongoose.model("Product", productSchema);

// API lấy tất cả sản phẩm (dùng cho trang chủ)
app.get("/api/products", async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// API lấy chi tiết 1 sản phẩm + 4 sản phẩm cùng danh mục
app.get("/api/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm!" });
    }
    const relatedProducts = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
    }).limit(4);

    res.json({ product, relatedProducts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ===== USER SCHEMA & AUTH API (ĐỒNG BỘ MODEL CŨ) =====
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    phone: { type: String, default: "" },
    address: { type: String, default: "" },
    role: { type: String, enum: ["user", "staff", "admin"], default: "user" },
    isActive: { type: Boolean, default: true },
    resetToken: { type: String, default: null },
    resetTokenExpires: { type: Date, default: null },
  },
  { timestamps: true, collection: "users" },
);

const User = mongoose.model("User", userSchema);

// 1. Đăng ký (có kiểm tra confirmPassword + hash bcrypt)
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword, address } = req.body;
    if (password !== confirmPassword) {
      return res
        .status(400)
        .json({ message: "Mật khẩu xác nhận không trùng khớp!" });
    }
    const existingUser = await User.findOne({
      email: email.trim().toLowerCase(),
    });
    if (existingUser) {
      return res
        .status(400)
        .json({
          message: "Email này đã được sử dụng. Vui lòng chọn email khác!",
        });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await User.create({
      name,
      email: email.trim().toLowerCase(),
      phone: phone || "",
      password: hashedPassword,
      address: address || "",
      role: "user",
    });
    res.status(201).json({ success: true, message: "Đăng ký thành công!" });
  } catch (error) {
    res.status(500).json({ message: "Có lỗi xảy ra: " + error.message });
  }
});

// 2. Đăng nhập (JWT + bcrypt.compare + kiểm tra isActive)
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Vui lòng nhập đầy đủ email và mật khẩu!" });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res
        .status(401)
        .json({ message: "Email hoặc mật khẩu không chính xác!" });
    }
    if (user.isActive === false) {
      return res
        .status(403)
        .json({
          message:
            "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên!",
        });
    }

    const token = jwt.sign(
      { id: user._id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Có lỗi máy chủ: " + error.message });
  }
});

// 3. Quên mật khẩu (gửi mail xác thực qua Nodemailer)
app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.status(400).json({ message: "Vui lòng nhập địa chỉ email!" });

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user)
      return res
        .status(404)
        .json({ message: "Email này chưa được đăng ký trong hệ thống!" });

    const token = crypto.randomBytes(32).toString("hex");
    user.resetToken = token;
    user.resetTokenExpires = Date.now() + 15 * 60 * 1000;
    await user.save();

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: "datphan4048@gmail.com",
        pass: "nmon rwsh bidj rxjx",
      },
    });

    const verifyUrl = `http://localhost:3000/api/auth/verify/${token}`;
    await transporter.sendMail({
      from: '"Balo Shop Support" <datphan4048@gmail.com>',
      to: user.email,
      subject: "Yêu cầu xác thực đăng nhập tài khoản Balo Shop",
      html: `<div style="font-family: Arial, sans-serif; padding: 20px;">
        <h2 style="color: #0d6efd;">Xác Thực Tài Khoản</h2>
        <p>Xin chào <strong>${user.name}</strong>, bấm vào nút dưới để đăng nhập (hiệu lực 15 phút):</p>
        <a href="${verifyUrl}" style="background:#0d6efd;color:#fff;padding:12px 25px;text-decoration:none;border-radius:5px;display:inline-block;">Xác Thực & Vào Website</a>
      </div>`,
    });

    res.json({
      message:
        "Một email xác thực đã được gửi đến hòm thư của bạn. Vui lòng kiểm tra hộp thư (cả mục Spam)!",
    });
  } catch (error) {
    res.status(500).json({ message: "Lỗi gửi mail: " + error.message });
  }
});

// 4. Bấm link từ email -> cấp JWT và redirect về Angular
app.get("/api/auth/verify/:token", async (req, res) => {
  try {
    const user = await User.findOne({
      resetToken: req.params.token,
      resetTokenExpires: { $gt: Date.now() },
    });
    if (!user) {
      return res
        .status(400)
        .send("<h3>Liên kết không hợp lệ hoặc đã hết hạn!</h3>");
    }
    const jwtToken = jwt.sign(
      { id: user._id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "1d" },
    );
    user.resetToken = null;
    user.resetTokenExpires = null;
    await user.save();

    const userJson = encodeURIComponent(
      JSON.stringify({
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
      }),
    );
    res.redirect(
      `http://localhost:4200/login?token=${jwtToken}&user=${userJson}`,
    );
  } catch (error) {
    res.status(500).send("Lỗi xác thực.");
  }
});

// 5. Cập nhật hồ sơ cá nhân
app.put("/api/users/profile/:id", async (req, res) => {
  try {
    const { name, phone, address } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { name, phone: phone || "", address: address || "" },
      { new: true },
    ).select("-password");
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// 6. Đổi mật khẩu (yêu cầu đã đăng nhập)
app.put("/api/users/change-password", verifyToken, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "Vui lòng nhập đầy đủ thông tin!" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự!" });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Xác nhận mật khẩu mới không khớp!" });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng!" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Mật khẩu hiện tại không đúng!" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: "Đổi mật khẩu thành công!" });
  } catch (error) {
    res.status(500).json({ message: "Lỗi máy chủ: " + error.message });
  }
});

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    items: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        quantity: { type: Number, default: 1, min: 1 },
      },
    ],
  },
  { timestamps: true },
);
const orderRoutes = require("./routes/order.routes");
app.use("/api/orders", verifyToken, orderRoutes);

const Cart = mongoose.model("Cart", cartSchema);
// 1. Lấy giỏ hàng của user đang đăng nhập
app.get("/api/cart", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const cart = await Cart.findOne({ userId }).populate("items.productId");
    res.json(cart ? cart.items : []);
  } catch (err) {
    res.status(500).json({ message: "Lỗi lấy giỏ hàng", error: err.message });
  }
});

// 2. Thêm sản phẩm vào giỏ
app.post("/api/cart/add", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { productId, quantity = 1 } = req.body;
    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({ userId, items: [{ productId, quantity }] });
    } else {
      const idx = cart.items.findIndex(
        (i) => i.productId.toString() === productId,
      );
      if (idx > -1) {
        cart.items[idx].quantity += quantity;
      } else {
        cart.items.push({ productId, quantity });
      }
    }

    await cart.save();
    await cart.populate("items.productId");
    res.json(cart.items);
  } catch (err) {
    res.status(500).json({ message: "Lỗi thêm giỏ hàng", error: err.message });
  }
});

// 3. Cập nhật số lượng (+ / -)
app.put("/api/cart/update", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { productId, quantity } = req.body;
    const cart = await Cart.findOne({ userId });
    if (!cart) return res.json([]);

    if (quantity <= 0) {
      cart.items = cart.items.filter(
        (i) => i.productId.toString() !== productId,
      );
    } else {
      const item = cart.items.find((i) => i.productId.toString() === productId);
      if (item) item.quantity = quantity;
    }

    await cart.save();
    await cart.populate("items.productId");
    res.json(cart.items);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Lỗi cập nhật giỏ hàng", error: err.message });
  }
});

// 4. Xóa 1 sản phẩm khỏi giỏ
app.delete("/api/cart/remove/:productId", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const cart = await Cart.findOne({ userId });
    if (!cart) return res.json([]);

    cart.items = cart.items.filter(
      (i) => i.productId.toString() !== req.params.productId,
    );
    await cart.save();
    await cart.populate("items.productId");
    res.json(cart.items);
  } catch (err) {
    res.status(500).json({ message: "Lỗi xóa sản phẩm", error: err.message });
  }
});
// 5. Xóa toàn bộ giỏ hàng (sau khi đặt hàng)
app.delete("/api/cart/clear", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    await Cart.findOneAndUpdate({ userId }, { items: [] });
    res.json([]);
  } catch (err) {
    res.status(500).json({ message: "Lỗi xóa giỏ hàng", error: err.message });
  }
});
app.use("/api/admin", adminRoutes);

// Khởi động server
app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
});
