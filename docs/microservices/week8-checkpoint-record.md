# Week 8 — Checkpoint record

- ผู้เรียน: [ปั้น]
- Branch: [week8-IP]
- สภาพแวดล้อม: Bun v1.4.5 / Linux
- คำสั่ง: `bun run lint && bun run typecheck && bun run test`
- ผลจริง: ESLint ผ่าน, TypeScript ไม่มีข้อผิดพลาด และ Bun Test ผ่านทั้งหมด
- จำนวน tests: 31 | ผ่าน: 31 | ไม่ผ่าน: 0

## กรณีที่ตรวจ

| กรณี | ข้อมูลเข้า | ผลที่คาด | ผลจริง | ผ่าน/ไม่ผ่าน |
|---|---|---|---|---|
| สร้าง Order สำเร็จ | product-1, quantity=2, actor=user-1 | สร้าง Order และบันทึกข้อมูลสินค้า | สร้าง Order สถานะ pending และบันทึกรายการสินค้า quantity=2 | ผ่าน |
| Price Snapshot | สินค้า Original notebook ราคา 12900 แล้วแก้เป็น Updated notebook ราคา 14900 หลังสร้าง Order | ชื่อและราคาที่บันทึกต้องคงเดิม | Snapshot ยังคงเป็น Original notebook และราคา 12900 | ผ่าน |
| ตรวจสอบ Quantity | quantity=0, 6 และ 1.5 | ปฏิเสธค่าที่ไม่ใช่จำนวนเต็มหรืออยู่นอกช่วง 1–5 | ปฏิเสธทั้ง 3 ค่า | ผ่าน |
| ไม่พบสินค้า | productId=unknown-product, quantity=1 | ปฏิเสธและไม่สร้าง Order หรือ Order Item | แจ้ง Product not found และไม่มีข้อมูลถูกบันทึก | ผ่าน |
| เจ้าของยกเลิก Order | user-1 ยกเลิก Order ของตนเองที่ pending | เปลี่ยนสถานะเป็น cancelled | สถานะเปลี่ยนเป็น cancelled | ผ่าน |
| ผู้ใช้อื่นยกเลิก Order | user-2 ยกเลิก Order ของ user-1 ที่ pending | ปฏิเสธและสถานะไม่เปลี่ยน | แจ้ง Not authorized และสถานะยังเป็น pending | ผ่าน |
| ยกเลิก Order ที่ confirmed | user-1 ยกเลิก Order ของตนเองที่ confirmed | ปฏิเสธและสถานะไม่เปลี่ยน | ปฏิเสธการยกเลิกและสถานะยังเป็น confirmed | ผ่าน |
| ยกเลิก Order ซ้ำ | user-1 ยกเลิก Order ที่ cancelled แล้วอีกครั้ง | ปฏิเสธและสถานะไม่เปลี่ยน | ปฏิเสธการยกเลิกซ้ำและสถานะยังเป็น cancelled | ผ่าน |

## ข้อจำกัด

ผลตรวจครอบคลุม service และฐานข้อมูลด้วยข้อมูลจำลอง ยังไม่ยืนยัน API หรือการเข้าสู่ระบบจริง