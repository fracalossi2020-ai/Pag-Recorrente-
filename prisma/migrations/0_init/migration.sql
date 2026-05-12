
[+] Added Schemas
  - public

[+] Added enums
  - ChargeStatus
  - RecurrenceType
  - Plan

[+] Added tables
  - User
  - Account
  - Customer
  - Charge

[*] Changed the `Account` table
  [+] Added unique index on columns (userId)
  [+] Added foreign key on columns (userId)

[*] Changed the `Charge` table
  [+] Added unique index on columns (asaasPaymentId)
  [+] Added index on columns (userId, status)
  [+] Added index on columns (dueDate)
  [+] Added index on columns (customerId)
  [+] Added foreign key on columns (userId)
  [+] Added foreign key on columns (customerId)

[*] Changed the `Customer` table
  [+] Added index on columns (userId)
  [+] Added foreign key on columns (userId)

[*] Changed the `User` table
  [+] Added unique index on columns (email)
