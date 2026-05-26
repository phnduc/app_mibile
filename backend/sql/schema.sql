IF DB_ID(N'CoffeeApp') IS NULL
BEGIN
  CREATE DATABASE CoffeeApp;
END
GO

USE CoffeeApp;
GO

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.Users (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(255) NULL,
    FullName NVARCHAR(255) NOT NULL,
    JoinDate DATETIME2 NOT NULL DEFAULT SYSDATETIME()
  );
END
GO

IF COL_LENGTH('dbo.Users', 'PasswordHash') IS NULL
BEGIN
  ALTER TABLE dbo.Users ADD PasswordHash NVARCHAR(255) NULL;
END
GO

IF OBJECT_ID(N'dbo.Products', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.Products (
    Id NVARCHAR(50) PRIMARY KEY,
    Name NVARCHAR(255) NOT NULL,
    Price INT NOT NULL,
    Category NVARCHAR(255) NOT NULL,
    Rating DECIMAL(3,2) NOT NULL DEFAULT 0,
    ImageUrl NVARCHAR(MAX) NULL,
    Description NVARCHAR(MAX) NULL
  );
END
GO

IF OBJECT_ID(N'dbo.Vouchers', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.Vouchers (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Code NVARCHAR(100) NOT NULL UNIQUE,
    Type NVARCHAR(20) NOT NULL CHECK (Type IN ('percent', 'fixed')),
    Value INT NOT NULL,
    Active BIT NOT NULL DEFAULT 1,
    UsedCount INT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
  );
END
GO

IF OBJECT_ID(N'dbo.Orders', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.Orders (
    OrderId NVARCHAR(50) PRIMARY KEY,
    Subtotal INT NOT NULL,
    OnlineDiscount INT NOT NULL DEFAULT 0,
    PastryDiscount INT NOT NULL DEFAULT 0,
    VoucherCode NVARCHAR(100) NULL,
    DiscountAmount INT NOT NULL DEFAULT 0,
    ShippingFee INT NOT NULL DEFAULT 0,
    TotalAmount INT NOT NULL,
    PaymentMethod NVARCHAR(50) NOT NULL,
    CustomerName NVARCHAR(255) NOT NULL,
    CustomerPhone NVARCHAR(50) NULL,
    CustomerAddress NVARCHAR(500) NULL,
    CustomerEmail NVARCHAR(255) NULL,
    OrderNote NVARCHAR(MAX) NULL,
    Status NVARCHAR(50) NOT NULL DEFAULT 'CONFIRMED',
    EstimatedDeliveryTime NVARCHAR(100) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSDATETIME()
  );
END
GO

IF OBJECT_ID(N'dbo.OrderItems', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.OrderItems (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    OrderId NVARCHAR(50) NOT NULL,
    ProductId NVARCHAR(50) NOT NULL,
    ProductName NVARCHAR(255) NOT NULL,
    ProductCategory NVARCHAR(255) NULL,
    ProductImage NVARCHAR(MAX) NULL,
    UnitPrice INT NOT NULL,
    Quantity INT NOT NULL,
    CONSTRAINT FK_OrderItems_Orders FOREIGN KEY (OrderId) REFERENCES dbo.Orders(OrderId)
  );
END
GO

MERGE dbo.Vouchers AS target
USING (
  VALUES
    (N'COFFEE20', N'percent', 20, 1, 45),
    (N'NEWUSER', N'fixed', 50000, 1, 32),
    (N'FREESHIP', N'fixed', 15000, 1, 67)
) AS source (Code, Type, Value, Active, UsedCount)
ON target.Code = source.Code
WHEN MATCHED THEN
  UPDATE SET
    target.Type = source.Type,
    target.Value = source.Value,
    target.Active = source.Active,
    target.UsedCount = source.UsedCount
WHEN NOT MATCHED THEN
  INSERT (Code, Type, Value, Active, UsedCount)
  VALUES (source.Code, source.Type, source.Value, source.Active, source.UsedCount);
GO

SELECT * FROM dbo.Vouchers;
SELECT * FROM dbo.Orders;
SELECT * FROM dbo.OrderItems;

SELECT * FROM dbo.Orders ORDER BY CreatedAt DESC;
SELECT * FROM dbo.OrderItems ORDER BY Id DESC;
SELECT * FROM dbo.Users ORDER BY JoinDate DESC;
