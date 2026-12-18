const express = require('express');
const router = express.Router();
const Order = require('../models/Order');


// 1. Tạo đơn hàng mới
router.post('/',  async (req, res) => {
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
router.get('/my',  async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const orders = await Order.find({ userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Lỗi tải đơn hàng', error: err.message });
  }
});

// 3. Lấy chi tiết 1 đơn hàng theo _id
router.get('/:id',  async (req, res) => {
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
router.patch('/:id/cancel', async (req, res) => {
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

module.exports = router;