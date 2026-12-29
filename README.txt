Deploy with Node.js.
Set ADMIN_KEY to a long random secret.
Start: npm install && npm start
Admin: /admin.html
POST /api/requests creates a pending UTR request.
POST /api/requests/:id/status with approved/rejected changes status.
UTR must still be checked manually in the UPI/bank app.
JSON-file storage is for a small prototype; production should use a managed database.
