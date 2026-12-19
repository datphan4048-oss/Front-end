const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const { verifyToken, verifyRole } = require('../middlewares/auth.middleware');
const Order = require('../models/Order');

// Khóa toàn bộ route /api/admin/*: bắt buộc đăng nhập + role là 'admin'
router.use(verifyToken, verifyRole(['admin']));

// GET /api/admin/health - API test nhanh quyền Admin
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Xác thực Admin thành công!',
    admin: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role
    }
  });
});

// GET /api/admin/dashboard - Thống kê tổng quan từ MongoDB thật
// GET /api/admin/dashboard - Thống kê tổng quan chi tiết từ MongoDB
router.get('/dashboard', async (req, res) => {
  try {
    const Product = mongoose.model('Product');
    const User = mongoose.model('User');

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);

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
      recentOrders
    ] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments({ role: 'user' }),
      Order.countDocuments(),
      Order.countDocuments({ status: 'pending' }),

      // Tổng doanh thu (trừ đơn đã hủy)
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } }
      ]),

      // Doanh thu hôm nay
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: startOfToday } } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } }
      ]),

      // Doanh thu tháng này
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } }
      ]),

      // Đếm đơn theo từng trạng thái
      Order.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),

      // Doanh thu 7 ngày gần nhất
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$totalPrice' },
            orders: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Top 5 sản phẩm bán chạy
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.productId',
            name: { $first: '$items.name' },
            image: { $first: '$items.image' },
            totalSold: { $sum: '$items.quantity' },
            revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
          }
        },
        { $sort: { totalSold: -1 } },
        { $limit: 5 }
      ]),

      // Top 5 sản phẩm sắp hết hàng (stock <= 5)
      Product.find({ stock: { $lte: 5 } })
        .sort({ stock: 1 })
        .limit(5)
        .select('name stock price image'),

      Product.countDocuments({ stock: { $lte: 5 } }),

      // 5 đơn hàng mới nhất
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('customerName phone totalPrice paymentMethod status createdAt')
    ]);

    // Chuẩn hóa đủ 7 ngày liên tiếp (ngày nào không có đơn thì = 0)
    const revenueMap = new Map(revenue7DaysRaw.map(item => [item._id, item]));
    const revenueLast7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const found = revenueMap.get(key);
      revenueLast7Days.push({
        date: `${dd}/${mm}`,
        revenue: found ? found.revenue : 0,
        orders: found ? found.orders : 0
      });
    }

    const ordersByStatus = {
      pending: 0,
      confirmed: 0,
      shipping: 0,
      completed: 0,
      cancelled: 0
    };
    ordersByStatusRaw.forEach(item => {
      if (item._id) ordersByStatus[item._id] = item.count;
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
        monthRevenue: monthRevenueResult[0]?.total || 0
      },
      ordersByStatus,
      revenueLast7Days,
      topProducts,
      lowStockProducts,
      recentOrders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi lấy thống kê dashboard: ' + error.message
    });
  }
});
// ===== QUẢN LÝ SẢN PHẨM BALO (ADMIN) =====

// GET /api/admin/products - Danh sách + tìm kiếm + lọc + phân trang server-side
router.get('/products', async (req, res) => {
  try {
    const Product = mongoose.model('Product');
    const {
      search = '',
      category = '',
      brand = '',
      stockStatus = 'all',
      page = 1,
      limit = 8
    } = req.query;

    const query = {};

    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { sku: regex },
        { 'variants.sku': regex }
      ];
    }

    if (category) {
      query.category = category;
    }

    if (brand) {
      query.brand = brand;
    }

    if (stockStatus === 'in_stock') {
      query.stock = { $gt: 5 };
    } else if (stockStatus === 'low_stock') {
      query.stock = { $gt: 0, $lte: 5 };
    } else if (stockStatus === 'out_of_stock') {
      query.stock = { $lte: 0 };
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 8));
    const skip = (pageNum - 1) * limitNum;

    const [products, total, categories, brands] = await Promise.all([
      Product.find(query).sort({ _id: -1 }).skip(skip).limit(limitNum),
      Product.countDocuments(query),
      Product.distinct('category'),
      Product.distinct('brand')
    ]);

    res.json({
      success: true,
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      },
      filters: {
        categories: categories.filter(Boolean),
        brands: brands.filter(Boolean)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi lấy danh sách sản phẩm: ' + error.message
    });
  }
});

// POST /api/admin/products - Thêm sản phẩm balo mới
router.post('/products', async (req, res) => {
  try {
    const Product = mongoose.model('Product');
    const product = await Product.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Thêm sản phẩm thành công!',
      product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi thêm sản phẩm: ' + error.message
    });
  }
});

// PUT /api/admin/products/:id - Cập nhật sản phẩm
router.put('/products/:id', async (req, res) => {
  try {
    const Product = mongoose.model('Product');
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm!' });
    }
    res.json({
      success: true,
      message: 'Cập nhật sản phẩm thành công!',
      product: updated
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi cập nhật sản phẩm: ' + error.message
    });
  }
});

// DELETE /api/admin/products/:id - Xóa sản phẩm
router.delete('/products/:id', async (req, res) => {
  try {
    const Product = mongoose.model('Product');
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm!' });
    }
    res.json({
      success: true,
      message: 'Đã xóa sản phẩm!'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi xóa sản phẩm: ' + error.message
    });
  }
});

module.exports = router;