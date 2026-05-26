# CoffeeApp Backend

Backend này dùng `Express + SQL Server` cho các luồng cơ bản:

- `GET /health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/vouchers`
- `GET /api/orders?customerName=...`
- `POST /api/orders`

## 1. Cài database

Chạy file [sql/schema.sql](/d:/lt_mobile3/CoffeeApp/CoffeeApp/backend/sql/schema.sql:1) trong SQL Server để tạo:

- `Users`
- `Products`
- `Vouchers`
- `Orders`
- `OrderItems`

## 2. Cấu hình môi trường

Sao chép `.env.example` thành `.env` rồi chỉnh:

```env
PORT=3001
DB_AUTH_MODE=windows
DB_USER=sa
DB_PASSWORD=yourStrong(!)Password
DB_SERVER=PHANHUY
DB_PORT=1433
DB_NAME=CoffeeApp
DB_ENCRYPT=false
DB_TRUST_SERVER_CERTIFICATE=true
```

Nếu dùng `Windows Authentication` trên máy `PHANHUY`, backend sẽ dùng account Windows hiện tại để kết nối SQL Server.

Nếu muốn dùng `SQL Server Authentication` thay thế, đổi:

```env
DB_AUTH_MODE=sql
DB_USER=sa
DB_PASSWORD=your_password
```

## 3. Cài và chạy backend

```bash
cd backend
npm install
npm run dev
```

Ghi chú:

- `Windows Authentication` cần cài dependency `msnodesqlv8`
- sau khi đổi `package.json`, hãy chạy lại `npm install`

## 4. Nối app Expo

Đặt biến môi trường cho app:

```env
EXPO_PUBLIC_API_BASE_URL=http://YOUR_IP:3001/api
```

Ghi chú:

- Android emulator có thể dùng mặc định `http://10.0.2.2:3001/api`
- iOS simulator có thể dùng `http://localhost:3001/api`
- Máy thật phải dùng IP LAN của máy chạy backend, ví dụ `http://192.168.1.10:3001/api`
