const express = require('express');
const { sql, getPool } = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const pool = await getPool();
    const customerName = req.query.customerName;

    let ordersQuery = `
      SELECT
        o.OrderId,
        o.Subtotal,
        o.OnlineDiscount,
        o.PastryDiscount,
        o.VoucherCode,
        o.DiscountAmount,
        o.ShippingFee,
        o.TotalAmount,
        o.PaymentMethod,
        o.CustomerName,
        o.CustomerPhone,
        o.CustomerAddress,
        o.CustomerEmail,
        o.OrderNote,
        o.Status,
        o.CreatedAt,
        o.EstimatedDeliveryTime
      FROM Orders o
    `;

    const request = pool.request();
    if (customerName) {
      // Lọc theo CustomerEmail thay vì CustomerName để lấy đúng đơn hàng của tài khoản
      ordersQuery += ' WHERE o.CustomerEmail = @customerEmail';
      request.input('customerEmail', sql.NVarChar(255), customerName);
    }
    ordersQuery += ' ORDER BY o.CreatedAt DESC';

    const ordersResult = await request.query(ordersQuery);
    const itemsResult = await pool.request().query(`
      SELECT
        oi.OrderId,
        oi.ProductId,
        oi.ProductName,
        oi.ProductCategory,
        oi.ProductImage,
        oi.UnitPrice,
        oi.Quantity
      FROM OrderItems oi
    `);

    const itemsByOrderId = itemsResult.recordset.reduce((acc, item) => {
      if (!acc[item.OrderId]) {
        acc[item.OrderId] = [];
      }
      acc[item.OrderId].push({
        id: item.ProductId,
        name: item.ProductName,
        category: item.ProductCategory,
        img: item.ProductImage,
        price: item.UnitPrice,
        quantity: item.Quantity,
      });
      return acc;
    }, {});

    const orders = ordersResult.recordset.map((order) => ({
      orderId: order.OrderId,
      items: itemsByOrderId[order.OrderId] || [],
      subtotal: order.Subtotal,
      onlineDiscount: order.OnlineDiscount,
      pastryDiscount: order.PastryDiscount,
      voucherCode: order.VoucherCode || '',
      discount: order.DiscountAmount,
      shippingFee: order.ShippingFee,
      totalAmount: order.TotalAmount,
      paymentMethod: order.PaymentMethod,
      customerInfo: {
        name: order.CustomerName,
        phone: order.CustomerPhone,
        address: order.CustomerAddress,
        orderNote: order.OrderNote || '',
        email: order.CustomerEmail || '',
      },
      customerName: order.CustomerName,
      customerPhone: order.CustomerPhone,
      customerAddress: order.CustomerAddress,
      status: order.Status,
      createdAt: order.CreatedAt,
      estimatedDeliveryTime: order.EstimatedDeliveryTime,
    }));

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch orders', error: error.message });
  }
});

router.post('/', async (req, res) => {
  const payload = req.body;

  if (!payload?.orderId || !Array.isArray(payload.items) || !payload.customerInfo?.name) {
    return res.status(400).json({ message: 'Invalid order payload' });
  }

  const transaction = new sql.Transaction(await getPool());

  try {
    await transaction.begin();

    const orderRequest = new sql.Request(transaction);
    orderRequest.input('orderId', sql.NVarChar(50), payload.orderId);
    orderRequest.input('subtotal', sql.Int, payload.subtotal || 0);
    orderRequest.input('onlineDiscount', sql.Int, payload.onlineDiscount || 0);
    orderRequest.input('pastryDiscount', sql.Int, payload.pastryDiscount || 0);
    orderRequest.input('voucherCode', sql.NVarChar(100), payload.voucherCode || '');
    orderRequest.input('discountAmount', sql.Int, payload.discount || 0);
    orderRequest.input('shippingFee', sql.Int, payload.shippingFee || 0);
    orderRequest.input('totalAmount', sql.Int, payload.totalAmount || 0);
    orderRequest.input('paymentMethod', sql.NVarChar(50), payload.paymentMethod || 'cod');
    orderRequest.input('customerName', sql.NVarChar(255), payload.customerInfo.name);
    orderRequest.input('customerPhone', sql.NVarChar(50), payload.customerInfo.phone || '');
    orderRequest.input('customerAddress', sql.NVarChar(500), payload.customerInfo.address || '');
    orderRequest.input('customerEmail', sql.NVarChar(255), payload.customerInfo.email || '');
    orderRequest.input('orderNote', sql.NVarChar(sql.MAX), payload.customerInfo.orderNote || '');
    orderRequest.input('status', sql.NVarChar(50), payload.status || 'CONFIRMED');
    orderRequest.input('estimatedDeliveryTime', sql.NVarChar(100), payload.estimatedDeliveryTime || '30 phút');

    await orderRequest.query(`
      INSERT INTO Orders (
        OrderId, Subtotal, OnlineDiscount, PastryDiscount, VoucherCode,
        DiscountAmount, ShippingFee, TotalAmount, PaymentMethod,
        CustomerName, CustomerPhone, CustomerAddress, CustomerEmail, OrderNote,
        Status, EstimatedDeliveryTime
      )
      VALUES (
        @orderId, @subtotal, @onlineDiscount, @pastryDiscount, @voucherCode,
        @discountAmount, @shippingFee, @totalAmount, @paymentMethod,
        @customerName, @customerPhone, @customerAddress, @customerEmail, @orderNote,
        @status, @estimatedDeliveryTime
      )
    `);

    for (const item of payload.items) {
      const itemRequest = new sql.Request(transaction);
      itemRequest.input('orderId', sql.NVarChar(50), payload.orderId);
      itemRequest.input('productId', sql.NVarChar(50), item.id);
      itemRequest.input('productName', sql.NVarChar(255), item.name);
      itemRequest.input('productCategory', sql.NVarChar(255), item.category || '');
      itemRequest.input('productImage', sql.NVarChar(sql.MAX), item.img || '');
      itemRequest.input('unitPrice', sql.Int, item.price || 0);
      itemRequest.input('quantity', sql.Int, item.quantity || 0);

      await itemRequest.query(`
        INSERT INTO OrderItems (
          OrderId, ProductId, ProductName, ProductCategory,
          ProductImage, UnitPrice, Quantity
        )
        VALUES (
          @orderId, @productId, @productName, @productCategory,
          @productImage, @unitPrice, @quantity
        )
      `);
    }

    await transaction.commit();
    res.status(201).json({ success: true, orderId: payload.orderId });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ message: 'Failed to create order', error: error.message });
  }
});

module.exports = router;
