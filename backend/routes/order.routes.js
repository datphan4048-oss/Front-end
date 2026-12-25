const { verifyToken, verifyRole } = require('../middlewares/auth.middleware');
const express = require('express');
const router = express.Router();
const Order = require('../models/Order');


// 1. Tạo đơn hàng mới
router.post('/', verifyToken, async (req, res) => {
  try {
    const { customerName, phone, address, note, paymentMethod, items, totalPrice } = req.body;
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Giỏ hàng trống' });
    }

    const order = await Order.create({
      userId: req.user.id || req.user._id,
      customerName,
      phone,
      address,
      note,
      paymentMethod,
      items,
      totalPrice,
      status: 'pending'
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tạo đơn hàng', error: err.message });
  }
});

// 2. Lấy danh sách đơn hàng của user đang đăng nhập
router.get('/my', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const orders = await Order.find({ userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải đơn hàng', error: err.message });
  }
});

// 3. Lấy chi tiết 1 đơn hàng theo _id
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi lấy chi tiết đơn', error: err.message });
  }
});

// 4. Hủy đơn hàng (chỉ cho phép khi đang pending)
router.patch('/:id/cancel', verifyToken, async (req, res) => {
  try {
    const userId = String(req.user.id || req.user._id);
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }
    if (String(order.userId) !== userId) {
      return res.status(403).json({ message: 'Không có quyền hủy đơn này' });
    }
    if (order.status !== 'pending') {
      return res.status(400).json({ message: 'Chỉ có thể hủy đơn đang chờ xác nhận' });
    }

    order.status = 'cancelled';
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi hủy đơn hàng', error: err.message });
  }
});
// [ADMIN] Lấy tất cả đơn hàng (hỗ trợ lọc theo status & search)
router.get('/admin/all', verifyToken, verifyRole(['admin','staff']), async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ customerName: regex }, { phone: regex }, { address: regex }];
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi lấy danh sách đơn hàng', error: err.message });
  }
});

// [ADMIN] Cập nhật trạng thái đơn hàng
router.patch('/admin/:id/status', verifyToken, verifyRole(['admin','staff']), async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    res.json(order);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi cập nhật trạng thái đơn', error: err.message });
  }
});

module.exports = router;